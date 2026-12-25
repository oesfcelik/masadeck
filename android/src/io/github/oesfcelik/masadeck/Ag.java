package io.github.oesfcelik.masadeck;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;

import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.Socket;
import java.net.SocketTimeoutException;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.security.cert.CertificateException;
import java.security.cert.X509Certificate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import javax.net.ssl.HttpsURLConnection;
import javax.net.ssl.SSLContext;
import javax.net.ssl.TrustManager;
import javax.net.ssl.X509TrustManager;

/** Yerel ağ işleri: bilgisayarı bulma, eşleştirme, uyandırma. Hepsi arka planda çağrılır. */
final class Ag {
    static final class Hata extends Exception {
        Hata(String m) { super(m); }
    }

    static final class Bulunan {
        final String ad, ip;
        final int port;
        Bulunan(String ad, String ip, int port) { this.ad = ad; this.ip = ip; this.port = port; }
    }

    private static final class Cevap {
        int kod;
        String govde, cerez, iz;
        JSONObject json() throws JSONException { return new JSONObject(govde); }
    }

    enum Sonuc { ACIK, YOK, KALDIRILDI, KIMLIK_DEGISTI }

    private final ConnectivityManager cm;

    Ag(Context c) { cm = c.getSystemService(ConnectivityManager.class); }

