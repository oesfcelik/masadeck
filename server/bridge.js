// Windows köprüsüyle konuşur: call() istek-cevap, on() olay. Köprü ölürse kendini yeniden başlatır.
import { spawn } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

export const bus = new EventEmitter(); bus.setMaxListeners(200);
let ps, seq = 0, ready = false, stopping = false, fails = 0;
const wait = new Map(), feats = new Map();
export const state = { ready: false, media: false, error: '' };

export function start() {
  if (process.platform !== 'win32') { state.error = 'Köprü yalnızca Windows içindir'; return; }
  const file = fileURLToPath(new URL('./win/bridge.ps1', import.meta.url));
  ps = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', file], { windowsHide: true });
  const born = Date.now(); let err = '';
  ps.stderr.on('data', b => { err = (err + b).slice(-3000); });
  createInterface({ input: ps.stdout }).on('line', l => {
    let m; try { m = JSON.parse(l); } catch { return; }
    if (m.ev === 'ready') { ready = state.ready = true; state.media = m.d; state.error = m.d ? '' : err; sendWatch(); bus.emit('ready'); return; }
    if (m.ev) return bus.emit(m.ev, m.d);
    const w = wait.get(m.id); if (!w) return; wait.delete(m.id); clearTimeout(w.t); m.ok ? w.res(m.d) : w.rej(new Error(m.e));
  });
  ps.on('exit', () => {
    ready = state.ready = false; for (const w of wait.values()) { clearTimeout(w.t); w.rej(new Error('Windows köprüsü kapandı')); } wait.clear();
    if (stopping) return; state.error = err || 'Windows köprüsü kapandı'; fails = Date.now() - born > 60000 ? 0 : fails + 1;
    if (fails < 5) setTimeout(start, 1000 * 2 ** fails); else console.error('Windows köprüsü açılamıyor:', state.error);
  });
  ps.stdin.on('error', () => {});
}
export function call(c, a = {}, ms = 8000) {
  if (!ready) return Promise.reject(new Error('Windows köprüsü henüz hazır değil'));
  return new Promise((res, rej) => { const id = ++seq; wait.set(id, { res, rej, t: setTimeout(() => { wait.delete(id); rej(new Error('Windows cevap vermedi')); }, ms) }); ps.stdin.write(JSON.stringify({ id, c, a }) + '\n'); });
}
// Özellikler sayaçlı: hiç kimse izlemiyorsa köprü o işi yapmaz
let ping = '1.1.1.1';
const sendWatch = () => ready && call('watch', { f: [...feats].filter(([, n]) => n > 0).map(([f]) => f), ping }).catch(() => {});
export function watch(f, on) { const n = (feats.get(f) || 0) + (on ? 1 : -1); feats.set(f, Math.max(0, n)); if ((on && n === 1) || n === 0) sendWatch(); }
export function setPing(h) { ping = h; sendWatch(); }
export function stop() { stopping = true; ps?.stdin.end(); }
