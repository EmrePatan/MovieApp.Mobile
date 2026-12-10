# Web sürümünü yayınlama

Web sürümü mobil uygulamayla aynı Expo kod tabanından derlenir. Derleme tek sayfalık (SPA) statik dosya üretir: `index.html` + `_expo/` + `assets/`.

## Derleme

```powershell
$env:EXPO_PUBLIC_APP_ENV = "production"
$env:EXPO_PUBLIC_API_URL = "https://api.moviecaveapp.com"
npm run build:web
```

- `EXPO_PUBLIC_*` değerleri derleme sırasında pakete gömülür. API adresini değiştirmek yeni derleme ister.
- `production` ortamında API adresi HTTPS olmalı; localhost ve özel ağ adresleri reddedilir (`src/api/environment.ts`).
- Çıktı `dist/` klasörüne yazılır. Klasör `.gitignore`'da.

## Barındırma

`dist/` herhangi bir statik barındırıcıya konabilir. Tek koşul: var olmayan her yol `index.html` döndürmeli (SPA rewrite). Aksi halde `/movie/<id>` gibi bir bağlantıyı yenileyince 404 gelir.

- Render static site: Publish directory `dist`, Rewrite rule `/*` → `/index.html`.
- Cloudflare Pages / Netlify: SPA fallback açık olmalı.

## API tarafı

API ayrı bir alan adında çalışır: `https://api.moviecaveapp.com` (Render'da API servisine custom domain, Cloudflare'da `api` CNAME kaydı, **DNS only**). Web (`app.moviecaveapp.com`) ile aynı siteye (`moviecaveapp.com`) ait olması çerez için gereklidir. Eski `movieapp-fpkg.onrender.com` adresi mobil uygulama için açık kalır.

API ortam değişkenleri:

```
AllowedHosts=movieapp-fpkg.onrender.com;api.moviecaveapp.com
Cors__Enabled=true
Cors__AllowedOrigins__0=https://app.moviecaveapp.com
WebSession__SameSite=Lax
```

- **`AllowedHosts`:** Yeni bir alan adı eklenince buraya da eklenmeli. Eklenmezse API `400 Bad Request - Invalid Hostname` döner.
- **CORS:** Tarayıcı API'ye başka bir alan adından istek attığı için API'nin web adresine izin vermesi gerekir. `Cors:Enabled` açık ve origin HTTPS olmalı; değilse API açılışta hata verir (`CorsOptionsValidator`). Çerezli oturum için API ayrıca `Access-Control-Allow-Credentials: true` döner. Yalnız mobil istemci kullanılıyorsa CORS kapalı kalabilir.
- **`WebSession__SameSite`:** Web çerezinin `SameSite` değeri. Web ve API aynı sitedeyken `Lax` (varsayılan). Farklı sitelerdeyken `None` gerekir; çerez `Secure` ile gider.
- **`WebSession__CookieName`:** İsteğe bağlı, varsayılan `movieapp_rt`.

## Web oturumu (HttpOnly çerez)

Web istemcisi auth isteklerine `X-Client: web` başlığı ve `credentials: 'include'` ekler. İstek izinli bir CORS origin'inden geliyorsa API yenileme anahtarını yanıt gövdesinde değil, `HttpOnly`, `Secure`, `Path=/api/auth` çerezinde (`movieapp_rt`) verir; gövdedeki `refreshToken` boş gelir. `refresh` ve `logout` anahtarı çerezden okur. Erişim anahtarı yalnız sayfa belleğinde tutulur, sayfa açılırken çerezle sessizce yenilenir. Böylece sayfadaki betikler hiçbir anahtarı okuyamaz.

- Başlık yoksa ya da origin izinli değilse API eskisi gibi çalışır (mobil istemci etkilenmez).
- Çerez, API'nin alan adına bağlıdır. API adresi değişirse web oturumları bir kez çıkış yapar.
- Sıra: API değişikliği önce, web sonra yayınlanmalı.

## Google ve Apple ile giriş

- **Google ile giriş** web'de Google Identity Services düğmesiyle çalışır. Derlemede `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` tanımlıysa görünür. Aynı Web OAuth istemcisi API'de `Authentication__Social__Google__ClientIds__*` içinde olmalı ve Google Cloud Console'da **Authorized JavaScript origins** listesine web adresleri eklenmeli.
- **Apple ile giriş** web'de Sign in with Apple JS ile çalışır. Derlemede `EXPO_PUBLIC_APPLE_WEB_CLIENT_ID` (Services ID) tanımlıysa görünür. Apple Developer'da Services ID için alan adı (`app.moviecaveapp.com`) ve Return URL (`https://app.moviecaveapp.com`) tanımlanmalı; Services ID API'de `Authentication__Social__Apple__ClientIds__*` listesine de eklenmeli.
