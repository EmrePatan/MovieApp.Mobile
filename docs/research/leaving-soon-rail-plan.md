# "İzlemek için son şans" rayı: uygulama planı

Tarih: 2026-11-26. Kod yazıldı (iki depoda `feature/leaving-soon` dalı), henüz commit yok ve yayınlanmadı.

## 1. Ne yapacağız

Ana sayfada, kullanıcının seçili bölgesinde abonelikten yakında kalkacak film ve dizileri gösteren bir ray ve bu rayın "Tümünü gör" listesi.

## 2. Anlaşılan kurallar

| Konu | Kural |
|---|---|
| Bölgeler | Hepsi açık. Bölge sayısı sınırı yok. |
| Çekim zamanı | Yalnız o bölgeden istek gelince. Gece çalışan job yok. |
| Çekim sınırı | Çekim başına en fazla 20 istek. |
| Yenileme | Bir çekimden sonra 3 gün servise gidilmez. |
| Aylık kota | 110 istek yalnız Türkiye'ye ayrılır. Diğer bölgeler toplam en fazla 790 harcar (toplam 900, 100 yedek). |
| İçerik | Yalnız abonelik. Ek paket ve ücretsiz içerik istenmez. |
| Gösterim | Tarihi geçen kayıt gösterilmez. Tarihi geçmemiş içerik 5'ten azsa ray gösterilmez. |
| Ülke ayrımı | Önceden eleme yok. Hangi ülkeden istek gelirse gelsin çekim denenir. Servis veri vermezse ray görünmez ve 3 gün tekrar denenmez. |

"İstek" bu belgede **sunucumuzdan servise** giden istektir; her sayfa 1 istektir. Telefonun ana sayfa yüklenirken sunucumuza attığı istek kotadan harcamaz. O istek yalnız veri hiç yoksa ya da 3 günden eskiyse arka planda çekim başlatabilir.

Servise giden her istek sayılır: ülke listesi isteği ve hata alan istekler de.

## 3. Akış

1. Telefon bizim sunucuya bölgeyle istek atar. Servisi telefondan hiç çağırmayız, anahtar sunucuda kalır.
2. Sunucu veritabanındaki kayıtlardan tarihi geçmemiş olanları hemen döner.
3. Bölge hiç çekilmediyse ya da son çekim 3 günden eskiyse, sınırlar da izin veriyorsa, arka planda bir çekim işi başlatır. Kullanıcı beklemez.
4. İlk çekimde veri henüz yoktur: ray görünmez, sonraki ana sayfa yenilemesinde gelir.
5. Aynı bölge için aynı anda yalnız bir çekim çalışır (mevcut kilit servisi: `ISearchRefreshLockService`).

Arka plan işi için hazır bir örnek var: dış puanların istek gelince yenilenmesi (`IExternalRatingsRefreshJobEnqueuer`, Hangfire ve Hangfire kapalıyken çalışan karşılığı).

## 4. Backend (`MovieApp`)

### 4.1 Tablolar (bir migration)

| Tablo | İçerik |
|---|---|
| `StreamingLeavingItems` | bölge, servis, film/dizi, TMDB id, bizim içerik id'si, kalkış zamanı (UTC), izleme bağlantısı, çekim zamanı |
| `StreamingLeavingRegions` | bölge, son deneme, son başarılı çekim, harcanan istek, liste tam mı yarım mı |
| `StreamingApiUsage` | kota dönemi, bölge, harcanan istek sayısı |

Aylık sınır `StreamingApiUsage` tablosundan hesaplanır. Sayaç her istekten **önce** artırılır. Farklı bölgeler aynı anda çekilse de 900 aşılmamalı, bu yüzden artırma veritabanında tek adımda yapılır.

### 4.2 Servis bağlantısı

