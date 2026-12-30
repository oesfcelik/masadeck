// Panel açılamazsa ekran siyah kalmasın: nedenini ve ne yapılacağını söyler.
// Eski telefon tarayıcılarında da çalışması için bilerek eski yazımla ve modülsüz yazıldı.
(function () {
  var hata = '', bitti = false, UA = navigator.userAgent, uyg = /MasaDeckUygulama/.test(UA), surum = +((UA.match(/Chrome\/(\d+)/) || [])[1] || 0), EN_AZ = 80;
  var acik = function () { return !!document.querySelector('.pages,.pair'); };
  function ekle(k, tag, metin, sinif) { var e = document.createElement(tag); e.textContent = metin; if (sinif) e.className = sinif; k.appendChild(e); return e; }
  function soyle() {
    if (bitti || acik()) return; bitti = true;
    var app = document.getElementById('app'), k = document.createElement('div'), eski = surum && (surum < EN_AZ || surum < 105 && /SyntaxError/.test(hata)), ad = uyg ? 'Android System WebView' : 'Chrome'; if (!app) return;
    k.className = 'sorun'; k.setAttribute('role', 'alert');
    ekle(k, 'h1', eski ? 'Telefonun ' + ad + ' sürümü eski' : 'Panel açılamadı');
    ekle(k, 'p', eski ? 'Paneli bu parça gösteriyor. Play Store\'dan "' + ad + '" uygulamasını güncelle, sonra yeniden dene.' : 'Telefon bilgisayara ulaştı ama panel yüklenmedi. Yeniden dene. Düzelmezse bilgisayarda MasaDeck\'i kapatıp aç.', 'mu');
    if (eski) { var a = ekle(k, 'a', 'Play Store\'da aç', 'key on'); a.href = 'https://play.google.com/store/apps/details?id=' + (uyg ? 'com.google.android.webview' : 'com.android.chrome'); }
    ekle(k, 'button', 'Yeniden dene', 'key').onclick = function () { location.reload(); };
    ekle(k, 'small', ad + ' ' + (surum || '?') + (hata ? ' · ' + hata : '')); // sorunu bildirenin ekran görüntüsünden neden anlaşılsın
    app.innerHTML = ''; app.appendChild(k);
  }
  function yaz(m) { if (!hata) hata = String(m).slice(0, 160); }
  addEventListener('error', function (e) { var t = e.target; if (t && t !== window && t.tagName) { if (t.tagName === 'SCRIPT') { yaz('Dosya inmedi: ' + String(t.src).replace(/^https?:\/\/[^/]+/, '')); setTimeout(soyle, 0); } return; } yaz(e.message); if (!acik()) setTimeout(soyle, 0); }, true);
  addEventListener('unhandledrejection', function (e) { yaz(e.reason && e.reason.message || e.reason); });
  addEventListener('acilmadi', function (e) { yaz(e.detail && e.detail.message || 'Bağlantı kurulamadı'); setTimeout(soyle, 0); });
  setTimeout(soyle, 12000); // panel bundan sonra gelirse bu yazının yerine çizilir
})();
