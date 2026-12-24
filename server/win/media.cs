// Windows medya oturumları (Spotify, tarayıcı, vb. "şimdi çalıyor") - WinRT
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using Windows.Media.Control;
using Windows.Storage.Streams;
using D = System.Collections.Generic.Dictionary<string, object>;

namespace Masa
{
    public static class Med
    {
        static GlobalSystemMediaTransportControlsSessionManager mg; static string artKey = "", art = null, pick = null;
        // AsTask() yerine elle bekleme: tek parça Windows.winmd (SDK) gerektirmesin diye
        static T W<T>(Windows.Foundation.IAsyncOperation<T> o) { var i = (Windows.Foundation.IAsyncInfo)o; for (int n = 0; i.Status == Windows.Foundation.AsyncStatus.Started; n += 4) { if (n > 4000) throw new Exception("Medya oynatıcı cevap vermedi"); System.Threading.Thread.Sleep(4); } return o.GetResults(); }
        static GlobalSystemMediaTransportControlsSessionManager M() { return mg ?? (mg = W(GlobalSystemMediaTransportControlsSessionManager.RequestAsync())); }
        static GlobalSystemMediaTransportControlsSession Cur(string id)
        {
            var all = M().GetSessions(); var want = string.IsNullOrEmpty(id) ? pick : id;
            return (want != null ? all.FirstOrDefault(x => x.SourceAppUserModelId == want) : null) ?? M().GetCurrentSession() ?? all.FirstOrDefault();
        }
        static string Nice(string id) { var s = id.Split('!').Last(); s = s.Split('\\').Last(); if (s.EndsWith(".exe", StringComparison.OrdinalIgnoreCase)) s = s.Substring(0, s.Length - 4); if (s == "App" || s == "") s = id.Split('_')[0].Split('.').Last(); return s; }
        static D Info(GlobalSystemMediaTransportControlsSession s, bool full)
        {
            var d = new D { { "id", s.SourceAppUserModelId }, { "app", Nice(s.SourceAppUserModelId) } }; var pb = s.GetPlaybackInfo();
            d["play"] = pb.PlaybackStatus == GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing;
            if (!full) { try { d["title"] = W(s.TryGetMediaPropertiesAsync()).Title; } catch { d["title"] = ""; } return d; }
            var tl = s.GetTimelineProperties(); var c = pb.Controls; var p = W(s.TryGetMediaPropertiesAsync());
            d["title"] = p.Title; d["artist"] = p.Artist; d["album"] = p.AlbumTitle; d["dur"] = (tl.EndTime - tl.StartTime).TotalSeconds;
            var pos = tl.Position.TotalSeconds; if ((bool)d["play"] && tl.LastUpdatedTime.Year > 2000) pos += (DateTimeOffset.Now - tl.LastUpdatedTime).TotalSeconds; d["pos"] = Math.Max(0, Math.Min(pos, Math.Max((double)d["dur"], 0)));
            d["seek"] = c.IsPlaybackPositionEnabled; d["shuf"] = c.IsShuffleEnabled ? (object)(pb.IsShuffleActive ?? false) : null; d["rep"] = c.IsRepeatEnabled ? (object)(pb.AutoRepeatMode.HasValue ? (int)pb.AutoRepeatMode.Value : 0) : null;
            var key = d["id"] + "|" + p.Title + "|" + p.Artist;
            if (key != artKey) { art = null; if (p.Thumbnail != null) try { using (var st = W(p.Thumbnail.OpenReadAsync())) using (var r = new DataReader(st.GetInputStreamAt(0))) { var b = new byte[Math.Min((uint)st.Size, 3000000)]; W(r.LoadAsync((uint)b.Length)); r.ReadBytes(b); art = Convert.ToBase64String(b); } } catch { } if (art != null || p.Thumbnail == null) artKey = key; }
            d["art"] = art == null ? null : key.GetHashCode().ToString("x"); return d;
        }
        public static object Do(string c, Dictionary<string, object> a)
        {
            if (c == "state")
            {
                var cur = Cur(null); return new D { { "cur", cur == null ? null : Info(cur, true) }, { "all", M().GetSessions().Select(x => (object)Info(x, false)).ToList() } };
            }
            if (c == "art") return art; object v; string id = a.TryGetValue("id", out v) && v != null ? v.ToString() : null;
            if (c == "pick") { pick = id; return null; }
            var s = Cur(id); if (s == null) throw new Exception("Şu an çalan bir şey yok"); bool ok;
            switch (c)
            {
                case "toggle": ok = W(s.TryTogglePlayPauseAsync()); break;
                case "pause": ok = W(s.TryPauseAsync()); break;
                case "play": ok = W(s.TryPlayAsync()); break;
                case "next": ok = W(s.TrySkipNextAsync()); break;
                case "prev": ok = W(s.TrySkipPreviousAsync()); break;
                case "seek": ok = W(s.TryChangePlaybackPositionAsync((long)(Convert.ToDouble(a["s"]) * 1e7))); break;
                case "shuffle": ok = W(s.TryChangeShuffleActiveAsync(!(s.GetPlaybackInfo().IsShuffleActive ?? false))); break;
                case "repeat": { var m = s.GetPlaybackInfo().AutoRepeatMode; int n = ((m.HasValue ? (int)m.Value : 0) + 1) % 3; ok = W(s.TryChangeAutoRepeatModeAsync((Windows.Media.MediaPlaybackAutoRepeatMode)n)); break; }
                default: throw new Exception("Bilinmeyen medya komutu");
            }
            if (!ok) throw new Exception("Oynatıcı bu komutu desteklemiyor"); return null;
        }
    }
}