- `IStreamingAvailabilityProvider` arayüzü, gerçek istemci ve testler için `FakeStreamingAvailabilityProvider` (projedeki mevcut kalıp).
- Ayarlar: açık/kapalı anahtarı, API anahtarı, 20 / 900 / 110 / 3 gün / en az 5 içerik değerleri. Hepsi koddan değil ayardan okunur.
- Anahtar yoksa ya da özellik kapalıysa uç boş liste döner.
- Yalnız abonelik içeriği istemek için ülkenin servis listesi gerekir. Bu liste çekimin parçası olarak alınır (kotadan sayılır) ve uzun süre saklanır (öneri: 30 gün). Bu bir ön eleme değildir.

### 4.3 Çekim işi

1. Sınırları kontrol et.
2. Servisten sayfa sayfa al (en fazla 20). Liste tarih sırasıyla geldiği için sınırda kesilirse elde en yakın tarihliler olur.
3. TMDB id'sini bizim film/dizi kayıtlarımızla eşleştir. Bizde olmayanları mevcut TMDB ekleme servisleriyle ekle (`GetMovieByTmdbIdService`, `GetTvShowByTmdbIdService` içindeki yol). Poster, puan, tür, dil ve çevrilmiş ad böylece gelir. TMDB istekleri bu servisin kotasından harcamaz. Eşleşmeyen kayıt atlanır ve loglanır.
4. Bölgenin eski kayıtlarını yenileriyle **tek işlemde** değiştir.

Hata durumunda:
- Hiç sayfa alınamadıysa eski kayıtlar kalır.
- Bazı sayfalar alınıp sonra hata olursa eski kayıtlar yine kalır. Hiç eski kayıt yoksa alınan kısım yazılır.
- Hatadan sonra 6 saat dolmadan yeniden denenmez (öneri). Bu olmazsa her ana sayfa isteği kota harcayabilir.

20 sınırında kesilen liste hata sayılmaz, yazılır.

### 4.4 Uç

`GET /api/discovery/leaving-soon?watchRegion=TR&page=1&pageSize=20`

- Filtreler: tür (film/dizi/hepsi), kategori, yıl, en düşük puan, oy sayısı, süre, dil, ülke, "Yalnız platformlarımda".
- Sıralama: varsayılan **en yakın kalkış**. Diğerleri mevcut sıralama seçenekleri.
- Her kayıtta: mevcut kart alanları, kalkış zamanı, platform listesi.
- Filtreleme ve sıralama yalnız veritabanında yapılır, servise istek gitmez.
- Veritabanı sorgusu önbelleğe alınmaz (ilk sürüm). Gerekirse sonra eklenir. Daha önce "tablo ve cache" demiştik, kayıt sayısı küçük olduğu için cache'i erteliyorum.

Ana sayfa uçları (`/api/home`) değişmez. Eski mobil sürümler etkilenmez.

### 4.5 Platform eşleştirme

Servis `netflix`, `prime` gibi adlar veriyor. "Platformlarım" ise TMDB numaraları tutuyor. Bir eşleştirme tablosu gerekir. Aynı platformun numarası bölgeye göre değişebilir (Prime gibi), bu yüzden numaralar kod yazılırken TMDB'nin bölge listesinden doğrulanacak. Eşleşmeyen servis rayda yine görünür, yalnız "Yalnız platformlarımda" filtresine girmez.

## 5. Mobil (`MovieApp.Mobile`)

Kod yazmadan önce Expo SDK 57 dokümanı okunacak.

### 5.1 Ana sayfa rayı
- Yeni ray ayrı bir sorguyla gelir ve ana sayfa listesine eklenir (`appendMissingHomeCatalogRails` içindeki yönteme benzer).
- Yer (öneri): "Yakında" rayından sonra. "Yakında" yoksa kişisel önerilerden sonra.
- Kartta platform rozeti ve son gün (ör. "27 Kasım"). Ana liste sabit satır yüksekliği kullandığı için (`getHomeSectionRowLayout`) yeni rayın yüksekliği de oraya eklenecek.
- 5'ten az içerik varsa ya da hata olursa ray hiç görünmez. 5 sınırı kullanıcının filtrelerinden önceki bölge listesine uygulanır; "Tümünü gör" içinde filtre sonucu 5'ten az olabilir.
- Bölge değişince sorgu yeni bölgeyle yenilenir.
- Aşağı çekip yenileme bu sorguyu da yeniler.
- Telefondaki önbellekte kalan tarihi geçmiş kayıtlar ekranda da elenir.

