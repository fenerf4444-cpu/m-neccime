# Müneccime — Yayınlama ve GitHub Senkronizasyon Rehberi

## Güvenlik Notu
ZIP paketi ve GitHub deposu içine **gerçek API anahtarı konulmaz**. Tarayıcı tarafında veya kaynak kodda anahtar tutulursa herkes tarafından kopyalanıp kotan tüketilebilir. Bunun yerine anahtarını yalnızca çalıştırdığın ortamın **Environment Variables (Ortam Değişkenleri)** alanına eklemen yeterlidir.

## Ortam Değişkenleri
| Değişken | Zorunlu mu? | Açıklama |
| --- | --- | --- |
| `GEMINI_API_KEY` | Evet | Gemini API anahtarın (sunucu tarafındaki `/api/*` uç noktalarında kullanılır). |
| `GEMINI_MODEL` | Hayır | Varsayılan hızlı ve güçlü zincir (`gemini-3.5-flash-lite` → `gemini-helium` → `gemini-4-hydrogen` → `gemini-3.1-flash-lite`) hazırdır. İstersen buradan farklı bir Gemini model adı tanımlayarak önceliği değiştirebilirsin. |
| `APP_URL` | Hayır | Yayın adresi (isteğe bağlı). |

## 1. GitHub ile Otomatik Senkronizasyon
1. AI Studio sohbetindeki **GitHub** butonuna tıklayarak projeyi bir GitHub deposuna bağla.
2. Burada yaptığın değişiklikleri GitHub'a aktardığında depo güncellenir.
3. GitHub deponu Vercel veya Netlify'a bağladığında her güncelleme otomatik olarak yeniden derlenip yayına alınır.

## Cloudflare Pages Üzerinde Yayınlama (önerilen)
1. Cloudflare panelinde **Workers & Pages → Create → Pages → Connect to Git** diyerek bu depoyu seç. Proje adı `muneccime`, dal `main` olsun.
2. Build command: `npm run build`, output directory: `dist`. Diğer ayarlar `wrangler.jsonc` dosyasından gelir.
3. **Settings → Variables and Secrets** altında `GEMINI_API_KEY` adıyla bir **Secret** ekle ve yeniden yayınla.
4. `main` dalına gelen her değişiklik kendiliğinden yayınlanır.
5. Adresi Firebase Console'da **Authentication → Settings → Authorized domains** listesine ekle.

### Veritabanı ve günlük bildirim
İlişki davetleri ve günlük bildirimler Cloudflare D1'deki `muneccime` veritabanını kullanır (`wrangler.jsonc`, bağlantı adı `DB`). Bildirimleri `muneccime-bildirim` adlı ayrı bir Worker dakikada bir gönderir. İkisi de kuruludur; yalnız kodları değişirse elle yayınlanır:
```bash
npx wrangler d1 migrations apply muneccime --remote -c workers/bildirim/wrangler.jsonc   # migrations/ değişince
npx wrangler deploy -c workers/bildirim/wrangler.jsonc                                    # server/push/ değişince
```
- Worker'ın `VAPID_PRIVATE_KEY` adlı gizli anahtarı yalnız Cloudflare'dadır. Yenilersen `src/config/site.ts` içindeki `VAPID_PUBLIC_KEY` de değişmeli ve herkes bildirimi yeniden açmalıdır.
- Sunucu doğum bilgisi tutmaz: davetler telefonda şifrelenir, bildirimler için yalnız tarayıcı adresi ve gönderilecek cümleler saklanır.
- Ücretsiz planda dakikada en çok 15 bildirim gider.
- Vercel ve Netlify'da veritabanı yoktur; orada bu iki özellik kapalıdır.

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

## 6. Android Uygulaması
- `npm run build:android` web dosyalarını `dist-android` içine derler ve `android/` projesine kopyalar (Node 24 gerekir). Site derlemesi (`npm run build`) bundan etkilenmez.
- Mağaza dosyası: `cd android && ./gradlew :app:bundleRelease`. GitHub'daki **Android** iş akışı aynı dosyayı imzasız üretir ve uygulamayı sanal telefonlarda dener.
- İmzalama: `jarsigner -keystore muneccime-yukleme.jks app-release.aab muneccime`. Anahtar ve şifre depoya **konulmaz**.
- Her yüklemede `android/app/build.gradle` içindeki `versionCode` bir artırılır.
- Davet linklerinin uygulamada açılması için Play Console > Uygulama imzalama sayfasındaki SHA-256 değeri `public/.well-known/assetlinks.json` dosyasına eklenir.
- Google girişi için aynı sayfadaki SHA-1 değeri Google Cloud'da Android türünde bir OAuth istemcisine (paket adı `dev.pages.muneccime`) yazılır.
- "Bildir" düğmesinin kayıtları D1 veritabanındaki (bağlantı adı `DB`) `ai_reports` tablosundadır.
