# Veri Sağlayıcı Fırsat Raporu — Movie Cave

Tarih: 2026-11-26 · Kapsam: `MovieApp.Mobile` + `MovieApp` (backend) · Sağlayıcılar: TMDB, MDBList, Streaming Availability (Movie of the Night), Watchmode, TVmaze, DoesTheDogDie, Trakt, Letterboxd/Netflix/IMDb dışa aktarımları, Wikidata

Bu rapor üç soruya cevap verir:

1. Sağlayıcılar neler sunuyor, biz bunların ne kadarını kullanıyoruz?
2. Hangi yeni özellikler mümkün (ve hangisi hangi veriyle)?
3. Var olan kullanımda nerede "düşük seviyede" kalıyoruz, nasıl iyileşir?

İşaretler: **[0₺]** = mevcut sağlayıcıyla ek maliyetsiz · **[YENİ SAĞLAYICI]** = yeni entegrasyon · **[DOĞRULA]** = karar öncesi küçük bir teknik deneme gerekli.

---

## 0. En yüksek etkili 12 öneri (özet)

| # | Öneri | Neden önemli | Veri | Efor |
|---|---|---|---|---|
| 1 | **Geçmiş izleme tarihi modeli** (tarih seç / "hatırlamıyorum" / çıkış tarihi) | Arkadaşının şikâyeti: kütüphane girince tüm istatistikler "bugün" oluyor | Kendi DB | M |
| 2 | **Dışa aktarım içe alma**: Netflix, Letterboxd, IMDb, TV Time, Trakt dosyası | Yeni kullanıcının ilk 10 dakikası; geçmiş tarihleriyle gelir | TMDB `/find`, search | L |
| 3 | **"Son Şans" listesi + bildirim** (platformdan kalkıyor) | Senin Netflix örneği; watchlist ile birleşince çok güçlü | Streaming Availability `changes?change_type=expiring` | M |
| 4 | **"Platformlarım"**: kullanıcı aboneliklerini seçer, her şey "izleyebileceklerim"e filtrelenir | Keşif → izleme dönüşümü; TMDB verisi zaten elde | TMDB watch providers **[0₺]** | S–M |
| 5 | **Watchlist'teki film platforma geldi / platformdan gitti** bildirimi | Sıfır ek maliyet, günlük snapshot diff | TMDB watch providers **[0₺]** | M |
| 6 | **MDBList batch'te zaten gelen alanları kullan** (ödül, gişe, yaş sınırı, Common Sense, fragman, stüdyo, `score_average`) | Şu an atıyoruz; aynı çağrıda geliyor | MDBList **[0₺]** | S |
| 7 | **Türkçe dublaj / altyazı rozeti** ("Netflix'te Türkçe dublaj var") | TR pazarı için gerçek fark yaratan bilgi | Streaming Availability (audios/subtitles) **[DOĞRULA]** | M |
| 8 | **Tekrar izleme (rewatch) + izleme olayları tablosu** | Doğru saat istatistiği, "en çok tekrar izlediğin" | Kendi DB | M |
| 9 | **Filmografi / koleksiyon / Top-250 tamamlama yüzdesi** | Gamification; achievements ile birleşir | TMDB combined_credits (zaten çekiliyor), MDBList top lists | S–M |
| 10 | **"Sen eleştirmen misin seyirci mi?"** — puanlarının IMDb/RT/Metacritic ile uyumu | Insights'a çok paylaşılabilir bir kart | MDBList ratings (zaten DB'de) **[0₺]** | S |
| 11 | **Kesin yayın saati** ("Bu gece 03:00'te Netflix'te") ve doğru zamanlı push | TMDB sadece tarih veriyor, saat yok | TVmaze (ücretsiz, anahtarsız) | M |
| 12 | **TMDB çağrılarını `append_to_response` ile birleştir** | Detay ekranı başına 5–7 çağrı → 1–2 çağrı | TMDB **[0₺]** | S |

Ayrıca **uyumluluk notu**: mobil kodda (`src/`, `app/`) "JustWatch" atfı geçmiyor. TMDB watch-provider verisi JustWatch kaynaklıdır ve TMDB bu veriyi gösteren uygulamalardan JustWatch'a atıf ister. Watch providers bölümüne küçük bir "Kaynak: JustWatch" satırı eklenmeli (bkz. §6.4).

---

## 1. Mevcut durum — ne kullanıyoruz?

### 1.1 TMDB (backend `MovieApp.Infrastructure/Providers/Tmdb`)

Kullanılan endpointler:

