# Özellik Fırsatları — Movie Cave (Aralık 2026)

Bu rapor, uygulamanın bugün ne yaptığını koddan çıkarır, verilen örnek fikirleri mevcut altyapıya göre değerlendirir ve bir öncelik sırası önerir. Veri sağlayıcı fırsatları ayrı raporda: `docs/research/provider-feature-opportunities.md`. Burada tekrar edilmedi, yalnızca gerektiğinde ona atıf var.

İşaretler: **[VAR]** kodda doğrulandı · **[YOK]** kodda bulunamadı · **[DOĞRULANMADI]** kontrol edilmedi, tahmin. Efor tahminleri (S/M/L/XL) ölçüm değil, tahmindir.

---

## 0. Kısa sonuç

En hızlı ve en güvenli kazanımlar, altyapısı zaten var olan dört iş:

1. **Akıllı takip bildirimleri** — bildirim tipleri, fan-out, push kuyruğu, TMDB changes job'ları zaten var. Eksik olan: fragman, tarih değişikliği, sinema/dijital ayrımı ve tür bazında ayarlar. (M)
2. **Coming Up takvimi** — veri (`releaseDate`, dizi bölüm senkronu) var; yalnızca yeni bir görünüm. (S–M)
3. **Movie Cave Daily leaderboard** — Daily Guess sunucu tarafında, tarih başına tek bulmaca, kullanıcıya bağlı deneme, seri ve rozet ile zaten çalışıyor. Leaderboard bunun üstüne eklenir. (M)
4. **Movie Battle (kişisel sıralama)** — kütüphane ve puan verisi var; çıktısı öneri motoruna ve profile geri beslenir. (M)

Premium üyelik bir **ürün ve para kararı**; görsel farklılaştırmaya başlamadan önce ne satılacağı ve ödeme altyapısı netleşmeli.

---

## 1. Uygulama bugün ne yapıyor? [VAR]

Mobil: Expo SDK 57, 47 feature klasörü, ~105 ekran. Backend: .NET, Hangfire ile ~40 arka plan işi.

| Alan | Mevcut |
|---|---|
| Kütüphane | watching / watched / liked / watchlist, watch history, çoklu watchlist, **paylaşımlı (ortak) watchlist** + davet, public watchlist linki |
| Detay | Film/dizi/sezon/bölüm, credits, galeri, fragman (YouTube inline), dış puanlar (MDBList), benzer içerik, koleksiyon |
| Keşif | Discover, gelişmiş filtre, türler, platform bazlı keşif, World Cinema, Now in Theaters, On TV This Week, Leaving Soon, Tonight, Pick Something |
| Öneri | Kişisel öneri motoru (`UserRecommendationContextLoader`), **AI öneri (kota ile)** |
| Sosyal | Kullanıcı takibi, takip istekleri, gizlilik, yorum/review, sosyal feed, mesajlaşma, public web profil (`/u/<handle>`) |
| Birlikte | **Watch Together** odaları (swipe ile ortak film seçimi) |
| Oyun | **Daily Guess** (Movie of the Day): 6 tahmin, kademeli ipucu (scene/genres/facts/cast/plot), seri, paylaşım, web sayfası |
| İstatistik | Insights (Movie DNA, taste radar, dönemler, seriler, heatmap), **Year Story** (Wrapped benzeri), Achievements (aileler, kademeler; günlük bulmaca rozetleri dahil) |
| Bildirim | Push cihaz kaydı, bildirim merkezi (releases + social), dizi takibinde yeni sezon/yeni bölüm, film çıktı, watchlist platforma geldi, haftalık özet |
| İçe aktarma | Letterboxd/IMDb/TV Time vb. import, Plex/Jellyfin webhook bağlantısı |
| Diğer | Onboarding, mağaza değerlendirme isteği, davet kodları, bölge/dil/platform tercihleri |

Bulunamayanlar **[YOK]**: abonelik/IAP/entitlement, leaderboard, takvim görünümü, karşılaştırma ekranı, fragman veya tarih değişikliği bildirimi, kişi-film ağı görünümü, ülke bazlı ilerleme/rozet.

