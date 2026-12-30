// Widget kataloğu. Sunucu, panel ve düzenleyici aynı dosyayı kullanır.
// src: izlediği veri konuları. ops: telefona verdiği yetki grupları. need: Bağlantılar'da ayar ister.
// st: 'kismi' = sınırlı çalışır (why alanında nedeni yazar).
const t = (k, l, d = '', x = {}) => ({ k, l, type: 'text', d, ...x });
const n = (k, l, d, x = {}) => ({ k, l, type: 'num', d, ...x });
const s = (k, l, d, c) => ({ k, l, type: 'sel', d, c });
const b = (k, l, d = true) => ({ k, l, type: 'bool', d });
const area = (k, l, d = '', x = {}) => ({ k, l, type: 'area', d, ...x });
const keys = (d = [], x = {}) => [{ k: 'keys', l: 'Tuşlar', type: 'keys', d }, n('cols', 'Sütun (0 = otomatik)', x.cols || 0)];
const K = (n, i, t, v, x = {}) => ({ n, i, t, v, ...x });
const w = (type, cat, name, icon, desc, W, H, x = {}) => ({ type, cat, name, icon, desc, w: W, h: H, src: [], ops: [], opts: [], st: 'ok', ...x });

export const METRICS = [['cpu', 'İşlemci %'], ['mem', 'Bellek %'], ['gpu', 'Ekran kartı %'], ['gputemp', 'Ekran kartı °C'], ['vram', 'VRAM %'], ['gpupow', 'Ekran kartı W'], ['ghz', 'İşlemci GHz'], ['cputemp', 'İşlemci °C (LHM)'], ['down', 'İndirme'], ['up', 'Yükleme'], ['read', 'Disk okuma'], ['write', 'Disk yazma'], ['ping', 'Ping ms'], ['commit', 'Ayrılan bellek %']];
const met = (d) => s('m', 'Ölçüm', d, METRICS);
const P = 'Bilgisayar', Z = 'Zaman', G = 'Günlük', H = 'Hava', U = 'Ses ve medya', D = 'Tuşlar', A = 'Yapay zekâ ve kod', I = 'İnternet', E = 'Ev ve sunucular', O = 'Yayın', Y = 'Düzen', V = 'Çekim ve kurgu';
const JOG = `[premiere]
orta = space
Kare = left / right
5 kare = shift+left / shift+right
Kesim = up / down
Klibi kaydır = alt+left / alt+right
Kırp = ctrl+left / ctrl+right
Yakınlaştır = alt+wheeldown / alt+wheelup
Geri al = ctrl+z / ctrl+shift+z

[resolve]
orta = space
Kare = left / right
1 saniye = shift+left / shift+right
Kesim = up / down
Yakınlaştır = alt+wheeldown / alt+wheelup
Geri al = ctrl+z / ctrl+shift+z

[afterfx, after effects]
orta = space
Kare = pageup / pagedown
10 kare = shift+pageup / shift+pagedown
Anahtar kare = j / k
Geri al = ctrl+z / ctrl+shift+z

[photoshop]
orta = ctrl+0
Yakınlaştır = alt+wheeldown / alt+wheelup
Geri al = ctrl+z / ctrl+shift+z

[chrome, msedge, firefox, opera, brave]
orta = play
Kaydır = wheelup / wheeldown
Video 5 sn = left / right
Sekme = ctrl+shift+tab / ctrl+tab
Yakınlık = ctrl+wheeldown / ctrl+wheelup

[*]
orta = play
Ses = voldown / volup
Kaydır = wheelup / wheeldown
Parça = prev / next
Geri al = ctrl+z / ctrl+y`;

