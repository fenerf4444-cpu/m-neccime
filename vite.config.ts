import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import fs from 'fs';
import path from 'path';
import { defineConfig, Plugin } from 'vite';

// LINT.IfChange(aistudio_media_plugin)
function aistudioMediaPlugin(): Plugin {
  return {
    name: 'vite-plugin-aistudio-media',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url && req.url.startsWith('/assets/aistudio/')) {
          const rawPath = req.url.split('?')[0].split('#')[0];
          try {
            const decodedPath = decodeURIComponent(rawPath);
            const relativePath = decodedPath.replace(/^\//, '');
            const aistudioDir = path.resolve(
              __dirname,
              'public',
              'assets',
              'aistudio',
            );
            const filePath = path.resolve(__dirname, 'public', relativePath);
            if (
              filePath.startsWith(aistudioDir + path.sep) &&
              fs.existsSync(filePath) &&
              fs.statSync(filePath).isFile()
            ) {
              const ext = path.extname(filePath).toLowerCase();
              const mimeMap: Record<string, string> = {
                '.jpg': 'image/jpeg',
                '.jpeg': 'image/jpeg',
                '.png': 'image/png',
                '.gif': 'image/gif',
                '.webp': 'image/webp',
                '.svg': 'image/svg+xml',
                '.bmp': 'image/bmp',
                '.ico': 'image/x-icon',
                '.mp4': 'video/mp4',
                '.webm': 'video/webm',
                '.ogv': 'video/ogg',
                '.mp3': 'audio/mpeg',
                '.wav': 'audio/wav',
                '.ogg': 'audio/ogg',
                '.pdf': 'application/pdf',
              };
              res.setHeader(
                'Content-Type',
                mimeMap[ext] || 'application/octet-stream',
              );
              res.setHeader('Cache-Control', 'no-cache');
              fs.createReadStream(filePath).pipe(res);
              return;
            }
          } catch {
            // Fall through if URI decoding or file access fails
          }
        }
        next();
      });
    },
  };
}
// LINT.ThenChange(//depot/google3/java/com/google/alkali/boq/makersuite/applet_dev_service/templates/initializers/react_theme/vite.config.ts:aistudio_media_plugin)

function disableViteClientWsPlugin(): Plugin {
  return {
    name: 'vite-plugin-disable-client-ws',
    apply: 'serve',
    enforce: 'post',
    transform(code, id) {
      if (id.includes('vite/dist/client/client.mjs') || id.endsWith('/@vite/client')) {
        return code.replace(
          /transport\.connect\(createHMRHandler\(handleMessage\)\);?/,
          '/* HMR WebSocket disabled in this runtime */'
        );
      }
      return null;
    },
  };
}

/**
 * The moving sky has no known licence yet, so the app for the store keeps the free photograph
 * in src/assets/sky/magaza and gets no video. Remove this once the licence is settled.
 */
function storeSkyPlugin(): Plugin {
  const NO_VIDEO = '\0no-sky-video';
  return {
    name: 'store-sky',
    enforce: 'pre',
    resolveId(source) {
      const name = /\/assets\/sky\/([\w-]+\.(webp|mp4))$/.exec(source);
      if (!name) return null;
      return name[2] === 'mp4' ? NO_VIDEO : path.resolve(__dirname, 'src/assets/sky/magaza', name[1]);
    },
    load: (id) => (id === NO_VIDEO ? "export default ''" : null),
  };
}

/** `--mode android` builds the files that travel inside the Android app (see capacitor.config.ts). */
export default defineConfig(({ mode }) => {
  const isAndroid = mode === 'android';
  return {
    plugins: [
      react(),
      tailwindcss(),
      aistudioMediaPlugin(),
      disableViteClientWsPlugin(),
      isAndroid && storeSkyPlugin(),
      // The app already has every file on the phone, so it needs no service worker.
      !isAndroid && VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png', 'pwa-maskable-512x512.png'],
        manifest: {
          id: '/',
          name: 'Müneccime — Astroloji, Tarot & Numeroloji',
          short_name: 'Müneccime',
          description:
            'Doğum haritası, etkileşimli Tarot, numeroloji, Ayna okuması ve çoklu profil bulut senkronizasyonu.',
          theme_color: '#060A0E',
          background_color: '#060A0E',
          display: 'standalone',
          start_url: '/',
          scope: '/',
          lang: 'tr',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          importScripts: ['/push-sw.js'],
          globPatterns: ['**/*.{js,css,html,ico,png,webp,svg,woff,woff2}'],
          globIgnores: ['push-sw.js', 'assets/aistudio/**', 'tarot/**', 'unluler/**', 'assets/system-*', 'assets/planet-*'],
          navigateFallbackDenylist: [/^\/api\//, /^\/(gizlilik|hesap-silme)/],
          maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
          runtimeCaching: [
            {
              // 78 pictures are too many to fetch ahead; a card seen once stays on the device.
              urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/tarot/'),
              handler: 'CacheFirst',
              options: {
                cacheName: 'tarot-cards',
                expiration: { maxEntries: 80 },
              },
            },
            {
              urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/unluler/'),
              handler: 'CacheFirst',
              options: {
                cacheName: 'notable-photos',
                expiration: { maxEntries: 60 },
              },
            },
            {
              urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/assets/system-'),
              handler: 'CacheFirst',
              options: {
                cacheName: 'system-pictures',
                expiration: { maxEntries: 14 },
              },
            },
            {
              // The moving sky, fetched whole once the app is on screen.
              urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/assets/vortex-'),
              handler: 'CacheFirst',
              options: {
                cacheName: 'moving-sky',
                expiration: { maxEntries: 1 },
              },
            },
            {
              // Surfaces of the 3D chart, fetched when it is first opened.
              urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/assets/planet-'),
              handler: 'CacheFirst',
              options: {
                cacheName: 'planet-surfaces',
                expiration: { maxEntries: 20 },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
          type: 'module',
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      outDir: isAndroid ? 'dist-android' : 'dist',
      rollupOptions: {
        output: {
          manualChunks: {
            vendor_three: ['three'],
            vendor_firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
            vendor_motion: ['motion'],
          },
        },
      },
    },
    server: {
      hmr: false,
      ws: false as const,
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
