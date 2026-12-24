# Widget listesi

Widget fikirlerinin çoğu [Phonebox](https://github.com/ersinkoc/phonebox) listesinden geldi, kod sıfırdan yazıldı. O listedeki 167 widget'tan 157 tanesi burada, ayrıca 9 yeni widget var: toplam 166. 19 tanesi sınırlı çalışır, 10 tanesi yapılmadı. Nedenleri aşağıda.

## Yapılmayanlar

| Widget | Neden |
|---|---|
| Stock forum | Yalnızca Çin'deki East Money forumu içindir. |
| Discord | Discord bu yerel arayüzü yalnızca kayıtlı uygulamalara açıyor; tuşlarla susturma var (Discord tuşları). |
| Discord current channel | Aynı neden. |
| Discord quick view | Aynı neden. |
| Discord ping ticker | Aynı neden. |
| Equalizer | Phonebox'ta da yalnızca Linux'ta var; Windows'ta ses sürücüsü kurmak gerekir. |
| External mixer | Voicemeeter adlı ayrı bir program ister. |
| CodexBar | Ayrı bir programın ekranı. |
| Hermes office | Hermes adlı ayrı bir programa bağlı. |
| Phone queue | Tarayıcı, telefondaki müzik uygulamasının sırasını okuyamaz. |

## Çekim ve kurgu (7)

| Widget | Ne yapar | Durum |
|---|---|---|
| Kurgu topuzu (bizim ek) | Parmakla çevrilen topuz: kare kare git, kesimden kesime atla, yakınlaş. Öndeki uygulamaya göre değişir. | Hazır |
| Çıktılar (bizim ek) | Biten videolar kendiliğinden buraya düşer. Telefonda izle, güvenli alana bak, saniyesiyle not al. | Hazır |
| Prompter (bizim ek) | Metin telefonda akar. Bilgisayarda kopyala, buradan al; istersen sen konuştukça aksın. | Hazır |
| Klaket (bizim ek) | Sahne ve çekim numarası, eşleme için ışık ve bip. Hangi çekimin iyi olduğunu tutar. | Hazır |
| Dolgu ışığı (bizim ek) | Telefon ekranını ışığa çevirir: beyaz ayarı, renk, mum, televizyon, polis ve şimşek. | Hazır |
| Canlı ekran (bizim ek) | Bilgisayar ekranının seçtiğin parçası canlı görünür: önizleme penceresi, render çubuğu, sohbet. | Hazır |
| Bilgisayara gönder (bizim ek) | Telefondaki video, fotoğraf ve dosyaları kablosuz yollar. Çektiğin fotoğraf ve yazdığın metin panoya da düşer. | Hazır |

## Zaman (15)

| Widget | Ne yapar | Durum |
|---|---|---|
| Saat | Büyük saat ve tarih. | Hazır |
| Analog saat | Akrep, yelkovan ve saniye. | Hazır |
| Dünya saatleri | Birden çok şehrin saati. | Hazır |
| Takvim | Bu ay, bugün işaretli. | Hazır |
| Zaman ilerlemesi | Gün, hafta, ay ve yılın ne kadarı geçti. | Hazır |
| Geri sayım | Bir tarihe kalan süre. | Hazır |
| Pomodoro | Odak ve mola sayacı, bitince titreşir. | Hazır |
| Odak geçmişi | Son 7 günde biten pomodoro dakikaları. | Hazır |
| Hızlı sayaç | Tek dokunuşla süre başlat. | Hazır |
| Alarm | Panelin kendi alarmı; ekran açıkken çalar. | Sınırlı: Tarayıcı telefonun kendi alarmını okuyamaz, o yüzden alarm panelin içinde kurulur. |
| Su takibi | Günlük bardak sayısı, her gün sıfırlanır. | Hazır |
| Kronometre | Tur almalı, sayfa yenilense de sürer. | Hazır |
| Yazıyla saat | "Onu çeyrek geçiyor" der. | Hazır |
| Sıradaki etkinlik | Takvimindeki bir sonraki etkinlik ve kalan süre. | Takvim (ICS) bağlantısı ister |
| Namaz vakitleri | Konumuna göre çevrimdışı hesaplanır. | Sınırlı: Diyanet açılarıyla hesaplanır; resmî takvimden 1-2 dakika sapabilir. |

## Günlük (13)

| Widget | Ne yapar | Durum |
|---|---|---|
| Ajanda | Takvimlerindeki yaklaşan etkinlikler (ICS). | Takvim (ICS) bağlantısı ister |
| Not | Yapışkan not; dokun ve yaz. | Hazır |
| Yapılacaklar | Dokun ve işaretle. | Hazır |
| Sayaç | Dokundukça sayar. | Hazır |
| Masa dostu | Bilgisayarın yüküne göre yüzü değişen küçük blob. | Hazır |
| Nefes | Dört saniyelik nefes ritmi. | Hazır |
| Söz | Dönen kısa sözler; dokununca değişir. | Hazır |
| Başlık | Sayfaya yazı başlığı koyar. | Hazır |
| Telefon pili | Panel telefonunun şarjı. | Sınırlı: Android Chrome yüzde ve şarj durumunu verir, sıcaklığı vermez. |
| Pil bakımı | Telefon şarjı belirlediğin aralıktan çıkınca uyarır. | Sınırlı: Tarayıcı şarjı durduramaz, yalnızca uyarır. |
| Telefon uygulamaları | Telefondaki uygulamaları açan kısayollar. | Sınırlı: Tarayıcı uygulama listesini okuyamaz; paket adını sen yazarsın ve her uygulama tarayıcıdan açılmaya izin vermez. |
| Diğer bilgisayarlar | Başka bir bilgisayardaki MasaDeck paneline geçer. | Hazır |
| Fotoğraf çerçevesi | Bilgisayardaki bir klasörün fotoğrafları. | Hazır |

## Hava (5)

| Widget | Ne yapar | Durum |
|---|---|---|
| Hava durumu | Şu anki sıcaklık, hissedilen, rüzgâr ve nem. | Hazır |
| Tahmin | Saatlik veya günlük tahmin. | Hazır |
| Güneş ve ay | Gün doğumu, batımı ve kalan gün ışığı. | Hazır |
| Hava kalitesi | Avrupa hava kalitesi indeksi ve partiküller. | Hazır |
| Ay | Bu geceki ay, evresine göre çizilir. | Hazır |

## Bilgisayar (30)

| Widget | Ne yapar | Durum |
|---|---|---|
| Ölçüm kutusu | Tek değer ve küçük grafik. | Hazır |
| Gösterge | Tek ölçüm için kadran. | Hazır |
| Grafik | Son iki dakikanın grafiği. | Hazır |
| Çekirdekler (bizim ek) | Her işlemci çekirdeğinin yükü. | Hazır |
| Bellek ve diskler | RAM, VRAM, diskler ve açık kalma süresi. | Hazır |
| Ekran kartı | Yük, VRAM, sıcaklık, güç, saat ve fan. | Hazır |
| En çok kullananlar | En ağır birkaç uygulama. | Hazır |
| Süreçler | Uygulama listesi; basılı tutunca kapatır. | Hazır |
| Oyun | Öndeki oyun, oturum süresi ve ekran kartı yükü. | Sınırlı: FPS ölçmek yönetici yetkisi ister, o yüzden FPS yok. |
| Oyun kütüphanesi | Kurulu Steam oyunları; dokununca açılır. | Sınırlı: Şimdilik yalnızca Steam oyunlarını bulur. |
| Tüm uygulamalar | Kurulu her uygulama, aramalı. Dokununca açılır, açıksa öne gelir. | Hazır |
| Uygulamaya göre tuşlar | Öndeki uygulama değişince tuşlar da değişir. | Hazır |
| Ekran süresi | Bugün hangi uygulamada ne kadar kaldın. | Hazır |
| Pano geçmişi | Son 10 kopyalanan metin; yalnızca bellekte tutulur. | Hazır |
| Aygıt pilleri | Bluetooth aygıtlarının pil seviyesi. | Sınırlı: Windows'un gördüğü Bluetooth aygıtları; kendi USB alıcısını kullanan kulaklık ve fareler görünmez. |
| Docker | Konteynerler; dokununca başlat veya durdur. | Hazır |
| Komut çıktısı | PowerShell komutunu aralıklarla çalıştırıp çıktısını gösterir. | Hazır |
| Dokunmatik fare | Kaydır, dokun, iki parmakla kaydırma ve sağ tık. | Hazır |
| Sayı tuşları | Klavyenin sayı bölümü. | Hazır |
| Dikte | Telefona konuş, bilgisayara yazsın. | Sınırlı: Chrome'un ses tanımasını kullanır; ses Google'a gider. |
| Yayında | Mikrofon veya kamera kullanımdayken yanar. | Hazır |
| Toplantı durumu | Mikrofonu ve kamerayı hangi uygulama kullanıyor. | Hazır |
| Kurallar | Otomasyon kuralların; bir saat duraklatabilirsin. | Hazır |
| Ekran parlaklığı | DDC/CI destekleyen monitörlerin parlaklığı. | Hazır |
| Güç planı | Windows güç planını değiştirir. | Hazır |
| Sanal masaüstleri | Masaüstleri arasında geç, yeni aç, kapat. | Hazır |
| Kilit ve ekran | Bilgisayarı kilitle veya ekranları kapat. | Hazır |
| Güç | Uyku, hazırda bekletme, yeniden başlatma, kapatma. Basılı tutmak gerekir. | Hazır |
| Ekran modu | Çözünürlük, yenileme hızı ve çoklu ekran düzeni. | Hazır |
| Windows hizmetleri | Seçtiğin hizmetlerin durumu; başlat veya durdur. | Sınırlı: Çoğu hizmeti başlatmak yönetici yetkisi ister; MasaDeck yönetici olarak çalışmaz. |

## Düzen (4)

| Widget | Ne yapar | Durum |
|---|---|---|
| Ekran düzenleri | Tek dokunuşla hangi uygulama hangi ekranın neresinde duracaksa oraya dizer, kapalıysa açar. | Hazır |
| Pencereyi taşı (bizim ek) | Öndeki pencereyi dokunduğun ekrana ve bölmeye koyar. | Hazır |
| Akıllı yığın | Birden çok widget'ı aynı yerde sırayla gösterir. | Hazır |
| Sayfa tuşları | Sayfalar arasında geçiş tuşları. | Hazır |

## Ses ve medya (35)

| Widget | Ne yapar | Durum |
|---|---|---|
| Şimdi çalıyor | Kapak, parça, denetim ve konum çubuğu. | Hazır |
| Medya kumandası | Büyük önceki, oynat, sonraki tuşları. | Hazır |
| Parça konumu | Parçada ileri geri git. | Hazır |
| Karıştır ve tekrarla | Oynatıcı destekliyorsa karıştırma ve tekrar. | Hazır |
| Medya kaynağı | Panel hangi oynatıcıyı denetlesin? | Hazır |
| Müzik uyku sayacı | Süre bitince sesi yavaşça kısıp durdurur. | Hazır |
| Şarkı sözleri | Çalan şarkının sözleri, satır satır. | Hazır |
| Ses | Ana ses, kaydırarak ayarla. | Hazır |
| Spektrum | Çalan sesin canlı frekans çubukları. | Hazır |
| Ses karıştırıcı | Her uygulamanın sesi ayrı ayrı. | Hazır |
| Uygulama sesi | Tek bir uygulamanın sesi. | Hazır |
| Aygıt sesi | Bir çıkış aygıtının sesi. | Hazır |
| Sağ sol dengesi | Hoparlör dengesini ayarlar. | Hazır |
| Ses seviyesi | Çıkış ve mikrofonun canlı seviyesi. | Hazır |
| Her şeyi sustur | Tüm çıkışları ve mikrofonları tek dokunuşla kapatır. | Hazır |
| Mikrofon ve kamera kapat | Tüm mikrofonları susturur, OBS sanal kamerasını durdurur. | Hazır |
| Mikrofon | Mikrofon seviyesi, susturma ve canlı gösterge. | Hazır |
| Bas konuş | Basılı tuttukça mikrofon açık; bağlantı koparsa kapanır. | Hazır |
| Ses çıkışı | Kulaklık, hoparlör veya monitör arasında geç. | Hazır |
| Mikrofon seçimi | Varsayılan mikrofonu değiştir. | Hazır |
| Ses aygıtları | Çıkış ve mikrofon seçimi tek yerde. | Hazır |
| Ses profilleri | Şu anki sesleri kaydet, tek dokunuşla geri getir. | Hazır |
| Konuşurken müziği kıs | Mikrofona konuşunca diğer uygulamalar kısılır. | Hazır |
| Bilgisayarı telefondan dinle | Bilgisayarda çalan ses telefondan gelir. | Hazır |
| Uygulama ses yönlendirme | Windows'un uygulama başına ses ayarını bilgisayarda açar. | Sınırlı: Windows bunun için resmî bir programlama yolu sunmuyor; ayar sayfasını açıyoruz. |
| Ses tahtası | Bilgisayardaki ses dosyalarını çalar. | Hazır |
| İnternet radyosu | Radyo yayınını bilgisayarda çalar. | Hazır |
| MIDI tuşları | MIDI çıkışına nota veya CC yollar. | Hazır |
| OSC tuşları | OSC mesajı yollar. | Hazır |
| Spotify listeleri | Kısayol koyduğun Spotify listelerini açar. | Hazır |
| Spotify sırası | Çalan ve sıradaki parçalar. | Spotify bağlantısı ister, gerçek hesapla denenmedi |
| Spotify kitaplığı | Listelerin; dokununca çalar. | Spotify bağlantısı ister, gerçek hesapla denenmedi |
| Spotify'da beğen | Çalan parçayı beğenilenlere ekler. | Spotify bağlantısı ister, gerçek hesapla denenmedi |
| Plex | Plex sunucunda şu an oynatılanlar. | Plex bağlantısı ister, gerçek hesapla denenmedi. Sınırlı: Yalnızca gösterir, oynatıcıyı denetlemez. |
| Plex listeleri | Plex oynatma listelerin. | Plex bağlantısı ister, gerçek hesapla denenmedi. Sınırlı: Yalnızca listeler, çalma başlatmaz. |

## Tuşlar (13)

| Widget | Ne yapar | Durum |
|---|---|---|
| Kısayol tuşları | Stream Deck gibi büyük tuş ızgarası. | Hazır |
| Büyük tuş | Tek bir kocaman tuş. | Hazır |
| Uygulama tuşları | Seçtiğin uygulamalar kendi simgeleriyle. Dokun: açılır ya da öne gelir. Basılı tut: ekrana gönder, küçült, kapat. | Hazır |
| Klavye kısayolları | Klavye kombinasyonları yollar. | Hazır |
| Makro tuşları | Art arda birden çok iş yapan tuşlar. | Hazır |
| Projeler | Proje klasörlerini açar. | Hazır |
| Hazır metinler | Metni öndeki uygulamaya yazar; içeriği telefona gitmez. | Hazır |
| Sunum kumandası | Slaytlar arasında geç, ekranı karart. | Hazır |
| Odak profilleri | Çalışma düzenini tek tuşla başlatır. | Hazır |
| Toplantı tuşları | Toplantı uygulamalarının mikrofon ve kamera kısayolları. | Hazır |
| Toplantı profilleri | Toplantıya girerken yapılacakları tek tuşla yapar. | Hazır |
| Discord tuşları | Discord'un susturma ve sağırlaştırma kısayolları. | Sınırlı: Discord penceresi öndeyken çalışır; her yerde çalışsın istersen Discord'da genel kısayol tanımla. |
| Toplantı süresi | Toplantı sayacı, süre aşılınca kızarır. | Hazır |

## Yapay zekâ ve kod (11)

| Widget | Ne yapar | Durum |
|---|---|---|
| Yapay zekâ oturumları | Claude Code ve Codex oturumları: çalışıyor, seni bekliyor, boşta. | Hazır |
| Yapay zekâ kullanımı | Bugün ve son 5 saatte harcanan token. | Sınırlı: Bilgisayardaki kayıtlardan sayar. Aboneliğinin kalan kotasını göstermek için giriş anahtarını okumak gerekir, onu yapmıyoruz. |
| Kullanım halkası | Kendi koyduğun günlük token sınırına göre halka. | Sınırlı: Resmî kota değil, senin koyduğun sınır. |
| Yerel model | llama-swap yönlendiricisinde yüklü modeller. | Hazır |
| GitHub | İnceleme istekleri, açık PR'ların ve bildirimler. | GitHub bağlantısı ister, gerçek hesapla denenmedi |
| GitHub yıldızları | Listelediğin depoların yıldız sayısı. | Hazır |
| Gitea | Kendi Gitea sunucundaki PR ve bildirimler. | Gitea bağlantısı ister, gerçek hesapla denenmedi |
| GitHub iş akışları | GitHub Actions iş akışı başlatır. | GitHub bağlantısı ister, gerçek hesapla denenmedi |
| Derle ve test et | Komutu çalıştırır, sonucunu tuşun üstünde gösterir. | Hazır |
| Geliştirme sunucuları | Dokun başlat, tekrar dokun durdur. | Hazır |
| Betikler | PowerShell betiklerini çalıştırır. | Hazır |

## Yayın (8)

| Widget | Ne yapar | Durum |
|---|---|---|
| OBS | Yayın ve kayıt durumu, sahneler. | OBS Studio bağlantısı ister |
| OBS sahneleri | Sahne değiştir. | OBS Studio bağlantısı ister |
| OBS kaynakları | Sahnedeki kaynakları göster veya gizle. | OBS Studio bağlantısı ister |
| OBS sesleri | OBS girişlerinin sesi. | OBS Studio bağlantısı ister |
| OBS kayıt ve yayın | Kayıt, duraklatma ve yayın. | OBS Studio bağlantısı ister |
| OBS tekrar | Tekrar arabelleğini başlat ve kaydet. | OBS Studio bağlantısı ister |
| OBS geçişi | Sahne geçişini seç. | OBS Studio bağlantısı ister |
| OBS sanal kamera | Sanal kamerayı aç veya kapat. | OBS Studio bağlantısı ister |

## İnternet (15)

| Widget | Ne yapar | Durum |
|---|---|---|
| Borsa | Hisse ve endeks fiyatları, günlük grafik. | Hazır |
| Döviz | Avrupa Merkez Bankası günlük kurları. | Hazır |
| Kripto | Fiyat, 24 saatlik değişim ve 7 günlük grafik. | Hazır |
| Hacker News | Öne çıkan başlıklar; dokununca bilgisayarda açılır. | Hazır |
| Haber akışı | RSS başlıkları; dokununca bilgisayarda açılır. | Hazır |
| Site durumu | Sitelerin ayakta mı, kaç ms'de cevap veriyor. | Hazır |
| Resim | Bir adresteki resim; istersen aralıklarla yenilenir. | Hazır |
| Kendi HTML'in | Kendi HTML, CSS ve JavaScript'in, korumalı alanda. | Hazır |
| Gönderilen değer | Betiklerinin POST /api/push/<ad> ile yolladığı değer. | Hazır |
| Bildirimler | POST /api/notify ile gelen son mesajlar. | Hazır |
| E-posta | Okunmamış sayısı; iletiler açılmaz. | E-posta (IMAP) bağlantısı ister |
| Slack | Senden bahseden son mesajlar. | Slack bağlantısı ister, gerçek hesapla denenmedi |
| Trello | Kartların, bitiş tarihine göre. | Trello bağlantısı ister, gerçek hesapla denenmedi |
| Steam arkadaşları | Kim çevrimiçi, ne oynuyor. | Steam bağlantısı ister, gerçek hesapla denenmedi |
| Steam hareketleri | Arkadaşların çevrimiçi oldukça ve oyun açtıkça. | Steam bağlantısı ister, gerçek hesapla denenmedi |

## Ev ve sunucular (10)

| Widget | Ne yapar | Durum |
|---|---|---|
| Home Assistant | Işık, priz, sensör; dokununca açar kapatır. | Home Assistant bağlantısı ister |
| Eve söyle | Home Assistant'a sesle komut ver. | Home Assistant bağlantısı ister. Sınırlı: Konuşma tanımayı Chrome yapar; cevap yazıyla gelir. |
| Web sayfası | Home Assistant panosu veya başka bir https sayfası. | Sınırlı: Sayfa başka sitede gösterilmeye izin vermeli. |
| MQTT | Dinlediğin konuların son değerleri. | MQTT bağlantısı ister |
| Klipper yazıcı | Baskı ilerlemesi, süre ve sıcaklık. | Klipper (Moonraker) bağlantısı ister |
| Bambu Lab yazıcı | Baskı ilerlemesi, katman ve sıcaklık. | Bambu Lab bağlantısı ister, gerçek hesapla denenmedi |
| OctoPrint yazıcı | Baskı ilerlemesi, dosya ve sıcaklık. | OctoPrint bağlantısı ister, gerçek hesapla denenmedi |
| NAS | TrueNAS havuzları ve uyarıları. | TrueNAS bağlantısı ister, gerçek hesapla denenmedi. Sınırlı: TrueNAS'ın REST arayüzünü kullanır; Unraid ve bu arayüzü kaldıran yeni sürümler desteklenmez. |
| Jellyfin | Oynatılanlar ve son eklenenler. | Jellyfin bağlantısı ister, gerçek hesapla denenmedi |
| Kamera | IP kameradan canlı görüntü (RTSP, ffmpeg ile). | Hazır |