export const CATALOG = [
  // ---- Çekim ve kurgu ----
  w('jog', V, 'Kurgu topuzu', 'dial', 'Parmakla çevrilen topuz: kare kare git, kesimden kesime atla, yakınlaş. Öndeki uygulamaya göre değişir.', 6, 4, { src: ['console'], ops: ['jog'], opts: [area('map', 'Profiller ([uygulama] altına: Ad = geri / ileri)', JOG)], extra: true }),
  w('renders', V, 'Çıktılar', 'film', 'Biten videolar kendiliğinden buraya düşer. Telefonda izle, güvenli alana bak, saniyesiyle not al.', 6, 3, { src: ['renders'], ops: ['video'], opts: [area('dir', 'Klasörler (her satıra bir tane, boş = Videolar)', ''), t('only', 'Yalnızca adı şöyle başlayan klasörler (virgülle, ör. teslim, final; boş = hepsi)', ''), t('skip', 'Adı şöyle başlayan klasör ve dosyaları atla (virgülle)', 'stok, sfx, music, img_, dji_, vid_, pxl_, screenrecording, screen_recording'), n('min', 'Bundan küçükleri atla (MB)', 1), b('note', 'Yeni video bitince telefona haber ver'), b('side', 'Notları videonun yanına .txt olarak da kaydet', false)], extra: true }),
  w('prompter', V, 'Prompter', 'script', 'Metin telefonda akar. Bilgisayarda kopyala, buradan al; istersen sen konuştukça aksın.', 4, 3, { src: ['script', 'kv'], ops: ['prompter', 'kv'], opts: [area('text', 'Metin (boş bırakıp telefondan "Panodan al" da diyebilirsin)', ''), n('wpm', 'Hız (dakikada kelime)', 140)], extra: true }),
  w('slate', V, 'Klaket', 'slate', 'Sahne ve çekim numarası, eşleme için ışık ve bip. Hangi çekimin iyi olduğunu tutar.', 4, 3, { src: ['kv'], ops: ['kv', 'slate'], extra: true }),
  w('light', V, 'Dolgu ışığı', 'bulb', 'Telefon ekranını ışığa çevirir: beyaz ayarı, renk, mum, televizyon, polis ve şimşek.', 3, 2, { src: ['kv'], ops: ['kv'], extra: true, why: 'Tarayıcı ekran parlaklığını değiştiremez; telefonun parlaklığını elle sonuna kadar aç.' }),
  w('screen', V, 'Canlı ekran', 'tv', 'Bilgisayar ekranının seçtiğin parçası canlı görünür: önizleme penceresi, render çubuğu, sohbet.', 5, 4, { ops: ['screen'], opts: [{ k: 'r', l: 'Ekranın neresi', type: 'region', d: '' }, n('fps', 'Saniyede kare (en çok 15)', 10), b('cur', 'İmleci göster'), b('tap', 'Dokununca bilgisayarda oraya tıkla', false)], extra: true, why: 'Bilgisayarda ffmpeg gerekir; sende kurulu.' }),
  w('drop', V, 'Bilgisayara gönder', 'share', 'Telefondaki video, fotoğraf ve dosyaları kablosuz yollar. Çektiğin fotoğraf ve yazdığın metin panoya da düşer.', 4, 3, { src: ['drops'], ops: ['drop'], opts: [t('dir', 'Kaydedileceği klasör (boş = İndirilenler\\MasaDeck)', ''), n('max', 'En büyük dosya (GB)', 8)], extra: true }),
  // ---- Zaman ----
  w('clock', Z, 'Saat', 'clock', 'Büyük saat ve tarih.', 4, 2, { opts: [b('sec', 'Saniyeyi göster', false), b('date', 'Tarihi göster')] }),
  w('analog', Z, 'Analog saat', 'clock', 'Akrep, yelkovan ve saniye.', 2, 2, { opts: [t('tz', 'Saat dilimi (boş = yerel)', '')] }),
  w('worldclock', Z, 'Dünya saatleri', 'globe', 'Birden çok şehrin saati.', 3, 2, { opts: [area('z', 'Her satıra: Ad = Bölge/Şehir', 'İstanbul = Europe/Istanbul\nLondra = Europe/London\nNew York = America/New_York\nTokyo = Asia/Tokyo')] }),
  w('calendar', Z, 'Takvim', 'calendar', 'Bu ay, bugün işaretli.', 3, 3),
  w('progress', Z, 'Zaman ilerlemesi', 'bars', 'Gün, hafta, ay ve yılın ne kadarı geçti.', 3, 2),
  w('countdown', Z, 'Geri sayım', 'flag', 'Bir tarihe kalan süre.', 3, 2, { opts: [t('n', 'Ad', 'Yılbaşı'), t('d', 'Tarih (YYYY-AA-GG SS:DD)', '2027-01-01 00:00')] }),
  w('pomodoro', Z, 'Pomodoro', 'timer', 'Odak ve mola sayacı, bitince titreşir.', 3, 2, { src: ['kv'], ops: ['kv'], opts: [n('f', 'Odak (dk)', 25), n('s', 'Mola (dk)', 5), n('l', 'Uzun mola (dk)', 15)] }),
  w('focushistory', Z, 'Odak geçmişi', 'bars', 'Son 7 günde biten pomodoro dakikaları.', 3, 2, { src: ['focus'] }),
  w('timer', Z, 'Hızlı sayaç', 'timer', 'Tek dokunuşla süre başlat.', 3, 2, { opts: [t('p', 'Dakikalar (virgülle)', '1, 3, 5, 10, 15, 30')] }),
  w('alarm', Z, 'Alarm', 'bell', 'Panelin kendi alarmı; ekran açıkken çalar.', 2, 2, { src: ['kv'], ops: ['kv'], st: 'kismi', why: 'Tarayıcı telefonun kendi alarmını okuyamaz, o yüzden alarm panelin içinde kurulur.' }),
  w('water-intake', Z, 'Su takibi', 'drop', 'Günlük bardak sayısı, her gün sıfırlanır.', 2, 2, { src: ['kv'], ops: ['kv'], opts: [n('goal', 'Hedef (ml)', 2500), n('cup', 'Bardak (ml)', 250)] }),
  w('stopwatch', Z, 'Kronometre', 'timer', 'Tur almalı, sayfa yenilense de sürer.', 3, 2, { src: ['kv'], ops: ['kv'] }),
  w('wordclock', Z, 'Yazıyla saat', 'text', '"Onu çeyrek geçiyor" der.', 4, 2),
  w('nextup', Z, 'Sıradaki etkinlik', 'calendar', 'Takvimindeki bir sonraki etkinlik ve kalan süre.', 4, 2, { src: ['ics'], need: 'ics' }),
  w('prayer-times', Z, 'Namaz vakitleri', 'moon', 'Konumuna göre çevrimdışı hesaplanır.', 3, 3, { src: ['place'], st: 'kismi', why: 'Diyanet açılarıyla hesaplanır; resmî takvimden 1-2 dakika sapabilir.' }),
  // ---- Günlük ----
  w('agenda', G, 'Ajanda', 'calendar', 'Takvimlerindeki yaklaşan etkinlikler (ICS).', 4, 3, { src: ['ics'], need: 'ics' }),
  w('note', G, 'Not', 'note', 'Yapışkan not; dokun ve yaz.', 3, 2, { src: ['kv'], ops: ['kv'] }),
  w('checklist', G, 'Yapılacaklar', 'check', 'Dokun ve işaretle.', 3, 3, { src: ['kv'], ops: ['kv'], opts: [area('items', 'Maddeler (her satıra bir tane)', 'Kurgu\nRender\nYükleme'), b('daily', 'Her gün sıfırla', false)] }),
  w('counter', G, 'Sayaç', 'plus', 'Dokundukça sayar.', 2, 2, { src: ['kv'], ops: ['kv'], opts: [t('n', 'Ad', 'Kahve'), b('daily', 'Her gün sıfırla')] }),
  w('pet', G, 'Masa dostu', 'heart', 'Bilgisayarın yüküne göre yüzü değişen küçük blob.', 2, 2, { src: ['sys'] }),
  w('breathe', G, 'Nefes', 'wind', 'Dört saniyelik nefes ritmi.', 2, 2),
  w('quote', G, 'Söz', 'text', 'Dönen kısa sözler; dokununca değişir.', 4, 2, { opts: [area('q', 'Sözler (her satıra bir tane)', 'Damlaya damlaya göl olur.\nİşleyen demir ışıldar.\nBir elin nesi var, iki elin sesi var.\nSakla samanı, gelir zamanı.')] }),
  w('label', G, 'Başlık', 'text', 'Sayfaya yazı başlığı koyar.', 4, 1, { opts: [t('t', 'Yazı', 'Masam')] }),
  w('battery', G, 'Telefon pili', 'battery', 'Panel telefonunun şarjı.', 2, 2, { st: 'kismi', why: 'Android Chrome yüzde ve şarj durumunu verir, sıcaklığı vermez.' }),
  w('chargecare', G, 'Pil bakımı', 'battery', 'Telefon şarjı belirlediğin aralıktan çıkınca uyarır.', 3, 2, { opts: [n('lo', 'Alt sınır %', 20), n('hi', 'Üst sınır %', 80)], st: 'kismi', why: 'Tarayıcı şarjı durduramaz, yalnızca uyarır.' }),
  w('phoneapps', G, 'Telefon uygulamaları', 'grid', 'Telefondaki uygulamaları açan kısayollar.', 3, 2, { opts: [area('a', 'Her satıra: Ad = paket adı', 'YouTube = com.google.android.youtube\nWhatsApp = com.whatsapp\nSpotify = com.spotify.music')], st: 'kismi', why: 'Tarayıcı uygulama listesini okuyamaz; paket adını sen yazarsın ve her uygulama tarayıcıdan açılmaya izin vermez.' }),
  w('pcswitch', G, 'Diğer bilgisayarlar', 'monitor', 'Başka bir bilgisayardaki MasaDeck paneline geçer.', 2, 2, { opts: [area('a', 'Her satıra: Ad = https adresi', '')] }),
  w('photos', G, 'Fotoğraf çerçevesi', 'image', 'Bilgisayardaki bir klasörün fotoğrafları.', 4, 3, { src: ['photos'], opts: [t('dir', 'Klasör yolu', ''), n('sec', 'Saniyede bir değiş', 20), b('fill', 'Alanı doldur')] }),
  // ---- Hava ----
  w('weather', H, 'Hava durumu', 'sun', 'Şu anki sıcaklık, hissedilen, rüzgâr ve nem.', 3, 2, { src: ['weather'] }),
  w('forecast', H, 'Tahmin', 'cloud', 'Saatlik veya günlük tahmin.', 4, 2, { src: ['weather'], opts: [s('m', 'Görünüm', 'h', [['h', 'Saatlik'], ['d', 'Günlük']])] }),
  w('sun', H, 'Güneş ve ay', 'sun', 'Gün doğumu, batımı ve kalan gün ışığı.', 4, 2, { src: ['weather'] }),
  w('air', H, 'Hava kalitesi', 'wind', 'Avrupa hava kalitesi indeksi ve partiküller.', 3, 2, { src: ['air'] }),
  w('moon', H, 'Ay', 'moon', 'Bu geceki ay, evresine göre çizilir.', 2, 2),
  // ---- Bilgisayar ----
  w('stat', P, 'Ölçüm kutusu', 'activity', 'Tek değer ve küçük grafik.', 2, 2, { src: ['sys', 'gpu'], opts: [met('cpu')] }),
  w('gauge', P, 'Gösterge', 'gauge', 'Tek ölçüm için kadran.', 2, 2, { src: ['sys', 'gpu'], opts: [met('gpu')] }),
  w('chart', P, 'Grafik', 'activity', 'Son iki dakikanın grafiği.', 4, 2, { src: ['sys', 'gpu'], opts: [met('cpu'), s('m2', 'İkinci ölçüm', '', [['', 'Yok'], ...METRICS])] }),
  w('cores', P, 'Çekirdekler', 'cpu', 'Her işlemci çekirdeğinin yükü.', 3, 2, { src: ['sys'], extra: true }),
  w('meters', P, 'Bellek ve diskler', 'disk', 'RAM, VRAM, diskler ve açık kalma süresi.', 3, 3, { src: ['sys', 'gpu'] }),
  w('gpu', P, 'Ekran kartı', 'cpu', 'Yük, VRAM, sıcaklık, güç, saat ve fan.', 4, 3, { src: ['gpu'], st: 'ok', why: 'NVIDIA kartlarda çalışır (nvidia-smi).' }),
  w('topprocs', P, 'En çok kullananlar', 'list', 'En ağır birkaç uygulama.', 3, 2, { src: ['procs'] }),
  w('processes', P, 'Süreçler', 'list', 'Uygulama listesi; basılı tutunca kapatır.', 4, 4, { src: ['procs'], ops: ['proc'] }),
  w('games', P, 'Oyun', 'game', 'Öndeki oyun, oturum süresi ve ekran kartı yükü.', 4, 2, { src: ['fg', 'gpu', 'sys', 'games'], st: 'kismi', why: 'FPS ölçmek yönetici yetkisi ister, o yüzden FPS yok.' }),
  w('steam-library', P, 'Oyun kütüphanesi', 'game', 'Kurulu Steam oyunları; dokununca açılır.', 4, 3, { src: ['games'], ops: ['game'], st: 'kismi', why: 'Şimdilik yalnızca Steam oyunlarını bulur.' }),
  w('apps', P, 'Tüm uygulamalar', 'grid', 'Kurulu her uygulama, aramalı. Dokununca açılır, açıksa öne gelir.', 4, 4, { src: ['apps'], ops: ['app'] }),
  w('app-console', P, 'Uygulamaya göre tuşlar', 'layers', 'Öndeki uygulama değişince tuşlar da değişir.', 4, 3, { src: ['fg', 'console'], ops: ['console'], opts: [area('map', 'Profiller ([uygulama] altına: Ad = kısayol)', '[premiere, adobe premiere pro]\nKes = ctrl+k\nSeçim = v\nJilet = c\nGeri al = ctrl+z\nRender = enter\nDışa aktar = ctrl+m\n\n[resolve]\nKes = ctrl+b\nJilet = b\nSeçim = a\nGeri al = ctrl+z\nİşaret = m\n\n[afterfx]\nKonum = p\nÖlçek = s\nDöndür = r\nOpaklık = t\nKare kare = u\nRender = ctrl+m\n\n[photoshop]\nFırça = b\nSilgi = e\nTaşı = v\nGeri al = ctrl+z\nDönüştür = ctrl+t\nYeni katman = ctrl+shift+n\n\n[opera, chrome, msedge, firefox]\nYeni sekme = ctrl+t\nKapat = ctrl+w\nGeri getir = ctrl+shift+t\nYenile = f5\nGeri = alt+left\nTam ekran = f11\n\n[code]\nDosya bul = ctrl+p\nKomut = ctrl+shift+p\nTerminal = ctrl+`\nKaydet = ctrl+s\n\n[*]\nKopyala = ctrl+c\nYapıştır = ctrl+v\nGeri al = ctrl+z\nMasaüstü = win+d\nEkran al = win+shift+s\nPencereler = win+tab')] }),
  w('computer-time', P, 'Ekran süresi', 'clock', 'Bugün hangi uygulamada ne kadar kaldın.', 4, 3, { src: ['ctime'], st: 'ok', why: 'Bu widget panele eklenene kadar hiçbir şey kaydedilmez.' }),
  w('clipboard', P, 'Pano geçmişi', 'copy', 'Son 10 kopyalanan metin; yalnızca bellekte tutulur.', 4, 3, { src: ['clip'], ops: ['clip'] }),
  w('batteries', P, 'Aygıt pilleri', 'battery', 'Bluetooth aygıtlarının pil seviyesi.', 3, 2, { src: ['batt'], st: 'kismi', why: 'Windows\'un gördüğü Bluetooth aygıtları; kendi USB alıcısını kullanan kulaklık ve fareler görünmez.' }),
  w('docker', P, 'Docker', 'layers', 'Konteynerler; dokununca başlat veya durdur.', 4, 3, { src: ['docker'], ops: ['docker'] }),
  w('command', P, 'Komut çıktısı', 'terminal', 'PowerShell komutunu aralıklarla çalıştırıp çıktısını gösterir.', 4, 2, { src: ['cmd'], opts: [t('c', 'Komut', 'Get-Date -Format "HH:mm:ss"'), n('sec', 'Kaç saniyede bir', 30)] }),
  w('trackpad', P, 'Dokunmatik fare', 'mouse', 'Kaydır, dokun, iki parmakla kaydırma ve sağ tık.', 5, 4, { ops: ['input'], opts: [n('sp', 'Hız', 1.6)] }),
  w('numpad', P, 'Sayı tuşları', 'grid', 'Klavyenin sayı bölümü.', 3, 4, { ops: ['input'] }),
  w('dictate', P, 'Dikte', 'mic', 'Telefona konuş, bilgisayara yazsın.', 3, 2, { ops: ['input'], opts: [t('lang', 'Dil', 'tr-TR')], st: 'kismi', why: 'Chrome\'un ses tanımasını kullanır; ses Google\'a gider.' }),
  w('onair', P, 'Yayında', 'dot', 'Mikrofon veya kamera kullanımdayken yanar.', 3, 1, { src: ['priv', 'obs?'] }),
  w('meeting-status', P, 'Toplantı durumu', 'users', 'Mikrofonu ve kamerayı hangi uygulama kullanıyor.', 3, 2, { src: ['priv', 'obs?'] }),
  w('rules', P, 'Kurallar', 'bolt', 'Otomasyon kuralların; bir saat duraklatabilirsin.', 3, 2, { src: ['rules'], ops: ['rules'] }),
  w('brightness', P, 'Ekran parlaklığı', 'sun', 'DDC/CI destekleyen monitörlerin parlaklığı.', 3, 2, { src: ['bright'], ops: ['bright'] }),
  w('power-plans', P, 'Güç planı', 'bolt', 'Windows güç planını değiştirir.', 3, 2, { src: ['plans'], ops: ['plans'] }),
  w('desktops', P, 'Sanal masaüstleri', 'monitor', 'Masaüstleri arasında geç, yeni aç, kapat.', 3, 1, { ops: ['key'], opts: keys([K('Önceki', 'left', 'keys', 'ctrl+win+left'), K('Tümü', 'grid', 'keys', 'win+tab'), K('Sonraki', 'right', 'keys', 'ctrl+win+right'), K('Yeni', 'plus', 'keys', 'ctrl+win+d'), K('Kapat', 'x', 'keys', 'ctrl+win+f4', { hold: true })], { cols: 5 }), as: 'keys' }),
  w('system-keys', P, 'Kilit ve ekran', 'lock', 'Bilgisayarı kilitle veya ekranları kapat.', 2, 1, { ops: ['key'], opts: keys([K('Kilitle', 'lock', 'sys', 'lock'), K('Ekranı kapat', 'monitor', 'sys', 'screenoff')], { cols: 2 }), as: 'keys' }),
  w('power-controls', P, 'Güç', 'power', 'Uyku, hazırda bekletme, yeniden başlatma, kapatma. Basılı tutmak gerekir.', 4, 1, { ops: ['key'], opts: keys([K('Uyku', 'moon', 'sys', 'sleep', { hold: true }), K('Hazırda beklet', 'disk', 'sys', 'hibernate', { hold: true }), K('Yeniden başlat', 'refresh', 'sys', 'restart', { hold: true }), K('Kapat', 'power', 'sys', 'shutdown', { hold: true, c: '#e5484d' })], { cols: 4 }), as: 'keys' }),
  w('window-layouts', Y, 'Ekran düzenleri', 'layout', 'Tek dokunuşla hangi uygulama hangi ekranın neresinde duracaksa oraya dizer, kapalıysa açar.', 5, 3, { src: ['scenes'], ops: ['scene'], opts: [n('cols', 'Sütun (0 = otomatik)', 0)] }),
  w('window-throw', Y, 'Pencereyi taşı', 'monitor', 'Öndeki pencereyi dokunduğun ekrana ve bölmeye koyar.', 5, 3, { src: ['mons', 'scenes'], ops: ['win'], extra: true }),
  w('display-profiles', P, 'Ekran modu', 'monitor', 'Çözünürlük, yenileme hızı ve çoklu ekran düzeni.', 4, 2, { src: ['modes'], ops: ['modes'], opts: [t('p', 'Modlar (virgülle, ör. 2560x1440@144)', '')] }),
  w('services', P, 'Windows hizmetleri', 'server', 'Seçtiğin hizmetlerin durumu; başlat veya durdur.', 3, 2, { src: ['services'], ops: ['services'], opts: [t('s', 'Hizmet adları (virgülle)', 'Spooler, Audiosrv')], st: 'kismi', why: 'Çoğu hizmeti başlatmak yönetici yetkisi ister; MasaDeck yönetici olarak çalışmaz.' }),
  // ---- Ses ve medya ----
  w('media', U, 'Şimdi çalıyor', 'music', 'Kapak, parça, denetim ve konum çubuğu.', 5, 2, { src: ['media'], ops: ['media'] }),
  w('media-remote', U, 'Medya kumandası', 'play', 'Büyük önceki, oynat, sonraki tuşları.', 3, 1, { src: ['media'], ops: ['media'] }),
  w('media-seek', U, 'Parça konumu', 'activity', 'Parçada ileri geri git.', 4, 1, { src: ['media'], ops: ['media'] }),
  w('media-modes', U, 'Karıştır ve tekrarla', 'shuffle', 'Oynatıcı destekliyorsa karıştırma ve tekrar.', 2, 1, { src: ['media'], ops: ['media'] }),
  w('media-sources', U, 'Medya kaynağı', 'list', 'Panel hangi oynatıcıyı denetlesin?', 3, 2, { src: ['media'], ops: ['media'] }),
  w('media-sleep', U, 'Müzik uyku sayacı', 'moon', 'Süre bitince sesi yavaşça kısıp durdurur.', 3, 2, { src: ['sleep'], ops: ['sleep'] }),
  w('lyrics', U, 'Şarkı sözleri', 'text', 'Çalan şarkının sözleri, satır satır.', 5, 3, { src: ['media', 'lyrics'], st: 'ok', why: 'Şarkı ve sanatçı adını lrclib.net\'e sorar.' }),
  w('volume', U, 'Ses', 'volume', 'Ana ses, kaydırarak ayarla.', 1, 4, { src: ['audio'], ops: ['audio'] }),
  w('spectrum', U, 'Spektrum', 'bars', 'Çalan sesin canlı frekans çubukları.', 5, 2, { src: ['spec'] }),
  w('audio-mixer', U, 'Ses karıştırıcı', 'sliders', 'Her uygulamanın sesi ayrı ayrı.', 5, 3, { src: ['audio', 'levels'], ops: ['audio'] }),
  w('app-volume', U, 'Uygulama sesi', 'volume', 'Tek bir uygulamanın sesi.', 1, 4, { src: ['audio'], ops: ['audio'], opts: [t('app', 'Uygulama adı', 'Spotify')] }),
  w('device-volume', U, 'Aygıt sesi', 'volume', 'Bir çıkış aygıtının sesi.', 1, 4, { src: ['audio'], ops: ['audio'], opts: [t('dev', 'Aygıt adında geçen yazı', '')] }),
  w('audio-balance', U, 'Sağ sol dengesi', 'sliders', 'Hoparlör dengesini ayarlar.', 3, 1, { src: ['audio'], ops: ['audio'] }),
  w('audio-meter', U, 'Ses seviyesi', 'bars', 'Çıkış ve mikrofonun canlı seviyesi.', 3, 1, { src: ['levels'] }),
  w('panic-mute', U, 'Her şeyi sustur', 'mute', 'Tüm çıkışları ve mikrofonları tek dokunuşla kapatır.', 2, 2, { src: ['audio'], ops: ['audio'] }),
  w('mics-camera-off', U, 'Mikrofon ve kamera kapat', 'mic', 'Tüm mikrofonları susturur, OBS sanal kamerasını durdurur.', 2, 2, { src: ['audio'], ops: ['audio', 'obs'] }),
  w('microphone', U, 'Mikrofon', 'mic', 'Mikrofon seviyesi, susturma ve canlı gösterge.', 3, 2, { src: ['audio', 'levels'], ops: ['audio'] }),
  w('push-to-talk', U, 'Bas konuş', 'mic', 'Basılı tuttukça mikrofon açık; bağlantı koparsa kapanır.', 2, 2, { src: ['audio'], ops: ['audio'] }),
  w('audio-outputs', U, 'Ses çıkışı', 'speaker', 'Kulaklık, hoparlör veya monitör arasında geç.', 3, 2, { src: ['audio'], ops: ['audio'] }),
  w('audio-inputs', U, 'Mikrofon seçimi', 'mic', 'Varsayılan mikrofonu değiştir.', 3, 2, { src: ['audio'], ops: ['audio'] }),
  w('audio-devices', U, 'Ses aygıtları', 'speaker', 'Çıkış ve mikrofon seçimi tek yerde.', 4, 3, { src: ['audio'], ops: ['audio'] }),
  w('audio-profiles', U, 'Ses profilleri', 'sliders', 'Şu anki sesleri kaydet, tek dokunuşla geri getir.', 3, 2, { src: ['aprof'], ops: ['aprof'] }),
  w('audio-ducking', U, 'Konuşurken müziği kıs', 'volume', 'Mikrofona konuşunca diğer uygulamalar kısılır.', 3, 1, { src: ['duck'], ops: ['duck'], opts: [n('to', 'Kısılacağı oran %', 25), n('thr', 'Mikrofon eşiği %', 6), t('skip', 'Kısılmayacak uygulamalar', 'Discord, Zoom')] }),
  w('pc-listen', U, 'Bilgisayarı telefondan dinle', 'headphones', 'Bilgisayarda çalan ses telefondan gelir.', 3, 1, { ops: ['listen'] }),
  w('audio-routing', U, 'Uygulama ses yönlendirme', 'shuffle', 'Windows\'un uygulama başına ses ayarını bilgisayarda açar.', 2, 1, { ops: ['key'], opts: keys([K('Ses yönlendirme', 'shuffle', 'open', 'ms-settings:apps-volume')]), as: 'keys', st: 'kismi', why: 'Windows bunun için resmî bir programlama yolu sunmuyor; ayar sayfasını açıyoruz.' }),
  w('soundboard', U, 'Ses tahtası', 'music', 'Bilgisayardaki ses dosyalarını çalar.', 4, 2, { src: ['player'], ops: ['key'], opts: keys([K('Örnek', 'bell', 'sound', 'C:\\Windows\\Media\\tada.wav')]), as: 'keys' }),
  w('radio', U, 'İnternet radyosu', 'radio', 'Radyo yayınını bilgisayarda çalar.', 4, 2, { src: ['player'], ops: ['key', 'player'], opts: keys([K('Groove Salad', 'radio', 'radio', 'https://ice1.somafm.com/groovesalad-128-mp3'), K('Drone Zone', 'radio', 'radio', 'https://ice1.somafm.com/dronezone-128-mp3'), K('Lush', 'radio', 'radio', 'https://ice1.somafm.com/lush-128-mp3')]), as: 'keys' }),
  w('midi-pad', U, 'MIDI tuşları', 'grid', 'MIDI çıkışına nota veya CC yollar.', 4, 2, { ops: ['key'], opts: keys([K('Do', 'music', 'midi', '0 note 60 100'), K('Re', 'music', 'midi', '0 note 62 100'), K('Mi', 'music', 'midi', '0 note 64 100'), K('CC 1', 'sliders', 'midi', '0 cc 1 127')]), as: 'keys' }),
  w('osc-pad', U, 'OSC tuşları', 'grid', 'OSC mesajı yollar.', 4, 2, { ops: ['key'], opts: keys([K('Cue', 'play', 'osc', '127.0.0.1:53000 /go')]), as: 'keys' }),
  w('playlists', U, 'Spotify listeleri', 'list', 'Kısayol koyduğun Spotify listelerini açar.', 3, 2, { ops: ['key'], opts: keys([K('Beğenilenler', 'heart', 'open', 'spotify:collection')]), as: 'keys' }),
  w('media-queue', U, 'Spotify sırası', 'list', 'Çalan ve sıradaki parçalar.', 4, 3, { src: ['spq'], ops: ['spotify'], need: 'spotify' }),
  w('spotify-library', U, 'Spotify kitaplığı', 'music', 'Listelerin; dokununca çalar.', 4, 3, { src: ['splib'], ops: ['spotify'], need: 'spotify' }),
  w('media-favorites', U, 'Spotify\'da beğen', 'heart', 'Çalan parçayı beğenilenlere ekler.', 2, 1, { src: ['spq'], ops: ['spotify'], need: 'spotify' }),
  w('plex-queue', U, 'Plex', 'play', 'Plex sunucunda şu an oynatılanlar.', 4, 2, { src: ['plex'], need: 'plex', st: 'kismi', why: 'Yalnızca gösterir, oynatıcıyı denetlemez.' }),
  w('plex-playlists', U, 'Plex listeleri', 'list', 'Plex oynatma listelerin.', 3, 3, { src: ['plex'], need: 'plex', st: 'kismi', why: 'Yalnızca listeler, çalma başlatmaz.' }),
  // ---- Tuşlar ----
  w('shortcuts', D, 'Kısayol tuşları', 'grid', 'Stream Deck gibi büyük tuş ızgarası.', 5, 3, { ops: ['key'], src: ['tasks'], opts: keys([K('Dosyalar', 'folder', 'open', 'explorer.exe'), K('Ekran al', 'crop', 'keys', 'win+shift+s'), K('Masaüstü', 'monitor', 'keys', 'win+d'), K('Görevler', 'activity', 'keys', 'ctrl+shift+esc'), K('Pano', 'copy', 'keys', 'win+v'), K('Emoji', 'heart', 'keys', 'win+.')]), as: 'keys' }),
  w('button', D, 'Büyük tuş', 'square', 'Tek bir kocaman tuş.', 2, 2, { ops: ['key'], src: ['tasks'], opts: keys([K('Ekran al', 'crop', 'keys', 'win+shift+s')], { cols: 1 }), as: 'keys' }),
  w('app-dock', D, 'Uygulama tuşları', 'grid', 'Seçtiğin uygulamalar kendi simgeleriyle. Dokun: açılır ya da öne gelir. Basılı tut: ekrana gönder, küçült, kapat.', 5, 3, { ops: ['key'], opts: keys([K('Dosya Gezgini', 'folder', 'app', 'Microsoft.Windows.Explorer'), K('Ayarlar', 'gear', 'app', 'windows.immersivecontrolpanel_cw5n1h2txyewy!microsoft.windows.immersivecontrolpanel'), K('Hesap Makinesi', 'grid', 'app', 'Microsoft.WindowsCalculator_8wekyb3d8bbwe!App'), K('Ekran Alıntısı', 'crop', 'app', 'Microsoft.ScreenSketch_8wekyb3d8bbwe!App')]), as: 'keys' }),
  w('hotkeys', D, 'Klavye kısayolları', 'keyboard', 'Klavye kombinasyonları yollar.', 4, 2, { ops: ['key'], opts: keys([K('Kopyala', 'copy', 'keys', 'ctrl+c'), K('Yapıştır', 'note', 'keys', 'ctrl+v'), K('Geri al', 'left', 'keys', 'ctrl+z'), K('Yinele', 'right', 'keys', 'ctrl+y'), K('Kaydet', 'disk', 'keys', 'ctrl+s'), K('Bul', 'search', 'keys', 'ctrl+f')]), as: 'keys' }),
  w('macro-pad', D, 'Makro tuşları', 'bolt', 'Art arda birden çok iş yapan tuşlar.', 4, 2, { ops: ['key'], src: ['tasks'], opts: keys([K('Tarih yaz', 'calendar', 'macro', 'yaz {tarih}\ntuş enter')]), as: 'keys' }),
  w('project-launcher', D, 'Projeler', 'folder', 'Proje klasörlerini açar.', 4, 2, { ops: ['key'], opts: keys([K('Belgeler', 'folder', 'open', 'shell:Personal'), K('Videolar', 'image', 'open', 'shell:My Video'), K('İndirilenler', 'down', 'open', 'shell:Downloads')]), as: 'keys' }),
  w('snippets', D, 'Hazır metinler', 'text', 'Metni öndeki uygulamaya yazar; içeriği telefona gitmez.', 4, 2, { ops: ['key'], opts: keys([K('Selam', 'text', 'text', 'Merhaba, nasıl yardımcı olabilirim?')]), as: 'keys' }),
  w('presentation', D, 'Sunum kumandası', 'monitor', 'Slaytlar arasında geç, ekranı karart.', 4, 2, { ops: ['key'], opts: keys([K('Geri', 'left', 'keys', 'pageup'), K('İleri', 'right', 'keys', 'pagedown'), K('Başlat', 'play', 'keys', 'f5'), K('Karart', 'square', 'keys', 'b'), K('Bitir', 'x', 'keys', 'esc')]), as: 'keys' }),
  w('focus-profile', D, 'Odak profilleri', 'moon', 'Çalışma düzenini tek tuşla başlatır.', 3, 2, { ops: ['key'], src: ['tasks'], opts: keys([K('Odaklan', 'moon', 'macro', 'medya duraklat\naç ms-settings:quiethours')]), as: 'keys' }),
  w('meeting-controls', D, 'Toplantı tuşları', 'users', 'Toplantı uygulamalarının mikrofon ve kamera kısayolları.', 4, 2, { ops: ['key'], opts: keys([K('Zoom mikrofon', 'mic', 'keys', 'alt+a'), K('Zoom kamera', 'camera', 'keys', 'alt+v'), K('Teams mikrofon', 'mic', 'keys', 'ctrl+shift+m'), K('Meet mikrofon', 'mic', 'keys', 'ctrl+d')]), as: 'keys' }),
  w('meeting-profile', D, 'Toplantı profilleri', 'users', 'Toplantıya girerken yapılacakları tek tuşla yapar.', 3, 2, { ops: ['key'], src: ['tasks'], opts: keys([K('Toplantı', 'users', 'macro', 'medya duraklat'), K('Bitti', 'check', 'macro', 'medya devam')]), as: 'keys' }),
  w('discord-controls', D, 'Discord tuşları', 'headphones', 'Discord\'un susturma ve sağırlaştırma kısayolları.', 3, 1, { ops: ['key'], opts: keys([K('Sustur', 'mic', 'keys', 'ctrl+shift+m'), K('Sağırlaştır', 'headphones', 'keys', 'ctrl+shift+d')], { cols: 2 }), as: 'keys', st: 'kismi', why: 'Discord penceresi öndeyken çalışır; her yerde çalışsın istersen Discord\'da genel kısayol tanımla.' }),
  w('meeting-timer', D, 'Toplantı süresi', 'timer', 'Toplantı sayacı, süre aşılınca kızarır.', 3, 2, { src: ['kv'], ops: ['kv'], opts: [n('max', 'Planlanan süre (dk)', 30)] }),
  // ---- Yapay zekâ ve kod ----
  w('sessions', A, 'Yapay zekâ oturumları', 'spark', 'Claude Code ve Codex oturumları: çalışıyor, seni bekliyor, boşta.', 5, 3, { src: ['ai'] }),
  w('quotas', A, 'Yapay zekâ kullanımı', 'gauge', 'Bugün ve son 5 saatte harcanan token.', 4, 2, { src: ['ai'], st: 'kismi', why: 'Bilgisayardaki kayıtlardan sayar. Aboneliğinin kalan kotasını göstermek için giriş anahtarını okumak gerekir, onu yapmıyoruz.' }),
  w('quotaring', A, 'Kullanım halkası', 'gauge', 'Kendi koyduğun günlük token sınırına göre halka.', 2, 2, { src: ['ai'], opts: [n('lim', 'Günlük sınır (milyon token)', 5)], st: 'kismi', why: 'Resmî kota değil, senin koyduğun sınır.' }),
  w('llama-swap', A, 'Yerel model', 'cpu', 'llama-swap yönlendiricisinde yüklü modeller.', 3, 2, { src: ['llama'], opts: [t('url', 'Adres', 'http://127.0.0.1:8080')] }),
  w('github', A, 'GitHub', 'branch', 'İnceleme istekleri, açık PR\'ların ve bildirimler.', 4, 3, { src: ['github'], need: 'github' }),
  w('github-stars', A, 'GitHub yıldızları', 'star', 'Listelediğin depoların yıldız sayısı.', 3, 2, { src: ['stars'], opts: [t('r', 'Depolar (virgülle)', 'nodejs/node, obsproject/obs-studio')] }),
  w('gitea', A, 'Gitea', 'branch', 'Kendi Gitea sunucundaki PR ve bildirimler.', 4, 2, { src: ['gitea'], need: 'gitea' }),
  w('workflow-runner', A, 'GitHub iş akışları', 'bolt', 'GitHub Actions iş akışı başlatır.', 3, 2, { ops: ['key'], need: 'github', opts: keys([K('Derle', 'bolt', 'workflow', 'kullanici/depo build.yml main', { hold: true })]), as: 'keys' }),
  w('task-runner', A, 'Derle ve test et', 'terminal', 'Komutu çalıştırır, sonucunu tuşun üstünde gösterir.', 4, 2, { ops: ['key'], src: ['tasks'], opts: keys([K('Node sürümü', 'terminal', 'cmd', 'node --version')]), as: 'keys' }),
  w('dev-servers', A, 'Geliştirme sunucuları', 'server', 'Dokun başlat, tekrar dokun durdur.', 4, 2, { ops: ['key'], src: ['tasks'], opts: keys([K('Örnek sunucu', 'server', 'server', 'ping -t 127.0.0.1')]), as: 'keys' }),
  w('script-pad', A, 'Betikler', 'terminal', 'PowerShell betiklerini çalıştırır.', 4, 2, { ops: ['key'], src: ['tasks'], opts: keys([K('Çöpü say', 'terminal', 'cmd', '"Çöpte " + (New-Object -ComObject Shell.Application).NameSpace(10).Items().Count + " öğe"')]), as: 'keys' }),
  // ---- Yayın ----
  w('obs', O, 'OBS', 'camera', 'Yayın ve kayıt durumu, sahneler.', 5, 3, { src: ['obs'], ops: ['obs'], need: 'obs' }),
  w('obs-scenes', O, 'OBS sahneleri', 'layers', 'Sahne değiştir.', 4, 2, { src: ['obs'], ops: ['obs'], need: 'obs' }),
  w('obs-sources', O, 'OBS kaynakları', 'layers', 'Sahnedeki kaynakları göster veya gizle.', 4, 2, { src: ['obs'], ops: ['obs'], need: 'obs' }),
  w('obs-mixer', O, 'OBS sesleri', 'sliders', 'OBS girişlerinin sesi.', 4, 3, { src: ['obs'], ops: ['obs'], need: 'obs' }),
  w('obs-recording', O, 'OBS kayıt ve yayın', 'dot', 'Kayıt, duraklatma ve yayın.', 4, 1, { src: ['obs'], ops: ['obs'], need: 'obs' }),
  w('obs-replay', O, 'OBS tekrar', 'refresh', 'Tekrar arabelleğini başlat ve kaydet.', 3, 1, { src: ['obs'], ops: ['obs'], need: 'obs' }),
  w('obs-transition', O, 'OBS geçişi', 'shuffle', 'Sahne geçişini seç.', 3, 2, { src: ['obs'], ops: ['obs'], need: 'obs' }),
  w('obs-camera', O, 'OBS sanal kamera', 'camera', 'Sanal kamerayı aç veya kapat.', 2, 1, { src: ['obs'], ops: ['obs'], need: 'obs' }),
  // ---- İnternet ----
  w('stocks', I, 'Borsa', 'chart', 'Hisse ve endeks fiyatları, günlük grafik.', 4, 3, { src: ['stocks'], opts: [t('s', 'Semboller (virgülle)', 'XU100.IS, THYAO.IS, AAPL, NVDA')], st: 'ok', why: 'Yahoo Finance\'in resmî olmayan adresini kullanır; fiyatlar gecikmeli olabilir.' }),
  w('exchange', I, 'Döviz', 'coin', 'Avrupa Merkez Bankası günlük kurları.', 3, 2, { src: ['fx'], opts: [t('b', 'Birimler (virgülle)', 'USD, EUR, GBP'), t('q', 'Karşılığı', 'TRY')] }),
  w('crypto', I, 'Kripto', 'coin', 'Fiyat, 24 saatlik değişim ve 7 günlük grafik.', 4, 2, { src: ['crypto'], opts: [t('c', 'CoinGecko adları (virgülle)', 'bitcoin, ethereum, solana'), t('q', 'Birim', 'usd')] }),
  w('hackernews', I, 'Hacker News', 'text', 'Öne çıkan başlıklar; dokununca bilgisayarda açılır.', 4, 3, { src: ['hn'], ops: ['link'] }),
  w('feeds', I, 'Haber akışı', 'rss', 'RSS başlıkları; dokununca bilgisayarda açılır.', 4, 3, { src: ['feeds'], ops: ['link'], opts: [area('u', 'RSS adresleri (her satıra bir tane)', 'https://www.trthaber.com/bilim_teknoloji_articles.rss')] }),
  w('websites', I, 'Site durumu', 'globe', 'Sitelerin ayakta mı, kaç ms\'de cevap veriyor.', 3, 2, { src: ['sites'], opts: [area('u', 'Adresler (her satıra bir tane)', 'https://github.com\nhttps://www.google.com')] }),
  w('image', I, 'Resim', 'image', 'Bir adresteki resim; istersen aralıklarla yenilenir.', 4, 3, { opts: [t('u', 'Resim adresi (https)', ''), n('sec', 'Kaç saniyede bir yenile (0 = hiç)', 0), b('fill', 'Alanı doldur')] }),
  w('html', I, 'Kendi HTML\'in', 'code', 'Kendi HTML, CSS ve JavaScript\'in, korumalı alanda.', 4, 3, { src: ['sys', 'gpu'], opts: [area('h', 'HTML', '<body style="margin:0;height:100vh;display:grid;place-items:center;color:#eee;font:600 22vmin sans-serif"><div id=a>…</div><script>addEventListener("message",e=>{if(e.data.k=="sys")a.textContent="CPU "+e.data.d.cpu+"%"})</script>')] }),
  w('push', I, 'Gönderilen değer', 'down', 'Betiklerinin POST /api/push/<ad> ile yolladığı değer.', 2, 2, { src: ['push'], opts: [t('key', 'Ad', 'deneme'), t('unit', 'Birim', '')] }),
  w('inbox', I, 'Bildirimler', 'bell', 'POST /api/notify ile gelen son mesajlar.', 4, 2, { src: ['inbox'], ops: ['inbox'] }),
  w('mail', I, 'E-posta', 'mail', 'Okunmamış sayısı; iletiler açılmaz.', 2, 2, { src: ['mail'], need: 'mail' }),
  w('slack', I, 'Slack', 'mail', 'Senden bahseden son mesajlar.', 4, 2, { src: ['slack'], need: 'slack' }),
  w('trello', I, 'Trello', 'check', 'Kartların, bitiş tarihine göre.', 4, 3, { src: ['trello'], need: 'trello' }),
  w('steam', I, 'Steam arkadaşları', 'users', 'Kim çevrimiçi, ne oynuyor.', 4, 3, { src: ['steam'], need: 'steam' }),
  w('steam-activity', I, 'Steam hareketleri', 'bell', 'Arkadaşların çevrimiçi oldukça ve oyun açtıkça.', 4, 2, { src: ['steam'], need: 'steam' }),
  // ---- Ev ve sunucular ----
  w('ha', E, 'Home Assistant', 'home', 'Işık, priz, sensör; dokununca açar kapatır.', 4, 3, { src: ['ha'], ops: ['ha'], need: 'ha', opts: [area('e', 'Varlıklar (her satıra bir tane)', 'light.salon\nsensor.sicaklik')] }),
  w('ha-voice', E, 'Eve söyle', 'mic', 'Home Assistant\'a sesle komut ver.', 3, 2, { ops: ['ha'], need: 'ha', st: 'kismi', why: 'Konuşma tanımayı Chrome yapar; cevap yazıyla gelir.' }),
  w('hadash', E, 'Web sayfası', 'home', 'Home Assistant panosu veya başka bir https sayfası.', 6, 4, { opts: [t('u', 'Adres (https)', '')], st: 'kismi', why: 'Sayfa başka sitede gösterilmeye izin vermeli.' }),
  w('mqtt', E, 'MQTT', 'radio', 'Dinlediğin konuların son değerleri.', 3, 2, { src: ['mqtt'], need: 'mqtt', opts: [area('topics', 'Konular (her satıra bir tane)', 'ev/#')] }),
  w('klipper', E, 'Klipper yazıcı', 'printer', 'Baskı ilerlemesi, süre ve sıcaklık.', 4, 2, { src: ['klipper'], need: 'klipper' }),
  w('bambu', E, 'Bambu Lab yazıcı', 'printer', 'Baskı ilerlemesi, katman ve sıcaklık.', 4, 2, { src: ['bambu'], need: 'bambu' }),
  w('octoprint', E, 'OctoPrint yazıcı', 'printer', 'Baskı ilerlemesi, dosya ve sıcaklık.', 4, 2, { src: ['octo'], need: 'octo' }),
  w('truenas', E, 'NAS', 'server', 'TrueNAS havuzları ve uyarıları.', 4, 2, { src: ['nas'], need: 'nas', st: 'kismi', why: 'TrueNAS\'ın REST arayüzünü kullanır; Unraid ve bu arayüzü kaldıran yeni sürümler desteklenmez.' }),
  w('jellyfin', E, 'Jellyfin', 'play', 'Oynatılanlar ve son eklenenler.', 4, 3, { src: ['jelly'], need: 'jelly' }),
  w('camera', E, 'Kamera', 'camera', 'IP kameradan canlı görüntü (RTSP, ffmpeg ile).', 4, 3, { opts: [{ k: 'u', l: 'RTSP adresi', type: 'secret', d: '' }, n('fps', 'Saniyede kare', 5)], st: 'ok', why: 'Bilgisayarda ffmpeg gerekir; sende kurulu.' }),
  // ---- Düzen ----
  w('stack', Y, 'Akıllı yığın', 'layers', 'Birden çok widget\'ı aynı yerde sırayla gösterir.', 4, 2, { opts: [{ k: 'kids', l: 'İçindekiler', type: 'kids', d: ['clock', 'weather'] }, n('sec', 'Kaç saniyede bir değiş', 12)] }),
  w('pagebuttons', Y, 'Sayfa tuşları', 'layout', 'Sayfalar arasında geçiş tuşları.', 5, 1),
];
for (const x of CATALOG) if (x.as === 'keys') x.src = [...x.src, 'appon?', 'scenes?']; // uygulama ve düzen tuşu her tuş ızgarasına konabilir
export const BY = Object.fromEntries(CATALOG.map(x => [x.type, x]));