---

## 2. Örnek fikirlerin değerlendirmesi

### 2.1 Premium / Prime üyelik ve görsel farklılaştırma

**Durum:** Ödeme, abonelik veya entitlement altyapısı yok **[YOK]**. AI önerilerde kota var **[VAR]**; bu, premium için doğal bir kaldıraç.

**Değerlendirme:**
- App Store ve Play kuralları gereği dijital özellik satışı mağaza içi satın alma ile olmalı. Bu yeni bir yerel modül ve sunucu tarafı makbuz doğrulaması demek (RevenueCat gibi bir servis ya da doğrudan StoreKit/Play Billing). Projede `expo-dev-client` var, yani yerel modül eklemek mümkün **[DOĞRULANMADI: SDK 57 uyumluluğu]**.
- Görsel farklılaştırma (altın çerçeveli avatar, özel tema, vurgu rengi, buton mikro-animasyonları) teknik olarak kolay: tema token'ları `src/theme` altında merkezi. Ama PRODUCT.md'deki ilke açık: *"Premium means restraint and material hierarchy, not more cards or badges."* Premium görünüm daha çok rozet değil, daha zengin malzeme olmalı (ör. profil kapağında hareketli backdrop, metal kenar, özel ikon seti).
- Çekirdek kütüphane işlevi asla paywall arkasına girmemeli; kullanıcının verisi onun.

**Premium'a aday olabilecek mevcut veya önerilen şeyler:** daha yüksek AI öneri kotası, Insights'ın derin katmanları (pasaport detayları, tüm zamanlar istatistikleri), sınırsız Watch Together odası, tema ve uygulama ikonları, geçmiş Daily arşivi, gelişmiş bildirim (fragman, tarih değişikliği).

**Öneri:** Önce iş modeli kararı (fiyat, neyin ücretli olduğu, deneme süresi). Sonra sırayla: entitlement modeli (sunucu tek doğruluk kaynağı) → satın alma akışı → en son görsel katman. Efor: **L** (ödeme) + **S** (tema).

### 2.2 Coming Up takvimi (günlük / aylık)

**Durum:** `upcoming` feature'ı ve `releaseDate` alanı **[VAR]**; `TvUpcomingEpisodeSyncJob` takip edilen dizilerin sonraki bölüm tarihini senkronluyor **[VAR]**. Takvim görünümü **[YOK]**.

**Öneri:**
- Ay görünümü: günlerde nokta/poster yoğunluğu. Gün görünümü: o günün listesi (film vizyon, dijital çıkış, dizi bölümü).
- Filtre: "Yalnızca takip ettiklerim + watchlist" varsayılan; "Tümü" ikinci seçenek. Tümü çok kalabalık olur.
- Tarihler kullanıcının bölgesine göre olmalı. Film tarafında bölgesel tarih çözümleyici zaten var (`RegionalEffectiveReleaseResolver`).
- Sonraki adım: takip edilenler için kişisel **ICS takvim aboneliği** linki (cihaz takvimine ekler, push iznini sevmeyen kullanıcıya alternatif).

Efor: **S–M**. Risk düşük. Öncelik **yüksek**.

### 2.3 Film–kişi–tür görsel ağı

**Durum:** `MoviePerson` / `TvShowPerson` tabloları `Job`, `Department`, `Character` ile **[VAR]**; anahtar kelime ve koleksiyon tabloları **[VAR]**. Tablonun ne kadar dolu olduğu (her film için tam kadro mu, ilk N kişi mi) **[DOĞRULANMADI]**. Öneri motoru ilk 20 oyuncuyu kullanıyor.

**Değerlendirme:** Mobilde tam bir "force-directed" ağ okunaksız olur ve yavaşlar. Daha iyi desen: **radyal gezgin**. Ortada bir film veya kişi, çevresinde halkalar halinde bağlantılar (yönetmen, oyuncular, besteci, aynı türde öne çıkanlar). Bir düğüme dokununca o merkeze geçer; üstte bir "iz" (breadcrumb) gezinilen yolu gösterir. `react-native-svg` ve Reanimated zaten projede.

