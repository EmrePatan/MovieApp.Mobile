# Web sürümünü yayınlama

Web sürümü mobil uygulamayla aynı Expo kod tabanından derlenir. Derleme tek sayfalık (SPA) statik dosya üretir: `index.html` + `_expo/` + `assets/`.

## Derleme

```powershell
$env:EXPO_PUBLIC_APP_ENV = "production"
$env:EXPO_PUBLIC_API_URL = "https://<api alan adı>"
npm run build:web
```

- `EXPO_PUBLIC_*` değerleri derleme sırasında pakete gömülür. API adresini değiştirmek yeni derleme ister.
- `production` ortamında API adresi HTTPS olmalı; localhost ve özel ağ adresleri reddedilir (`src/api/environment.ts`).
- Çıktı `dist/` klasörüne yazılır. Klasör `.gitignore`'da.

## Barındırma

`dist/` herhangi bir statik barındırıcıya konabilir. Tek koşul: var olmayan her yol `index.html` döndürmeli (SPA rewrite). Aksi halde `/movie/<id>` gibi bir bağlantıyı yenileyince 404 gelir.

- Render static site: Publish directory `dist`, Rewrite rule `/*` → `/index.html`.
- Cloudflare Pages / Netlify: SPA fallback açık olmalı.

## API tarafı (CORS)

Tarayıcı, API'ye başka bir alan adından istek attığı için API'nin web adresine izin vermesi gerekir. Production'da API ortam değişkeni:

```
Cors__AllowedOrigins__0=https://app.moviecaveapp.com
```

`Cors:Enabled` açık ve origin HTTPS olmalı; değilse API açılışta hata verir (`CorsOptionsValidator`). Yalnız mobil istemci kullanılıyorsa CORS kapalı kalabilir.

## Bilinen eksikler

- **Google ile giriş** web'de Google Identity Services düğmesiyle çalışır. Derlemede `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` tanımlıysa görünür. Aynı Web OAuth istemcisi API'de `Authentication__Social__Google__ClientIds__*` içinde olmalı ve Google Cloud Console'da **Authorized JavaScript origins** listesine web adresleri eklenmeli.
- **Apple ile giriş** web'de Sign in with Apple JS ile çalışır. Derlemede `EXPO_PUBLIC_APPLE_WEB_CLIENT_ID` (Services ID) tanımlıysa görünür. Apple Developer'da Services ID için alan adı (`app.moviecaveapp.com`) ve Return URL (`https://app.moviecaveapp.com`) tanımlanmalı; Services ID API'de `Authentication__Social__Apple__ClientIds__*` listesine de eklenmeli.
- **Oturum tarayıcıda `localStorage`'da.** Erişim ve yenileme anahtarı sayfadaki herhangi bir betiğe açıktır (XSS). Daha güvenli yol, yenileme anahtarını `HttpOnly` çerezde tutmak; bunun için API'de çerezli giriş/yenileme uçları ve CSRF koruması gerekir.
