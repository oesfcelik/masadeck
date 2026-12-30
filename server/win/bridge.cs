// MasaDeck Windows köprüsü. Satır başına bir JSON: stdin'den komut alır, stdout'a cevap ve olay yazar.
// PowerShell 5.1 Add-Type ile bellekte derlenir (C# 5), diske exe bırakmaz.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Management;
using System.Net.NetworkInformation;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using Microsoft.Win32;
using D = System.Collections.Generic.Dictionary<string, object>;

namespace Masa
{
    // ---------- Core Audio COM ----------
    [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumeratorCom { }
    [ComImport, Guid("870AF99C-171D-4F9E-AF0D-E63DF40C2BC9")] class PolicyConfigCom { }

    [ComImport, Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMMDeviceEnumerator
    {
        [PreserveSig] int EnumAudioEndpoints(int flow, int mask, out IMMDeviceCollection c);
        [PreserveSig] int GetDefaultAudioEndpoint(int flow, int role, out IMMDevice d);
        [PreserveSig] int GetDevice([MarshalAs(UnmanagedType.LPWStr)] string id, out IMMDevice d);
    }
    [ComImport, Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMMDeviceCollection
    {
        [PreserveSig] int GetCount(out uint n);
        [PreserveSig] int Item(uint i, out IMMDevice d);
    }
    [ComImport, Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IMMDevice
    {
        [PreserveSig] int Activate(ref Guid iid, int ctx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o);
        [PreserveSig] int OpenPropertyStore(int access, out IPropertyStore s);
        [PreserveSig] int GetId([MarshalAs(UnmanagedType.LPWStr)] out string id);
        [PreserveSig] int GetState(out int s);
    }
    [StructLayout(LayoutKind.Sequential)] struct PROPERTYKEY { public Guid fmtid; public int pid; }
    [StructLayout(LayoutKind.Explicit, Size = 24)] struct PROPVARIANT { [FieldOffset(0)] public short vt; [FieldOffset(8)] public IntPtr p; }
    [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IPropertyStore
    {
        [PreserveSig] int GetCount(out int n);
        [PreserveSig] int GetAt(int i, out PROPERTYKEY k);
        [PreserveSig] int GetValue(ref PROPERTYKEY k, out PROPVARIANT v);
    }
    [ComImport, Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IAudioEndpointVolume
    {
        [PreserveSig] int A(IntPtr p); [PreserveSig] int B(IntPtr p);
        [PreserveSig] int GetChannelCount(out int n);
        [PreserveSig] int SetMasterVolumeLevel(float v, ref Guid g);
        [PreserveSig] int SetMasterVolumeLevelScalar(float v, ref Guid g);
        [PreserveSig] int GetMasterVolumeLevel(out float v);
        [PreserveSig] int GetMasterVolumeLevelScalar(out float v);
        [PreserveSig] int SetChannelVolumeLevel(uint c, float v, ref Guid g);
        [PreserveSig] int SetChannelVolumeLevelScalar(uint c, float v, ref Guid g);
        [PreserveSig] int GetChannelVolumeLevel(uint c, out float v);
        [PreserveSig] int GetChannelVolumeLevelScalar(uint c, out float v);
        [PreserveSig] int SetMute([MarshalAs(UnmanagedType.Bool)] bool m, ref Guid g);
        [PreserveSig] int GetMute([MarshalAs(UnmanagedType.Bool)] out bool m);
    }
    [ComImport, Guid("C02216F6-8C67-4B5B-9D00-D008E73E0064"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IAudioMeterInformation { [PreserveSig] int GetPeakValue(out float v); }
    [ComImport, Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IAudioSessionManager2
    {
        [PreserveSig] int A(IntPtr g, int f, out IntPtr o); [PreserveSig] int B(IntPtr g, int f, out IntPtr o);
        [PreserveSig] int GetSessionEnumerator(out IAudioSessionEnumerator e);
    }
    [ComImport, Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IAudioSessionEnumerator
    {
        [PreserveSig] int GetCount(out int n);
        [PreserveSig] int GetSession(int i, [MarshalAs(UnmanagedType.IUnknown)] out object s);
    }
    [ComImport, Guid("BFB7FF88-7239-4FC9-8FA2-07C950BE9C6D"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IAudioSessionControl2
    {
        [PreserveSig] int GetState(out int s);
        [PreserveSig] int GetDisplayName([MarshalAs(UnmanagedType.LPWStr)] out string n);
        [PreserveSig] int C(IntPtr a, IntPtr b); [PreserveSig] int D_(out IntPtr a); [PreserveSig] int E(IntPtr a, IntPtr b);
        [PreserveSig] int F(out Guid g); [PreserveSig] int G(IntPtr a, IntPtr b); [PreserveSig] int H(IntPtr a); [PreserveSig] int I(IntPtr a);
        [PreserveSig] int GetSessionIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string s);
        [PreserveSig] int GetSessionInstanceIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string s);
        [PreserveSig] int GetProcessId(out uint p);
        [PreserveSig] int IsSystemSoundsSession();
    }
    [ComImport, Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface ISimpleAudioVolume
    {
        [PreserveSig] int SetMasterVolume(float v, ref Guid g);
        [PreserveSig] int GetMasterVolume(out float v);
        [PreserveSig] int SetMute([MarshalAs(UnmanagedType.Bool)] bool m, ref Guid g);
        [PreserveSig] int GetMute([MarshalAs(UnmanagedType.Bool)] out bool m);
    }
    [ComImport, Guid("F8679F50-850A-41CF-9C72-430F290290C8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IPolicyConfig
    {
        [PreserveSig] int a(); [PreserveSig] int b(); [PreserveSig] int c(); [PreserveSig] int d(); [PreserveSig] int e();
        [PreserveSig] int f(); [PreserveSig] int g(); [PreserveSig] int h(); [PreserveSig] int i(); [PreserveSig] int j();
        [PreserveSig] int SetDefaultEndpoint([MarshalAs(UnmanagedType.LPWStr)] string id, int role);
    }
    [ComImport, Guid("1CB9AD4C-DBFA-4C32-B178-C2F568A703B2"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IAudioClient
    {
        [PreserveSig] int Initialize(int share, int flags, long dur, long per, IntPtr fmt, IntPtr g);
        [PreserveSig] int GetBufferSize(out uint n); [PreserveSig] int GetStreamLatency(out long n);
        [PreserveSig] int GetCurrentPadding(out uint n); [PreserveSig] int IsFormatSupported(int s, IntPtr f, out IntPtr c);
        [PreserveSig] int GetMixFormat(out IntPtr f); [PreserveSig] int GetDevicePeriod(out long a, out long b);
        [PreserveSig] int Start(); [PreserveSig] int Stop(); [PreserveSig] int Reset(); [PreserveSig] int SetEventHandle(IntPtr h);
        [PreserveSig] int GetService(ref Guid iid, [MarshalAs(UnmanagedType.IUnknown)] out object o);
    }
    [ComImport, Guid("C8ADBD64-E71E-48A0-A4DE-185C395CD317"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    interface IAudioCaptureClient
    {
        [PreserveSig] int GetBuffer(out IntPtr d, out uint frames, out uint flags, out ulong pos, out ulong qpc);
        [PreserveSig] int ReleaseBuffer(uint n);
        [PreserveSig] int GetNextPacketSize(out uint n);
    }

    static class Snd
    {
        static Guid Ev = new Guid("5C1E0E5B-6C0C-4B0B-9A3C-0D5B7A6E1D01");
        static Guid IVol = typeof(IAudioEndpointVolume).GUID, IMeter = typeof(IAudioMeterInformation).GUID, IMgr = typeof(IAudioSessionManager2).GUID;
        public static IMMDeviceEnumerator En() { return (IMMDeviceEnumerator)new MMDeviceEnumeratorCom(); }
        public static T Act<T>(IMMDevice d, Guid iid) where T : class { object o; return d.Activate(ref iid, 23, IntPtr.Zero, out o) == 0 ? o as T : null; }
        public static IMMDevice Def(int flow) { IMMDevice d; return En().GetDefaultAudioEndpoint(flow, 0, out d) == 0 ? d : null; }
        public static IMMDevice Get(string id, int flow)
        {
            if (string.IsNullOrEmpty(id)) return Def(flow);
            IMMDevice d; return En().GetDevice(id, out d) == 0 ? d : null;
        }
        public static List<IMMDevice> All(int flow)
        {
            var r = new List<IMMDevice>(); IMMDeviceCollection c; if (En().EnumAudioEndpoints(flow, 1, out c) != 0) return r;
            uint n; c.GetCount(out n); for (uint i = 0; i < n; i++) { IMMDevice d; if (c.Item(i, out d) == 0) r.Add(d); } return r;
        }
        static string Name(IMMDevice d)
        {
            IPropertyStore s; if (d.OpenPropertyStore(0, out s) != 0) return "?";
            var k = new PROPERTYKEY { fmtid = new Guid("A45C254E-DF1C-4EFD-8020-67D146A850E0"), pid = 14 }; PROPVARIANT v;
            return s.GetValue(ref k, out v) == 0 && v.vt == 31 ? Marshal.PtrToStringUni(v.p) : "?";
        }
        public static IAudioEndpointVolume Vol(IMMDevice d) { return d == null ? null : Act<IAudioEndpointVolume>(d, IVol); }
        public static float Peak(IMMDevice d) { var m = d == null ? null : Act<IAudioMeterInformation>(d, IMeter); float f = 0; if (m != null) m.GetPeakValue(out f); return f; }
        static string Id(IMMDevice d) { string s = ""; if (d != null) d.GetId(out s); return s; }
        static List<object> Devs(int flow)
        {
            string def = Id(Def(flow)); var l = new List<object>();
            foreach (var d in All(flow))
            {
                var v = Vol(d); float s = 0, a = 0, b = 0; bool m = false; int ch = 0;
                if (v != null) { v.GetMasterVolumeLevelScalar(out s); v.GetMute(out m); v.GetChannelCount(out ch); if (ch > 1) { v.GetChannelVolumeLevelScalar(0, out a); v.GetChannelVolumeLevelScalar(1, out b); } }
                string id = Id(d); l.Add(new D { { "id", id }, { "name", Name(d) }, { "vol", Math.Round(s, 3) }, { "mute", m }, { "def", id == def }, { "l", Math.Round(a, 3) }, { "r", Math.Round(b, 3) }, { "ch", ch } });
            }
            return l;
        }
        class Ses { public string app; public ISimpleAudioVolume v; public int state; public IAudioMeterInformation m; }
        static List<Ses> Sessions()
        {
            var l = new List<Ses>(); var d = Def(0); if (d == null) return l; var mg = Act<IAudioSessionManager2>(d, IMgr); if (mg == null) return l;
            IAudioSessionEnumerator e; if (mg.GetSessionEnumerator(out e) != 0) return l; int n; e.GetCount(out n);
            for (int i = 0; i < n; i++)
            {
                object o; if (e.GetSession(i, out o) != 0) continue; var c = o as IAudioSessionControl2; var v = o as ISimpleAudioVolume; if (c == null || v == null) continue;
                int st; c.GetState(out st); if (st == 2) continue; uint pid; c.GetProcessId(out pid); string app;
                if (c.IsSystemSoundsSession() == 0) app = "Sistem sesleri";
                else { if (pid == Process.GetCurrentProcess().Id) continue; try { var p = Process.GetProcessById((int)pid); app = p.ProcessName; Procs.Remember(p); } catch { continue; } }
                l.Add(new Ses { app = app, v = v, state = st, m = o as IAudioMeterInformation });
            }
            return l;
        }
        public static D State()
        {
            var g = new List<object>();
            foreach (var q in Sessions().GroupBy(x => x.app))
            {
                float v = 0; bool m = false; q.First().v.GetMasterVolume(out v); q.First().v.GetMute(out m);
                g.Add(new D { { "app", q.Key }, { "vol", Math.Round(v, 3) }, { "mute", m }, { "active", q.Any(x => x.state == 1) } });
            }
            return new D { { "out", Devs(0) }, { "in", Devs(1) }, { "apps", g } };
        }
        public static D Levels()
        {
            var a = new D(); foreach (var q in Sessions().GroupBy(x => x.app)) { float p = 0; foreach (var s in q) { float f = 0; if (s.m != null) s.m.GetPeakValue(out f); if (f > p) p = f; } a[q.Key] = Math.Round(p, 3); }
            return new D { { "out", Math.Round(Peak(Def(0)), 3) }, { "in", Math.Round(Peak(Def(1)), 3) }, { "apps", a } };
        }
        static float C01(double v) { return (float)Math.Max(0, Math.Min(1, v)); }
        public static void SetVol(string id, int flow, double v) { var e = Vol(Get(id, flow)); if (e != null) e.SetMasterVolumeLevelScalar(C01(v), ref Ev); }
        public static void SetMute(string id, int flow, bool? m)
        {
            var e = Vol(Get(id, flow)); if (e == null) return; bool c; e.GetMute(out c); e.SetMute(m ?? !c, ref Ev);
        }
        public static void MuteAll(int flow, bool m) { foreach (var d in All(flow)) { var e = Vol(d); if (e != null) e.SetMute(m, ref Ev); } }
        public static void Balance(string id, double b)
        {
            var e = Vol(Get(id, 0)); if (e == null) return; int ch; e.GetChannelCount(out ch); if (ch < 2) return; float m; e.GetMasterVolumeLevelScalar(out m);
            e.SetChannelVolumeLevelScalar(0, C01(m * Math.Min(1, 1 - b)), ref Ev); e.SetChannelVolumeLevelScalar(1, C01(m * Math.Min(1, 1 + b)), ref Ev);
        }
        public static void AppVol(string app, double? v, bool? m, bool toggle)
        {
            foreach (var s in Sessions().Where(x => x.app == app))
            {
                if (v.HasValue) s.v.SetMasterVolume(C01(v.Value), ref Ev);
                if (toggle) { bool c; s.v.GetMute(out c); s.v.SetMute(!c, ref Ev); } else if (m.HasValue) s.v.SetMute(m.Value, ref Ev);
            }
        }
        public static void SetDefault(string id) { var p = (IPolicyConfig)new PolicyConfigCom(); for (int r = 0; r < 3; r++) p.SetDefaultEndpoint(id, r); }

        // Mikrofon açıkken seçili uygulamaları kısar, susunca eski sesine döndürür
        static Dictionary<string, float> ducked; static DateTime quiet = DateTime.MinValue;
        public static void Duck(bool on, string[] skip, double to, double thr)
        {
            if (!on) { Unduck(); return; }
            float p = Peak(Def(1)); if (p > thr) quiet = DateTime.UtcNow.AddMilliseconds(900);
            if (DateTime.UtcNow < quiet)
            {
                if (ducked != null) return; ducked = new Dictionary<string, float>();
                foreach (var s in Sessions().Where(x => !skip.Contains(x.app, StringComparer.OrdinalIgnoreCase))) { float v; s.v.GetMasterVolume(out v); if (!ducked.ContainsKey(s.app)) ducked[s.app] = v; s.v.SetMasterVolume(C01(v * to), ref Ev); }
            }
            else Unduck();
        }
        static void Unduck() { if (ducked == null) return; foreach (var k in ducked) AppVol(k.Key, k.Value, null, false); ducked = null; }

        // Bilgisayarda çalan sesin kopyası: spektrum ve telefondan dinleme için
        public static void Loopback()
        {
            Guid ic = typeof(IAudioClient).GUID, icc = typeof(IAudioCaptureClient).GUID;
            while (true)
            {
                if (!Br.On("spec") && !Br.On("pcm")) { Thread.Sleep(200); continue; }
                IAudioClient c = null;
                try
                {
                    var dev = Def(0); if (dev == null) { Thread.Sleep(1000); continue; }
                    string devId = Id(dev); c = Act<IAudioClient>(dev, ic); IntPtr f; c.GetMixFormat(out f);
                    int ch = Marshal.ReadInt16(f, 2), rate = Marshal.ReadInt32(f, 4), bits = Marshal.ReadInt16(f, 14);
                    if (bits != 32 || c.Initialize(0, 0x20000, 2000000, 0, f, IntPtr.Zero) != 0) { Thread.Sleep(2000); continue; }
                    object o; c.GetService(ref icc, out o); var cap = (IAudioCaptureClient)o; c.Start();
                    var ring = new float[2048]; int rp = 0; var pcm = new MemoryStream(); var last = Environment.TickCount; var chk = last; var buf = new float[0]; bool wasLoud = true;
                    while (Br.On("spec") || Br.On("pcm"))
                    {
                        uint n; cap.GetNextPacketSize(out n);
                        while (n > 0)
                        {
                            IntPtr p; uint fr, fl; ulong a, b; if (cap.GetBuffer(out p, out fr, out fl, out a, out b) != 0) throw new Exception("buffer");
                            int len = (int)fr * ch; if (buf.Length < len) buf = new float[len];
                            if ((fl & 2) != 0) Array.Clear(buf, 0, len); else Marshal.Copy(p, buf, 0, len); cap.ReleaseBuffer(fr);
                            bool wp = Br.On("pcm");
                            for (int i = 0; i < fr; i++)
                            {
                                float L = buf[i * ch], R = ch > 1 ? buf[i * ch + 1] : L; ring[rp] = (L + R) / 2; rp = (rp + 1) & 2047;
                                if (wp) { short s = (short)(Math.Max(-1f, Math.Min(1f, L)) * 32767); pcm.WriteByte((byte)s); pcm.WriteByte((byte)(s >> 8)); s = (short)(Math.Max(-1f, Math.Min(1f, R)) * 32767); pcm.WriteByte((byte)s); pcm.WriteByte((byte)(s >> 8)); }
                            }
                            cap.GetNextPacketSize(out n);
                        }
                        int now = Environment.TickCount;
                        if (now - last >= 50)
                        {
                            last = now;
                            if (Br.On("spec")) { var bands = Bands(ring, rp, rate); bool loud = bands.Any(x => x > 0.01); if (loud || wasLoud) Br.Ev("spec", bands); wasLoud = loud; }
                            if (pcm.Length > 0) { Br.Ev("pcm", new D { { "r", rate }, { "b", Convert.ToBase64String(pcm.ToArray()) } }); pcm.SetLength(0); }
                        }
                        if (now - chk > 2000) { chk = now; if (Id(Def(0)) != devId) break; }
                        Thread.Sleep(12);
                    }
                    c.Stop(); Marshal.FreeCoTaskMem(f);
                }
                catch { Thread.Sleep(1000); }
                finally { if (c != null) Marshal.ReleaseComObject(c); }
            }
        }
        static double[] Bands(float[] ring, int rp, int rate)
        {
            int N = 2048; var re = new double[N]; var im = new double[N];
            for (int i = 0; i < N; i++) re[i] = ring[(rp + i) & (N - 1)] * (0.5 - 0.5 * Math.Cos(2 * Math.PI * i / (N - 1)));
            for (int i = 1, j = 0; i < N; i++) { int bit = N >> 1; for (; (j & bit) != 0; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { var t = re[i]; re[i] = re[j]; re[j] = t; } }
            for (int len = 2; len <= N; len <<= 1)
            {
                double ang = -2 * Math.PI / len; for (int i = 0; i < N; i += len) for (int k = 0; k < len / 2; k++)
                { double wr = Math.Cos(ang * k), wi = Math.Sin(ang * k); int u = i + k, v = u + len / 2; double xr = re[v] * wr - im[v] * wi, xi = re[v] * wi + im[v] * wr; re[v] = re[u] - xr; im[v] = im[u] - xi; re[u] += xr; im[u] += xi; }
            }
            int B = 32; var o = new double[B]; double lo = 40, hi = Math.Min(16000, rate / 2.0);
            for (int b = 0; b < B; b++)
            {
                int s = Math.Max(1, (int)(lo * Math.Pow(hi / lo, (double)b / B) * N / rate)), e = Math.Max(s + 1, (int)(lo * Math.Pow(hi / lo, (b + 1.0) / B) * N / rate)); double m = 0;
                for (int i = s; i < e && i < N / 2; i++) m = Math.Max(m, Math.Sqrt(re[i] * re[i] + im[i] * im[i]));
                double db = 20 * Math.Log10(m / (N / 4.0) + 1e-9) + b * 0.45; o[b] = Math.Round(Math.Max(0, Math.Min(1, (db + 62) / 58)), 3);
            }
            return o;
        }
    }

    // ---------- Klavye, fare, pencere ----------
    static class Win
    {
        [StructLayout(LayoutKind.Sequential)] struct MI { public int dx, dy; public uint data, flags, time; public IntPtr ex; }
        [StructLayout(LayoutKind.Sequential)] struct KI { public ushort vk, scan; public uint flags, time; public IntPtr ex; }
        [StructLayout(LayoutKind.Explicit)] struct U { [FieldOffset(0)] public MI m; [FieldOffset(0)] public KI k; }
        [StructLayout(LayoutKind.Sequential)] struct INPUT { public uint type; public U u; }
        [DllImport("user32.dll", SetLastError = true)] static extern uint SendInput(uint n, INPUT[] i, int size);
        [DllImport("user32.dll")] static extern uint MapVirtualKey(uint c, uint t);
        [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
        [DllImport("user32.dll")] public static extern bool LockWorkStation();
        [DllImport("user32.dll")] static extern IntPtr SendMessageTimeout(IntPtr h, uint m, IntPtr w, IntPtr l, uint f, uint t, out IntPtr r);
        [StructLayout(LayoutKind.Sequential)] struct RECT { public int l, t, r, b; }

        static readonly Dictionary<string, ushort> VK = Build();
        static Dictionary<string, ushort> Build()
        {
            var d = new Dictionary<string, ushort>(StringComparer.OrdinalIgnoreCase);
            for (int i = 0; i < 26; i++) d[((char)('a' + i)).ToString()] = (ushort)(0x41 + i);
            for (int i = 0; i < 10; i++) { d[i.ToString()] = (ushort)(0x30 + i); d["num" + i] = (ushort)(0x60 + i); }
            for (int i = 1; i <= 24; i++) d["f" + i] = (ushort)(0x6F + i);
            string s = "ctrl:11,shift:10,alt:12,win:5B,enter:0D,esc:1B,tab:09,space:20,backspace:08,delete:2E,insert:2D,home:24,end:23,pageup:21,pagedown:22,left:25,up:26,right:27,down:28,printscreen:2C,pause:13,capslock:14,numlock:90,scrolllock:91,num*:6A,num+:6B,num-:6D,num.:6E,num/:6F,numenter:0D,volup:AF,voldown:AE,mute:AD,next:B0,prev:B1,stop:B2,play:B3,browserback:A6,browserforward:A7,browserrefresh:A8,menu:5D,;:BA,=:BB,comma:BC,-:BD,.:BE,/:BF,`:C0,[:DB,\\:DC,]:DD,':DE,plus:BB,minus:BD";
            foreach (var p in s.Split(',')) { int i = p.LastIndexOf(':'); d[p.Substring(0, i)] = Convert.ToUInt16(p.Substring(i + 1), 16); }
            d["control"] = 0x11; d["escape"] = 0x1B; d["del"] = 0x2E; return d;
        }
        static readonly HashSet<ushort> Ext = new HashSet<ushort> { 0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x28, 0x2C, 0x2D, 0x2E, 0x5B, 0x5D, 0x6F, 0x90, 0xA6, 0xA7, 0xA8, 0xAD, 0xAE, 0xAF, 0xB0, 0xB1, 0xB2, 0xB3 };
        static INPUT K(ushort vk, bool up, bool ext) { var i = new INPUT { type = 1 }; i.u.k = new KI { vk = vk, scan = (ushort)MapVirtualKey(vk, 0), flags = (up ? 2u : 0) | (ext ? 1u : 0) }; return i; }
        static void Send(List<INPUT> l) { if (l.Count == 0) return; if (SendInput((uint)l.Count, l.ToArray(), Marshal.SizeOf(typeof(INPUT))) == 0) throw new Exception("Windows tuşu kabul etmedi (öndeki uygulama yönetici olarak çalışıyor olabilir)"); }
        public static void Keys(string combo) { Keys(combo, 1); }
        // times: topuz hızlı çevrilince aynı tuş art arda basılır. wheelup ve wheeldown fare tekerleğidir, yanında ctrl/alt/shift olabilir.
        public static void Keys(string combo, int times)
        {
            for (int t = 0; t < times; t++) foreach (var step in combo.Split(new[] { ' ' }, StringSplitOptions.RemoveEmptyEntries))
            {
                int wheel = step.EndsWith("wheelup", StringComparison.OrdinalIgnoreCase) ? 120 : step.EndsWith("wheeldown", StringComparison.OrdinalIgnoreCase) ? -120 : 0;
                if (wheel != 0)
                {
                    var mods = new List<ushort>(); foreach (var p in step.Split('+')) { ushort k; if (p.StartsWith("wheel", StringComparison.OrdinalIgnoreCase)) continue; if (!VK.TryGetValue(p.Trim(), out k)) throw new Exception("Bilinmeyen tuş: " + p); mods.Add(k); }
                    var q = new List<INPUT>(); foreach (var k in mods) q.Add(K(k, false, false)); var w = new INPUT { type = 0 }; w.u.m = new MI { flags = 0x800, data = unchecked((uint)wheel) }; q.Add(w);
                    if (mods.Contains(0x12) || mods.Contains(0x5B)) { q.Add(K(0xE8, false, false)); q.Add(K(0xE8, true, false)); } // tek başına alt/win menüyü açmasın diye boş tuş
                    for (int i = mods.Count - 1; i >= 0; i--) q.Add(K(mods[i], true, false)); Send(q); Thread.Sleep(times > 1 ? 4 : 10); continue;
                }
                var parts = step == "+" ? new[] { "num+" } : (step.EndsWith("num+") ? step.Substring(0, step.Length - 4).Split(new[] { '+' }, StringSplitOptions.RemoveEmptyEntries).Concat(new[] { "num+" }).ToArray() : step.Split('+'));
                var v = new List<Tuple<ushort, bool>>(); foreach (var p in parts) { ushort k; if (!VK.TryGetValue(p.Trim(), out k)) throw new Exception("Bilinmeyen tuş: " + p); v.Add(Tuple.Create(k, Ext.Contains(k) || p.Trim().ToLower() == "numenter")); }
                var l = new List<INPUT>(); foreach (var k in v) l.Add(K(k.Item1, false, k.Item2)); for (int i = v.Count - 1; i >= 0; i--) l.Add(K(v[i].Item1, true, v[i].Item2)); Send(l); Thread.Sleep(times > 1 ? 4 : 25);
            }
        }
        public static void Text(string t)
        {
            foreach (char c in t.Replace("\r\n", "\n"))
            {
                if (c == '\n') { Keys("enter"); continue; }
                var a = new INPUT { type = 1 }; a.u.k = new KI { scan = c, flags = 4 }; var b = a; b.u.k.flags = 6; Send(new List<INPUT> { a, b }); if (t.Length > 40) Thread.Sleep(1);
            }
        }
        public static void Nudge() { try { Mouse(0, 0, 0, 0); } catch { } } // içi boş fare girişi: Windows öne geçme iznini son girişi yapana verir
        public static void Mouse(int dx, int dy, uint flags, int data) { var i = new INPUT { type = 0 }; i.u.m = new MI { dx = dx, dy = dy, flags = flags, data = unchecked((uint)data) }; Send(new List<INPUT> { i }); }
        public static void Click(string b, string how)
        {
            uint dn = b == "right" ? 8u : b == "middle" ? 0x20u : 2u; if (how != "up") Mouse(0, 0, dn, 0); if (how != "down") Mouse(0, 0, dn * 2, 0);
        }
        // Ekranın belli bir noktasına tıklar; x ve y bütün masaüstüne göre 0-65535
        public static void ClickAt(int x, int y, string b, bool twice)
        {
            var i = new INPUT { type = 0 }; i.u.m = new MI { dx = x, dy = y, flags = 0x8000 | 0x4000 | 1 }; Send(new List<INPUT> { i }); Thread.Sleep(20); Click(b, ""); if (twice) { Thread.Sleep(60); Click(b, ""); }
        }
        public static void ScreenOff() { IntPtr r; SendMessageTimeout((IntPtr)0xFFFF, 0x112, (IntPtr)0xF170, (IntPtr)2, 2, 500, out r); }
        public static string Title(IntPtr h) { var s = new StringBuilder(400); GetWindowText(h, s, 400); return s.ToString(); }
        public static D Fg()
        {
            var h = GetForegroundWindow(); uint pid; GetWindowThreadProcessId(h, out pid); string n = "", desc = "";
            try { var p = Process.GetProcessById((int)pid); n = p.ProcessName; Procs.Remember(p); try { desc = p.MainModule.FileVersionInfo.FileDescription; } catch { } } catch { }
            string fp; lock (Procs.paths) Procs.paths.TryGetValue(n, out fp); return new D { { "app", n }, { "desc", string.IsNullOrWhiteSpace(desc) ? n : desc }, { "path", fp }, { "idle", Idle() } };
        }
        [StructLayout(LayoutKind.Sequential)] struct LII { public uint size, time; }
        [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref LII l);
        static int Idle() { var l = new LII { size = 8 }; GetLastInputInfo(ref l); return (int)(unchecked((uint)Environment.TickCount - l.time) / 1000); }
        // Monitör parlaklığı (DDC/CI)
        delegate bool MonProc(IntPtr m, IntPtr dc, ref RECT r, IntPtr l);
        [DllImport("user32.dll")] static extern bool EnumDisplayMonitors(IntPtr dc, IntPtr r, MonProc p, IntPtr l);
        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] struct PM { public IntPtr h; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string d; }
        [DllImport("dxva2.dll")] static extern bool GetNumberOfPhysicalMonitorsFromHMONITOR(IntPtr m, out uint n);
        [DllImport("dxva2.dll")] static extern bool GetPhysicalMonitorsFromHMONITOR(IntPtr m, uint n, [Out] PM[] p);
        [DllImport("dxva2.dll")] static extern bool DestroyPhysicalMonitors(uint n, PM[] p);
        [DllImport("dxva2.dll")] static extern bool GetMonitorBrightness(IntPtr h, out uint a, out uint c, out uint b);
        [DllImport("dxva2.dll")] static extern bool SetMonitorBrightness(IntPtr h, uint v);
        public static List<object> Bright(int idx, double set)
        {
            var hs = new List<IntPtr>(); EnumDisplayMonitors(IntPtr.Zero, IntPtr.Zero, delegate (IntPtr m, IntPtr dc, ref RECT r, IntPtr l) { hs.Add(m); return true; }, IntPtr.Zero); var res = new List<object>(); int i = 0;
            foreach (var m in hs)
            {
                uint n; if (!GetNumberOfPhysicalMonitorsFromHMONITOR(m, out n) || n == 0) continue; var pm = new PM[n]; if (!GetPhysicalMonitorsFromHMONITOR(m, n, pm)) continue;
                foreach (var p in pm)
                {
                    uint a, c, b; if (GetMonitorBrightness(p.h, out a, out c, out b) && b > a)
                    { if (set >= 0 && i == idx) { c = (uint)(a + Math.Min(1, set) * (b - a)); SetMonitorBrightness(p.h, c); } res.Add(new D { { "i", i }, { "name", "Ekran " + (i + 1) }, { "v", Math.Round((c - a) / (double)(b - a), 2) } }); }
                    i++;
                }
                DestroyPhysicalMonitors(n, pm);
            }
            return res;
        }

        // Ekran modu
        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        struct DEVMODE
        {
            [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string dn; public ushort sv, dv, size, extra; public uint fields; public int px, py; public uint ori, fix; public short color, duplex, yres, tt, coll;
            [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string fn; public ushort lp; public uint bpp, w, h, fl, hz, a, b, c, d, e, f, g, i;
        }
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern bool EnumDisplaySettings(string d, int n, ref DEVMODE m);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int ChangeDisplaySettings(ref DEVMODE m, uint f);
        public static D Modes()
        {
            var cur = new DEVMODE(); cur.size = (ushort)Marshal.SizeOf(typeof(DEVMODE)); EnumDisplaySettings(null, -1, ref cur); var seen = new HashSet<string>(); var l = new List<object>(); var m = cur;
            for (int i = 0; EnumDisplaySettings(null, i, ref m); i++) if (m.bpp == 32 && m.h >= 720 && m.hz >= 59 && seen.Add(m.w + "x" + m.h + "@" + m.hz)) l.Add(new D { { "w", m.w }, { "h", m.h }, { "hz", m.hz } });
            return new D { { "cur", new D { { "w", cur.w }, { "h", cur.h }, { "hz", cur.hz } } }, { "list", l } };
        }
        public static void SetMode(uint w, uint h, uint hz)
        {
            var m = new DEVMODE(); m.size = (ushort)Marshal.SizeOf(typeof(DEVMODE));
            for (int i = 0; EnumDisplaySettings(null, i, ref m); i++) if (m.w == w && m.h == h && m.hz == hz && m.bpp == 32) { if (ChangeDisplaySettings(ref m, 2) != 0) throw new Exception("Ekran bu modu kabul etmiyor"); ChangeDisplaySettings(ref m, 0); return; }
            throw new Exception("Bu mod listede yok");
        }
        // Bağlı ekranlar: gerçek piksel boyutları ve masaüstündeki yerleri
        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        struct DISPDEV { public int cb; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string n; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string s; public uint f; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string id; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string key; }
        [StructLayout(LayoutKind.Sequential)] struct MINFO { public int cb; public RECT m, w; public uint f; }
        [StructLayout(LayoutKind.Sequential)] struct PNT { public int x, y; }
        [DllImport("user32.dll")] static extern bool GetMonitorInfo(IntPtr m, ref MINFO i);
        [DllImport("user32.dll")] static extern IntPtr MonitorFromPoint(PNT p, uint f);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern bool EnumDisplayDevices(string d, uint i, ref DISPDEV dd, uint f);
        public static List<object> Screens()
        {
            var l = new List<object>();
            for (uint i = 0; i < 64; i++)
            {
                var d = new DISPDEV(); d.cb = Marshal.SizeOf(typeof(DISPDEV)); if (!EnumDisplayDevices(null, i, ref d, 0)) break; if ((d.f & 1) == 0) continue;
                var m = new DEVMODE(); m.size = (ushort)Marshal.SizeOf(typeof(DEVMODE)); if (!EnumDisplaySettings(d.n, -1, ref m) || m.w == 0) continue;
                var mo = new DISPDEV(); mo.cb = d.cb; var id = d.n; if (EnumDisplayDevices(d.n, 0, ref mo, 1)) { var k = mo.id.Split('#'); if (k.Length > 2) id = k[1] + "#" + k[2]; } // aynı girişe takılı aynı ekranın kimliği değişmez
                var mi = new MINFO { cb = 40 }; int wx = m.px, wy = m.py, ww = (int)m.w, wh = (int)m.h; if (GetMonitorInfo(MonitorFromPoint(new PNT { x = m.px + ww / 2, y = m.py + wh / 2 }, 2), ref mi)) { wx = mi.w.l; wy = mi.w.t; ww = mi.w.r - wx; wh = mi.w.b - wy; }
                l.Add(new D { { "x", m.px }, { "y", m.py }, { "w", m.w }, { "h", m.h }, { "main", (d.f & 4) != 0 }, { "id", id }, { "wx", wx }, { "wy", wy }, { "ww", ww }, { "wh", wh } });
            }
            return l;
        }
        [DllImport("shell32.dll")] static extern int SHGetKnownFolderPath([MarshalAs(UnmanagedType.LPStruct)] Guid id, uint f, IntPtr tok, out IntPtr p);
        static string Known(string g) { IntPtr p; if (SHGetKnownFolderPath(new Guid(g), 0, IntPtr.Zero, out p) != 0) return ""; try { return Marshal.PtrToStringUni(p); } finally { Marshal.FreeCoTaskMem(p); } }
        public static D Folders() { return new D { { "videos", Known("18989B1D-99B5-455B-841C-AB7C74E4DDFC") }, { "downloads", Known("374DE290-123F-4565-9164-39C4925E467B") } }; }
        [DllImport("kernel32.dll")] static extern uint SetThreadExecutionState(uint f);
        // Ağdan uyanan Windows ekranı kapalı bırakıp kısa sürede yeniden uyuyabilir; bu, "başında biri var" der
        public static void ScreenOn(bool nudge) { SetThreadExecutionState(3); if (nudge) try { Mouse(1, 0, 1, 0); Mouse(-1, 0, 1, 0); } catch { } }
        [DllImport("powrprof.dll")] public static extern bool SetSuspendState(bool hib, bool force, bool noWake);
        [DllImport("winmm.dll")] static extern int midiOutOpen(out IntPtr h, int id, IntPtr cb, IntPtr inst, int f);
        [DllImport("winmm.dll")] static extern int midiOutShortMsg(IntPtr h, int m);
        [DllImport("winmm.dll")] static extern int midiOutClose(IntPtr h);
        [DllImport("winmm.dll")] public static extern int midiOutGetNumDevs();
        public static void Midi(int dev, int msg, int offMsg) { IntPtr h; if (midiOutOpen(out h, dev, IntPtr.Zero, IntPtr.Zero, 0) != 0) throw new Exception("MIDI çıkışı açılamadı"); midiOutShortMsg(h, msg); if (offMsg != 0) { Thread.Sleep(180); midiOutShortMsg(h, offMsg); } midiOutClose(h); }
    }

    // ---------- Uygulamalar ve pencere yerleşimi ----------
    static class Wm
    {
        delegate bool EP(IntPtr h, IntPtr l);
        [StructLayout(LayoutKind.Sequential)] struct RECT { public int l, t, r, b; }
        [StructLayout(LayoutKind.Sequential)] struct WP { public int len, flags, show, minx, miny, maxx, maxy; public RECT n; }
        [StructLayout(LayoutKind.Sequential)] struct PT { public int x, y; }
        [StructLayout(LayoutKind.Sequential)] struct SZ { public int w, h; }
        [StructLayout(LayoutKind.Sequential)] struct BM { public int type, w, h, stride; public ushort planes, bpp; public IntPtr bits; }
        [DllImport("user32.dll")] static extern bool EnumWindows(EP p, IntPtr l);
        [DllImport("user32.dll")] static extern bool IsWindow(IntPtr h);
        [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
        [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
        [DllImport("user32.dll")] static extern bool IsZoomed(IntPtr h);
        [DllImport("user32.dll")] static extern bool IsHungAppWindow(IntPtr h);
        [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h, int i);
        [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr h, uint c);
        [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h, uint f);
        [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
        [DllImport("user32.dll", SetLastError = true)] static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int w, int hh, uint f);
        [DllImport("user32.dll")] static extern bool ShowWindowAsync(IntPtr h, int c);
        [DllImport("user32.dll")] static extern bool GetWindowPlacement(IntPtr h, ref WP p);
        [DllImport("user32.dll", SetLastError = true)] static extern bool SetWindowPlacement(IntPtr h, ref WP p);
        [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
        [DllImport("user32.dll")] static extern bool BringWindowToTop(IntPtr h);
        [DllImport("user32.dll")] static extern bool AttachThreadInput(uint a, uint b, bool on);
        [DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();
        [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
        [DllImport("user32.dll")] static extern IntPtr MonitorFromWindow(IntPtr h, uint f);
        [DllImport("user32.dll")] static extern IntPtr MonitorFromPoint(PT p, uint f);
        [DllImport("user32.dll")] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);
        [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out int v, int s);
        [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out RECT v, int s);
        [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint a, bool i, uint pid);
        [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
        [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool QueryFullProcessImageName(IntPtr h, int f, StringBuilder s, ref int n);
        [DllImport("kernel32.dll")] static extern bool GetProcessTimes(IntPtr h, out long c, out long e, out long k, out long u);
        [DllImport("gdi32.dll")] static extern int GetObject(IntPtr h, int n, out BM b);
        [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr h);
        [DllImport("shell32.dll", CharSet = CharSet.Unicode)] static extern int SHCreateItemFromParsingName(string n, IntPtr c, ref Guid g, out IImg i);
        [ComImport, Guid("bcc18b79-ba16-442f-80c4-8a59c30c463b"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] interface IImg { [PreserveSig] int GetImage(SZ s, int f, out IntPtr b); }
        // Görev çubuğunun da kullandığı eşleştirici: pencere için verdiği kimlik, Başlat menüsündeki uygulama kimliğiyle aynıdır
        [ComImport, Guid("660b90c8-73a9-4b58-8cae-355b7f55341b")] class Resolver { }
        [ComImport, Guid("de25675a-72de-44b4-9373-05170450c140"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
        interface IResolver { [PreserveSig] int ForShortcut(IntPtr a, out IntPtr id); [PreserveSig] int ForObject(IntPtr a, IntPtr b, out IntPtr id); [PreserveSig] int ForWindow(IntPtr h, out IntPtr id, out int a, out int b, out int c); }

        // Bütün işler tek iş parçacığında: orada ölçüler gerçek pikseldir, ekranların ölçeği farklı olsa da
        static readonly Queue<Action> q = new Queue<Action>(); static readonly AutoResetEvent wake = new AutoResetEvent(false); static Thread th;
        static void Work() { try { SetThreadDpiAwarenessContext((IntPtr)(-4)); } catch { } while (true) { wake.WaitOne(); while (true) { Action j = null; lock (q) if (q.Count > 0) j = q.Dequeue(); if (j == null) break; j(); } } }
        public static object Run(Func<object> f)
        {
            lock (q) if (th == null) { th = new Thread(Work) { IsBackground = true }; th.SetApartmentState(ApartmentState.STA); th.Start(); }
            object r = null; Exception x = null; var done = new ManualResetEvent(false); lock (q) q.Enqueue(delegate { try { r = f(); } catch (Exception e) { x = e; } done.Set(); }); wake.Set();
            if (!done.WaitOne(7500)) throw new Exception("Pencere cevap vermedi"); if (x != null) throw x; return r;
        }
        static bool Until(Func<bool> f, int ms) { for (int t = 0; ; t += 8) { if (f()) return true; if (t >= ms) return false; Thread.Sleep(8); } }

        static IResolver res; static bool tried;
        static string AppId(IntPtr h, string exe)
        {
            if (!tried) { tried = true; try { res = (IResolver)new Resolver(); } catch { } }
            if (res != null) try { IntPtr p; int a, b, c; if (res.ForWindow(h, out p, out a, out b, out c) == 0 && p != IntPtr.Zero) try { return Marshal.PtrToStringUni(p); } finally { Marshal.FreeCoTaskMem(p); } } catch { }
            return exe;
        }
        static RECT Frame(IntPtr h) { RECT f; if (DwmGetWindowAttribute(h, 9, out f, 16) != 0 || f.r <= f.l) GetWindowRect(h, out f); return f; } // gölge ve görünmez kenar hariç
        static string Cls(IntPtr h) { var s = new StringBuilder(120); GetClassName(h, s, 120); return s.ToString(); }
        // Dosya Gezgini pencerelerinde açık olan klasörler (her sekme ayrı gelir)
        static object Com(object o, string n, System.Reflection.BindingFlags f, params object[] a) { return o.GetType().InvokeMember(n, f, null, o, a); }
        static Dictionary<long, List<string>> Dirs()
        {
            var r = new Dictionary<long, List<string>>(); var G = System.Reflection.BindingFlags.GetProperty; var M = System.Reflection.BindingFlags.InvokeMethod;
            try { var ws = Com(Activator.CreateInstance(Type.GetTypeFromProgID("Shell.Application")), "Windows", M); int n = Convert.ToInt32(Com(ws, "Count", G)); for (int i = 0; i < n; i++) try { var w = Com(ws, "Item", M, i); if (w == null) continue; var u = Com(w, "LocationURL", G) as string; long h = Convert.ToInt64(Com(w, "HWND", G)); if (!r.ContainsKey(h)) r[h] = new List<string>(); if (!string.IsNullOrEmpty(u) && u.StartsWith("file:")) r[h].Add(new Uri(u).LocalPath); } catch { } } catch { }
            return r;
        }
        // Görev çubuğunda görünen pencereler, en üstteki başta
        public static List<object> Wins()
        {
            var r = new List<object>(); var fg = GetAncestor(Win.GetForegroundWindow(), 3); var ps = new Dictionary<uint, Tuple<string, long>>(); Dictionary<long, List<string>> dirs = null;
            EnumWindows(delegate (IntPtr h, IntPtr l)
            {
                if (!IsWindowVisible(h)) return true; int ex = GetWindowLong(h, -20), st = GetWindowLong(h, -16); bool app = (ex & 0x40000) != 0; if (!app && ((ex & 0x80) != 0 || GetWindow(h, 4) != IntPtr.Zero)) return true;
                int cl; DwmGetWindowAttribute(h, 14, out cl, 4); if (cl != 0) return true; var c = Cls(h); if (c == "Progman" || c == "WorkerW" || c == "Shell_TrayWnd" || c == "Windows.UI.Core.CoreWindow") return true;
                var t = Win.Title(h); if (t == "") return true; uint pid; Win.GetWindowThreadProcessId(h, out pid); Tuple<string, long> p;
                if (!ps.TryGetValue(pid, out p)) { string exe = ""; long at = 0, e, k, u; var o = OpenProcess(0x1000, false, pid); if (o != IntPtr.Zero) { var s = new StringBuilder(800); int n = 800; if (QueryFullProcessImageName(o, 0, s, ref n)) exe = s.ToString(); if (GetProcessTimes(o, out at, out e, out k, out u)) at = (at - 116444736000000000L) / 10000; CloseHandle(o); } ps[pid] = p = Tuple.Create(exe, at); }
                bool min = IsIconic(h); RECT f; if (min) { var w = new WP { len = 44 }; GetWindowPlacement(h, ref w); f = w.n; } else f = Frame(h);
                r.Add(new D { { "p", h.ToInt64().ToString() }, { "id", AppId(h, p.Item1) }, { "exe", p.Item1 }, { "born", p.Item2 }, { "t", t }, { "min", min }, { "max", IsZoomed(h) }, { "fg", h == fg }, { "app", (st & 0x40000) != 0 || (st & 0xC10000) == 0xC10000 }, { "x", f.l }, { "y", f.t }, { "w", f.r - f.l }, { "h", f.b - f.t } });
                if (c == "CabinetWClass") { dirs = dirs ?? Dirs(); List<string> dl; if (dirs.TryGetValue(h.ToInt64(), out dl)) ((D)r[r.Count - 1])["dir"] = dl; } return true;
            }, IntPtr.Zero);
            return r;
        }
        static int I(D a, string k) { return Convert.ToInt32(a[k]); }
        static bool On(D a, string k) { object v; return a.TryGetValue(k, out v) && v is bool && (bool)v; }
        static bool Near(RECT a, RECT b, int n) { return Math.Abs(a.l - b.l) <= n && Math.Abs(a.t - b.t) <= n && Math.Abs(a.r - b.r) <= n && Math.Abs(a.b - b.b) <= n; }
        static int Pad(int v) { return v < 0 || v > 60 ? 0 : v; }
        static string Why() { return Marshal.GetLastWin32Error() == 5 ? "yönetici olarak çalışıyor" : "taşınamadı"; }
        // Pencereyi görünen kenarı tam t olacak biçimde koyar. Hiçbir çağrı uygulamanın cevabını beklemez: açılırken donan program paneli kilitlemesin.
        static string Put(IntPtr h, RECT t, bool max)
        {
            var mid = new PT { x = (t.l + t.r) / 2, y = (t.t + t.b) / 2 }; if (max && IsZoomed(h) && !IsIconic(h) && MonitorFromWindow(h, 2) == MonitorFromPoint(mid, 2)) return null;
            if (IsIconic(h) || IsZoomed(h)) { var w = new WP { len = 44 }; GetWindowPlacement(h, ref w); w.flags = 4; w.show = 4; w.n = t; if (!SetWindowPlacement(h, ref w)) return Why(); Until(delegate { return !IsIconic(h) && !IsZoomed(h); }, 500); }
            RECT last = new RECT();
            for (int i = 0; i < 4; i++)
            {
                RECT f = Frame(h), o; GetWindowRect(h, out o); if (Near(f, t, 1) || (i > 1 && Near(f, last, 0))) break; last = f; // en küçük boyu yerinden büyük olan pencere daha fazla küçülmez
                var n = new RECT { l = t.l - Pad(f.l - o.l), t = t.t - Pad(f.t - o.t), r = t.r + Pad(o.r - f.r), b = t.b + Pad(o.b - f.b) };
                if (!SetWindowPos(h, IntPtr.Zero, n.l, n.t, n.r - n.l, n.b - n.t, 0x4214)) return Why(); RECT was = o; int calm = 0; Until(delegate { RECT z; GetWindowRect(h, out z); if (Near(z, n, 0)) return true; calm = !Near(z, o, 0) && Near(z, was, 0) ? calm + 1 : 0; was = z; return calm > 3; }, 250);
            }
            if (max) ShowWindowAsync(h, 3); return null;
        }
        static void Raise(IntPtr h) { if ((GetWindowLong(h, -20) & 8) != 0) return; SetWindowPos(h, (IntPtr)(-1), 0, 0, 0, 0, 0x4213); SetWindowPos(h, (IntPtr)(-2), 0, 0, 0, 0, 0x4213); } // öndeki pencereden odağı almadan üste çıkarır
        public static List<object> Place(object[] l, bool top)
        {
            var r = new List<object>(); foreach (D a in l)
            {
                var h = Ptr(a); string e = null; if (!IsWindow(h)) e = "kapandı"; else if (IsHungAppWindow(h)) e = "cevap vermiyor"; else if (On(a, "min")) { if (!IsIconic(h)) ShowWindowAsync(h, 7); } else { int x = I(a, "x"), y = I(a, "y"); e = Put(h, new RECT { l = x, t = y, r = x + I(a, "w"), b = y + I(a, "h") }, On(a, "max")); }
                r.Add(new D { { "p", a["p"] }, { "e", e } });
            }
            if (top) foreach (D a in l.Reverse()) { var h = Ptr(a); if (!On(a, "min") && IsWindow(h)) Raise(h); } return r;
        }
        static IntPtr Ptr(D a) { return (IntPtr)long.Parse((string)a["p"]); }
        static bool IsFg(IntPtr h) { var f = Win.GetForegroundWindow(); return f == h || GetAncestor(f, 3) == h; }
        public static bool Front(D a)
        {
            var h = Ptr(a); if (!IsWindow(h)) throw new Exception("Pencere kapanmış"); if (IsIconic(h)) { ShowWindowAsync(h, 9); Until(delegate { return !IsIconic(h); }, 500); }
            for (int i = 0; i < 3 && !IsFg(h); i++)
            {
                Win.Nudge(); uint me = GetCurrentThreadId(), pid, other = i == 0 ? 0 : Win.GetWindowThreadProcessId(Win.GetForegroundWindow(), out pid); bool tied = other != 0 && other != me && AttachThreadInput(me, other, true);
                try { SetForegroundWindow(h); if (tied) BringWindowToTop(h); } finally { if (tied) AttachThreadInput(me, other, false); } Until(delegate { return IsFg(h); }, 250);
            }
            if (IsFg(h)) return true; Raise(h); return false;
        }
        public static int Close(object[] l) { int n = 0; foreach (var p in l) if (PostMessage((IntPtr)long.Parse(p.ToString()), 0x10, IntPtr.Zero, IntPtr.Zero)) n++; return n; } // kaydetme sorusunu uygulama kendisi sorar
        public static string Icon(string id, string exe, int px)
        {
            var g = new Guid("bcc18b79-ba16-442f-80c4-8a59c30c463b"); IImg im = null; foreach (var n in new[] { id == "" ? "" : "shell:AppsFolder\\" + id, exe }) if (n != "" && SHCreateItemFromParsingName(n, IntPtr.Zero, ref g, out im) == 0 && im != null) break; else im = null;
            IntPtr hb; if (im == null || im.GetImage(new SZ { w = px, h = px }, 5, out hb) != 0) return null;
            try
            {
                BM b; GetObject(hb, Marshal.SizeOf(typeof(BM)), out b); if (b.bpp != 32 || b.bits == IntPtr.Zero) return null;
                using (var t = new System.Drawing.Bitmap(b.w, b.h, b.stride, System.Drawing.Imaging.PixelFormat.Format32bppPArgb, b.bits)) using (var c = new System.Drawing.Bitmap(t)) using (var ms = new MemoryStream()) { c.RotateFlip(System.Drawing.RotateFlipType.RotateNoneFlipY); c.Save(ms, System.Drawing.Imaging.ImageFormat.Png); return Convert.ToBase64String(ms.ToArray()); }
            }
            finally { DeleteObject(hb); }
        }
    }

    // ---------- Süreçler ve sistem ----------
    static class Procs
    {
        public static readonly Dictionary<string, string> paths = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        static Dictionary<int, TimeSpan> prev = new Dictionary<int, TimeSpan>(); static DateTime at = DateTime.UtcNow;
        public static void Remember(Process p) { lock (paths) { if (paths.ContainsKey(p.ProcessName)) return; try { paths[p.ProcessName] = p.MainModule.FileName; } catch { paths[p.ProcessName] = null; } } }
        public static string Icon(string name)
        {
            string path; lock (paths) paths.TryGetValue(name, out path); if (path == null) { var p = Process.GetProcessesByName(name).FirstOrDefault(); if (p == null) return null; try { path = p.MainModule.FileName; } catch { return null; } }
            using (var ic = System.Drawing.Icon.ExtractAssociatedIcon(path)) using (var b = ic.ToBitmap()) using (var ms = new MemoryStream()) { b.Save(ms, System.Drawing.Imaging.ImageFormat.Png); return Convert.ToBase64String(ms.ToArray()); }
        }
        public static List<object> Top()
        {
            var now = DateTime.UtcNow; double dt = (now - at).TotalSeconds * Environment.ProcessorCount; at = now; var cur = new Dictionary<int, TimeSpan>(); var g = new Dictionary<string, double[]>();
            foreach (var p in Process.GetProcesses())
            {
                try
                {
                    if (p.Id < 5) continue; double c = 0; try { var t = p.TotalProcessorTime; cur[p.Id] = t; TimeSpan o; if (prev.TryGetValue(p.Id, out o)) c = (t - o).TotalSeconds / dt * 100; } catch { }
                    double[] a; if (!g.TryGetValue(p.ProcessName, out a)) g[p.ProcessName] = a = new double[3]; a[0] += c; a[1] += p.WorkingSet64; a[2]++;
                }
                catch { }
                finally { p.Dispose(); }
            }
            prev = cur; return g.OrderByDescending(x => x.Value[0] * 40 + x.Value[1] / 1e8).Take(30).Select(x => (object)new D { { "n", x.Key }, { "cpu", Math.Round(Math.Max(0, x.Value[0]), 1) }, { "mem", x.Value[1] }, { "c", (int)x.Value[2] } }).ToList();
        }
        static readonly string[] Keep = { "csrss", "wininit", "winlogon", "services", "lsass", "smss", "system", "svchost", "dwm", "explorer", "fontdrvhost", "registry", "memory compression", "powershell", "node", "msmpeng", "sihost", "conhost" };
        public static int Kill(string n)
        {
            if (Keep.Contains(n.ToLower())) throw new Exception(n + " sistem için gerekli, kapatılmaz"); int k = 0;
            foreach (var p in Process.GetProcessesByName(n)) { try { if (p.SessionId != Process.GetCurrentProcess().SessionId) continue; if (p.MainWindowHandle != IntPtr.Zero && p.CloseMainWindow() && p.WaitForExit(1500)) { k++; continue; } p.Kill(); k++; } catch { } }
            if (k == 0) throw new Exception(n + " kapatılamadı"); return k;
        }
    }
    static class Sys
    {
        [StructLayout(LayoutKind.Sequential)] struct MS { public uint len, load; public ulong tp, ap, tpf, apf, tv, av, x; }
        [DllImport("kernel32.dll")] static extern bool GlobalMemoryStatusEx(ref MS m);
        static long rx = -1, tx; static ulong dr, dw; static DateTime nt, dt;
        public static D Net()
        {
            long r = 0, t = 0; foreach (var n in NetworkInterface.GetAllNetworkInterfaces()) { if (n.OperationalStatus != OperationalStatus.Up || n.NetworkInterfaceType == NetworkInterfaceType.Loopback || n.GetIPProperties().GatewayAddresses.Count == 0) continue; var s = n.GetIPStatistics(); r += s.BytesReceived; t += s.BytesSent; }
            var now = DateTime.UtcNow; double e = (now - nt).TotalSeconds; double a = 0, b = 0; if (rx >= 0 && e > 0) { a = Math.Max(0, (r - rx) / e); b = Math.Max(0, (t - tx) / e); } rx = r; tx = t; nt = now;
            var m = new MS { len = 64 }; GlobalMemoryStatusEx(ref m);
            return new D { { "down", Math.Round(a) }, { "up", Math.Round(b) }, { "commit", m.tpf - m.apf }, { "commitMax", m.tpf } };
        }
        public static D Slow(string host)
        {
            var d = new D();
            try { using (var s = new ManagementObjectSearcher("SELECT DiskReadBytesPersec,DiskWriteBytesPersec FROM Win32_PerfRawData_PerfDisk_PhysicalDisk WHERE Name='_Total'")) foreach (var o in s.Get()) { ulong r = Convert.ToUInt64(o["DiskReadBytesPersec"]), w = Convert.ToUInt64(o["DiskWriteBytesPersec"]); var now = DateTime.UtcNow; double e = (now - dt).TotalSeconds; if (dr > 0 && r >= dr) { d["read"] = Math.Round((r - dr) / e); d["write"] = Math.Round((w - dw) / e); } dr = r; dw = w; dt = now; } } catch { }
            try { using (var s = new ManagementObjectSearcher("SELECT PercentProcessorPerformance,ProcessorFrequency FROM Win32_PerfFormattedData_Counters_ProcessorInformation WHERE Name='_Total'")) foreach (var o in s.Get()) d["ghz"] = Math.Round(Convert.ToDouble(o["PercentProcessorPerformance"]) / 100 * Convert.ToDouble(o["ProcessorFrequency"]) / 1000, 2); } catch { }
            try { using (var p = new Ping()) { var r = p.Send(host, 1500); d["ping"] = r.Status == IPStatus.Success ? (object)r.RoundtripTime : null; } } catch { d["ping"] = null; }
            return d;
        }
        static List<string> InUse(string cap)
        {
            var l = new List<string>(); try
            {
                using (var k = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\CapabilityAccessManager\ConsentStore\" + cap))
                {
                    if (k == null) return l; foreach (var n in k.GetSubKeyNames()) { if (n == "NonPackaged") { using (var q = k.OpenSubKey(n)) foreach (var m in q.GetSubKeyNames()) using (var z = q.OpenSubKey(m)) if (Live(z)) { var exe = Path.GetFileNameWithoutExtension(m.Replace('#', '\\')); if (Running(exe)) l.Add(exe); } } else using (var z = k.OpenSubKey(n)) if (Live(z)) l.Add(n.Split('_')[0].Split('.').Last()); }
                }
            }
            catch { } return l;
        }
        // Windows çöken ya da silinen programın kaydını "kullanıyor" diye açık bırakabiliyor. Bu açılıştan eski ya da programı çalışmayan kayıt sayılmaz.
        [DllImport("kernel32.dll")] static extern ulong GetTickCount64();
        static bool Running(string exe) { var p = Process.GetProcessesByName(exe); foreach (var x in p) x.Dispose(); return p.Length > 0; }
        static bool Live(RegistryKey k) { var a = k.GetValue("LastUsedTimeStart"); var b = k.GetValue("LastUsedTimeStop"); return a is long && b is long && (long)b == 0 && (long)a > DateTime.UtcNow.AddMilliseconds(-(double)GetTickCount64()).ToFileTimeUtc(); }
        public static D Priv() { return new D { { "mic", InUse("microphone") }, { "cam", InUse("webcam") } }; }
    }

    static class Clip
    {
        [DllImport("user32.dll")] static extern uint GetClipboardSequenceNumber();
        static readonly List<string> items = new List<string>(); static uint seq; static string pending;
        static readonly Queue<Action> jobs = new Queue<Action>(); static readonly AutoResetEvent wake = new AutoResetEvent(false);
        // Pano yalnızca bu iş parçacığından açılabilir: işi sıraya koyup sonucunu bekleriz
        static object Sta(Func<object> f)
        {
            object r = null; Exception x = null; var done = new ManualResetEvent(false);
            lock (jobs) jobs.Enqueue(delegate { try { r = f(); } catch (Exception e) { x = e; } done.Set(); }); wake.Set();
            if (!done.WaitOne(7000)) throw new Exception("Pano cevap vermedi"); if (x != null) throw new Exception(x is ExternalException ? "Panoyu şu an başka bir uygulama kullanıyor" : x.Message); return r;
        }
        static bool Secret(System.Windows.Forms.IDataObject o) { return o != null && (o.GetDataPresent("ExcludeClipboardContentFromMonitorProcessing") || o.GetDataPresent("Clipboard Viewer Ignore")); }
        public static object Read() { return Sta(delegate { var o = System.Windows.Forms.Clipboard.GetDataObject(); if (Secret(o)) throw new Exception("Panodaki yazı gizli işaretlenmiş"); return o == null ? null : o.GetData(System.Windows.Forms.DataFormats.UnicodeText) as string; }); }
        public static void Text(string t) { Sta(delegate { System.Windows.Forms.Clipboard.SetDataObject(t, true, 8, 80); return null; }); }
        // Telefondan gelen fotoğraf: yönünü düzelt, büyükse küçült, panoya resim olarak koy
        public static void Picture(string file)
        {
            Sta(delegate
            {
                using (var fs = new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.ReadWrite)) using (var im = System.Drawing.Image.FromStream(fs))
                {
                    int o = 1; if (Array.IndexOf(im.PropertyIdList, 0x112) >= 0) o = BitConverter.ToUInt16(im.GetPropertyItem(0x112).Value, 0);
                    double k = Math.Min(1, 2600.0 / Math.Max(im.Width, im.Height));
                    using (var b = new System.Drawing.Bitmap(Math.Max(1, (int)(im.Width * k)), Math.Max(1, (int)(im.Height * k)), System.Drawing.Imaging.PixelFormat.Format24bppRgb))
                    {
                        using (var g = System.Drawing.Graphics.FromImage(b)) { g.InterpolationMode = System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic; g.Clear(System.Drawing.Color.White); g.DrawImage(im, 0, 0, b.Width, b.Height); }
                        var turn = new[] { 0, 0, 4, 2, 6, 5, 1, 7, 3 }; if (o > 1 && o < 9) b.RotateFlip((System.Drawing.RotateFlipType)turn[o]);
                        System.Windows.Forms.Clipboard.SetDataObject(b, true, 8, 80);
                    }
                }
                return null;
            });
        }
        public static void Loop()
        {
            while (true)
            {
                wake.WaitOne(500); while (true) { Action j = null; lock (jobs) if (jobs.Count > 0) j = jobs.Dequeue(); if (j == null) break; j(); }
                try
                {
                    if (pending != null) { var p = pending; pending = null; System.Windows.Forms.Clipboard.SetText(p); }
                    if (!Br.On("clip")) { if (items.Count > 0) items.Clear(); seq = GetClipboardSequenceNumber(); continue; }
                    uint s = GetClipboardSequenceNumber(); if (s == seq) continue; seq = s; var o = System.Windows.Forms.Clipboard.GetDataObject(); if (o == null) continue;
                    // Parola yöneticilerinin "geçmişe alma" işaretine uy
                    if (Secret(o)) continue;
                    var ms = o.GetData("CanIncludeInClipboardHistory") as MemoryStream; if (ms != null && ms.ReadByte() == 0) continue;
                    var t = o.GetData(System.Windows.Forms.DataFormats.UnicodeText) as string; if (string.IsNullOrWhiteSpace(t) || t.Length > 20000) continue;
                    items.Remove(t); items.Insert(0, t); if (items.Count > 10) items.RemoveAt(10); Push();
                }
                catch { }
            }
        }
        public static void Push() { Br.Ev("clip", items.Select(x => x.Length > 160 ? x.Substring(0, 160) + "…" : x).ToArray()); }
        public static void Pick(int i) { if (i >= 0 && i < items.Count) pending = items[i]; }
    }

    // ---------- Saatin yanındaki simge: pencere olmadığı için açma ve kapatma buradan ----------
    public static class Tepsi
    {
        [DllImport("user32.dll")] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);
        static System.Windows.Forms.NotifyIcon n;
        static System.Drawing.Icon Resim()
        {
            using (var b = new System.Drawing.Bitmap(32, 32))
            {
                using (var g = System.Drawing.Graphics.FromImage(b))
                {
                    g.SmoothingMode = System.Drawing.Drawing2D.SmoothingMode.AntiAlias; g.PixelOffsetMode = System.Drawing.Drawing2D.PixelOffsetMode.HighQuality; var mor = System.Drawing.Color.FromArgb(155, 123, 255); var ak = System.Drawing.Color.FromArgb(241, 238, 232);
                    Kare(g, System.Drawing.Color.FromArgb(22, 24, 29), 0, 0, 32, 32, 8); Kare(g, mor, 5, 5, 13, 11, 3); Kare(g, ak, 20, 5, 7, 11, 3); Kare(g, ak, 5, 18, 7, 9, 3); Kare(g, mor, 14, 18, 13, 9, 3);
                }
                return System.Drawing.Icon.FromHandle(b.GetHicon());
            }
        }
        static void Kare(System.Drawing.Graphics g, System.Drawing.Color c, float x, float y, float w, float h, float r)
        {
            using (var p = new System.Drawing.Drawing2D.GraphicsPath()) using (var f = new System.Drawing.SolidBrush(c)) { float d = r * 2; p.AddArc(x, y, d, d, 180, 90); p.AddArc(x + w - d, y, d, d, 270, 90); p.AddArc(x + w - d, y + h - d, d, d, 0, 90); p.AddArc(x, y + h - d, d, d, 90, 90); p.CloseFigure(); g.FillPath(f, p); }
        }
        public static void Ac(bool haber)
        {
            if (n != null) return;
            var t = new Thread(delegate ()
            {
                try { SetThreadDpiAwarenessContext(new IntPtr(-4)); } catch { }
                var ac = new System.Windows.Forms.MenuItem("Düzenleyiciyi aç", delegate { Br.Ev("tepsi", "ac"); }) { DefaultItem = true }; var kapat = new System.Windows.Forms.MenuItem("MasaDeck'i kapat", delegate { Br.Ev("tepsi", "kapat"); });
                n = new System.Windows.Forms.NotifyIcon { Icon = Resim(), Text = "MasaDeck çalışıyor", ContextMenu = new System.Windows.Forms.ContextMenu(new[] { ac, kapat }) };
                n.MouseClick += delegate (object s, System.Windows.Forms.MouseEventArgs e) { if (e.Button == System.Windows.Forms.MouseButtons.Left) Br.Ev("tepsi", "ac"); };
                n.Visible = true; if (haber) n.ShowBalloonTip(5000, "MasaDeck arka planda çalışıyor", "Kapatmak için saatin yanındaki MasaDeck simgesine sağ tıkla.", System.Windows.Forms.ToolTipIcon.None);
                System.Windows.Forms.Application.Run();
            }) { IsBackground = true }; t.SetApartmentState(ApartmentState.STA); t.Start();
        }
        public static void Kapat() { var x = n; if (x != null) try { x.Visible = false; } catch { } }
    }

    // ---------- Komut döngüsü ----------
    public static class Br
    {
        static readonly object lk = new object(); static JavaScriptSerializer js = new JavaScriptSerializer { MaxJsonLength = int.MaxValue }; static TextWriter o;
        static volatile HashSet<string> on = new HashSet<string>(); static D duck; static string pingHost = "1.1.1.1";
        public static Func<string, Dictionary<string, object>, object> Media;
        public static bool On(string f) { return on.Contains(f); }
        public static void Write(object x) { lock (lk) { o.WriteLine(js.Serialize(x)); o.Flush(); } }
        public static void Ev(string e, object d) { Write(new D { { "ev", e }, { "d", d } }); }
        static void Loop(string f, int ms, Action a) { var t = new Thread(delegate () { while (true) { if (f == null || On(f)) { try { a(); } catch { } Thread.Sleep(ms); } else Thread.Sleep(150); } }); t.IsBackground = true; t.SetApartmentState(ApartmentState.MTA); t.Start(); }
        static string S(D a, string k) { object v; return a.TryGetValue(k, out v) && v != null ? v.ToString() : ""; }
        static double N(D a, string k) { object v; return a.TryGetValue(k, out v) && v != null ? Convert.ToDouble(v, System.Globalization.CultureInfo.InvariantCulture) : 0; }
        static bool? B(D a, string k) { object v; return a.TryGetValue(k, out v) && v is bool ? (bool?)(bool)v : null; }

        public static void Run()
        {
            o = new StreamWriter(Console.OpenStandardOutput(), new UTF8Encoding(false)); var r = new StreamReader(Console.OpenStandardInput(), new UTF8Encoding(false));
            Loop("net", 1000, delegate { Ev("net", Sys.Net()); }); Loop("slow", 2000, delegate { Ev("slow", Sys.Slow(pingHost)); }); Loop("procs", 2500, delegate { Ev("procs", Procs.Top()); });
            Loop("audio", 900, delegate { Ev("audio", Snd.State()); }); Loop("levels", 90, delegate { Ev("levels", Snd.Levels()); }); Loop("fg", 1000, delegate { Ev("fg", Win.Fg()); }); Loop("priv", 1500, delegate { Ev("priv", Sys.Priv()); });
            Loop("media", 1000, delegate { if (Media != null) Ev("media", Media("state", null)); });
            Loop(null, 120, delegate { var d = duck; if (d != null) Snd.Duck(true, ((System.Collections.ArrayList)d["skip"]).Cast<object>().Select(x => x.ToString()).ToArray(), N(d, "to"), N(d, "thr")); });
            var lb = new Thread(Snd.Loopback) { IsBackground = true }; lb.SetApartmentState(ApartmentState.MTA); lb.Start();
            var cb = new Thread(Clip.Loop) { IsBackground = true }; cb.SetApartmentState(ApartmentState.STA); cb.Start();
            Ev("ready", Media != null);
            var main = new Thread(delegate ()
            {
                string line; while ((line = r.ReadLine()) != null)
                {
                    if (line.Length == 0) continue; D m = null; try { m = js.Deserialize<D>(line); object ar; m.TryGetValue("a", out ar); var res = Do((string)m["c"], ar as D ?? new D()); Write(new D { { "id", m["id"] }, { "ok", true }, { "d", res } }); }
                    catch (Exception e) { while (e.InnerException != null) e = e.InnerException; Write(new D { { "id", m != null && m.ContainsKey("id") ? m["id"] : null }, { "ok", false }, { "e", e.Message } }); }
                }
            }); main.SetApartmentState(ApartmentState.MTA); main.Start(); main.Join(); Tepsi.Kapat(); Snd.Duck(false, null, 0, 0); Environment.Exit(0);
        }
        static object Do(string c, D a)
        {
            switch (c)
            {
                case "watch": { var s = new HashSet<string>(); foreach (var x in (System.Collections.ArrayList)a["f"]) s.Add(x.ToString()); bool nc = s.Contains("clip") && !on.Contains("clip"); on = s; if (S(a, "ping") != "") pingHost = S(a, "ping"); if (nc) Clip.Push(); return null; }
                case "audio": return Snd.State();
                case "vol": Snd.SetVol(S(a, "id"), (int)N(a, "flow"), N(a, "v")); return null;
                case "mute": Snd.SetMute(S(a, "id"), (int)N(a, "flow"), B(a, "m")); return null;
                case "muteall": if (B(a, "out") == true) Snd.MuteAll(0, B(a, "m") ?? true); if (B(a, "in") == true) Snd.MuteAll(1, B(a, "m") ?? true); return null;
                case "balance": Snd.Balance(S(a, "id"), N(a, "v")); return null;
                case "appvol": Snd.AppVol(S(a, "app"), a.ContainsKey("v") ? (double?)N(a, "v") : null, B(a, "m"), B(a, "toggle") == true); return null;
                case "default": Snd.SetDefault(S(a, "id")); return null;
                case "duck": if (B(a, "on") == true) duck = a; else { duck = null; Thread.Sleep(150); Snd.Duck(false, null, 0, 0); } return null;
                case "keys": Win.Keys(S(a, "k"), Math.Max(1, Math.Min(24, (int)N(a, "n")))); return null;
                case "text": Win.Text(S(a, "t")); return null;
                case "move": Win.Mouse((int)N(a, "x"), (int)N(a, "y"), 1, 0); return null;
                case "scroll": if (N(a, "y") != 0) Win.Mouse(0, 0, 0x800, (int)N(a, "y")); if (N(a, "x") != 0) Win.Mouse(0, 0, 0x1000, (int)N(a, "x")); return null;
                case "click": Win.Click(S(a, "b"), S(a, "how")); return null;
                case "clickat": Win.ClickAt((int)N(a, "x"), (int)N(a, "y"), S(a, "b"), B(a, "two") == true); return null;
                case "screens": return Wm.Run(delegate { return Win.Screens(); });
                case "folders": return Win.Folders();
                case "clipread": return Clip.Read();
                case "cliptext": Clip.Text(S(a, "t")); return null;
                case "clippic": Clip.Picture(S(a, "p")); return null;
                case "lock": Win.LockWorkStation(); return null;
                case "screenon": Win.ScreenOn(B(a, "nudge") == true); return null;
                case "screenoff": Win.ScreenOff(); return null;
                case "tepsi": Tepsi.Ac(B(a, "haber") == true); return null;
                case "suspend": ThreadPool.QueueUserWorkItem(delegate { Thread.Sleep(600); Win.SetSuspendState(B(a, "hib") == true, false, false); }); return null;
                case "wins": return Wm.Run(delegate { return Wm.Wins(); });
                case "place": return Wm.Run(delegate { return Wm.Place(((System.Collections.ArrayList)a["l"]).ToArray(), B(a, "top") == true); });
                case "front": return Wm.Run(delegate { return Wm.Front(a); });
                case "winclose": return Wm.Run(delegate { return Wm.Close(((System.Collections.ArrayList)a["l"]).ToArray()); });
                case "appicon": return Wm.Run(delegate { return Wm.Icon(S(a, "id"), S(a, "x"), 144); });
                case "bright": return Win.Bright((int)N(a, "i"), a.ContainsKey("v") ? N(a, "v") : -1);
                case "modes": return Win.Modes();
                case "setmode": Win.SetMode((uint)N(a, "w"), (uint)N(a, "h"), (uint)N(a, "hz")); return null;
                case "midi": Win.Midi((int)N(a, "dev"), (int)N(a, "msg"), (int)N(a, "off")); return null;
                case "kill": return Procs.Kill(S(a, "n"));
                case "icon": return Procs.Icon(S(a, "n"));
                case "clip": Clip.Pick((int)N(a, "i")); return null;
                case "protect": return Convert.ToBase64String(System.Security.Cryptography.ProtectedData.Protect(Encoding.UTF8.GetBytes(S(a, "s")), null, System.Security.Cryptography.DataProtectionScope.CurrentUser));
                case "unprotect": return Encoding.UTF8.GetString(System.Security.Cryptography.ProtectedData.Unprotect(Convert.FromBase64String(S(a, "s")), null, System.Security.Cryptography.DataProtectionScope.CurrentUser));
                default: if (c.StartsWith("media.")) { if (Media == null) throw new Exception("Medya denetimi bu Windows'ta açılamadı"); return Media(c.Substring(6), a); } throw new Exception("Bilinmeyen komut: " + c);
            }
        }
    }
}