### 5.2 "Tümünü gör"
- Yeni sayfa `leaving-soon`, mevcut liste sayfaları ve ortak filtre ekranı kullanılır.
- "Yalnız platformlarımda" açık (`supportsMyPlatforms`).
- Anahtar kelime ve dizi durumu filtreleri ilk sürümde gösterilmez.
- Sıralamaya "En yakın kalkış" eklenir.

### 5.3 Metinler
7 dil.

## 6. Testler

Backend:
- 20 sınırı, 900 sınırı, Türkiye'nin 110 payı.
- 3 gün dolmadan ikinci çekim yok.
- Aynı anda gelen istekler tek çekim başlatıyor.
- Hata: eski kayıtlar kalıyor, bekleme süresi uygulanıyor, hatalı istek sayılıyor.
- Tarihi geçen kayıt dönmüyor.
- Filtre ve sıralama.

Testlerde gerçek servis çağrılmaz.

Mobil:
- 5'ten az içerikte ray yok.
- Rozet ve tarih.
- Bölge değişimi.
- Filtre ve sıralama parametreleri.

## 7. Sıra

1. Backend: tablolar, servis bağlantısı, sayaç ve sınırlar.
2. Backend: çekim işi, eşleştirme, uç.
3. Türkiye ile gerçek anahtarla bir deneme (yaklaşık 7 istek, ayrıca ülke listesi).
4. Mobil: ray.
5. Mobil: "Tümünü gör".
6. Yayın: migration, sonra backend, sonra mobil. Canlı ortama anahtarı sen eklersin.

## 8. Verilen karar

**Aynı içerik iki platformdan kalkıyorsa:** tek kart, iki platform rozeti, tarih olarak en yakını. "Yalnız platformlarımda" açıkken tarih, kullanıcının platformlarının en yakını olur.

## 9. Doğrulanmamış noktalar

- Kota döneminin hangi gün sıfırlandığı. Aylık sayaç buna göre ayarlanmalı.
- Servisin ülke listesinin tek istekle alınıp alınmadığı.
- Tarihin saat dilimi. Türkiye'de tek bir örnek Netflix uygulamasıyla uyuştu. ABD gibi geri saat dilimlerinde UTC gece yarısına yakın bir tarih yerelde bir gün önceye düşer.
- Türkiye ve ABD dışındaki bölgelerin kaç istek tuttuğu.
- Türkiye'de Netflix dışındaki servislerin tarih doğruluğu.
- Türkiye'de Disney+ için veri yok.
- Büyük bölgelerde 20 istek tüm listeyi getirmez. Yoğun günlerde ray 3 gün dolmadan boşalıp gizlenebilir.

## 10. Uygulamada netleşen noktalar (2026-11-26)

- Gerçek Türkiye çekimi: 8 istek (ülke listesi dahil), 153 kayıt, 151 kart, liste tam, eşleşmeyen içerik yok.
- Ülke servis listesi tek istekle geliyor.
- Türkiye kayıtlarında kalkış zamanı 20:59 UTC, yani yerelde 23:59. Uygulama tarihi cihaz saatine göre gösterir.
- Veritabanında popülerlik alanı olmadığı için bu listede popülerlik sıralaması yok.
- Dizilerin süre bilgisi tutulmadığı için süre filtresi yalnız filmleri getirir.
- Kartta "tür · yıl" satırının yerinde son gün yazıyor, bu yüzden satır yüksekliği değişmedi (5.1).
- Tarihi olmayan kayıtlar servisten istenmiyor.
- Uç yalnız gerçek ISO ülke kodlarını (ve Kosova için `XK`) kabul eder. Uydurma kod 400 döner ve kota harcamaz. Bütün gerçek ülkeler açık.
- Hâlâ doğrulanmadı: kota döneminin sıfırlanma günü (`QuotaResetDay`, şimdilik 1).

