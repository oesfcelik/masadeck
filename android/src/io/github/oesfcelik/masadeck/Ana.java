package io.github.oesfcelik.masadeck;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.net.Uri;
import android.net.http.SslError;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.text.InputFilter;
import android.text.InputType;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.webkit.ConsoleMessage;
import android.webkit.CookieManager;
import android.webkit.PermissionRequest;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.SslErrorHandler;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.net.URISyntaxException;
import java.security.cert.CertificateException;
import java.security.cert.X509Certificate;
import java.util.List;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;

/**
 * Bilgisayar açıkken web panelini tam ekran gösterir, kapalıyken yerine "Bilgisayarı aç" tuşunu koyar.
 * Panelin kendisi bilgisayardan gelir; uygulama yalnızca bulma, eşleştirme ve uyandırma işini yapar.
 */
public final class Ana extends Activity {
    private enum D { ESLE, ARA, AG_YOK, KAPALI, UYANIYOR, YUKLENIYOR, ACIK, KIMLIK, SORUN }

    private static final int MOR = 0xff9b7bff, YAZI = 0xfff1eee8, SOLUK = 0xff9a9aa5, KUTU = 0xff1b1c22, ZEMIN = 0xff0c0d10, KIRMIZI = 0xffff7a7a;
    private static final int DOSYA = 1, MIKROFON = 2;

    private final ScheduledExecutorService is = Executors.newSingleThreadScheduledExecutor();
    private ScheduledFuture<?> sira;
    private SharedPreferences kayit;
    private Ag ag;
    // Aşağıdakiler yalnızca ana iş parçacığında değişir
    private Pc pc;
    private D durum = D.ARA;
    private boolean onde, uyanmadi, eslesiyor;
    private int kacti, tur, sayac, yukNo, cokme;
    private long uyanBas, uyanSon;
    private String mesaj = "", kok = "", sorun = "";