Bu iş, **Six Degrees** ve **Movie Connections** oyunlarıyla aynı sunucu tarafı grafik sorgusunu paylaşır. Üçünü birlikte planlamak maliyeti düşürür.

Ön koşul: kredi tablosunun doluluğunu ölç (örnek: rastgele 1.000 filmde ortalama kredi sayısı, besteci kaydı olan film oranı).

Efor: **L**. Öncelik **orta** (oyunlarla birlikte).

### 2.4 Kişisel keşif pasaportu

**Durum:** `Movie.PrimaryOriginCountryCode`, `OriginalLanguage` **[VAR]**; Insights'ta dönemler (`decades`, `favoriteDecade`) ve "eras" rozet ailesi **[VAR]**; World Cinema ekranı **[VAR]**.

**Öneri:**
- Her ülke bir "damga": ilk izlenen film, tarih, sayı. Kıta ilerlemesi, dil sayısı, dönem damgaları.
- Achievements'a yeni aile: `countries` (5/15/30/50) ve `languages`.
- Boş damgadan World Cinema'ya geçiş: "Henüz İran sineması yok — buradan başla".
- Paylaşım kartı (Year Story altyapısı ile).

**Riskler:**
- Yalnızca **birincil** köken ülke tutuluyor; ortak yapımlar tek ülkeye düşer. Kabul edilebilir, ama metin "köken ülke" demeli.
- İçe aktarılan geçmiş izlemeler tarih hassasiyeti olmadan "bugün" görünebilir (sağlayıcı raporu §2.2). Damga tarihleri bundan etkilenir; tarih bilinmiyorsa damgada tarih gösterme.

Efor: **M**. Öncelik **yüksek** (paylaşılabilir, mevcut veriyle çalışır).

### 2.5 Movie Cave Play ve günlük etkileşimler

#### Mevcut temel [VAR]
Daily Guess zaten istenen altyapının çoğunu taşıyor:
- Sunucuda tarih başına tek bulmaca (`DailyPuzzle`), cevap oyun bitene kadar istemciye gönderilmiyor.
- Deneme `playerKey` hash'i ile tutuluyor; hesaba bağlama var (`DailyGuessAccountController`, `AddDailyPuzzleAttemptUserId` migration'ı).
- Seri (`DailyGuessStreaks`), rozet aileleri (`daily`, `dailyStreak`), paylaşım ve web sayfası (`DailyGuessPageRenderer`), oran sınırlama.

