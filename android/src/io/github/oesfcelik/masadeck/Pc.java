package io.github.oesfcelik.masadeck;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/** Eşleştirilen bilgisayar. Yalnızca uygulamanın kendi alanında saklanır, yedeğe girmez. */
final class Pc {
    String ad = "", yerel = "", ip = "", iz = "", jeton = "";
    int port = 8788;
    List<String> mac = new ArrayList<>();

    String yaz() {
        try {
            return new JSONObject().put("ad", ad).put("yerel", yerel).put("ip", ip).put("iz", iz).put("jeton", jeton).put("port", port).put("mac", new JSONArray(mac)).toString();
        } catch (JSONException e) {
            throw new IllegalStateException(e);
        }
    }

    static Pc oku(String s) {
        if (s == null) return null;
        try {
            JSONObject j = new JSONObject(s);
            Pc p = new Pc();
            p.ad = j.getString("ad");
            p.yerel = j.getString("yerel");
            p.ip = j.getString("ip");
            p.iz = j.getString("iz");
            p.jeton = j.getString("jeton");
            p.port = j.getInt("port");
            p.mac = liste(j.getJSONArray("mac"));
            return p;
        } catch (JSONException e) {
            return null;
        }
    }

    static List<String> liste(JSONArray a) throws JSONException {
        List<String> l = new ArrayList<>();
        for (int i = 0; i < a.length(); i++) l.add(a.getString(i));
        return l;
    }
}
