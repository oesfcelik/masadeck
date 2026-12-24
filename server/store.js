// Ayarlar (config.json), durum (state.json) ve şifreli anahtarlar (secrets.json, Windows DPAPI).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { call } from './bridge.js';
export const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
export const DATA = process.env.MASADECK_DATA || path.join(ROOT, 'data');
fs.mkdirSync(DATA, { recursive: true });
const file = n => path.join(DATA, n);
function read(n, d) {
  for (const f of [file(n), file(n + '.bak')]) try { return { ...d, ...JSON.parse(fs.readFileSync(f, 'utf8')) }; } catch (e) { if (e.code !== 'ENOENT') console.error(`${f} okunamadı, yedeğe bakılıyor: ${e.message}`); }
  return structuredClone(d);
}
function write(n, o) { const f = file(n), t = f + '.tmp'; fs.writeFileSync(t, JSON.stringify(o, null, 1), { mode: 0o600 }); if (fs.existsSync(f)) fs.copyFileSync(f, f + '.bak'); fs.renameSync(t, f); }
const k = (type, x, y, w, h, o) => ({ id: type.replace(/\W/g, '') + x + y, type, x, y, w, h, ...(o ? { o } : {}) });
const START = [
  { id: 'ana', name: 'Ana', widgets: [k('clock', 0, 0, 4, 2), k('weather', 4, 0, 3, 2), k('media', 7, 0, 5, 2), k('shortcuts', 0, 2, 6, 3), k('gauge', 6, 2, 2, 2, { m: 'cpu' }), k('gauge', 8, 2, 2, 2, { m: 'gpu' }), k('volume', 11, 2, 1, 4), k('stat', 10, 2, 1, 2, { m: 'mem' }), k('spectrum', 6, 4, 5, 2), k('pagebuttons', 0, 5, 6, 1)] },
  { id: 'sis', name: 'Sistem', widgets: [k('chart', 0, 0, 5, 2, { m: 'cpu', m2: 'gpu' }), k('gpu', 5, 0, 4, 3), k('meters', 9, 0, 3, 4), k('chart', 0, 2, 5, 2, { m: 'down', m2: 'up' }), k('topprocs', 5, 3, 4, 3), k('cores', 0, 4, 5, 2), k('stat', 9, 4, 3, 2, { m: 'ping' })] },
  { id: 'ses', name: 'Ses', widgets: [k('audio-mixer', 0, 0, 5, 6), k('audio-outputs', 5, 0, 4, 3), k('microphone', 9, 0, 3, 2), k('panic-mute', 9, 2, 3, 2), k('spectrum', 5, 3, 4, 3), k('audio-meter', 9, 4, 3, 2)] },
  { id: 'kod', name: 'Kod', widgets: [k('sessions', 0, 0, 6, 4), k('quotas', 6, 0, 3, 2), k('pomodoro', 9, 0, 3, 2), k('github-stars', 6, 2, 3, 2), k('checklist', 9, 2, 3, 4), k('script-pad', 0, 4, 6, 2), k('hackernews', 6, 4, 3, 2)] },
];
export const config = read('config.json', { port: 8787, lanPort: 8788, lan: false, place: { name: 'İstanbul', lat: 41.01, lon: 28.95 }, theme: 'gece', accent: '#9b7bff', shift: true, ping: '1.1.1.1', lhm: '', ignore: '', pages: START, devices: [], rules: [], scenes: [], integ: {} });
export const state = read('state.json', { kv: {}, push: {}, inbox: [], focus: {}, ctime: {}, aprof: [], alias: {}, play: {}, notes: {}, scripts: {}, drops: {} });
const enc = read('secrets.json', {}), plain = {};
let tc, ts;
export const saveConfig = () => { clearTimeout(tc); tc = setTimeout(() => write('config.json', config), 250); };
export const saveState = () => { ts ??= setTimeout(() => { ts = null; write('state.json', state); }, 1500); };
export function flush() { if (ts) { clearTimeout(ts); ts = null; write('state.json', state); } clearTimeout(tc); write('config.json', config); }
export async function secret(name) { if (name in plain) return plain[name]; if (!enc[name]) return ''; return plain[name] = await call('unprotect', { s: enc[name] }); }
export async function setSecret(name, v) { if (!v) { delete enc[name]; delete plain[name]; } else { enc[name] = await call('protect', { s: v }); plain[name] = v; } write('secrets.json', enc); fs.rmSync(file('secrets.json.bak'), { force: true }); }
export const hasSecret = n => !!enc[n];