    private FrameLayout govde;
    private WebView web;
    private ScrollView ortu;
    private LinearLayout kutu;
    private GucTusu tus;
    private TextView altYazi;
    private ValueCallback<Uri[]> dosyaBekleyen;
    private PermissionRequest mikrofonBekleyen;
    // Eşleştirme ekranı
    private Ag.Bulunan secili;
    private LinearLayout bulunanlar;
    private EditText kodKutu, adresKutu;
    private TextView hataYazi;
    private Button baglan;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        ag = new Ag(this);
        kayit = getSharedPreferences("masadeck", Context.MODE_PRIVATE);
        pc = Pc.oku(kayit.getString("pc", null));
        govde = new FrameLayout(this);
        govde.setBackgroundColor(ZEMIN);
        webKur();
        ortu = new ScrollView(this);
        ortu.setFillViewport(true);
        ortu.setBackgroundColor(ZEMIN);
        kutu = new LinearLayout(this);
        kutu.setOrientation(LinearLayout.VERTICAL);
        kutu.setGravity(Gravity.CENTER);
        ortu.addView(kutu, new FrameLayout.LayoutParams(-1, -2));
        govde.addView(ortu, new FrameLayout.LayoutParams(-1, -1));
        // Klavye ve çentik eşleştirme ekranının üstünü örtmesin
        ortu.setOnApplyWindowInsetsListener((v, i) -> {
            if (Build.VERSION.SDK_INT >= 30) {
                android.graphics.Insets k = i.getInsets(WindowInsets.Type.ime() | WindowInsets.Type.displayCutout());
                v.setPadding(k.left, k.top, k.right, k.bottom);
            }
            return i;
        });
        setContentView(govde);
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::geri);
        goster(pc == null ? D.ESLE : D.ARA);
    }

    @Override protected void onStart() {
        super.onStart();
        onde = true;
        web.onResume();
        if (durum == D.SORUN) goster(D.ARA);
        kacti = 0;
        sirala(0);
    }

    @Override protected void onStop() {
        onde = false;
        if (sira != null) sira.cancel(false);
        web.onPause();
        super.onStop();
    }

    @Override protected void onDestroy() {
        is.shutdownNow();
        web.destroy();
        super.onDestroy();
    }

    @Override public void onWindowFocusChanged(boolean f) {
        super.onWindowFocusChanged(f);
        if (f) tamEkran();
    }

    @Override public void onConfigurationChanged(android.content.res.Configuration y) {
        super.onConfigurationChanged(y);
        // Tuşun boyu ekrana göre; eşleştirme ekranı yazılan kod silinmesin diye olduğu gibi kalır
        if (durum != D.ESLE && durum != D.ACIK && durum != D.YUKLENIYOR) { kutu.removeAllViews(); goster(durum); }
    }

    @Override public void onBackPressed() { geri(); }

    private void geri() {
        if (durum == D.ACIK && web.canGoBack()) web.goBack(); else moveTaskToBack(true);
    }

    @SuppressWarnings("deprecation")
    private void tamEkran() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c == null) return;
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            c.hide(WindowInsets.Type.systemBars());
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
        }
    }

    // ---- döngü: bilgisayar açık mı? ----

    private void sirala(long ms) {
        if (sira != null) sira.cancel(false);
        if (onde && !is.isShutdown()) sira = is.schedule(() -> runOnUiThread(this::bak), ms, TimeUnit.MILLISECONDS);
    }

    /** Ağ işini arka planda yapar, sonucu ana iş parçacığına verir. Bu arada durum değiştiyse sonuç atılır. */
    private <T> void arkada(java.util.function.Supplier<T> f, java.util.function.Consumer<T> son) {
        if (is.isShutdown()) return;
        int benim = ++tur;
        is.execute(() -> {
            T r = f.get();
            runOnUiThread(() -> { if (benim == tur && !isDestroyed()) son.accept(r); });
        });
    }

    private void bak() {
        if (!onde) return;
        if (eslesiyor) { sirala(1000); return; }
        if (pc == null) {
            arkada(() -> ag.hazir() ? ag.ara(1200) : null, l -> { listele(l); sirala(1500); });
            return;
        }
        Pc p = pc;
        if (durum == D.ACIK) {
            // Çoğu tur yalnızca kapıya bakar; arada bir kimliğe ve eşleşmenin sürdüğüne de bakılır
            boolean tam = sayac++ % 4 == 3;
            arkada(() -> tam ? ag.yokla(p) : ag.kapi(p.ip, p.port, 1500) ? Ag.Sonuc.ACIK : Ag.Sonuc.YOK, v -> {
                if (v == Ag.Sonuc.KALDIRILDI || v == Ag.Sonuc.KIMLIK_DEGISTI) { goster(D.ARA); sirala(0); return; }
                kacti = v == Ag.Sonuc.ACIK ? 0 : kacti + 1;
                if (kacti >= 2) goster(D.KAPALI);
                sirala(kacti == 0 ? 3000 : 400);
            });
            return;
        }
        if (durum == D.SORUN) return;
        if (durum == D.YUKLENIYOR) { sirala(1500); return; }
        boolean yolla = durum == D.UYANIYOR && SystemClock.elapsedRealtime() - uyanSon > 4000;
        boolean uyandirdik = durum == D.UYANIYOR;
        boolean adla = sayac++ % 5 == 0; // ağda olmayan bir adı aramak saniyeler sürebiliyor
        if (yolla) uyanSon = SystemClock.elapsedRealtime();
        arkada(() -> {
            if (!ag.hazir()) return null;
            if (yolla) ag.uyandir(p);
            Ag.Sonuc s = ag.bul(p, adla);
            if (uyandirdik && s == Ag.Sonuc.ACIK) ag.ekraniAc(p);
            return s;
        }, r -> {
            if (r == null) goster(D.AG_YOK);
            else if (r == Ag.Sonuc.ACIK) { sakla(); yukle(); }
            else if (r == Ag.Sonuc.KALDIRILDI) { unut("Bu telefon bilgisayardan kaldırılmış. Yeniden eşleştir."); return; }
            else if (r == Ag.Sonuc.KIMLIK_DEGISTI) goster(D.KIMLIK);
            else if (durum == D.UYANIYOR) {
                long gecen = SystemClock.elapsedRealtime() - uyanBas;
                if (gecen > 150_000) { uyanmadi = true; goster(D.KAPALI); }
                else if (gecen > 20_000) altYazi.setText("Bilgisayar açıldıysa Windows şifreni gir, panel kendiliğinden gelir.");
            } else goster(D.KAPALI);
            sirala(durum == D.UYANIYOR ? 600 : 2000);
        });
    }

    private void uyandir() {
        tus.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
        if (pc.mac.isEmpty()) { altYazi.setText("Bilgisayarın ağ kartı bilinmiyor. Bilgisayar açıkken uygulamayı bir kez aç."); return; }
        uyanmadi = false;
        uyanBas = SystemClock.elapsedRealtime();
        uyanSon = 0;
        goster(D.UYANIYOR);
        sirala(0);
    }

    private void sakla() { kayit.edit().putString("pc", pc.yaz()).apply(); }

    private void unut(String neden) {
        pc = null;
        kayit.edit().remove("pc").apply();
        CookieManager.getInstance().removeAllCookies(null);
        web.loadUrl("about:blank");
        mesaj = neden;
        goster(D.ESLE);
        sirala(0);
    }

    // ---- panel ----

    @SuppressLint("SetJavaScriptEnabled")
    private void webKur() {
        web = new WebView(this);
        web.setBackgroundColor(ZEMIN);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setTextZoom(100);
        s.setUserAgentString(s.getUserAgentString() + " MasaDeckUygulama/1");
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q) {
                if (!q.isForMainFrame() || q.getUrl().toString().startsWith(kok)) return false;
                if (q.hasGesture()) disariAc(q.getUrl());
                return true;
            }

            // Sertifika bilgisayarın kendi ürettiği; yalnızca eşleştirirken görülenin aynısı kabul edilir
            @Override public void onReceivedSslError(WebView v, SslErrorHandler h, SslError e) {
                X509Certificate c = e.getCertificate().getX509Certificate();
                boolean bizim = false;
                try {
                    bizim = pc != null && c != null && e.getUrl() != null && ayniKapi(Uri.parse(e.getUrl())) && pc.iz.equals(Ag.izi(c));
                } catch (CertificateException x) { /* okunamayan sertifika kabul edilmez */ }
                if (bizim) { h.proceed(); return; }
                h.cancel();
                sorun = "Güvenlik sertifikası bilgisayarınkiyle aynı değil. VPN ya da reklam engelleyici açıksa kapatıp dene.";
            }

            @Override public void onReceivedError(WebView v, WebResourceRequest q, WebResourceError e) {
                if (q.isForMainFrame() && (durum == D.YUKLENIYOR || durum == D.ACIK)) { goster(D.ARA); sirala(1000); }
            }

            @Override public void onPageFinished(WebView v, String u) {
                if (!u.startsWith(kok) || (durum != D.YUKLENIYOR && durum != D.ACIK)) return;
                web.clearHistory();
                if (durum == D.ACIK) cizildiMi(++yukNo, SystemClock.elapsedRealtime(), 0); // panel yeni sürüm için kendini yeniledi
            }

            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                govde.removeView(web);
                web.destroy();
                webKur();
                if (pc == null) return true;
                if (++cokme >= 3) { sorun = "Panel bu telefonda kapanıp duruyor."; goster(D.SORUN); return true; }
                goster(D.ARA);
                sirala(0);
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onConsoleMessage(ConsoleMessage m) {
                if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR && sorun.isEmpty()) sorun = m.message();
                return false;
            }

            @Override public void onPermissionRequest(PermissionRequest q) {
                boolean ses = q.getResources().length == 1 && PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(q.getResources()[0]);
                if (!ses || !ayniKapi(q.getOrigin())) { q.deny(); return; }
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) { q.grant(q.getResources()); return; }
                if (mikrofonBekleyen != null) mikrofonBekleyen.deny();
                mikrofonBekleyen = q;
                requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, MIKROFON);
            }

            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> f, FileChooserParams p) {
                if (dosyaBekleyen != null) dosyaBekleyen.onReceiveValue(null);
                dosyaBekleyen = f;
                Intent i = p.createIntent();
                if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try {
                    startActivityForResult(i, DOSYA);
                } catch (ActivityNotFoundException e) {
                    dosyaBekleyen = null;
                    f.onReceiveValue(null);
                }
                return true;
            }
        });
        govde.addView(web, 0, new FrameLayout.LayoutParams(-1, -1));
    }

    private boolean ayniKapi(Uri u) { return pc != null && pc.ip.equals(u.getHost()) && pc.port == u.getPort(); }

    private void yukle() {
        kok = "https://" + pc.ip + ":" + pc.port + "/";
        CookieManager.getInstance().setCookie(kok, "masa=" + pc.jeton + "; Path=/; Max-Age=31536000; Secure; HttpOnly; SameSite=Strict");
        sorun = "";
        goster(D.YUKLENIYOR);
        web.loadUrl(kok);
        cizildiMi(++yukNo, SystemClock.elapsedRealtime(), System.currentTimeMillis());
    }

    /** Sayfanın inmesi yetmez: panel gerçekten çizilene kadar bekler, çizilmezse siyah ekran yerine nedenini gösterir. */
    private void cizildiMi(int no, long bas, long saat) {
        if (no != yukNo || isDestroyed() || (durum != D.YUKLENIYOR && durum != D.ACIK)) return;
        // saat: bir önceki sayfadan kalan panel yenisi sanılmasın
        web.evaluateJavascript("performance.timeOrigin>=" + (saat - 50) + "&&!!document.querySelector('.pages,.pair,.sorun')", v -> {
            if (no != yukNo || isDestroyed() || (durum != D.YUKLENIYOR && durum != D.ACIK)) return;
            if ("true".equals(v)) {
                if (durum == D.YUKLENIYOR) { kacti = 0; goster(D.ACIK); sirala(3000); }
            } else if (SystemClock.elapsedRealtime() - bas > 25_000) goster(D.SORUN);
            else govde.postDelayed(() -> cizildiMi(no, bas, saat), 200);
        });
    }

    private static String webSurum() {
        PackageInfo p = WebView.getCurrentWebViewPackage();
        return p == null ? "?" : p.versionName;
    }

    /** Telefon uygulamaları widget'ı ve dış bağlantılar. Bağlantı, uygulamaların dışa kapalı ekranlarını açamaz. */
    private void disariAc(Uri u) {
        try {
            Intent i;
            if ("intent".equals(u.getScheme())) {
                i = Intent.parseUri(u.toString(), Intent.URI_INTENT_SCHEME);
                if (Intent.ACTION_MAIN.equals(i.getAction()) && i.getPackage() != null) i = getPackageManager().getLaunchIntentForPackage(i.getPackage());
                else { i.setComponent(null); i.setSelector(null); i.addCategory(Intent.CATEGORY_BROWSABLE); i.setFlags(0); }
            } else if ("https".equals(u.getScheme()) || "http".equals(u.getScheme())) {
                i = new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE);
            } else return;
            if (i == null) throw new ActivityNotFoundException();
            startActivity(i);
        } catch (URISyntaxException | ActivityNotFoundException | SecurityException e) {
            android.widget.Toast.makeText(this, "Bu telefonda açılamadı", android.widget.Toast.LENGTH_SHORT).show();
        }
    }

    @Override protected void onActivityResult(int k, int s, Intent d) {
        super.onActivityResult(k, s, d);
        if (k != DOSYA || dosyaBekleyen == null) return;
        Uri[] l = WebChromeClient.FileChooserParams.parseResult(s, d);
        if (s == RESULT_OK && d != null && d.getClipData() != null) {
            l = new Uri[d.getClipData().getItemCount()];
            for (int i = 0; i < l.length; i++) l[i] = d.getClipData().getItemAt(i).getUri();
        }
        dosyaBekleyen.onReceiveValue(l);
        dosyaBekleyen = null;
    }

    @Override public void onRequestPermissionsResult(int k, String[] p, int[] s) {
        super.onRequestPermissionsResult(k, p, s);
        if (k != MIKROFON || mikrofonBekleyen == null) return;
        if (s.length > 0 && s[0] == PackageManager.PERMISSION_GRANTED) mikrofonBekleyen.grant(mikrofonBekleyen.getResources()); else mikrofonBekleyen.deny();
        mikrofonBekleyen = null;
    }

    // ---- ekranlar ----

    private void goster(D yeni) {
        boolean ayni = yeni == durum && kutu.getChildCount() > 0;
        D eski = durum;
        durum = yeni;
        if (yeni != eski) android.util.Log.i("MasaDeck", eski + " > " + yeni + (yeni == D.SORUN ? ": " + sorun : ""));
        if (yeni == D.ACIK || yeni == D.UYANIYOR) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        else if (yeni != D.YUKLENIYOR) getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (yeni == D.ACIK) {
            tamEkran();
            ortu.animate().alpha(0).setDuration(250).withEndAction(() -> { if (durum == D.ACIK) { ortu.setVisibility(View.GONE); kutu.removeAllViews(); } });
            return;
        }
        ortu.animate().cancel();
        ortu.setAlpha(1);
        ortu.setVisibility(View.VISIBLE);
        if (ayni) return;
        // Uyandırma ekranından panele geçerken tuş yerinde kalsın, ekran sıçramasın
        if (yeni == D.YUKLENIYOR && eski == D.UYANIYOR && kutu.getChildCount() > 0) { altYazi.setText("Bilgisayar açıldı"); return; }
        kutu.removeAllViews();
        kutu.setPadding(dp(24), dp(16), dp(24), dp(16));
        if (yeni == D.ESLE) { esleEkrani(); return; }
        kutu.addView(yazi(pc.ad, 26, YAZI, true));
        String alt = "";
        switch (yeni) {
            case KAPALI: alt = uyanmadi ? "Bilgisayar uyanmadı. Bilgisayardaki MasaDeck'te Telefonlar bölümü hangi ayarın eksik olduğunu gösterir." : "Kapalı ya da uykuda"; break;
            case UYANIYOR: break;
            case AG_YOK: alt = "Telefon Wi-Fi'a bağlı değil. Bilgisayarla aynı ağa bağlan."; break;
            case KIMLIK: alt = "Bu bilgisayarın güvenlik sertifikası değişmiş. Sertifika süresi dolunca veya MasaDeck yeniden kurulunca olur. Öyleyse yeniden eşleştir."; break;
            case SORUN: alt = "Bilgisayar bulundu ama panel açılmadı. Bilgisayarda MasaDeck'i kapatıp aç, Play Store'dan \"Android System WebView\" uygulamasını güncelle, sonra yeniden dene.\n\nWebView " + webSurum() + (sorun.isEmpty() ? "" : "\n" + (sorun.length() > 200 ? sorun.substring(0, 200) : sorun)); break;
            default: alt = "Aranıyor…";
        }
        altYazi = yazi(alt, 15, SOLUK, false);
        if (yeni == D.KAPALI || yeni == D.UYANIYOR) {
            tus = new GucTusu(this);
            tus.uyaniyor(yeni == D.UYANIYOR);
            tus.setOnClickListener(v -> uyandir());
            int b = dp(Math.min(260, Math.max(120, getResources().getConfiguration().screenHeightDp - 225)));
            kutu.addView(tus, new LinearLayout.LayoutParams(b, b));
            TextView ad = yazi(yeni == D.UYANIYOR ? "Uyandırılıyor…" : "Bilgisayarı aç", 20, YAZI, true);
            if (yeni == D.KAPALI) { ad.setOnClickListener(v -> uyandir()); ad.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO); }
            kutu.addView(ad);
        }
        kutu.addView(altYazi, satir(8));
        if (yeni == D.SORUN) {
            Button d = tusYap("Yeniden dene", true);
            d.setOnClickListener(v -> { cokme = 0; goster(D.ARA); sirala(0); });
            LinearLayout.LayoutParams l = new LinearLayout.LayoutParams(-2, dp(48));
            l.topMargin = dp(18);
            kutu.addView(d, l);
        }
        if (yeni != D.YUKLENIYOR) {
            boolean iptal = yeni == D.UYANIYOR;
            Button y = tusYap(iptal ? "Vazgeç" : "Yeniden eşleştir", false);
            y.setOnClickListener(v -> { if (iptal) goster(D.KAPALI); else unut(""); });
            LinearLayout.LayoutParams l = new LinearLayout.LayoutParams(-2, dp(48));
            l.topMargin = dp(18);
            kutu.addView(y, l);
        }
    }

    private void esleEkrani() {
        secili = null;
        kutu.addView(yazi("Bilgisayarına bağlan", 26, YAZI, true));
        kutu.addView(yazi("Bilgisayarda MasaDeck'i aç, \"Telefon ekle\"ye bas ve çıkan kodu buraya yaz.", 15, SOLUK, false), satir(8));
        bulunanlar = new LinearLayout(this);
        bulunanlar.setOrientation(LinearLayout.VERTICAL);
        kutu.addView(bulunanlar, satir(18));
        adresKutu = alan("Bilgisayarın adresi, ör. 192.168.1.20", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        adresKutu.setVisibility(View.GONE);
        kutu.addView(adresKutu, satir(10));
        kodKutu = alan("Kod", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS);
        kodKutu.setFilters(new InputFilter[]{new InputFilter.AllCaps(), new InputFilter.LengthFilter(9)});
        kodKutu.setTextSize(24);
        kodKutu.setLetterSpacing(.2f);
        kodKutu.setImeOptions(EditorInfo.IME_ACTION_GO | EditorInfo.IME_FLAG_NO_EXTRACT_UI);
        kodKutu.setOnEditorActionListener((v, a, e) -> { esle(); return true; });
        kutu.addView(kodKutu, satir(10));
        hataYazi = yazi(mesaj, 15, KIRMIZI, false);
        hataYazi.setVisibility(mesaj.isEmpty() ? View.GONE : View.VISIBLE);
        mesaj = "";
        kutu.addView(hataYazi, satir(10));
        baglan = tusYap("Bağlan", true);
        baglan.setOnClickListener(v -> esle());
        LinearLayout.LayoutParams l = satir(14);
        l.height = dp(54);
        kutu.addView(baglan, l);
        Button elle = tusYap("Adresi elle yaz", false);
        elle.setOnClickListener(v -> { adresKutu.setVisibility(View.VISIBLE); adresKutu.requestFocus(); elle.setVisibility(View.GONE); });
        LinearLayout.LayoutParams m = new LinearLayout.LayoutParams(-2, dp(48));
        m.topMargin = dp(8);
        kutu.addView(elle, m);
        listele(null);
    }

    private void listele(List<Ag.Bulunan> l) {
        if (durum != D.ESLE || bulunanlar == null) return;
        if (l != null && !l.isEmpty()) {
            Ag.Bulunan eski = secili;
            secili = l.get(0);
            for (Ag.Bulunan b : l) if (eski != null && b.ip.equals(eski.ip)) secili = b;
        } else if (secili != null) return; // bir tur cevap gelmedi diye seçim silinmesin
        bulunanlar.removeAllViews();
        if (secili == null) { bulunanlar.addView(yazi("Ağda bilgisayar aranıyor…", 15, SOLUK, false)); return; }
        for (Ag.Bulunan b : l) {
            Button t = tusYap(b.ad, b == secili && l.size() > 1);
            t.setOnClickListener(v -> { secili = b; listele(l); });
            LinearLayout.LayoutParams y = satir(6);
            y.height = dp(48);
            bulunanlar.addView(t, y);
        }
    }

    private void esle() {
        if (eslesiyor) return; // klavyedeki Enter iki kez haber verebiliyor
        String host, adres = adresKutu.getText().toString().trim().replaceFirst("^https?://", "").replaceFirst("/.*$", "");
        int port = 8788;
        if (!adres.isEmpty()) {
            String[] p = adres.split(":");
            host = p[0];
            if (p.length > 1) try { port = Integer.parseInt(p[1]); } catch (NumberFormatException e) { hata("Adres anlaşılmadı"); return; }
            if (port < 1 || port > 65535 || !host.matches("[A-Za-z0-9.-]+")) { hata("Adres anlaşılmadı"); return; }
        } else if (secili != null) { host = secili.ip; port = secili.port; }
        else { hata("Bilgisayar bulunamadı. MasaDeck açık mı, telefon aynı Wi-Fi'da mı?"); return; }
        String kod = kodKutu.getText().toString(), telefon = Build.MANUFACTURER.substring(0, 1).toUpperCase(java.util.Locale.ROOT) + Build.MANUFACTURER.substring(1) + " " + Build.MODEL + " (uygulama)";
        int kapi = port;
        if (sira != null) sira.cancel(false);
        eslesiyor = true;
        baglan.setEnabled(false);
        baglan.setText("Bağlanıyor…");
        hataYazi.setVisibility(View.GONE);
        this.<Object>arkada(() -> {
            try { return ag.esle(host, kapi, kod, telefon); } catch (Ag.Hata e) { return e; }
        }, r -> {
            eslesiyor = false;
            baglan.setEnabled(true);
            baglan.setText("Bağlan");
            if (r instanceof Ag.Hata) { hata(((Ag.Hata) r).getMessage()); sirala(1500); return; }
            getSystemService(InputMethodManager.class).hideSoftInputFromWindow(kodKutu.getWindowToken(), 0);
            pc = (Pc) r;
            sakla();
            yukle();
            sirala(1500);
        });
    }

    private void hata(String m) { hataYazi.setText(m); hataYazi.setVisibility(View.VISIBLE); }

    // ---- görünüm parçaları ----

    private int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    private LinearLayout.LayoutParams satir(int ust) {
        int en = dp(Math.min(440, getResources().getConfiguration().smallestScreenWidthDp - 48));
        LinearLayout.LayoutParams l = new LinearLayout.LayoutParams(en, ViewGroup.LayoutParams.WRAP_CONTENT);
        l.topMargin = dp(ust);
        return l;
    }

    private TextView yazi(String s, int boy, int renk, boolean kalin) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(boy);
        t.setTextColor(renk);
        t.setGravity(Gravity.CENTER);
        t.setLineSpacing(0, 1.2f);
        if (kalin) t.setTypeface(Typeface.create("sans-serif-medium", Typeface.NORMAL));
        return t;
    }

    private Button tusYap(String s, boolean ana) {
        Button b = new Button(this);
        b.setText(s);
        b.setAllCaps(false);
        b.setTextSize(16);
        b.setTextColor(ana ? ZEMIN : YAZI);
        b.setStateListAnimator(null);
        b.setPadding(dp(20), 0, dp(20), 0);
        GradientDrawable g = new GradientDrawable();
        g.setColor(ana ? MOR : KUTU);
        g.setCornerRadius(dp(14));
        b.setBackground(new RippleDrawable(ColorStateList.valueOf(0x40ffffff), g, null));
        return b;
    }

    private EditText alan(String ipucu, int tur) {
        EditText e = new EditText(this);
        e.setHint(ipucu);
        e.setHintTextColor(SOLUK);
        e.setTextColor(Color.WHITE);
        e.setInputType(tur);
        e.setGravity(Gravity.CENTER);
        e.setSingleLine(true);
        GradientDrawable g = new GradientDrawable();
        g.setColor(KUTU);
        g.setCornerRadius(dp(14));
        e.setBackground(g);
        e.setPadding(dp(16), dp(12), dp(16), dp(12));
        return e;
    }
}
