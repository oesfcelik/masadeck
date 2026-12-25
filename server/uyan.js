// Android uygulaması için: ağda bulunma, sahte bilgisayara karşı kanıt ve uyandırma (Wake-on-LAN) bilgisi
import dgram from 'node:dgram'; import os from 'node:os'; import crypto from 'node:crypto'; import { execFile } from 'node:child_process'; import { promisify } from 'node:util';
const SANAL = /vethernet|virtual|vmware|wsl|loopback|bluetooth|tailscale|zerotier|vpn/i;
export const macs = () => [...new Set(Object.entries(os.networkInterfaces()).filter(([n]) => !SANAL.test(n)).flatMap(([, a]) => a.filter(i => !i.internal && i.mac !== '00:00:00:00:00:00').map(i => i.mac.toLowerCase())))];
// Uygulama yerel ağa "MASADECK?" diye sorar, yalnızca bilgisayarın adı ve kapısı söylenir
let s = null;
export function duyur(on, port, host) {
  if (!on) { s?.close(); s = null; return; } if (s) return; const x = s = dgram.createSocket({ type: 'udp4', reuseAddr: true });
  x.on('error', () => { if (s === x) s = null; try { x.close(); } catch { /* zaten kapalı */ } }); x.on('message', (m, r) => { if (m.length < 40 && m.toString() === 'MASADECK?') x.send(JSON.stringify({ masadeck: 1, n: os.hostname(), p: port }), r.port, r.address); }); x.bind(port, host);
}
// Uygulama, koda bakmadan önce karşıdakinin kodu bildiğini ve sertifikanın ona ait olduğunu görür. Kod kısa olduğu için türetme bilerek yavaş.
const pbk = promisify(crypto.pbkdf2); export const TUR = 200000;
export const kanit = async (code, n, fp) => (await pbk(code, Buffer.concat([Buffer.from(n, 'hex'), Buffer.from(fp.replaceAll(':', ''), 'hex')]), TUR, 32, 'sha256')).toString('hex');
// Yalnızca okur, hiçbir ayarı değiştirmez
const PS = `$ErrorActionPreference='SilentlyContinue'; $w=(powercfg /devicequery wake_armed) -join '|'; $l=@(Get-NetAdapter -Physical | Where-Object Status -eq 'Up' | ForEach-Object { $a=$_; $v=@{}; Get-NetAdapterAdvancedProperty -Name $a.Name | ForEach-Object { $v[$_.RegistryKeyword]=[string]($_.RegistryValue | Select-Object -First 1) }; @{ n=$a.Name; kablo=($a.PhysicalMediaType -notmatch '802.11|Wireless'); izin=($w -like ('*'+[WildcardPattern]::Escape($a.InterfaceDescription)+'*')); sihir=$v['*WakeOnMagicPacket']; s5=$v['S5WakeOnLan'] } }); $h=(Get-ItemProperty 'HKLM:\\SYSTEM\\CurrentControlSet\\Control\\Session Manager\\Power').HiberbootEnabled; ConvertTo-Json -Compress -Depth 4 @{ l=$l; hizli=($h -eq 1) }`;
export const durum = () => new Promise(r => execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', PS], { windowsHide: true, timeout: 20000 }, (e, o) => { try { const d = JSON.parse(o), sec = v => v == null || v === '' ? null : v !== '0'; r({ hizli: d.hizli, l: [].concat(d.l || []).map(a => ({ n: a.n, kablo: a.kablo, izin: a.izin, sihir: sec(a.sihir), s5: sec(a.s5) })) }); } catch { r({ hizli: null, l: [] }); } }));