// Yapılmayanlar ve nedeni
export const SKIPPED = [
  ['guba', 'Stock forum', 'Yalnızca Çin\'deki East Money forumu içindir.'],
  ['discord', 'Discord', 'Discord bu yerel arayüzü yalnızca kayıtlı uygulamalara açıyor; tuşlarla susturma var (Discord tuşları).'],
  ['discord-bar', 'Discord current channel', 'Aynı neden.'], ['discord-chat', 'Discord quick view', 'Aynı neden.'], ['discord-pings', 'Discord ping ticker', 'Aynı neden.'],
  ['equalizer', 'Equalizer', 'Phonebox\'ta da yalnızca Linux\'ta var; Windows\'ta ses sürücüsü kurmak gerekir.'],
  ['external-mixer', 'External mixer', 'Voicemeeter adlı ayrı bir program ister.'],
  ['codexbar', 'CodexBar', 'Ayrı bir programın ekranı.'], ['hermes-office', 'Hermes office', 'Hermes adlı ayrı bir programa bağlı.'],
  ['phone-queue', 'Phone queue', 'Tarayıcı, telefondaki müzik uygulamasının sırasını okuyamaz.'],
];

export const INTEG = {
  ics: ['Takvim (ICS)', 'Google Takvim → Ayarlar → takvimin → "iCal biçiminde gizli adres".', [['urls', 'ICS adresleri (her satıra bir tane)', 'secret-area']]],
  obs: ['OBS Studio', 'OBS → Araçlar → WebSocket Sunucu Ayarları.', [['url', 'Adres', 'text', 'ws://127.0.0.1:4455'], ['pass', 'Parola', 'secret']]],
  spotify: ['Spotify', 'developer.spotify.com üzerinde uygulama aç, yönlendirme adresine http://127.0.0.1:8787/spotify/cb yaz. Denetim için Premium gerekir.', [['cid', 'Client ID', 'text']]],
  github: ['GitHub', 'Ayrıntılı erişim anahtarı (fine-grained token). İş akışı başlatmak için Actions: yazma izni gerekir.', [['token', 'Anahtar', 'secret']]],
  gitea: ['Gitea', '', [['url', 'Adres', 'text'], ['token', 'Anahtar', 'secret']]],
  ha: ['Home Assistant', 'Profilin → Güvenlik → Uzun ömürlü erişim anahtarı.', [['url', 'Adres', 'text', 'http://homeassistant.local:8123'], ['token', 'Anahtar', 'secret']]],
  mail: ['E-posta (IMAP)', 'Gmail için uygulama şifresi gerekir. Yalnızca okunmamış sayısı istenir.', [['host', 'Sunucu', 'text', 'imap.gmail.com'], ['user', 'Kullanıcı', 'text'], ['pass', 'Uygulama şifresi', 'secret']]],
  slack: ['Slack', 'Kendi Slack uygulamanın kullanıcı anahtarı (xoxp, search:read izni).', [['token', 'Anahtar', 'secret']]],
  trello: ['Trello', 'trello.com/power-ups/admin üzerinden.', [['key', 'API anahtarı', 'secret'], ['token', 'Token', 'secret']]],
  steam: ['Steam', 'steamcommunity.com/dev/apikey', [['key', 'Web API anahtarı', 'secret'], ['id', 'SteamID64', 'text']]],
  mqtt: ['MQTT', '', [['host', 'Sunucu', 'text'], ['port', 'Port', 'text', '1883'], ['user', 'Kullanıcı', 'text'], ['pass', 'Parola', 'secret']]],
  klipper: ['Klipper (Moonraker)', '', [['url', 'Adres', 'text', 'http://192.168.1.50:7125'], ['key', 'API anahtarı (varsa)', 'secret']]],
  bambu: ['Bambu Lab', 'Yazıcının ekranında: Ayarlar → LAN modu.', [['host', 'Yazıcının IP adresi', 'text'], ['serial', 'Seri numarası', 'text'], ['code', 'Erişim kodu', 'secret']]],
  octo: ['OctoPrint', '', [['url', 'Adres', 'text'], ['key', 'API anahtarı', 'secret']]],
  nas: ['TrueNAS', '', [['url', 'Adres', 'text'], ['key', 'API anahtarı', 'secret']]],
  jelly: ['Jellyfin', '', [['url', 'Adres', 'text'], ['key', 'API anahtarı', 'secret']]],
  plex: ['Plex', '', [['url', 'Adres', 'text', 'http://127.0.0.1:32400'], ['token', 'Token', 'secret']]],
};

export const KEYTYPES = [['app', 'Uygulama aç (açıksa öne getir)'], ['duzen', 'Ekran düzenini uygula'], ['open', 'Aç (dosya, klasör, site)'], ['keys', 'Klavye kısayolu'], ['text', 'Metin yaz'], ['cmd', 'PowerShell komutu'], ['server', 'Aç/kapa çalışan komut'], ['macro', 'Makro (adım adım)'], ['media', 'Medya tuşu'], ['page', 'Panel sayfasına git (sayfa no)'], ['sound', 'Ses dosyası çal'], ['radio', 'Radyo yayını çal'], ['sys', 'Sistem (kilitle, uyku, kapat)'], ['obs', 'OBS (yayın, kayıt, sahne Adı, tekrar, kamera)'], ['http', 'Web isteği (GET/POST adres)'], ['osc', 'OSC (sunucu:port /adres değer)'], ['midi', 'MIDI (aygıt note|cc no değer)'], ['workflow', 'GitHub iş akışı (sahip/depo dosya dal)']];

// structuredClone yerine: eski telefon tarayıcılarında yok
const kopya = v => v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v;
export const defaults = type => Object.fromEntries((BY[type]?.opts || []).map(o => [o.k, kopya(o.d)]));
