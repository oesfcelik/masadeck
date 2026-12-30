// MasaDeck'i penceresiz başlatır ve hazır olunca çıkar. baslat.cmd, baslangic.cmd ve kapat.cmd bunu çağırır.
//   --ac: düzenleyiciyi tarayıcıda da açar    --kapat: çalışan MasaDeck'i kapatır
import fs from 'node:fs'; import net from 'node:net'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process';
const ROOT = path.resolve(import.meta.dirname, '..'), DATA = process.env.MASADECK_DATA || path.join(ROOT, 'data'), var_ = f => process.argv.includes(f);
const oku = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {}; } }, PORT = oku(path.join(DATA, 'config.json')).port || 8787, URL_ = `http://127.0.0.1:${PORT}`, SURUM = oku(path.join(ROOT, 'package.json')).version;
const bekle = ms => new Promise(r => setTimeout(r, ms)), durum = () => fetch(URL_ + '/api/state', { signal: AbortSignal.timeout(3000) }).then(r => r.json()).then(j => j?.cfg ? j : null).catch(() => null);
const kapat = async () => { const r = await fetch(URL_ + '/api/kapat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }).catch(() => null); if (!r?.ok) return false; for (let i = 0; i < 40; i++) { if (!await durum()) return true; await bekle(250); } return false; };
const dolu = () => new Promise(r => { const k = net.connect(PORT, '127.0.0.1'); k.on('connect', () => { k.destroy(); r(true); }); k.on('error', () => r(false)); });
const cik = (m, k = 0) => { console.log(m); process.exitCode = k; };
async function basla() {
  const s = await durum();
  if (var_('--kapat')) return !s ? cik('MasaDeck zaten kapalı.') : await kapat() ? cik('MasaDeck kapandı.') : cik('MasaDeck kapatılamadı. Siyah MasaDeck penceresi açıksa onu kapat.', 1);
  if (s && s.surum !== SURUM && !await kapat()) return cik('MasaDeck\'in eski sürümü hâlâ açık. Görev çubuğundaki siyah MasaDeck penceresini kapat, sonra yeniden dene.', 1);
  if (!s && await dolu()) return cik(`${PORT} numaralı kapıyı başka bir program kullanıyor, MasaDeck açılamıyor.`, 1);
  if (!s || s.surum !== SURUM) {
    // Yollar ortam değişkeniyle gider: klasör adında boşluk, tırnak ya da Türkçe harf olabilir
    spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', "$p = New-Object Diagnostics.ProcessStartInfo; $p.FileName = $env:MD_NODE; $p.Arguments = $env:MD_ARG; $p.WorkingDirectory = $env:MD_ROOT; $p.WindowStyle = 'Hidden'; [void][Diagnostics.Process]::Start($p)"], { windowsHide: true, stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, MD_NODE: process.execPath, MD_ROOT: ROOT, MD_ARG: 'server\\index.js --gizli' + (var_('--ac') ? ' --haber' : '') } });
    let ok = false; for (let i = 0; i < 80 && !(ok = !!await durum()); i++) await bekle(250);
    if (!ok) { let g = ''; try { g = fs.readFileSync(path.join(DATA, 'masadeck.log'), 'utf8').trim().slice(-1500); } catch { /* yok */ } return cik('MasaDeck açılamadı.' + (g ? '\n' + g : ''), 1); }
  }
  if (var_('--ac')) spawn('explorer.exe', [URL_], { detached: true, stdio: 'ignore' }).unref();
  cik(s && s.surum === SURUM ? 'MasaDeck zaten açık.' : 'MasaDeck arka planda çalışıyor. Simgesi saatin yanında.');
}
await basla();
