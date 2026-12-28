import type { CapacitorConfig } from '@capacitor/cli';

/** The Android app. Its web files are built with `npm run build:android` and travel inside the app. */
const config: CapacitorConfig = {
  appId: 'dev.pages.muneccime',
  appName: 'Müneccime',
  webDir: 'dist-android',
  backgroundColor: '#060A0E',
  loggingBehavior: 'debug',
  server: {
    errorPath: 'eski-telefon.html',
  },
  android: {
    // The styles need this version; older phones get a page that says how to update it.
    minWebViewVersion: 111,
  },
  plugins: {
    SystemBars: {
      // Light clock and battery signs on our dark pages, whatever the phone's own theme is.
      style: 'DARK',
      initialViewportFitValueHint: 'cover',
    },
    LocalNotifications: {
      smallIcon: 'ic_stat_muneccime',
      iconColor: '#D4AF37',
    },
  },
};

export default config;
