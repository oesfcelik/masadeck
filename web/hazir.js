// Hazır sayfalar (widget: tür, x, y, en, boy, ayar) ve hazır kurallar. Düzenleyicideki "+" bunları gösterir.
export const PAGES = [
  { n: 'Boş sayfa', d: 'Kendin doldur.', w: [] },
  { n: 'Uygulamalar', d: 'Uygulamaların kendi simgeleriyle. Dokun açılsın, basılı tut başka ekrana gönder.', w: [['app-dock', 0, 0, 9, 6], ['apps', 9, 0, 3, 6]] },
  { n: 'Düzenler', d: 'Tek dokunuşla bütün pencereler yerine. Hangi uygulama nerede duracak, Ekranlar bölümünden seçilir.', w: [['window-layouts', 0, 0, 7, 6], ['window-throw', 7, 0, 5, 6]] },
  { n: 'Çekim', d: 'Prompter, klaket, ışık ve çekim öncesi liste. Telefonu kameranın yanına koy.', w: [['prompter', 0, 0, 5, 4], ['slate', 5, 0, 4, 4], ['light', 9, 0, 3, 2], ['drop', 9, 2, 3, 2], ['checklist', 0, 4, 5, 2, { items: 'Batarya dolu\nKart boş\nMikrofon açık\nBeyaz ayarı\nLens temiz\nTelefon sessizde' }], ['sun', 5, 4, 4, 2], ['battery', 9, 4, 3, 2]] },
  { n: 'Kurgu', d: 'Topuz, öndeki programa göre tuşlar ve biten videolar.', w: [['jog', 0, 0, 6, 4], ['renders', 6, 0, 6, 4], ['app-console', 0, 4, 7, 2], ['gauge', 7, 4, 2, 2, { m: 'gpu' }], ['audio-meter', 9, 4, 3, 1], ['media-remote', 9, 5, 3, 1]] },
  { n: 'Uzaktan', d: 'Masadan kalkınca: canlı ekran, yapay zekâ oturumları, dosya gönderme, kilit ve kapatma.', w: [['screen', 0, 0, 7, 4], ['sessions', 7, 0, 5, 2], ['drop', 7, 2, 5, 2], ['media', 0, 4, 5, 2], ['power-controls', 5, 4, 7, 1], ['system-keys', 5, 5, 3, 1], ['desktops', 8, 5, 4, 1]] },
  { n: 'Müzik', d: 'Çalan parça, sözleri, spektrum ve her uygulamanın sesi.', w: [['media', 0, 0, 7, 2], ['lyrics', 0, 2, 7, 4], ['spectrum', 7, 0, 5, 2], ['audio-mixer', 7, 2, 4, 4], ['volume', 11, 2, 1, 4]] },
  { n: 'Yayın', d: 'Sahneler, kayıt, sesler ve ses tahtası.', need: 'obs', w: [['obs-scenes', 0, 0, 6, 3], ['soundboard', 0, 3, 6, 3], ['obs-recording', 6, 0, 6, 1], ['obs-mixer', 6, 1, 4, 3], ['onair', 10, 1, 2, 1], ['mics-camera-off', 10, 2, 2, 2], ['audio-meter', 6, 4, 3, 1], ['obs-replay', 6, 5, 3, 1], ['gauge', 9, 4, 3, 2, { m: 'cpu' }]] },
  { n: 'Oyun', d: 'Süre, ekran kartı, sıcaklık ve Discord susturma.', w: [['games', 0, 0, 5, 2], ['media', 0, 2, 5, 2], ['discord-controls', 0, 4, 5, 1], ['audio-ducking', 0, 5, 5, 1], ['gpu', 5, 0, 4, 3], ['gauge', 9, 0, 3, 3, { m: 'cpu' }], ['chart', 5, 3, 7, 3, { m: 'gputemp', m2: 'gpu' }]] },
  { n: 'Toplantı', d: 'Bas konuş, mikrofon ve kamera tuşları, süre ve not.', w: [['push-to-talk', 0, 0, 3, 3], ['meeting-controls', 3, 0, 6, 3], ['meeting-timer', 9, 0, 3, 3], ['onair', 0, 3, 3, 1], ['panic-mute', 0, 4, 3, 2], ['note', 3, 3, 5, 3], ['meeting-status', 8, 3, 4, 3]] },
  { n: 'Gece', d: 'Büyük saat, alarm, müzik uyku sayacı ve yarının havası.', w: [['clock', 0, 0, 8, 3], ['moon', 8, 0, 4, 3], ['alarm', 0, 3, 3, 3], ['media-sleep', 3, 3, 4, 3], ['forecast', 7, 3, 5, 2], ['power-controls', 7, 5, 5, 1]] },
];
// Bu türler panelde zaten varsa yeni sayfadaki kopyası da aynı ayarla gelir (klasörü ikinci kez yazdırmasın)
export const SAME = ['renders', 'drop', 'jog', 'app-console', 'screen'];
const page = (l, t) => String(Math.max(1, l.findIndex(p => p.widgets.some(w => w.type === t)) + 1));
export const RULES = [
  ['Video bitince ses çal', () => ({ when: { k: 'render' }, do: { k: 'key', t: 'sound', v: 'C:\\Windows\\Media\\tada.wav' } })],
  ['Claude bitirince haber ver', () => ({ when: { k: 'ai' }, do: { k: 'note', v: 'Claude işini bitirdi' } })],
  ['Premiere öne gelince kurgu sayfası', l => ({ when: { k: 'app', v: 'premiere' }, do: { k: 'page', v: page(l, 'jog') } })],
  ['Telefon ters çevrilince müzik dursun', () => ({ when: { k: 'face' }, do: { k: 'key', t: 'media', v: 'duraklat' } })],
  ['Telefon düz çevrilince müzik sürsün', () => ({ when: { k: 'up' }, do: { k: 'key', t: 'media', v: 'devam' } })],
  ['Ekran kartı ısınınca haber ver', () => ({ when: { k: 'metric', m: 'gputemp', op: '>', v: '80' }, do: { k: 'note', v: 'Ekran kartı 80 dereceyi geçti' } })],
];
