# Köprünün tuş, tekerlek, tıklama ve pano işlerini hiçbir şeye dokunmadan dener.
# Giriş: yolladığımız her olay bir kancada yakalanıp yutulur, açık uygulamalara ulaşmaz. Pano: ayrı bir pencere istasyonunda, senin panonla ilgisi yok.
# Çalıştır: powershell -NoProfile -ExecutionPolicy Bypass -File test/bridge-dry.ps1 giris   (veya: pano)
param([string]$ne = 'giris', [string]$resim = '')
$ErrorActionPreference = 'Stop'; [Console]::OutputEncoding = New-Object Text.UTF8Encoding $false
$cs = [IO.File]::ReadAllText((Join-Path $PSScriptRoot '..\server\win\bridge.cs'), [Text.Encoding]::UTF8)
$refs = 'System.Core', 'System.Management', 'System.Web.Extensions', 'System.Drawing', 'System.Windows.Forms', 'System.Security'
$asm = Add-Type -TypeDefinition $cs -ReferencedAssemblies $refs -PassThru | Select-Object -First 1; $A = $asm.Assembly
$win = $A.GetType('Masa.Win'); $clip = $A.GetType('Masa.Clip')
Add-Type -ReferencedAssemblies System.Windows.Forms, System.Drawing -TypeDefinition @'
using System; using System.Collections.Generic; using System.Runtime.InteropServices; using System.Threading;
public static class Kanca {
  delegate IntPtr P(int c, IntPtr w, IntPtr l); [DllImport("user32.dll")] static extern IntPtr SetWindowsHookEx(int id, P p, IntPtr h, uint t); [DllImport("user32.dll")] static extern IntPtr CallNextHookEx(IntPtr h, int c, IntPtr w, IntPtr l); [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern IntPtr GetModuleHandle(string n);
  [StructLayout(LayoutKind.Sequential)] public struct PT { public int x, y; } [DllImport("user32.dll")] public static extern bool GetCursorPos(out PT p);
  static P a = K, b = M; public static readonly List<string> Log = new List<string>(); public static volatile bool Ready;
  static IntPtr K(int c, IntPtr w, IntPtr l) { if (c >= 0 && (Marshal.ReadInt32(l, 8) & 0x10) != 0) { lock (Log) Log.Add(((int)w == 0x100 || (int)w == 0x104 ? "+" : "-") + Marshal.ReadInt32(l).ToString("X2")); return (IntPtr)1; } return CallNextHookEx(IntPtr.Zero, c, w, l); }
  static IntPtr M(int c, IntPtr w, IntPtr l) { if (c >= 0 && (Marshal.ReadInt32(l, 12) & 1) != 0) { int m = (int)w; lock (Log) Log.Add(m == 0x20A ? "tekerlek" + (short)(Marshal.ReadInt32(l, 8) >> 16) : m == 0x200 ? "git" + Marshal.ReadInt32(l) + "," + Marshal.ReadInt32(l, 4) : m == 0x201 ? "sol+" : m == 0x202 ? "sol-" : m == 0x204 ? "sag+" : m == 0x205 ? "sag-" : "fare" + m); return (IntPtr)1; } return CallNextHookEx(IntPtr.Zero, c, w, l); }
  public static void Start() { var t = new Thread(delegate () { var h = GetModuleHandle(null); var x = SetWindowsHookEx(13, a, h, 0); var y = SetWindowsHookEx(14, b, h, 0); Ready = x != IntPtr.Zero && y != IntPtr.Zero; System.Windows.Forms.Application.Run(); }); t.IsBackground = true; t.Start(); Thread.Sleep(400); }
  public static string Take() { Thread.Sleep(120); lock (Log) { var s = string.Join(" ", Log.ToArray()); Log.Clear(); return s; } }
}
public static class Istasyon {
  public static object Resim() { var i = System.Windows.Forms.Clipboard.GetImage() as System.Drawing.Bitmap; if (i == null) return "yok"; var a = i.GetPixel(i.Width / 2, 5); var b = i.GetPixel(i.Width / 2, i.Height - 6); return i.Width + "x" + i.Height + " üst:" + (a.R > 200 && a.B < 60 ? "kırmızı" : a.B > 200 && a.R < 60 ? "mavi" : a.ToString()) + " alt:" + (b.R > 200 && b.B < 60 ? "kırmızı" : b.B > 200 && b.R < 60 ? "mavi" : b.ToString()); }
  [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)] static extern IntPtr CreateWindowStation(string n, int f, uint a, IntPtr s); [DllImport("user32.dll", SetLastError = true)] static extern bool SetProcessWindowStation(IntPtr h); [DllImport("user32.dll", CharSet = CharSet.Unicode, SetLastError = true)] static extern IntPtr CreateDesktop(string n, IntPtr d, IntPtr m, int f, uint a, IntPtr s); [DllImport("user32.dll", SetLastError = true)] static extern bool SetThreadDesktop(IntPtr h);
  public static string Ayir(Action loop) { var w = CreateWindowStation(null, 0, 0x37F, IntPtr.Zero); if (w == IntPtr.Zero || !SetProcessWindowStation(w)) return "istasyon açılamadı " + Marshal.GetLastWin32Error(); var d = CreateDesktop("deneme", IntPtr.Zero, IntPtr.Zero, 0, 0x1FF, IntPtr.Zero); if (d == IntPtr.Zero) return "masaüstü açılamadı"; string e = null; var ok = new ManualResetEvent(false); var t = new Thread(delegate () { if (!SetThreadDesktop(d)) e = "bağlanamadı"; ok.Set(); if (e == null) loop(); }); t.SetApartmentState(ApartmentState.STA); t.IsBackground = true; t.Start(); ok.WaitOne(); return e; }
}
'@
$bad = 0
function Check($name, $got, $want) { $ok = "$got" -eq "$want"; if (-not $ok) { $script:bad++ }; '{0} {1}{2}' -f $(if ($ok) { 'tamam ' } else { 'HATA  ' }), $name, $(if ($ok) { '' } else { "`n        gelen:    $got`n        beklenen: $want" }) }
if ($ne -eq 'giris') {
    [Kanca]::Start(); if (-not [Kanca]::Ready) { 'Kanca kurulamadı, deneme yapılmadı'; exit 1 }
    $keys = $win.GetMethod('Keys', [type[]]@([string], [int])); $call = { param($k, $n) $keys.Invoke($null, @([string]$k, [int]$n)) | Out-Null; [Kanca]::Take() }
    # Önce kancanın gerçekten yuttuğunu, zararsız F24 ile kanıtla
    Check 'F24 yakalandı' (& $call 'f24' 1) '+87 -87'; if ($bad) { 'Kanca çalışmıyor, durdum'; exit 1 }
    Check 'aynı tuş üç kez' (& $call 'f24' 3) '+87 -87 +87 -87 +87 -87'
    $p0 = New-Object Kanca+PT; [void][Kanca]::GetCursorPos([ref]$p0)
    Check 'tekerlek yukarı' (& $call 'wheelup' 1) 'tekerlek120'
    Check 'tekerlek aşağı, iki adım' (& $call 'wheeldown' 2) 'tekerlek-120 tekerlek-120'
    Check 'ctrl ile tekerlek' (& $call 'ctrl+wheelup' 1) '+A2 tekerlek120 -A2'
    Check 'alt ile tekerlek (menü açılmasın diye boş tuş)' (& $call 'alt+wheeldown' 1) '+A4 tekerlek-120 +E8 -E8 -A4'
    Check 'shift+sol ok' (& $call 'shift+left' 1) '+A0 +25 -25 -A0'
    Check 'iki kısayol art arda' (& $call 'ctrl+k ctrl+s' 1) '+A2 +4B -4B -A2 +A2 +53 -53 -A2'
    Check 'artı tuşu' (& $call 'num+' 1) '+6B -6B'
    $e = ''; try { & $call 'alt+wheelsag' 1 | Out-Null } catch { $e = $_.Exception.InnerException.InnerException.Message; if (-not $e) { $e = $_.Exception.InnerException.Message } }; Check 'uydurma tekerlek adı reddedilir' $e 'Bilinmeyen tuş: wheelsag'
    # Tıklama: ekranların gerçek yerinden hesaplanan nokta doğru yere mi düşüyor?
    $scr = $win.GetMethod('Screens').Invoke($null, @()); $x0 = ($scr | ForEach-Object { $_['x'] } | Measure-Object -Minimum).Minimum; $y0 = ($scr | ForEach-Object { $_['y'] } | Measure-Object -Minimum).Minimum
    $x1 = ($scr | ForEach-Object { $_['x'] + $_['w'] } | Measure-Object -Maximum).Maximum; $y1 = ($scr | ForEach-Object { $_['y'] + $_['h'] } | Measure-Object -Maximum).Maximum
    foreach ($s in $scr) { $px = $s['x'] + [int]($s['w'] / 3); $py = $s['y'] + [int]($s['h'] / 4); $nx = [int][math]::Round(($px - $x0) * 65535 / ($x1 - $x0 - 1)); $ny = [int][math]::Round(($py - $y0) * 65535 / ($y1 - $y0 - 1)); $win.GetMethod('ClickAt').Invoke($null, @([int]$nx, [int]$ny, 'left', $false)) | Out-Null; $l = [Kanca]::Take()
        $m = [regex]::Match($l, 'git(-?\d+),(-?\d+) sol\+ sol-'); $d = if ($m.Success) { [math]::Max([math]::Abs([int]$m.Groups[1].Value - $px), [math]::Abs([int]$m.Groups[2].Value - $py)) } else { 999 }; Check "ekran $($s['w'])x$($s['h']): tıklama yeri ($d piksel sapma)" ($d -le 1) $true }
    $p1 = New-Object Kanca+PT; [void][Kanca]::GetCursorPos([ref]$p1); 'imleç yerinde: ' + ([math]::Abs($p0.x - $p1.x) -le 4000)
    'klasörler: ' + (($win.GetMethod('Folders').Invoke($null, @()).Values | ForEach-Object { Test-Path $_ }) -join ', ')
} else {
    $loop = [Delegate]::CreateDelegate([Action], $clip.GetMethod('Loop')); $e = [Istasyon]::Ayir($loop); if ($e) { "Ayrı pano açılamadı ($e), deneme yapılmadı"; exit 1 }
    Check 'boş pano' $clip.GetMethod('Read').Invoke($null, @()) ''
    $t = "Revizyon: ğüşiöç İI`r`n00:12.40 [Altyazı] aşağıda"; $clip.GetMethod('Text').Invoke($null, @($t)) | Out-Null; Check 'yazı koy ve geri oku' $clip.GetMethod('Read').Invoke($null, @()) $t
    if ($resim) { $clip.GetMethod('Picture').Invoke($null, @($resim)) | Out-Null; $sta = $clip.GetMethod('Sta', [Reflection.BindingFlags]'NonPublic,Static'); $f = [Delegate]::CreateDelegate([Func[object]], [Istasyon].GetMethod('Resim')); Check 'resim: yan çekilmiş fotoğraf düzeltilip kondu' $sta.Invoke($null, @($f)) '200x400 üst:kırmızı alt:mavi' }
}
if ($bad) { "$bad hata"; exit 1 } else { 'hepsi geçti' }