    /** Wi-Fi var mı? İnternetsiz Wi-Fi'da Android mobil veriyi seçer; o zaman uygulamayı Wi-Fi'a bağlar. */
    boolean hazir() {
        Network etkin = cm.getActiveNetwork(), wifi = null;
        if (yerel(etkin)) { cm.bindProcessToNetwork(null); return true; }
        for (Network n : cm.getAllNetworks()) {
            NetworkCapabilities y = cm.getNetworkCapabilities(n);
            if (yerel(n) && y.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN)) wifi = n;
        }
        cm.bindProcessToNetwork(wifi);
        return wifi != null;
    }

    private boolean yerel(Network n) {
        NetworkCapabilities y = n == null ? null : cm.getNetworkCapabilities(n);
        return y != null && (y.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) || y.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET));
    }

    // ---- bulma ----

    private static Set<InetAddress> yayinAdresleri() throws IOException {
        Set<InetAddress> l = new LinkedHashSet<>();
        for (NetworkInterface a : Collections.list(NetworkInterface.getNetworkInterfaces())) {
            if (!a.isUp() || a.isLoopback() || a.isPointToPoint()) continue;
            for (InterfaceAddress i : a.getInterfaceAddresses()) if (i.getBroadcast() != null && i.getAddress().isSiteLocalAddress()) l.add(i.getBroadcast());
        }
        l.add(InetAddress.getByName("255.255.255.255"));
        return l;
    }

    List<Bulunan> ara(int ms) {
        Map<String, Bulunan> l = new LinkedHashMap<>();
        try (DatagramSocket s = new DatagramSocket()) {
            s.setBroadcast(true);
            byte[] soru = "MASADECK?".getBytes(StandardCharsets.US_ASCII);
            for (InetAddress a : yayinAdresleri()) {
                try { s.send(new DatagramPacket(soru, soru.length, a, 8788)); } catch (IOException e) { /* bu ağdan yollanamıyor, diğerleri denenir */ }
            }
            long son = System.nanoTime() + ms * 1_000_000L;
            for (;;) {
                int kalan = (int) ((son - System.nanoTime()) / 1_000_000L);
                if (kalan <= 0) break;
                s.setSoTimeout(kalan);
                DatagramPacket p = new DatagramPacket(new byte[512], 512);
                try { s.receive(p); } catch (SocketTimeoutException e) { break; }
                try {
                    JSONObject j = new JSONObject(new String(p.getData(), 0, p.getLength(), StandardCharsets.UTF_8));
                    String ip = p.getAddress().getHostAddress();
                    if (j.optInt("masadeck") == 1) l.put(ip, new Bulunan(j.getString("n"), ip, j.getInt("p")));
                } catch (JSONException e) { /* başka bir programın paketi */ }
            }
        } catch (IOException e) { /* ağ yok: liste boş döner */ }
        return new ArrayList<>(l.values());
    }

    boolean kapi(String host, int port, int ms) {
        try (Socket s = new Socket()) {
            s.connect(new InetSocketAddress(host, port), ms);
            return true;
        } catch (IOException e) {
            return false;
        }
    }

    /** Bilgisayarı son bilinen IP'de, adında, sonra ağda sorarak arar. Bulursa p.ip güncellenir. */
    Sonuc bul(Pc p, boolean adla) {
        Sonuc r = dene(p, p.ip, p.port);
        if (r != Sonuc.YOK && r != Sonuc.KIMLIK_DEGISTI) return r;
        Sonuc enIyi = r;
        for (Bulunan b : ara(700)) {
            if (!b.ad.equalsIgnoreCase(p.ad)) continue;
            r = dene(p, b.ip, b.port);
            if (r == Sonuc.ACIK || r == Sonuc.KALDIRILDI) return r;
            if (r == Sonuc.KIMLIK_DEGISTI) enIyi = r;
        }
        if (adla && enIyi == Sonuc.YOK && !p.yerel.isEmpty()) {
            try {
                r = dene(p, InetAddress.getByName(p.yerel).getHostAddress(), p.port);
                if (r == Sonuc.ACIK || r == Sonuc.KALDIRILDI) return r;
            } catch (IOException e) { /* ad çözülemedi */ }
        }
        return enIyi;
    }

    /** Bilinen adresteki, gerçekten bizim bilgisayarımız mı ve bu telefonu hâlâ tanıyor mu? */
    Sonuc yokla(Pc p) { return dene(p, p.ip, p.port); }

    private Sonuc dene(Pc p, String ip, int port) {
        if (ip.isEmpty() || ip.contains(":")) return Sonuc.YOK;
        try {
            Cevap c = istek(ip, port, "/api/me", null, p.jeton, p.iz);
            if (c.kod != 200) return Sonuc.YOK;
            if (!c.json().optBoolean("ok")) return Sonuc.KALDIRILDI;
            p.ip = ip;
            p.port = port;
            bilgi(p);
            return Sonuc.ACIK;
        } catch (IzUymadi e) {
            return Sonuc.KIMLIK_DEGISTI;
        } catch (IOException | JSONException e) {
            return Sonuc.YOK;
        }
    }

    private void bilgi(Pc p) throws IOException, JSONException {
        Cevap c = istek(p.ip, p.port, "/api/uyandir", null, p.jeton, p.iz);
        if (c.kod != 200) return;
        JSONObject j = c.json();
        p.ad = j.getString("n");
        p.yerel = j.getString("ad");
        List<String> m = Pc.liste(j.getJSONArray("macs"));
        if (!m.isEmpty()) p.mac = m;
    }

    // ---- eşleştirme ----

    Pc esle(String host, int port, String kod, String telefon) throws Hata {
        kod = kod.toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]", "");
        if (kod.length() != 8) throw new Hata("Kod 8 karakter olmalı");
        try {
            // Kod yollanmadan önce karşıdaki, kodu bildiğini ve bu sertifikanın kendisinin olduğunu kanıtlar.
            byte[] n = new byte[16];
            new SecureRandom().nextBytes(n);
            Cevap c = istek(host, port, "/api/kanit?n=" + hex(n), null, null, null);
            if (c.kod == 404) throw new Hata("Bilgisayardaki MasaDeck eski. Önce onu güncelle.");
            if (c.kod != 200) throw new Hata(c.json().optString("e", "Eşleştirme açık değil"));
            byte[] iz = coz(c.iz), tuz = new byte[n.length + iz.length];
            System.arraycopy(n, 0, tuz, 0, n.length);
            System.arraycopy(iz, 0, tuz, n.length, iz.length);
            byte[] k = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(new PBEKeySpec(kod.toCharArray(), tuz, 200000, 256)).getEncoded();
            if (!MessageDigest.isEqual(k, coz(c.json().getString("k")))) throw new Hata("Kod yanlış. Bilgisayardaki kodu yeniden yaz.");
            Pc p = new Pc();
            p.ip = InetAddress.getByName(host).getHostAddress();
            p.port = port;
            p.iz = c.iz;
            c = istek(p.ip, port, "/api/pair", new JSONObject().put("code", kod).put("name", telefon).toString(), null, p.iz);
            if (c.kod != 200 || c.cerez == null) throw new Hata(c.json().optString("e", "Eşleştirilemedi"));
            p.jeton = c.cerez;
            bilgi(p);
            return p;
        } catch (IOException e) {
            throw new Hata("Bilgisayara ulaşılamadı. İkisi aynı ağda mı?");
        } catch (JSONException | GeneralSecurityException | IllegalArgumentException e) {
            throw new Hata("Bilgisayardan beklenmeyen bir cevap geldi");
        }
    }

    // ---- uyandırma ----

    /** Wake-on-LAN sihirli paketi: 6 kez FF, ardından ağ kartının adresi 16 kez. */
    static byte[] paket(String mac) {
        byte[] m = coz(mac.replace(":", "")), b = new byte[102];
        for (int i = 0; i < 6; i++) b[i] = (byte) 0xff;
        for (int i = 6; i < b.length; i += 6) System.arraycopy(m, 0, b, i, 6);
        return b;
    }

    boolean uyandir(Pc p) {
        boolean gitti = false;
        try (DatagramSocket s = new DatagramSocket()) {
            s.setBroadcast(true);
            Set<InetAddress> hedef = yayinAdresleri();
            if (!p.ip.isEmpty()) hedef.add(InetAddress.getByName(p.ip));
            for (int tur = 0; tur < 3; tur++) {
                for (String mac : p.mac) {
                    byte[] b = paket(mac);
                    for (InetAddress a : hedef) for (int port : new int[]{9, 7}) {
                        try { s.send(new DatagramPacket(b, b.length, a, port)); gitti = true; } catch (IOException e) { /* diğer adresler denenir */ }
                    }
                }
                Thread.sleep(120);
            }
        } catch (IOException e) {
            return gitti;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
        return gitti;
    }

    /** Uyandırılan bilgisayarın ekranlarını da açtırır. Eski sürüm bunu bilmiyorsa bir şey olmaz. */
    void ekraniAc(Pc p) {
        try { istek(p.ip, p.port, "/api/uyandi", "{}", p.jeton, p.iz); } catch (IOException e) { /* panel yine açılır */ }
    }

    // ---- HTTPS ----

    private static final class IzUymadi extends IOException {
        IzUymadi() { super("Sertifika uymuyor"); }
    }

    /**
     * Bilgisayarın sertifikasını kendisi ürettiği için bilinen kurumlara bakılmaz, parmak izi birebir karşılaştırılır.
     * iz null ise (yalnızca eşleştirmenin ilk isteği) gizli bir şey yollanmaz, görülen iz cevaba yazılır.
     */
    private static Cevap istek(String host, int port, String yol, String govde, String jeton, String iz) throws IOException {
        Cevap r = new Cevap();
        boolean[] uymadi = {false};
        X509TrustManager t = new X509TrustManager() {
            @Override public void checkClientTrusted(X509Certificate[] c, String a) throws CertificateException { throw new CertificateException(); }
            @Override public void checkServerTrusted(X509Certificate[] c, String a) throws CertificateException {
                r.iz = izi(c[0]);
                if (iz != null && !iz.equals(r.iz)) { uymadi[0] = true; throw new CertificateException("Sertifika uymuyor"); }
            }
            @Override public X509Certificate[] getAcceptedIssuers() { return new X509Certificate[0]; }
        };
        HttpsURLConnection b = (HttpsURLConnection) new URL("https", host, port, yol).openConnection();
        try {
            SSLContext s = SSLContext.getInstance("TLS");
            s.init(null, new TrustManager[]{t}, null);
            b.setSSLSocketFactory(s.getSocketFactory());
            b.setHostnameVerifier((h, o) -> true); // kimlik ada göre değil parmak izine göre doğrulanır
            b.setConnectTimeout(1300);
            b.setReadTimeout(6000);
            b.setUseCaches(false);
            b.setInstanceFollowRedirects(false);
            b.setRequestProperty("Connection", "close");
            if (jeton != null) b.setRequestProperty("Cookie", "masa=" + jeton);
            if (govde != null) {
                byte[] g = govde.getBytes(StandardCharsets.UTF_8);
                b.setRequestMethod("POST");
                b.setDoOutput(true);
                b.setFixedLengthStreamingMode(g.length);
                b.setRequestProperty("Content-Type", "application/json");
                b.setRequestProperty("Origin", "https://" + host + ":" + port);
                b.getOutputStream().write(g);
            }
            r.kod = b.getResponseCode();
            try (InputStream i = r.kod < 400 ? b.getInputStream() : b.getErrorStream()) { r.govde = oku(i); }
            String c = b.getHeaderField("Set-Cookie");
            if (c != null && c.startsWith("masa=")) r.cerez = c.substring(5).split(";", 2)[0];
            return r;
        } catch (GeneralSecurityException e) {
            throw new IOException(e);
        } catch (IOException e) {
            if (uymadi[0]) throw new IzUymadi();
            throw e;
        } finally {
            b.disconnect();
        }
    }

    private static String oku(InputStream i) throws IOException {
        if (i == null) return "{}";
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        byte[] b = new byte[4096];
        for (int n; (n = i.read(b)) > 0; ) {
            o.write(b, 0, n);
            if (o.size() > 100_000) throw new IOException("Cevap çok uzun");
        }
        return o.toString("UTF-8");
    }

    static String izi(X509Certificate c) throws CertificateException {
        try {
            return hex(MessageDigest.getInstance("SHA-256").digest(c.getEncoded()));
        } catch (GeneralSecurityException e) {
            throw new CertificateException(e);
        }
    }

    static String hex(byte[] b) {
        StringBuilder s = new StringBuilder();
        for (byte x : b) s.append(Character.forDigit(x >> 4 & 15, 16)).append(Character.forDigit(x & 15, 16));
        return s.toString();
    }

    static byte[] coz(String s) {
        if (!s.matches("([0-9a-fA-F]{2})+")) throw new IllegalArgumentException("onaltılık değil");
        byte[] b = new byte[s.length() / 2];
        for (int i = 0; i < b.length; i++) b[i] = (byte) Integer.parseInt(s.substring(i * 2, i * 2 + 2), 16);
        return b;
    }
}
