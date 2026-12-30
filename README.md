# MasaDeck

[English](README.en.md)

Android telefonunu Windows bilgisayarının dokunmatik kontrol paneline çevirir. Uygulama aç, pencereleri tek dokunuşla ekranlara diz, sesi ve müziği yönet, bilgisayarın durumunu izle.

![Uygulama tuşları](docs/uygulama.png)

- **166 widget:** saat, hava, ses, müzik, sistem, notlar, kurgu araçları ve daha fazlası. [Tam liste](WIDGETLAR.md)
- **Ekran düzenleri:** bir tuşla her uygulama kendi ekranına yerleşir, kapalı olanlar açılır.
- **İster tarayıcıda, ister uygulamada:** panel Chrome'da kurulumsuz açılır. Android uygulaması buna bilgisayarı uzaktan açmayı ekler.
- **Yerel çalışır:** telefon bilgisayara doğrudan kendi ağından bağlanır. Hesap ya da bulut yok, dışarıdan npm paketi yok.

> **Beta.** Şimdiye kadar tek bir Windows 11 bilgisayarda ve bir Samsung telefonda denendi. Sorun yaşarsan [bildir](https://github.com/oesfcelik/masadeck/issues). Arayüz Türkçedir.

| Ana sayfa | Ekran düzenleri |
|---|---|
| ![Ana sayfa](docs/ana.png) | ![Düzenler](docs/duzenler.png) |

Düzenler bilgisayardaki düzenleyicide kurulur:

![Ekran düzeni düzenleyicisi](docs/ekranlar.png)

## Kurulum

1. [Node.js](https://nodejs.org) 22 veya üstünü kur.
2. [MasaDeck-Windows.zip](https://github.com/oesfcelik/masadeck/releases/latest/download/MasaDeck-Windows.zip) dosyasını indir ve kalıcı bir klasöre çıkar.

Windows 11 ve Android telefonda Chrome gerekir. Telefon ile bilgisayar aynı ağda olmalı.

## Başlat

Windows ilk açılışta uyarı gösterebilir, çünkü dosyalar internetten geldi.

1. `baslat.cmd` dosyasına çift tıkla. Düzenleyici tarayıcıda açılır: http://127.0.0.1:8787
2. Sağ üstteki **Telefon ekle**'ye bas, çıkan kodu telefonun kamerasıyla okut.
3. Chrome bağlantının gizli olmadığını söyler, çünkü şifreleme sertifikasını bu bilgisayar kendisi üretti. **Gelişmiş**, sonra **Siteye ilerle**. Emin olmak için sertifikanın parmak izini penceredekiyle karşılaştırabilirsin.
4. Telefonda panele bir kez dokun, tam ekrana geçer. Çıkmak için ekranın kenarından geri kaydır; sonraki dokunuşta yine tam ekran olur.

MasaDeck penceresiz, arka planda çalışır. Simgesi saatin yanındadır, görünmüyorsa oradaki **^** okuna bas. Sol tık düzenleyiciyi açar, sağ tıkta **MasaDeck'i kapat** var. `kapat.cmd` de aynı işi yapar.

### Bilgisayar açılınca kendiliğinden başlasın

`baslangica-ekle.cmd` dosyasına çift tıkla. Oturum açılınca MasaDeck arka planda başlar. Vazgeçersen `baslangictan-cikar.cmd`. Klasörü taşırsan yeniden ekle.

### Yeni sürüme geçmek

1. MasaDeck'i kapat. 0.4.0 ve öncesinde siyah MasaDeck penceresini kapatman gerekir.
2. Yeni ZIP'i eski klasörün üstüne çıkar. Ayarların `data` klasöründe durur, silinmez.
3. `baslat.cmd` dosyasına çift tıkla. Yeni `MasaDeck.apk` dosyasını da telefondaki eskisinin üstüne kur, yeniden eşleştirmek gerekmez.

## Bilgisayarı telefondan aç

Tarayıcı uyandırma sinyali yollayamadığı için bu özellik yalnızca Android uygulamasında var.

1. Telefonunda [MasaDeck.apk](https://github.com/oesfcelik/masadeck/releases/latest/download/MasaDeck.apk) dosyasını indir ve kur. Android 10 veya üstü gerekir. Play Store'dan gelmediği için Android "bilinmeyen kaynak" izni sorar. Samsung'da Otomatik Engelleyici açıksa kurulum için kapatman gerekir, sonra geri aç.
2. Bilgisayarda **Telefon ekle**'ye bas, uygulamada çıkan bilgisayarı seç ve kodu yaz.
3. Bilgisayar uykuya geçince veya kapanınca uygulamada **Bilgisayarı aç** tuşu çıkar.

- Telefon ev ağında olmalı; dışarıdan, mobil veriyle çalışmaz.
- Bilgisayar kabloyla bağlı olmalı. Wi-Fi ile uyandırma çoğu bilgisayarda çalışmaz.
- Düzenleyicinin **Telefonlar** bölümü, bilgisayarında hangi ayarın eksik olduğunu gösterir.
- Tamamen kapalı bilgisayar için BIOS'ta "Wake on LAN" veya "Power On By PCI-E" ayarı gerekebilir. Açılınca önce Windows'a giriş yapılır, panel ondan sonra gelir.
- Uygulama yalnızca eşleştirdiğin bilgisayarla konuşur. Dikte uygulamada çalışmaz, onun için paneli Chrome'da aç.

Uygulamanın kodu `android/` klasöründe. Kendin derlemek için: `node android/derle.mjs`

## Uygulamalar ve ekran düzenleri

Panele **+** ile **Uygulamalar** ve **Düzenler** hazır sayfalarını ekle.

- **Uygulama tuşu:** dokun, uygulama açılır; zaten açıksa öne gelir. Altındaki kısa çizgi açık olduğunu, renkli uzun çizgi önde olduğunu gösterir. Bir daha dokunursan aynı uygulamanın sıradaki penceresine geçer. **Basılı tut:** ekran haritası açılır, uygulamayı istediğin ekrana gönderirsin; yeni pencere, küçült ve kapat da oradadır.
- **Tuş eklemek:** düzenleyicide Panel bölümünde Uygulama tuşları'na tıkla, sağda **Uygulama ekle**. Birkaç uygulamayı birden seçebilirsin.
- **Ekran düzeni:** düzenleyicinin **Ekranlar** bölümünde kurulur. Bir ekrana tıkla, kaça bölüneceğini seç, bölmelere uygulama koy. Uygulamayı sürükleyip yerini değiştirir, aradaki çizgiyi çekip boyutlandırırsın. **Şimdi uygula** bilgisayarda dener, **Pencereleri geri al** eski hâline döndürür.
- **Telefonda:** düzene dokununca açık olanlar yerine gider, kapalı olanlar açılıp gelince yerleşir. Basılı tutunca güncelle ve sil çıkar. **Şu anki dizilişi kaydet** o anki pencerelerden yeni düzen yapar.
- **Pencereyi taşı:** öndeki pencereyi dokunduğun bölmeye gönderir. Parmağını birkaç bölmenin üstünden sürüklersen hepsini kaplar.
- Bir düzen başka yerlerden de çağrılır: herhangi bir tuş widget'ında "Ekran düzenini uygula" türü, Kurallar'da "Tuş gibi bir iş yap", makroda `düzen Günlük` ve `uygulama Spotify`.
- **Sınırlar:** yönetici olarak çalışan pencereleri Windows taşıtmaz. Kendi en küçük boyu olan uygulama daha küçük bölmeye sığmaz. Bağlı olmayan ekran atlanır.

## Çekim ve kurgu

Düzenleyicide sayfa sekmelerinin yanındaki **+** hazır sayfaları gösterir: Uygulamalar, Düzenler, Çekim, Kurgu, Uzaktan, Müzik, Yayın, Oyun, Toplantı, Gece.

- **Kurgu topuzu:** çevir, öndeki uygulamada kare kare ya da kesimden kesime git. Halkanın sağına veya soluna dokunmak bir adımdır. Uygulama başına modları ayarından değiştirebilirsin; kısayollar programların varsayılanlarıdır.
- **Çıktılar:** seçtiğin klasörlerde biten her video buraya düşer. Dokun, telefonda izle. Etikete dokununca o ana not düşer; **Notları yolla** hepsini dosya yolu, saniye ve kare numarasıyla bilgisayarın panosuna koyar. Aynı videonun yeni sürümü gelince eski notlar kontrol listesi olarak çıkar. Klasörün yanında `aciklama*.txt` varsa telefondan kopyalayabilirsin.
- **Güvenli alan:** Reels, TikTok ve Shorts arayüzünün kapatabileceği yerleri videonun üstünde gösterir. Ölçüler reklamlar için verilen en sıkı değerlerdir.
- **Paylaş:** 50 MB'a kadar olan video doğrudan telefonun paylaş menüsüne gider (Chrome'un sınırı). Büyükler telefona iner.
- **Prompter:** metni bilgisayarda kopyala, telefonda "Panodan al"a dokun. "Sesle" açıkken sen konuşunca akar. Yalnızca ses seviyesine bakar, ses telefondan çıkmaz. Köşeli parantez içi (`[kapıyı aç]`) soluk yazılır ve süreye katılmaz.
- **Klaket:** ekrana dokununca beyaz ışık, bip ve titreşim aynı anda gelir; kurguda ses ile görüntüyü buna göre eşlersin.
- **Canlı ekran:** ayarındaki "Ekrandan seç" ile yalnızca bir pencereyi ya da köşeyi gösterebilirsin. Yalnızca o sayfa açıkken çalışır. Küçük bir parça seçmek bilgisayarı daha az yorar.
- **Bilgisayara gönder:** dosyalar İndirilenler\MasaDeck klasörüne gelir, fotoğraf ve metin panoya da düşer.

## Kurallar

Kurallar bölümündeki hazır düğmeler tek dokunuşla ekler: video bitince ses çal, Claude bitirince haber ver, Premiere öne gelince kurgu sayfasına geç, telefonu ters çevirince müziği durdur.

## Gerekenler

Ekran kartı bilgisi NVIDIA sürücüsünden gelir. Radyo, ses dosyası, kamera, Çıktılar ve Canlı ekran bilgisayarda kurulu ffmpeg'i kullanır; ffmpeg yoksa yalnızca bu widget'lar çalışmaz. İşlemci sıcaklığı için LibreHardwareMonitor açık olmalı.

## Panel açılmıyorsa

- Uygulama siyah ekranda kalıyorsa bilgisayardaki MasaDeck'i ve uygulamayı 0.5.0 veya üstüne güncelle. Eski sürümler, telefondaki **Android System WebView** eskiyse siyah kalıyordu.
- Yeni sürümde panel açılmazsa nedeni ekranda yazar. Çoğu zaman Play Store'dan **Android System WebView** uygulamasını güncellemek yeter. Tarayıcıda açıyorsan Chrome'u güncelle.
- Olmazsa o ekranın görüntüsünü ve telefonun modelini [bildir](https://github.com/oesfcelik/masadeck/issues).

## Telefon bağlanamıyorsa

- İkisi aynı ağda olmalı. Misafir ağı cihazları birbirinden ayırır.
- Windows Güvenlik Duvarı ilk açılışta Node.js için izin sorar. Ağın Windows'ta "Genel" görünüyorsa o kutu da işaretli olmalı, ya da ağ türünü "Özel" yap: Ayarlar → Ağ ve internet → Ethernet veya Wi-Fi → Ağ profili türü.
- Telefon bilgisayarı adıyla bulur (`https://bilgisayar-adi.local:8788`), modem yeni bir IP verse de bağlantı kopmaz. Telefonu IP adresiyle eklediysen veya bilgisayarın adını değiştirdiysen yeniden ekle.

## Güvenlik

- Telefon kapısı, ilk telefonu ekleyene kadar kapalıdır. Kod 5 dakika, tek telefon ve 5 deneme için geçerlidir.
- Telefon yalnızca panele koyduğun widget'ların işini yapabilir. Düzen, komutlar ve ayarlar yalnızca bu bilgisayardan değişir.
- Tuşların içindeki komut ve metinler, klasör yolları, pencere başlıkları ve kamera adresleri telefona gönderilmez. Uygulama tuşları için yalnızca ad ve simge gider.
- Telefondan gelen dosyalarda `.exe`, `.bat` gibi çalıştırılabilir türler alınmaz. Aynı adlı dosyanın üstüne yazılmaz.
- Canlı ekran diske kaydedilmez. "Dokununca oraya tıkla" ayarı kapalı gelir; açarsan panele bakan herkes o parçaya tıklayabilir.
- Hesap anahtarları Windows hesabınla (DPAPI) şifrelenir ve `data/secrets.json` içinde durur.
- Eşleştirdiğin telefonu çaldırırsan Telefonlar bölümünden **Kaldır**.
- Bazı widget'lar açıkken internete istek atar: hava ve şehir arama (Open-Meteo), şarkı sözü (LRCLIB), borsa (Yahoo), kripto (CoinGecko), döviz (Frankfurter), haberler, GitHub, Steam kapakları. İlgili widget panelde değilken istek atılmaz.

## Klasörler

- `server/` sunucu ve Windows köprüsü, `web/` panel ve düzenleyici, `shared/catalog.js` widget kataloğu
- `data/` ayarların; yedeklemek için bu klasörü kopyala. İçinde sertifika anahtarın ve eşleştirmelerin var, **kimseyle paylaşma**
- `WIDGETLAR.md` bütün widget'lar ve durumları
- `node --test test/*.test.mjs` testleri çalıştırır

## Güvenli alan ölçülerinin kaynağı (1080×1920)

- Shorts: üst 288, sol 48, alt 672. [Google'ın kendi şeması](https://services.google.com/fh/files/misc/universalsafezones-youtube.pdf). Sağ 192 üçüncü taraf şablonlardan.
- Reels: üst 270, alt 672, yanlar 65. [Lilach Bullock](https://www.lilachbullock.com/instagram-reels-safe-zone/)
- TikTok: üst 240, alt 660, yanlar 120, sağ altta 180 piksellik düğme sütunu. [ManyPixels](https://www.manypixels.co/blog/social-media-design/tiktok-ad-specs)

## Lisans

[MIT](LICENSE). İstediğin gibi kullan, değiştir, paylaş. Hiçbir garanti verilmez.

Widget fikirlerinin çoğu [Phonebox](https://github.com/ersinkoc/phonebox) listesinden geldi, kod sıfırdan yazıldı. Kod [Claude](https://claude.com/claude-code) ile birlikte yazıldı. Görüntülerdeki uygulama adları ve simgeleri sahiplerine aittir, MasaDeck'in onlarla bir bağı yoktur.