#### Altyapı önerisi
- `DailyPuzzle`'ı genelleştir: `DailyChallenge(date, gameType, payload, answerKey)`. Her oyun tipi kendi üretici ve doğrulayıcısını sağlar. Bir günün seti = 2–3 oyun. 12 oyunun hepsini her gün sunmak yorgunluk yaratır; oyunlar haftaya dağıtılmalı.
- **Tek skorlanan deneme:** Leaderboard'a yalnızca hesaba bağlı ve o tarihte ilk tamamlanan deneme girer. Anonim `playerKey` denemeleri sıralamaya girmez, çünkü uygulamayı yeniden kurmak yeni bir anahtar üretir. Cevap açıldıktan sonraki oyunlar "pratik" olarak kaydedilir.
- **Skor:** tahmin sayısı ve açılan ipucu sayısı. Çözüm süresi ancak sunucu tarafında ölçülür ve eşitlik bozucu olarak kullanılırsa anlamlıdır; istemci süresine güvenilmez.
- **Gün sınırı:** Tüm kullanıcılara aynı set için tek bir referans saat dilimi seçilmeli (ör. UTC veya Türkiye). Mevcut kuralların tarih sınırı **[DOĞRULANMADI]**.
- **Top-percent:** Gün kapanışında bir job yüzdelikleri hesaplar ve sonuç tablosuna yazar; canlı yüzde her istekte hesaplanmaz.
- **Friends leaderboard:** Kullanıcı takibi ve gizlilik ayarları zaten var. "Arkadaş" tanımı karşılıklı takip olmalı; engellenen ve gizli profiller hariç.
- **Önemli bütünlük notu:** Backend'de `SyntheticSocialPersona` ve sentetik sosyal job'lar **[VAR]**. Bu hesaplar leaderboard'lardan ve yüzdelik hesabından kesin olarak dışlanmalı. Aksi halde gerçek kullanıcılar sahte rakiplerle sıralanır.
- **Achievements 2.0 / Wrapped:** Rozet aileleri zaten günlük bulmacayı okuyor. Eklenecek aileler: `perfectDay`, `topPercent` (ilk %10'a N kez girme), oyun bazlı çözüm sayıları. Year Story'ye "yılın oyun karnesi" kartı.

#### Oyun oyun değerlendirme

| Oyun | Tip | Veri hazır mı | Not | Efor | Öncelik |
|---|---|---|---|---|---|
| **Guess the Movie** | Günlük, sıralamalı | **[VAR]** — Daily Guess bu | Puanı "az ipucu = yüksek skor" olarak genişlet | S | Yüksek |
| **Movie Battle** | Kişisel | Kütüphane + puanlar | İkili karşılaştırma → Elo/Bradley-Terry sıralaması. Çıktı: profilde "Tüm zamanların ilk 10'u", öneri motoruna güçlü sinyal | M | Yüksek |
| **Keep One, Kill One** | Kişisel | Aynı | Movie Battle'ın bir modu olarak yapılmalı; ayrı motor gereksiz | S (Battle sonrası) | Orta |
| **Blind Ranking** | Kişisel / paylaşımlı | Kütüphane veya küratörlü set | Çok paylaşılabilir; günlük ortak set olarak da sunulabilir | S–M | Orta |
| **Movie Timeline** | Günlük | Çıkış tarihleri | Ucuz üretim; tarihler değişmez | S | Yüksek |
| **Higher or Lower** | Günlük | TMDB puan, yıl, süre, oy sayısı | Puan, popülerlik ve oy sayısı her gün değişir. Değerler bulmaca üretilirken **sabitlenmeli (snapshot)**, yoksa doğru cevap gün içinde kayar. Popülerlik kullanıcı için anlamsız; yıl, süre ve oy sayısı daha iyi | S | Orta |
| **Guess the Rating** | Günlük | TMDB/IMDb puanı | Aynı snapshot kuralı. Yakınlık skoru basit | S | Orta |
| **Who Am I?** | Günlük | Kişi filmografisi | Kademeli ipucu: dönem → tür → ünlü olmayan bir film → ünlü film | M | Orta |
| **Poster Puzzle** | Günlük | Görsel servis **[VAR]** (`DailyPuzzleImageService`) | Kırpma/bozma sunucuda yapılmalı; tam poster yanıtta olmamalı (Daily Guess'in "scene" ipucuyla aynı desen) | M | Orta |
| **Movie Connections** | Günlük | Kredi, anahtar kelime, koleksiyon | Üretim zor: dört bağlantının tek bir çözümü olmalı ve belirsizlik olmamalı. İlk sürüm küratörlü/yarı otomatik olmalı. Mekanik genel, ama başka bir yayıncının ızgara görünümü ve renk düzeni kopyalanmamalı | L | Düşük–Orta |
| **Six Degrees** | Günlük | Kredi grafiği | Sunucuda BFS. Kullanıcının bulduğu yol, optimal olmasa da geçerliyse kabul edilmeli; skor = yol uzunluğu. Ağ gezgini ile aynı sorgu | L | Düşük–Orta |

**Üretim kalitesi için ortak kural:** Otomatik seçilen filmler oy sayısı ve popülerlik eşiğinden geçmeli; Türkiye'deki kullanıcı için de tanınır olmalı. Aksi halde oyun "kimsenin bilmediği film" olur.

**Önerilen sıra:** Daily Guess leaderboard → Movie Battle (+ Keep One modu) → Timeline + Higher or Lower → Who Am I / Poster Puzzle → grafik tabanlı oyunlar (Connections, Six Degrees) ağ gezgini ile birlikte.

### 2.6 Film ve dizi karşılaştırma

**Durum:** Dış puanlar (MDBList) **[VAR]**, kullanıcının kendi puanı **[VAR]**, platform/bölge verisi **[VAR]**, kredi ve metadata **[VAR]**, kişisel zevk sinyalleri (`UserRecommendationContextLoader`) **[VAR]**. Movie Cave kullanıcılarının **ortalama puanı** kontratlarda bulunamadı **[YOK]**.

**Öneri:**
- Giriş noktaları: detay ekranında "Karşılaştır", poster uzun basma menüsü, Tonight / Pick Something sonuç ekranı.
- Satırlar: puanlar (kaynak kaynak), yıl, süre (dizide toplam süre ve sezon sayısı), tür, yönetmen veya yaratıcı, öne çıkan oyuncular, kullanıcının bölgesindeki platformlar (abone olduğu platform vurgulu).
- "Sana uygunluk": öneri motorunun skorunu kısa bir gerekçeyle göster ("sevdiğin 3 yönetmenden biri", "favori türün"). Kazanan ilan etme; yalnızca hangi açıdan hangisinin öne çıktığını göster.
- Movie Cave ortalaması için yeni bir toplu alan gerekir. Az puanlı içerikte yanıltıcı olmaması için en az N puan eşiği olmalı.

Efor: **M**. Öncelik **orta**. En çok "bu akşam hangisi" anında işe yarar; bu yüzden Tonight akışına bağlamak değeri artırır.

### 2.7 Akıllı takip bildirimleri

**Mevcut [VAR]:**
- Bildirim tipleri: `NewEpisodes`, `NewSeason`, `MovieReleased`, `WatchlistAvailable`, `WeeklyDigest`.
- Job'lar: `MovieReleaseCheckJob`, `HotReleaseCheckJob`, `TvUpcomingEpisodeSyncJob`, `ReleaseNotificationFanoutJob`, `PushDeliveryPreparationJob` / `PushDispatchJob` / `PushReceiptJob`, `TmdbMovieChangesSyncJob`, `TmdbTvChangesSyncJob`, `WatchlistAvailabilityJob`.
- Dizi takibinde dizi başına `notifyNewSeasons` / `notifyNewEpisodes`.
- Genel tercihler yalnızca iki anahtar: `messagePushEnabled`, `releasePushEnabled`.

**Boşluklar ve öneri:**

| İstenen | Durum | Yapılacak |
|---|---|---|
| Yeni sezon tarihi açıklandı | Kısmi: `NewSeason` var; tarihin *açıklanması* ayrı bir olay olarak **[DOĞRULANMADI]** | Sezon `AirDate` null → dolu geçişini olay say |
| Bugün yeni bölüm | `NewEpisodes` var; yayın gününde mi tetiklendiği **[DOĞRULANMADI]** | Yayın günü sabahı, kullanıcının yerel saatine göre gönder |
| Yeni fragman | **[YOK]** | TMDB changes job'ları zaten çalışıyor; değişen alanlar arasında `videos` varsa yalnız takip edilen başlıklar için videoları çek. Yalnız resmi "Trailer" türünü say, teaser ve klipleri sayma. Başlık başına ilk resmi fragman bir kez |
| Sinemada gösterime girdi / dijitale geldi | Kısmi: `RegionalEffectiveReleaseResolver` sinema ve dijitalden **birini** seçiyor (sinema öncelikli). Yani tek bir `MovieReleased` olayı var | `MovieInTheaters` ve `MovieDigital` olarak ikiye ayır; ikisi ayrı olay |
| Yayın tarihi değişti | **[YOK]** | `MovieReleaseCheckService` bölgesel etkin tarihi zaten tutuyor. Önceki değeri sakla, fark olursa olay üret. Gürültüyü azaltmak için yalnız 7 günden büyük kaymalar veya ileri tarihe ertelenmeler |
| Tür bazında aç/kapat | Yalnız 2 genel anahtar | `NotificationPreferences`'a tür bazlı alanlar ekle. Geriye uyumlu olsun: yeni alan gelmezse varsayılan açık. Eski `releasePushEnabled` ana anahtar olarak kalsın |

**Gürültü ve güvenilirlik kuralları:**
- Aynı başlık için aynı gün birden fazla bildirim → tek bildirimde birleştir.
- Düşük öncelikli türler (fragman, tarih değişikliği) için günlük üst sınır; fazlası haftalık özete düşer.
- Her olay için idempotency anahtarı (`userId + titleId + type + değer`), böylece job tekrar çalışınca çift push gitmez.
- Sessiz saatler: gece yarısı push gönderme.

Efor: **M**. Öncelik **en yüksek**: altyapı yeniden kullanımı en yüksek iş bu.

---

## 3. Ek öneriler (örneklerde olmayan)

1. **Profilde "Tüm zamanların favorileri"**: Movie Battle sonucundan otomatik dolan ilk 4/10. PRODUCT.md'deki "kütüphane = kimlik" ilkesine doğrudan uyar.
2. **Arkadaşların bu filmi nasıl buldu**: Detayda karşılıklı takip ettiğin kişilerin puan ortalaması ve kısa yorumları. Sosyal veri hazır.
3. **Daily sonuçlarını mesajlaşmada paylaşma**: Mesajlaşma altyapısı var; günlük sonuç kartı bir arkadaşa tek dokunuşla gitsin. Friends leaderboard'u besler.
4. **Kişisel ICS takvim linki** (bkz. 2.2).
5. Sağlayıcı raporundaki en kritik açık iş: **izleme tarihi hassasiyeti** (§2.2 orada). Pasaport, Wrapped ve seriler bu veriye dayanıyor; önce bu düzelirse yeni istatistik özellikleri daha doğru olur.

---

## 4. Önerilen yol haritası

**Faz 1 — mevcut altyapı, düşük risk**
- Akıllı bildirimler: fragman, tarih değişikliği, sinema/dijital ayrımı, tür bazlı ayarlar.
- Coming Up takvimi.
- Daily Guess leaderboard (yalnız hesaplı kullanıcılar, global + arkadaşlar, sentetik hesaplar hariç).

**Faz 2 — kişisel oyun ve kimlik**
- Movie Battle + Keep One modu → profilde favoriler, öneri sinyali.
- Keşif pasaportu + yeni rozet aileleri.
- Timeline ve Higher or Lower (snapshot kuralıyla).

**Faz 3 — karşılaştırma ve içerik grafiği**
- Karşılaştırma ekranı (+ Movie Cave ortalaması).
- Kredi tablosu doluluk ölçümü → radyal ağ gezgini → Six Degrees / Connections.

**Karar bekleyen — Premium**
- İş modeli → entitlement → satın alma → görsel katman.

---

## 5. Açık sorular (ürün kararı)

1. Premium olacak mı, olacaksa neler ücretli? Fiyat ve deneme süresi?
2. Günlük oyun seti için referans saat dilimi: UTC mi, Türkiye mi, kullanıcının yerel günü mü? (Yerel gün adil değildir: farklı saatlerde aynı cevap sızar.)
3. Leaderboard'da kullanıcı adı herkese mi görünsün, yoksa yalnızca public profili açık olanlar mı?
4. Fragman ve tarih değişikliği bildirimleri varsayılan açık mı, kapalı mı?

---

## 6. Doğrulama durumu

**Kodda doğrulandı:** Bölüm 1'deki tüm özellikler; bildirim tipleri ve job adları; Daily Guess'in sunucu tarafı tasarımı ve hesap bağlama; `SyntheticSocialPersona` varlığı; tek birincil köken ülke alanı; sinema/dijitalden tek etkin tarih seçimi; premium/IAP ve leaderboard yokluğu; Movie Cave ortalama puan alanının kontratlarda olmayışı.

**Doğrulanmadı:** kredi tablosunun doluluğu; `NewEpisodes`'un yayın gününde tetiklenip tetiklenmediği; sezon tarihi açıklanmasının ayrı olay olup olmadığı; Daily Guess gün sınırının hangi saat dilimine göre olduğu; IAP modüllerinin SDK 57 uyumluluğu.

**Tahmin:** tüm efor (S/M/L) değerleri.
