# Müneccime — Yayınlama ve GitHub Senkronizasyon Rehberi

## Güvenlik Notu
ZIP paketi ve GitHub deposu içine **gerçek API anahtarı konulmaz**. Tarayıcı tarafında veya kaynak kodda anahtar tutulursa herkes tarafından kopyalanıp kotan tüketilebilir. Bunun yerine anahtarını yalnızca çalıştırdığın ortamın **Environment Variables (Ortam Değişkenleri)** alanına eklemen yeterlidir.

## Ortam Değişkenleri
| Değişken | Zorunlu mu? | Açıklama |
| --- | --- | --- |
| `GEMINI_API_KEY` | Evet | Gemini API anahtarın (sunucu tarafındaki `/api/*` uç noktalarında kullanılır). |
| `GEMINI_MODEL` | Hayır | Varsayılan hızlı ve güçlü zincir (`gemini-4-hydrogen` → `gemini-helium` → `gemini-3.5-flash-lite` → `gemini-3.1-flash-lite`) hazırdır. İstersen buradan farklı bir Gemini model adı tanımlayarak önceliği değiştirebilirsin. |
| `APP_URL` | Hayır | Yayın adresi (isteğe bağlı). |

## 1. GitHub ile Otomatik Senkronizasyon
1. AI Studio sohbetindeki **GitHub** butonuna tıklayarak projeyi bir GitHub deposuna bağla.
2. Burada yaptığın değişiklikleri GitHub'a aktardığında depo güncellenir.
3. GitHub deponu Vercel veya Netlify'a bağladığında her güncelleme otomatik olarak yeniden derlenip yayına alınır.

## Cloudflare Workers Üzerinde Yayınlama (önerilen)
1. Cloudflare panelinde **Workers & Pages → Create application → GitHub** diyerek bu depoyu seç.
2. Proje adı `muneccime` olmalı; `wrangler.jsonc` içindeki adla aynı değilse derleme hata verir. Dal `main`, deploy komutu `npx wrangler deploy` kalsın.
3. İlk yayından sonra projede **Settings → Variables and Secrets** altında `GEMINI_API_KEY` adıyla bir **Secret** ekle. Build değişkenlerine değil, buraya ekle; build değişkenleri çalışan uygulamaya ulaşmaz.
4. `main` dalına gelen her değişiklik kendiliğinden yayınlanır.
5. Adresi Firebase Console'da **Authentication → Settings → Authorized domains** listesine ekle.

## 2. Vercel Üzerinde Yayınlama
1. Vercel panelinden **Add New Project** diyerek GitHub deponu seç.
2. Proje ayarları `vercel.json` dosyasından otomatik alınır:
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - `/api/*` istekleri otomatik olarak `api/index.ts` sunucusuz işlevine yönlenir.
3. **Settings → Environment Variables** kısmına `GEMINI_API_KEY` (ve istersen `GEMINI_MODEL`) değerini ekle ve **Deploy** et.

## 3. Netlify Üzerinde Yayınlama
1. Netlify panelinden **Add new site → Import an existing project** ile GitHub deponu seç.
2. Proje ayarları `netlify.toml` dosyasından otomatik alınır:
   - Build Command: `npm run build`
   - Publish Directory: `dist`
   - Functions Directory: `netlify/functions` (`api.ts`)
3. **Site configuration → Environment variables** kısmına `GEMINI_API_KEY` (ve istersen `GEMINI_MODEL`) değerini ekle ve **Deploy site** et.

Kendi anahtarın yoksa Netlify, Gemini isteklerini takım kredinden ödeyebilir. Kredi bitince takımdaki **bütün siteler durur**, bu yüzden varsayılan olarak kapalıdır. Bilerek açmak için `ALLOW_NETLIFY_AI_GATEWAY=true` ekle.

Google girişi için yayın adresini Firebase Console'da **Authentication → Settings → Authorized domains** listesine ekle.

## 4. Yerel Bilgisayarda Çalıştırma
```bash
cp .env.example .env
# .env dosyasında GEMINI_API_KEY değerini doldur
npm install
npm run dev
```
Üretim derlemesi için:
```bash
npm run build
npm start
```

## 5. Kontrol ve Sınırlar
- `npm test` hesap motorunu (Swiss Ephemeris referansı), saat dilimlerini ve API korumalarını dener; `npm run lint` tip denetimidir.
- Yayındaki sitede `/api/health` adresi `aiConfigured: true` dönüyorsa Gemini anahtarı tanımlıdır.
- API istek sınırı (`server/requestGuard.ts`) sunucu belleğinde tutulur; sunucusuz ortamlarda her örnek için ayrı sayılır. Kesin üst sınır için Google Cloud'da Gemini kotası da tanımla.