- Detay: `movie/{id}?append_to_response=external_ids,alternative_titles,translations,images[,keywords]`, `tv/{id}?append_to_response=...`, `tv/{id}/season/{n}`, `tv/{id}/season/{n}/episode/{e}?append_to_response=external_ids`
- Ayrı çağrılar: `movie|tv/{id}/credits` + `tv/{id}/aggregate_credits`, `/videos`, `/images`, `/keywords`, `/watch/providers`, `movie/{id}/release_dates`, `person/{id}?append_to_response=combined_credits`, `person/{id}/images`, `collection/{id}`
- Listeler: `search/movie|tv|person`, `discover/movie|tv` (gelişmiş builder: `watch_region`, monetization tipleri, certification…), `trending/all/week`, `movie/now_playing`, `tv/on_the_air`, `watch/providers/movie|tv`
- Senkron: `movie/changes`, `tv/changes` (Hangfire job'ları)

Hiç kullanılmayanlar (öne çıkanlar): `/find/{external_id}`, `tv/{id}/content_ratings`, `tv/{id}/episode_groups`, `movie/{id}/recommendations|similar`, `movie/{id}/reviews`, `movie/{id}/lists`, `movie/upcoming`, `tv/airing_today`, `trending/person`, `person/changes`, `network/{id}`, `company/{id}`, `discover` içinde `with_release_type`, `with_networks`, `with_companies`, `with_runtime.*`, `with_people`, TMDB hesap (account) API'si. TV detaylarında `networks` ve `production_companies` alanları map'lenmiyor (sadece Fake provider'da var).

### 1.2 MDBList (`Providers/MdbList`)

- Çağrılar: `GET tmdb/{movie|show}/{id}` ve `POST tmdb/{movie|show}` (200 id'lik batch).
- **Deserialize edilen alanlar sadece `ratings` ve `keywords`** (`MdbListRatingResponseJson.cs`).
- `ExternalRatingSourceNormalizer` sadece 5 kaynağı tutuyor: imdb, letterboxd, tomatometer, popcornmeter, metacritic. Diğerleri sessizce düşüyor.
- MDBList batch cevabı (Kometa issue #3798'deki gerçek cevaptan) şunları da içeriyor ve biz **atıyoruz**: `age_rating, awards, backdrop, budget, certification, commonsense, commonsense_media, country, description, genres, ids, language, poster, production_companies, released, revenue, runtime, score, score_average, spoken_language, status, streams, tagline, trailer, watch_providers, year`. Tekil GET ayrıca `released_digital` dönüyor (batch dönmüyor).
- MDBList'in kullanmadığımız ürün yüzeyleri: kullanıcı/üst listeler (top lists, external lists), Sync (watched history, ratings, watchlist, dropped shows, collection), Scrobble, `last_activities`.
- Limitler: ücretsiz 1.000 istek/gün; 1€ → 10.000, 2€ → 25.000, 3€ → 100.000, 5€ → 250.000/gün; tüm tierlarda 5 dakikada 1.000 okuma / 300 yazma.

### 1.3 Kendi veri modelimiz — kritik bulgular

- `WatchedMovie.Create(...)` ve `WatchedEpisode.Create(...)` içinde `WatchedAt = utcNow`. `UpdateWatchedAt` de yalnızca `utcNow` alıyor.
- `MovieApp.Contracts` içinde **hiçbir request** `WatchedAt` taşımıyor; tüm watch endpointleri (tekil, sezon `watch-state`, `episodes/bulk`, `mark-through`) sunucu saatini yazıyor.
- `WatchedMovie` (UserId, MovieId) üzerinde unique index var → **rewatch modellenemiyor**.
- Insights V3 (`InsightsActivityBuilder`, `InsightsMilestonesBuilder`, YourYear, TimeInStories) `WatchedAtUtc` üzerinden hesaplıyor → toplu girişte heatmap, "senin yılın", ilk film, 100. bölüm gibi milestone'lar hepsi kayıt gününe yığılıyor.
- İçe aktarma (import) özelliği yok (mobilde de, backend'de de).
- İyi tarafı: altyapı zengin — push pipeline, bildirim tercihleri, release event'leri (`TmdbReleaseType.Digital` dahil), TV upcoming sync (saatlik), keyword affinity, AI öneriler, achievements, compare. Önerilerin çoğu bu altyapının üstüne oturuyor.

---

## 2. Senin iki örneğin — derinlemesine

### 2.1 "İzlemek için son şans" (Leaving Soon)

**Sorun:** TMDB/JustWatch watch-provider verisinde bitiş tarihi yok. TMDB'den bir başlığın platformdan kalkacağını önceden öğrenemeyiz; ancak kalktıktan sonra fark ederiz.

**Seçenek A — Streaming Availability API (Movie of the Night) [YENİ SAĞLAYICI]**
- v4 `GET /changes` endpointi `change_type` olarak `new, removed, updated, expiring, upcoming` destekliyor. `expiring` ve `upcoming` için zaman penceresi bugün ile +31 gün arası. Tarihi bilinmeyen ama "yakında kalkacak" olanlar ayrı bir boolean ile dahil edilebiliyor.
- Her streaming option üzerinde `expiresOn` (biliniyorsa) ve "expiring soon" bilgisi var.
- Ücretsiz plan: sitesinde aylık 1.000 istek, ticari kullanım serbest, tüm endpointler açık. 65+ ülke; **Türkiye listede var**. **[DOĞRULA]** TR'de hangi servislerin (Netflix, Prime, Disney+, Max/BluTV, Apple TV+, MUBI…) `expiring` verisi taşıdığı `/countries/tr` ile ücretsiz anahtarla kontrol edilmeli. Yerli servisler (Exxen, Gain, Tabii, TOD) muhtemelen yok.
- Bütçe: günde 1 job × TR × birkaç servis × sayfa sayısı → ücretsiz planın içinde kalır. Detay ekranında canlı çağrı **yapılmamalı**; her şey job + DB.

**Seçenek B — Watchmode [YENİ SAĞLAYICI, alternatif]** — "leaving dates" ve release dates endpointleri olan rakip API. TR kapsamı ve fiyat **[DOĞRULA]**.

**Seçenek C — Sıfır maliyetli yarı çözüm [0₺]**
- Watchlist + takip edilen + popüler başlıklar için TMDB `watch/providers` sonucunu günlük snapshot'la sakla (`WatchProviderAvailabilitySnapshot`: content, region, providerId, monetization, firstSeenAt, lastSeenAt).
- Diff ile "**Platformdan kalktı**" ve "**Platforma geldi**" tespit edilir. Önceden haber veremez ama Seçenek A'nın kapsamadığı servisler için yedek olur.
- Yan ürün: "Bu film 2025'te Netflix'teydi" geçmişi.

**Önerilen tasarım**
- Backend: `StreamingAvailabilityWindow` (contentId, region, serviceId, monetization, availableSince, expiresOn?, expiresSoon, audios[], subtitles[], quality, deepLink, source, syncedAt). Hangfire `StreamingExpiringSyncJob` günde 1 kez.
- Yüzeyler:
  - Home rail: "**Son Şans**" (7 gün içinde kalkanlar, tarihe göre sıralı, kartta "2 Kas'a kadar" rozeti).
  - Watchlist: "**Senin listenden kalkacaklar**" filtresi + üstte kırmızı bant.
  - Push: "Watchlist'indeki *Inception* 2 Kasım'da Netflix'ten kalkıyor" (3 gün önce + son gün). Mevcut `UserReleaseNotification` / push pipeline'ına yeni tip; bildirim tercihlerine yeni anahtar.
  - Detay ekranı: watch providers satırında "Son gün: 2 Kasım".
  - Aynı endpointle bedava gelenler: "**Bu hafta platformlara gelenler**" (`new`) ve "**Yakında geliyor**" (`upcoming`).
- Kenar durumları: tarih bilinmiyorsa "Yakında kalkıyor" yaz, tarih uydurma. Kullanıcının bölgesi TR değilse bölgesine göre sorgula (mobilde `regions` feature zaten var).

### 2.2 "Yeni üye oldum, eskiden izlediklerim bugün görünüyor"

Bu bir veri modeli sorunu; UI ile tek başına çözülmez. Katmanlı öneri:

**(1) Domain: tarih + kesinlik + kaynak**
- `WatchedMovie` / `WatchedEpisode`'a ekle:
  - `WatchedAt` (nullable veya sentinel) + `WatchedAtPrecision` = `Exact | Day | Month | Year | Unknown`
  - `Source` = `Manual | Bulk | Import:Netflix | Import:Letterboxd | Import:Imdb | Import:Trakt | Import:TvTime | Import:Mdblist`
  - `CreatedAt` zaten var → "uygulamaya kaydedildiği an" olarak kalır.
- Migration: mevcut kayıtlar için `Precision = Exact` (veya aşağıdaki sezgisel düzeltme).

**(2) Insights kuralları**
- Zamana bağlı her şey (heatmap, "senin yılın", streak, ay ay grafik, saat dağılımı, milestone tarihleri): yalnızca `Precision ∈ {Exact, Day}`; Month/Year kendi kovasına düşer.
- Zamandan bağımsız her şey (toplam süre, türler, DNA, eras, ülkeler, yönetmenler, keyword affinity, compare): tüm kayıtlar.
- Kartta dürüst bir dipnot: "142 başlığın izleme tarihi bilinmiyor — zaman grafiklerine dahil edilmedi. [Tarih ekle]".
- Mevcut yanlış veri için sezgisel düzeltme: kullanıcının ilk 7 gününde, kısa sürede (ör. 1 saatte 20+) işaretlenen kayıtları "muhtemelen geçmiş izleme" say ve kullanıcıya tek ekranda sor: "Bu 87 başlığı eski izlemeler olarak işaretleyelim mi?".

**(3) UX — işaretlerken**
- "İzledim" uzun basma / ikinci adım: **Şimdi · Bugün · Dün · Tarih seç · Çıkış tarihinde · Hatırlamıyorum**.
- Onboarding'de "**Geçmişimi ekliyorum**" modu: açıkken her işaret `Unknown` (veya kullanıcı yıl seçerse `Year`). Kapalıyken `Exact`.
- Dizi sezonu toplu işaretleme (`watch-state`, `episodes/bulk`, `mark-through`) için seçenek: "Hatırlamıyorum" / "Bölümlerin yayın tarihine göre" (Episode.AirDate zaten DB'de) / "Bugün".
- İstatistik ekranındaki "tarih bilinmiyor" sayısına tıklanınca hızlı tarih atama listesi (yıl çipi seçerek 10 saniyede 50 başlık).

**(4) İçe aktarma — asıl çözüm** (bkz. §3)

**(5) Rewatch**
- Unique index'i kaldırmadan çözüm: `WatchedMovie` "durum" olarak kalsın; yeni `WatchEvent` (userId, contentRef, watchedAt, precision, source) tablosu her izlemeyi tutsun. Insights saat hesabı event'lerden, "izledim mi" durumu `WatchedMovie`'den. Letterboxd diary'deki "Rewatch" kolonu buraya düşer.

---

## 3. İçe aktarma (Import) — kaynak kaynak

Ortak boru hattı: dosya yükle → backend parse → eşleştir → önizleme ekranı ("812 eşleşti, 23 emin değiliz, 9 bulunamadı") → onayla → `Source=Import:*` ile yaz → istatistikler tarihli gelir. Hepsi idempotent olmalı (aynı dosyayı iki kez yüklemek çift kayıt üretmemeli) ve geri alınabilmeli ("Bu içe aktarmayı geri al").

| Kaynak | Nasıl alınır | Ne gelir | Eşleştirme | Not |
|---|---|---|---|---|
| **Netflix** | netflix.com/viewingactivity → "Tümünü indir" → `ViewingActivity.csv` | Başlık + tarih; bölümler `Dizi: Sezon 1: Bölüm adı` | TMDB search (dil + yıl yok → bulanık); diziler için `tv/{id}/season/{n}` ile bölüm adı eşleştirme | Tarih formatı hesap diline göre değişir (ör. `M/D/YY`) — locale algılama gerek. Türkiye'de en yaygın kaynak; en değerli import. |
| **Letterboxd** | Ayarlar → Export → zip | `diary.csv` (izleme tarihi, puan, rewatch, etiket), `ratings.csv`, `watchlist.csv`, `reviews.csv`, listeler | Başlık + yıl → TMDB search (Letterboxd TMDB tabanlı olduğu için isabet yüksek) | `watched.csv` değil `diary.csv` tarih taşır. Puanlar 0.5–5 → bizim skala. |
| **IMDb** | Your Ratings / Watchlist → Export CSV | `Const` (tt id), `Your Rating`, `Date Rated`, başlık, yıl | **TMDB `/find/{imdb_id}?external_source=imdb_id` → kesin eşleşme** | `Date Rated` izleme tarihine yaklaşık olarak kullanılabilir (`Precision=Day`, kaynak IMDb). |
| **Trakt** | Kullanıcı kendi verisini JSON/CSV export eder | history (watched_at), ratings, watchlist | ids.tmdb doğrudan | Temmuz 2026'dan beri yeni Trakt API uygulaması için VIP gerekiyor; OAuth entegrasyonu yerine **dosya importu** daha sağlam. |
| **TV Time** | GDPR veri talebi (zip) | İzlenen bölümler + tarih | TVDB id → TMDB `/find?external_source=tvdb_id` | Dizi izleyicilerinde çok yaygın; TV Time kullanıcıları alternatif arıyor. |
| **MDBList** | Kullanıcının MDBList API anahtarı veya bizim key + kullanıcı | Sync/watched (Trakt ile senkron), ratings, watchlist | tmdb/imdb id | Trakt'a köprü olarak da çalışır. Power-user için iki yönlü senkron opsiyonu. |
| **TMDB hesabı** | TMDB auth (request token onayı) | Puanlar, watchlist, favoriler | Doğrudan TMDB id | Tarih yok → `Unknown`. |
| **Serbest CSV** | Şablon CSV | title, year, tmdb/imdb id, date, rating | id varsa kesin, yoksa search | Diğer her şey için kaçış kapısı. |

Mobil: Expo'nun belge seçicisi (`expo-document-picker`) ile dosya seçimi — **[DOĞRULA]** v57 dokümanından API'yi kontrol et (AGENTS.md kuralı). Büyük dosyalar backend'de Hangfire job'ı olarak işlenmeli; mobil ilerlemeyi poll eder, bitince push gelir: "Netflix geçmişin içe aktarıldı: 412 film, 1.938 bölüm".

---

## 4. MDBList — "zaten ödediğimiz ama attığımız" veri [0₺]

Batch çağrısını zaten yapıyoruz. `MdbListTitleResponseJson`'a alan eklemek ve `ExternalRatingSnapshot` benzeri bir `MdbListEnrichmentSnapshot`'a yazmak yeterli.

| Alan | Özellik fikri |
|---|---|
| `awards` | "Oscar ödüllü" / "Altın Palmiye" rozeti; keşifte "Ödüllüler" filtresi; Insights: "İzlediğin filmlerin %18'i Oscar adayı" |
| `budget`, `revenue` | "Gişe canavarları" rail; detayda bütçe/gişe; Insights: "İzlediğin filmler toplam 48 milyar $ hasılat yaptı"; "Bütçesinin 10 katını kazanan sürprizler" |
| `certification`, `age_rating` | TV için de yaş sınırı (TMDB'de TV `content_ratings`'i çekmiyoruz); aile modu |
| `commonsense`, `commonsense_media` | "Çocukla izlenebilir mi?" — Common Sense yaş önerisi; ebeveyn filtresi |
| `trailer` | TMDB videosu yoksa yedek fragman |
| `score`, `score_average` | Kendi "**Cave Skoru**" (çok kaynaklı birleşik puan) ile sıralama; "Eleştirmen + seyirci uzlaşısı" |
| `production_companies` | Stüdyo sayfaları (A24, Neon, Ghibli…), "A24 hayranısın" taste kartı |
| `released_digital` (yalnızca tekil GET) | "Takip ettiğin film dijitale çıktı" — TMDB `release_dates` type 4'ü tamamlar/doğrular |
| `streams`, `watch_providers` | **[DOĞRULA]** Bölge kapsamını kontrol et; TMDB providers ile çapraz doğrulama |
| `ratings` içinde atılan kaynaklar | **[DOĞRULA]** MDBList ratings dizisinde trakt, tmdb, rogerebert, myanimelist gibi kaynaklar da bulunabilir; normalizer şu an bunları atıyor. Anime için MAL puanı değerli. |

MDBList'in diğer yüzeyleri:
- **Top lists / external lists**: Editör emeği olmadan küratörlü raylar ("IMDb Top 250", "Tüm zamanların en iyi korku filmleri", "Criterion Collection"). Kullanıcıya "Top 250'nin 63'ünü izledin" ilerlemesi.
- **Sync**: Trakt/MDBList kullanıcıları için iki yönlü senkron.
- **Dropped shows** kavramı: bizde "bıraktım" durumu yok → bkz. §7.2.
- Maliyet: kullanım arttıkça 1–3€/ay tier'ları çok ucuz; `X-RateLimit-Remaining` header'ı zaten okunuyor → job'lar buna göre throttle etmeli.

---

## 5. TMDB — kullanmadığımız güçlü parçalar

### 5.1 Yeni özellik açan endpointler

| Endpoint / parametre | Özellik |
|---|---|
| `/find/{external_id}` (imdb_id, tvdb_id) | Import eşleştirmesinin kalbi (IMDb, TV Time, Trakt) |
| `discover/movie?region=TR&with_release_type=4&release_date.gte/lte` | "**Bu hafta dijitale çıkanlar (Türkiye)**" |
| `discover/movie?region=TR&with_release_type=3\|2&primary_release_date.gte=bugün` | "**Türkiye'de vizyona girecekler**" takvimi |
| `with_watch_providers` + `with_watch_monetization_types=free\|ads` | "**Ücretsiz izle**" rail (YouTube, Pluto, Tubi vb. bölgede ne varsa) |
| `with_runtime.lte=95` | "**95 dakikada biter**" / "Elimde 1,5 saat var" — pick-something'e süre parametresi |
| `with_networks`, `with_companies` | "Netflix Originals", "HBO dizileri", "Pixar" sayfaları |
| `with_people` / `with_cast` (çoklu) | "X ve Y'nin birlikte oynadığı filmler" |
| `with_origin_country=TR`, `with_original_language=tr` | "Yerli yapımlar", Türk dizileri rafı (kısmen world-cinema'da olabilir) |
| `tv/{id}` → `networks`, `production_companies`, `in_production`, `last_episode_to_air`, `status` | Kanal/platform rozeti; "**Dizi iptal edildi / final sezonu**" bildirimi (status değişimi `tv/changes` ile zaten yakalanıyor) |
| `tv/{id}/content_ratings` | TV yaş sınırı (TR/US) |
| `tv/{id}/episode_groups` | "**Doğru izleme sırası**" (ör. Netflix sıralaması, yapım sırası, anime arc'ları) |
| `tv/{id}/season/{n}/watch/providers` | Sezon bazlı platform (bazı sezonlar başka platformda) |
| `movie/{id}/recommendations`, `similar` | Kendi `SimilarityEngine`'e cold-start aday havuzu; yeni film için sinyal yokken |
| `movie/{id}/reviews` | Yerel yorum yokken "TMDB kullanıcı yorumları" (atıfla) |
| `movie/{id}/lists` | "Bu film hangi listelerde" — sosyal keşif |
| `trending/person/week` | "Haftanın yüzleri" |
| `person/changes` + `person/{id}` (`birthday`, `deathday`) | "Sevdiğin oyuncu bugün 60 yaşında", "Anma" kartı — sadece kullanıcının izlediği kişiler için |
| `tv/airing_today` | "Bugün yeni bölüm" (takip edilenlerle kesişim) |
| `movie/upcoming` | Upcoming ekranını zenginleştirme |
| Account API (v3/v4) | TMDB'deki puan/watchlist importu |

### 5.2 Var olanı daha iyi kullanmak

- **`append_to_response` birleştirme**: Film detayında şu an ayrı ayrı `credits`, `videos`, `images`, `keywords`, `watch/providers`, `release_dates` çağrılıyor. TMDB tek istekte 20'ye kadar append destekler → `movie/{id}?append_to_response=external_ids,alternative_titles,translations,images,keywords,credits,videos,watch/providers,release_dates`. Gecikme ve rate-limit baskısı ciddi düşer. Cache anahtarı tek kayda iner. TV için `aggregate_credits,content_ratings,videos,images,keywords,watch/providers`.
- **`combined_credits` zaten çekiliyor** → "Nolan'ın 12 filminden 9'unu izledin" ilerlemesi neredeyse bedava (yalnızca kullanıcının watched setiyle kesişim).
- **Collection zaten var** → "Koleksiyonu tamamla: Yüzüklerin Efendisi 2/3" + achievement.
- **`next_episode_to_air` zaten kullanılıyor** → "Binge hesaplayıcı": kalan bölüm × runtime = "Bitirmene 14 saat 20 dk var", "Bu tempoda 9 Aralık'ta bitirirsin".
- **Release events zaten var** → Digital (type 4) olayını watchlist'e de bağla: "Watchlist'indeki film dijitale çıktı" (yalnızca takip edilenler için değil).
- **TV `status` değişimi** (Ended/Canceled) zaten `tv/changes` ile gelebiliyor → kullanıcıya bildirim.

---

## 6. Diğer sağlayıcılar

### 6.1 TVmaze [YENİ SAĞLAYICI, ücretsiz, anahtarsız]
- `/schedule?country=TR&date=...` (yayın) ve `/schedule/web?date=...` (Netflix gibi global web kanalları için `country` parametresi verilmez, aksi halde boş döner).
- Bölüm başına **saat + timezone** var. TMDB'de sadece tarih var.
- Kullanım: "Bu gece 03:00'te yayında", push'u gece yarısı değil yayın saatinde atmak, "Bu hafta takip ettiklerinin takvimi".
- Eşleştirme: TVmaze show'ları `externals.thetvdb` / `imdb` taşır → bizde `TvdbId`/`ImdbId` alanları zaten var.

### 6.2 DoesTheDogDie [YENİ SAĞLAYICI, ücretsiz anahtar]
- `/api/v3/items?imdb=...` veya `?tmdb=...` ile içerik uyarıları (hayvan ölümü, jump scare, şiddet, intihar vb.).
- Bildirilen ücretsiz limit: dakikada 30, ayda 5.000 istek → yalnızca talep üzerine + uzun cache.
- Özellik: detayda "Hassas içerik" açılır bölümü (spoiler'sız, kullanıcı açınca görünür), kullanıcı tercihlerinde "şunları içerenleri uyar".

### 6.3 Wikidata [YENİ SAĞLAYICI, ücretsiz SPARQL]
- "Kitaptan uyarlama" (based on), çekim yerleri, ödül detayları, seri sırası.
- Özellik: "Kitaptan uyarlananlar" rafı, "İstanbul'da çekilen filmler", Insights "İzlediğin filmlerin 23'ü kitap uyarlaması".
- Haftalık batch, TMDB/IMDb id ile eşleşme (`P4947` TMDB movie id, `P345` IMDb id).

### 6.4 JustWatch
- Halka açık API yok (yalnızca partner). TMDB watch-provider verisi zaten JustWatch'tan geliyor ve TMDB, bu veriyi gösteren uygulamalardan JustWatch'a atıf yapılmasını şart koşuyor. **Mobilde atıf yok** → küçük ama gerekli düzeltme.

### 6.5 Trakt
- Ocak 2025'ten beri ücretsiz hesap limitleri sıkı. Temmuz–Ağustos 2026'dan beri yeni API uygulaması açmak için VIP gerekiyor. Ücretsiz hesap aynı anda tek bağlı uygulamayla sınırlı.
- Sonuç: Trakt'a doğrudan entegrasyon riskli; **dosya importu + MDBList köprüsü** daha sağlam. "Trakt'tan kaçan kullanıcıları kazanma" pazarlama fırsatı da var.

### 6.6 Kısaca diğerleri
- **OMDb**: ödül/gişe/DVD tarihi — MDBList büyük ölçüde kapsıyor, gerek yok.
- **Fanart.tv**: clearlogo/karakter art — TMDB `images.logos` zaten çekiliyor; yalnızca logo boşluklarında yedek.
- **AniList (GraphQL, ücretsiz)**: anime izleyicileri için sezon/arc, MAL puanı.
- **Türkiye sinema seansları**: kamuya açık API bulunamadı; şimdilik uygulanabilir değil.

---

## 7. Ürün fikirleri havuzu (veriyi birleştirerek)

### 7.1 Keşif ve "bu akşam ne izlesem"
1. **Platformlarım** (Ayarlar): Netflix, Prime, Disney+, Max/BluTV, Apple TV+, MUBI, Exxen, Gain, Tabii, TOD… Seçilince tüm raylarda "Sadece izleyebileceklerim" anahtarı; kartlarda platform logosu.
2. **Abonelik optimizasyonu**: "Watchlist'inin %42'si Netflix'te, %6'sı Disney+'ta — Disney+'ı bu ay dondursan 3 film kaybedersin." (TMDB providers, 0₺)
3. **Süre bütçesi**: pick-something'e "elimde 90 dk / 2 saat / bir sezon" seçeneği (`with_runtime`).
4. **Ruh hali + platform + süre** üçlüsü tek ekranda; AI öneriye bu kısıtları geçir.
5. **Ücretsiz izle** rafı (free/ads monetization).
6. **Bu hafta dijitale çıkanlar (TR)**, **Türkiye'de vizyona girecekler**.
7. **Türkçe dublaj var / Türkçe altyazı var** rozeti ve filtresi (Streaming Availability audios/subtitles) — ebeveynler ve geniş kitle için çok değerli.
8. **4K/HDR'da izlenebilir** filtresi (aynı kaynak, quality alanı).
9. **Kitaptan uyarlananlar**, **İstanbul'da geçenler** (Wikidata).
10. **Stüdyo/kanal sayfaları** (A24, Ghibli, HBO, Netflix Originals).
11. **"X ve Y birlikte"** oyuncu kesişim araması.
12. **Doğru izleme sırası** (episode_groups) — karmaşık seriler, anime.

### 7.2 Takip, hatırlatma, bildirim
13. **Son Şans** (platformdan kalkıyor) — §2.1.
14. **Watchlist'indeki film platforma geldi** / **platformdan gitti** — §2.1 Seçenek C.
15. **Watchlist'indeki film dijitale çıktı** (type 4 + MDBList `released_digital`).
16. **Yeni sezon onaylandı / dizi iptal edildi / final sezonu** (TV status + season ekleri).
17. **Bu gece saat 03:00'te yeni bölüm** — TVmaze saatiyle zamanlı push.
18. **Bıraktığın diziler**: 60 gündür ilerleme yok → "Devam mı, bıraktım mı?" (yeni `Dropped` durumu; MDBList'teki dropped kavramıyla uyumlu). Kütüphanede "watching" kategorisini temiz tutar.
19. **Binge hesaplayıcı**: kalan süre + tahmini bitiş tarihi.
20. **Fiyat düştü** (kiralık/satın al) — Streaming Availability fiyat alanı; düşük öncelik.

### 7.3 İstatistik / Insights
21. **Tarih kesinliği farkında istatistik** — §2.2.
22. **Eleştirmen mi seyirci mi?**: puanlarının IMDb / Tomatometer / Popcornmeter / Metacritic ile korelasyonu. "Senin zevkin %71 seyirciyle, %38 eleştirmenle uyumlu."
23. **Aykırı görüşlerin**: IMDb'den en çok saptığın 5 puan ("Herkes sevdi, sen 3 verdin").
24. **Ana akım mı niş mi?** skoru (vote_count / popularity dağılımı).
25. **Ödül oranı**, **toplam gişe**, **ortalama bütçe** (MDBList).
26. **Dünya haritası**: köken ülkeler (PrimaryOriginCountryCode zaten var) + diller.
27. **Yönetmen / oyuncu tamamlama** yüzdeleri; "En sadık olduğun yönetmen".
28. **Top-250 / küratörlü liste ilerlemesi** (MDBList top lists).
29. **Rewatch istatistikleri** ("Interstellar'ı 4 kez izledin").
30. **Yıl sonu "Wrapped" paylaşım kartları** (YourYear builder var → paylaşılabilir görsel ve story formatı).
31. **"Hayatından X gün"** sayacı, tarihli importla anlamlı hale gelir.

### 7.4 Sosyal
32. **Birlikte izle eşleşmesi (Blend)**: iki kullanıcının watchlist kesişimi + ortak platformlar + compare affinity → "İkinizin de listesinde ve ikinizin de Netflix'inde: 4 film".
33. **Grup oylaması**: 3–4 kişilik "bu akşam ne izliyoruz" oylaması (mesajlaşma altyapısı var).
34. **Arkadaşların bu filmi nasıl buldu** — detayda takip ettiklerin puan ortalaması (sosyal veri zaten var).
35. **Yıl dönümleri**: "Bugün Matrix 27 yaşında" (release date), "Sevdiğin oyuncunun doğum günü".

### 7.5 Güven ve aile
36. **Hassas içerik uyarıları** (DoesTheDogDie).
37. **Aile modu**: yaş sınırı + Common Sense yaşı ile filtre (MDBList, 0₺).

---

## 8. Teknik / düşük seviye iyileştirmeler

1. **TMDB `append_to_response` konsolidasyonu** (§5.2) — en hızlı kazanım.
2. **MDBList DTO'sunu genişlet** + `MdbListEnrichmentSnapshot` tablosu; `ExternalRatingSourceNormalizer`'a ek kaynaklar (önce gerçek cevabı logla, sonra karar ver).
3. **Watch provider snapshot tablosu** — hem "geldi/gitti" bildirimi hem tarihçe; şu an sonuçlar yalnızca cache'leniyor gibi görünüyor.
4. **İzleme modeli**: `WatchedAtPrecision`, `Source`, `WatchEvent` — §2.2. Contracts'a opsiyonel `watchedAt` + `precision` alanları; geriye uyumlu (gönderilmezse bugünkü davranış).
5. **Import pipeline**: Hangfire job + önizleme + idempotency anahtarı (dosya hash + satır) + geri alma.
6. **Rate-limit farkındalığı**: MDBList `X-RateLimit-Remaining/Reset` telemetrisi okunuyor ama job'ların buna göre yavaşladığını doğrula; Streaming Availability ve DTDD için aylık bütçe sayacı.
7. **Sağlayıcı soyutlaması**: `IStreamingAvailabilityProvider` (TMDB-snapshot, MovieOfTheNight, Watchmode implementasyonları) — tedarikçi değiştirmek kolay olsun; mevcut `Fake*` provider deseni ile aynı.
8. **JustWatch atfı** (§6.4).
9. **Bölge tutarlılığı**: watch providers, discover, release dates ve yeni availability verisinin hepsi kullanıcının `regions` tercihinden beslenmeli (mobilde `DEFAULT_WATCH_PROVIDER_REGION` sabiti var; tek kaynaktan gelsin).

---

## 9. Önerilen yol haritası

**Faz 1 — 0₺, hızlı (1–2 sprint)**
- MDBList alanlarını kullan (ödül, gişe, yaş, Common Sense, stüdyo, fragman yedeği).
- `append_to_response` konsolidasyonu.
- JustWatch atfı.
- "Eleştirmen mi seyirci mi" + filmografi/koleksiyon tamamlama kartları.
- Platformlarım + "izleyebileceklerim" filtresi.

**Faz 2 — Veri modeli + import (2–3 sprint)**
- `WatchedAtPrecision` / `Source` / `WatchEvent` + Insights kuralları + "tarih bilinmiyor" UX.
- Import: IMDb (kesin id) → Letterboxd → Netflix → TV Time → serbest CSV.
- Watch provider snapshot + "platforma geldi/gitti" bildirimi.

**Faz 3 — Yeni sağlayıcılar (pilot)**
- Streaming Availability pilotu: TR kapsamını doğrula → Son Şans + dublaj/altyazı rozetleri.
- TVmaze: saatli yayın takvimi ve zamanlı push.
- DoesTheDogDie: hassas içerik.
- Wikidata: kitap uyarlamaları / çekim yerleri.

---

## 10. Açık sorular (karar senin)

1. Streaming Availability'nin ücretsiz planı yetmezse ücretli plana para verir miyiz, yoksa Son Şans'ı yalnızca 0₺ "geldi/gitti" diff'iyle mi sınırlı tutarız?
2. Import'ta eşleşmeyen satırlar: kullanıcıya tek tek mi soralım, yoksa "atla" mı?
3. Mevcut kullanıcıların yanlış tarihli kayıtları için sezgisel düzeltme ekranı gösterilsin mi (tek seferlik)?
4. Rewatch: kullanıcıya görünür bir "tekrar izledim" butonu mu, yoksa yalnızca import ile mi gelsin?
5. Yerli platformlar (Exxen, Gain, Tabii, TOD) için TMDB provider kapsamı yeterli mi? — TMDB `watch/providers/movie?watch_region=TR` çıktısıyla kontrol edilmeli.

---

## Kaynaklar

- [MDBList API (tier limitleri)](https://docs.mdblist.com/docs/api) · [MDBList Apiary](https://mdblist.docs.apiary.io/) · [Kometa #3798 — MDBList batch cevap alanları](https://github.com/Kometa-Team/Kometa/issues/3798) · [mdblist-cli](https://github.com/luckylittle/mdblist-cli) · [CrossWatch MDBList](https://wiki.crosswatch.app/crosswatch/settings/synchronization/trackers/mdblist)
- [Streaming Availability — Changes](https://docs.movieofthenight.com/resource/changes) · [Shows guide](https://docs.movieofthenight.com/guide/shows) · [Countries & Services](https://docs.movieofthenight.com/guide/countries-and-services) · [Pricing](https://www.movieofthenight.com/about/api/pricing) · [OpenAPI](https://github.com/movieofthenight/streaming-availability-api/blob/main/openapi.yaml) · [Watchmode](https://api.watchmode.com/)
- [TVmaze API](https://www.tvmaze.com/api) · [Airbyte TVmaze web schedule PR](https://github.com/airbytehq/airbyte/pull/88260)
- [DoesTheDogDie API v3](https://www.doesthedogdie.com/api/3.0) · [DTDD API terms](https://www.doesthedogdie.com/api/terms)
- [Trakt 2025 limitleri](https://alternativeto.net/news/2025/2/trakt-tv-has-set-stricter-limits-for-free-users-and-raised-vip-subscription-prices-by-100-/) · [Trakt API VIP zorunluluğu](https://github.com/euzu/tuliprox/issues/853) · [Trakt tek bağlı uygulama](https://troypoint.com/trakt-limits-users-to-one-connection/)
- [Netflix → Letterboxd dönüştürücü](https://github.com/ufukkaraca/import-to-letterboxd/) · [Trakt importer duyurusu](https://forums.trakt.tv/t/import-from-imdb-letterboxd-tv-time-csv-or-json-files/32483)
