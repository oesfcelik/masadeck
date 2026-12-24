// Bilgisayarın kendisinden gelen veriler. Her sağlayıcı yalnızca ekranda onu isteyen bir widget varken çalışır.
import os from 'node:os'; import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process';
import { bus, call, watch } from './bridge.js'; import { config, state, saveState } from './store.js'; import { psJson, ps, run, today, json, base, list } from './util.js';
// Köprü olayını dinleyen sağlayıcı
const ev = (name, map = x => x) => ({ start(emit) { const f = d => { const r = map(d); if (r !== undefined) emit(r); }; bus.on(name, f); watch(name, true); return () => { bus.off(name, f); watch(name, false); }; } });

let privRaw; export const privAgain = () => privRaw && bus.emit('priv', privRaw);
export const latest = { sys: null, gpu: null, fg: null, priv: null, render: 0, ai: 0, face: false, up: 0 };
let disks = [], dAt = 0;
async function readDisks() { if (Date.now() - dAt < 30000) return; dAt = Date.now(); const r = []; for (const c of 'CDEFGHIJKLMNOPQRSTUVWXYZ') try { const s = await fs.promises.statfs(c + ':\\'); if (s.blocks) r.push({ n: c, total: s.blocks * s.bsize, free: s.bavail * s.bsize }); } catch { /* sürücü yok */ } disks = r; }
async function lhmTemp() { if (!config.lhm) return null; try { let best = null; const walk = (n, cpu) => { const c = cpu || /cpu|ryzen|intel core/i.test(n.Text || ''); if (c && /°C/.test(n.Value || '') && /package|tctl|core \(/i.test(n.Text)) best ??= parseFloat(n.Value.replace(',', '.')); (n.Children || []).forEach(k => walk(k, c)); }; walk(await json(base(config.lhm) + '/data.json', { ms: 1500 }), false); return best; } catch { return null; } }
const histKeys = ['cpu', 'mem', 'ghz', 'down', 'up', 'read', 'write', 'ping', 'commit', 'cputemp'], hist = {};
const push = (h, k, v) => { const a = h[k] ??= []; a.push(v ?? null); if (a.length > 120) a.shift(); };
const sys = {
  hist: () => hist,
  start(emit) {
    let prev = os.cpus(), net = {}, slow = {}, temp = null, n = 0; const a = d => { net = d; }, b = d => { slow = { ...slow, ...d }; }; bus.on('net', a); bus.on('slow', b); watch('net', true); watch('slow', true);
    const tick = async () => {
      const cur = os.cpus(); const cores = cur.map((c, i) => { const p = prev[i].times, t = c.times, tot = Object.keys(t).reduce((s, k) => s + t[k] - p[k], 0); return tot ? Math.round(100 - 100 * (t.idle - p.idle) / tot) : 0; }); prev = cur; readDisks(); if (n++ % 3 === 0) temp = await lhmTemp();
      const total = os.totalmem(), used = total - os.freemem();
      const d = { cpu: Math.round(cores.reduce((x, y) => x + y, 0) / cores.length), cores, mem: Math.round(used / total * 100), memUsed: used, memTotal: total, commit: net.commitMax ? Math.round(net.commit / net.commitMax * 100) : null, down: net.down, up: net.up, read: slow.read, write: slow.write, ghz: slow.ghz, ping: slow.ping, cputemp: temp, disks, uptime: Math.round(os.uptime()), name: cur[0].model.trim(), host: os.hostname() };
      histKeys.forEach(k => push(hist, k, d[k])); latest.sys = d; emit(d);
    };
    const iv = setInterval(() => tick().catch(() => {}), 1000); return () => { clearInterval(iv); bus.off('net', a); bus.off('slow', b); watch('net', false); watch('slow', false); };
  },
};
const gh = {}; const Q = 'name,utilization.gpu,memory.used,memory.total,temperature.gpu,power.draw,power.limit,clocks.sm,clocks.mem,fan.speed,driver_version';
const gpu = {
  hist: () => gh,
  start(emit) {
    let p, dead = false, t; const go = () => {
      p = spawn('nvidia-smi', [`--query-gpu=${Q}`, '--format=csv,noheader,nounits', '-l', '2'], { windowsHide: true }); let buf = '';
      p.stdout.on('data', d => { buf += d; const ls = buf.split('\n'); buf = ls.pop(); for (const l of ls) { const v = l.split(',').map(x => x.trim()); if (v.length < 11) continue; const N = i => Number.isFinite(+v[i]) ? +v[i] : null; const g = { name: v[0].replace('NVIDIA GeForce ', ''), gpu: N(1), vramUsed: N(2), vramTotal: N(3), vram: Math.round(N(2) / N(3) * 100), gputemp: N(4), gpupow: Math.round(N(5)), powLim: N(6), clk: N(7), mclk: N(8), fan: N(9), driver: v[10] }; g.gputemp = g.gputemp && Math.round(g.gputemp); ['gpu', 'gputemp', 'vram', 'gpupow'].forEach(k => { push(gh, k, g[k]); push(gh, k, g[k]); }); latest.gpu = g; emit(g); } });
      p.on('error', () => { dead = true; emit({ err: 'nvidia-smi bulunamadı; bu widget NVIDIA kart ister' }); }); p.on('exit', () => { if (!dead) t = setTimeout(go, 5000); });
    }; go(); return () => { dead = true; clearTimeout(t); p.kill(); };
  },
};
// ---- oyunlar ----
let steamCache;
async function steamGames() {
  if (steamCache && Date.now() - steamCache.at < 600000) return steamCache.l; const l = []; const r = await run('reg', ['query', 'HKCU\\Software\\Valve\\Steam', '/v', 'SteamPath']).catch(() => null); const root = r?.out.match(/REG_SZ\s+(.+)/)?.[1].trim();
  if (root) try { const v = fs.readFileSync(path.join(root, 'steamapps/libraryfolders.vdf'), 'utf8'); for (const [, p] of v.matchAll(/"path"\s+"([^"]+)"/g)) { const d = path.join(p.replace(/\\\\/g, '\\'), 'steamapps'); let fsn = []; try { fsn = fs.readdirSync(d); } catch { continue; } for (const f of fsn) if (/^appmanifest_\d+\.acf$/.test(f)) { const t = fs.readFileSync(path.join(d, f), 'utf8'), g = k => t.match(new RegExp(`"${k}"\\s+"([^"]*)"`))?.[1]; if (g('appid') && g('appid') !== '228980') l.push({ id: g('appid'), name: g('name'), dir: path.join(d, 'common', g('installdir')).toLowerCase(), last: +g('LastPlayed') || 0 }); } } } catch { /* Steam yok */ }
  l.sort((a, b) => b.last - a.last); steamCache = { at: Date.now(), l }; return l;
}
// ---- Claude Code / Codex kayıtları: yalnızca bu bilgisayarda okunur ----
const files = new Map(), HOME = os.homedir(); const days = {};
function eat(f, st, kind) {
  let c = files.get(f); if (!c) files.set(f, c = { pos: 0, rest: '', msgs: new Map(), kind, tot: 0 }); if (st.size < c.pos) { c.pos = 0; c.rest = ''; } if (st.size === c.pos) return c;
  const fd = fs.openSync(f, 'r'); try { const b = Buffer.alloc(1 << 20); while (c.pos < st.size) { const n = fs.readSync(fd, b, 0, b.length, c.pos); if (!n) break; c.pos += n; const ls = (c.rest + b.toString('latin1', 0, n)).split('\n'); c.rest = ls.pop(); for (const l of ls) { let j; try { j = JSON.parse(Buffer.from(l, 'latin1').toString()); } catch { continue; } kind === 'claude' ? claudeLine(c, j) : codexLine(c, j); } } } finally { fs.closeSync(fd); } return c;
}
function claudeLine(c, j) {
  if (j.cwd) c.cwd = j.cwd; if (j.gitBranch) c.branch = j.gitBranch; if (j.type === 'ai-title' && j.aiTitle) c.title = j.aiTitle; if (j.type === 'custom-title' && j.customTitle) c.title = j.customTitle;
  if (j.isSidechain) return; const m = j.message; if (j.type === 'assistant' && m) { c.last = 'a'; c.stop = m.stop_reason; if (m.model && m.model[0] !== '<') c.model = m.model; if (m.usage && m.id) c.msgs.set(m.id, { t: Date.parse(j.timestamp), n: (m.usage.input_tokens || 0) + (m.usage.output_tokens || 0) + (m.usage.cache_creation_input_tokens || 0), r: m.usage.cache_read_input_tokens || 0, ctx: (m.usage.input_tokens || 0) + (m.usage.cache_read_input_tokens || 0) + (m.usage.cache_creation_input_tokens || 0) }); } else if (j.type === 'user') { c.last = 'u'; c.stop = null; }
}
function codexLine(c, j) { const p = j.payload || {}; if (p.cwd) c.cwd = p.cwd; if (p.model) c.model = p.model; if (p.type === 'token_count') { if (p.rate_limits) c.rate = p.rate_limits; const u = p.info?.last_token_usage; if (u) c.msgs.set(j.timestamp, { t: Date.parse(j.timestamp), n: (u.input_tokens || 0) - (u.cached_input_tokens || 0) + (u.output_tokens || 0), r: u.cached_input_tokens || 0, ctx: u.input_tokens }); } if (p.type === 'task_started') { c.last = 'u'; c.stop = null; } if (p.type === 'task_complete') { c.last = 'a'; c.stop = 'end_turn'; } }
const wasAi = new Map(); // oturum dosyası → son durumu; "işini bitirdi" kuralı buradan anlar
async function ai() {
  const now = Date.now(), all = [], first = !wasAi.size; const scan = (d, depth, kind) => { let es; try { es = fs.readdirSync(d, { withFileTypes: true }); } catch { return; } for (const e of es) { const p = path.join(d, e.name); if (e.isDirectory()) { if (depth) scan(p, depth - 1, kind); } else if (e.name.endsWith('.jsonl')) { const st = fs.statSync(p); if (now - st.mtimeMs < 26 * 36e5) all.push({ p, st, kind }); } } };
  scan(path.join(HOME, '.claude/projects'), 1, 'claude'); scan(path.join(HOME, '.codex/sessions'), 3, 'codex'); const ses = [], use = { claude: { day: 0, h5: 0, read: 0 }, codex: { day: 0, h5: 0, read: 0 } }; const d0 = new Date().setHours(0, 0, 0, 0); let rate = null;
  for (const { p, st, kind } of all) { await new Promise(setImmediate); const c = eat(p, st, kind); let mine = 0, ctx = 0; for (const m of c.msgs.values()) { if (m.t >= d0) { use[kind].day += m.n; use[kind].read += m.r; mine += m.n; } if (now - m.t < 5 * 36e5) use[kind].h5 += m.n; ctx = m.ctx || ctx; } const age = (now - st.mtimeMs) / 1000; if (c.rate && (!rate || st.mtimeMs > rate.at)) rate = { at: st.mtimeMs, ...c.rate };
    if (c.cwd && c.last) { const s = c.last === 'a' && c.stop !== 'tool_use' ? (age < 5400 ? 'bekliyor' : 'boşta') : age < 90 ? 'çalışıyor' : age < 1800 ? 'izin?' : 'boşta', was = wasAi.get(p); if (s === 'bekliyor' && (was === 'çalışıyor' || was === 'izin?' || (!was && !first && age < 60))) latest.ai = now; wasAi.set(p, s); ses.push({ kind, name: c.title || path.basename(c.cwd), dir: path.basename(c.cwd), branch: c.branch, model: (c.model || '').replace(/^claude-/, ''), tok: mine, ctx, age: Math.round(age), s }); } }
  const rk = { 'çalışıyor': 0, 'izin?': 1, bekliyor: 2, 'boşta': 3 }; ses.sort((a, b) => rk[a.s] - rk[b.s] || a.age - b.age); return { ses: ses.slice(0, 12), use, rate };
}
const IMG = /\.(jpe?g|png|webp|gif|avif)$/i; export const photoList = new Map();
export const L = {
  sys, gpu, procs: ev('procs'), audio: ev('audio'), levels: ev('levels'), spec: ev('spec'), media: ev('media'), clip: ev('clip'),
  priv: ev('priv', d => { const ig = list(config.ignore).map(x => x.toLowerCase()), f = a => a.filter(x => !ig.some(i => x.toLowerCase().includes(i))); privRaw = d; return latest.priv = { mic: f(d.mic), cam: f(d.cam) }; }), fg: ev('fg', d => { latest.fg = d; return { app: d.app, desc: d.desc }; }),
  console: { start(emit) { const f = d => emit({ app: d.app, desc: d.desc }); bus.on('fg', f); watch('fg', true); return () => { bus.off('fg', f); watch('fg', false); }; } },
  place: { ms: 6e5, run: () => config.place }, kv: { key: (o, id) => id, ms: 36e5, run: (o, id) => state.kv[id] || {} }, focus: { ms: 6e4, run: () => state.focus },
  games: { ms: 5000, async run() { const l = await steamGames(), w = latest.fg; const cur = w?.path && l.find(g => w.path.toLowerCase().startsWith(g.dir + '\\')); const p = state.play; if (cur) { if (p.id !== cur.id) { p.id = cur.id; p.since = Date.now(); } const k = today(); p.days ??= {}; (p.days[cur.id] ??= {})[k] = (p.days[cur.id][k] || 0) + 5; saveState(); } else p.id = null; return { cur: cur ? { id: cur.id, name: cur.name, since: p.since, today: p.days[cur.id][today()] } : null, list: l.slice(0, 40).map(({ id, name }) => ({ id, name })) }; } },
  ctime: { start(emit) { let n = 0; const f = d => { if (d.idle > 120 || !d.app) return; const k = today(), a = state.ctime[k] ??= {}, nm = d.desc || d.app; a[nm] = (a[nm] || 0) + 1; if (n++ % 15 === 0) { const ks = Object.keys(state.ctime).sort(); while (ks.length > 30) delete state.ctime[ks.shift()]; saveState(); send(); } }; const send = () => { const k = today(), t = state.ctime[k] || {}; emit({ total: Object.values(t).reduce((x, y) => x + y, 0), top: Object.entries(t).sort((x, y) => y[1] - x[1]).slice(0, 8), week: Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return [d.toLocaleDateString('tr-TR', { weekday: 'short' }), Object.values(state.ctime[today(d)] || {}).reduce((x, y) => x + y, 0)]; }) }); }; bus.on('fg', f); watch('fg', true); send(); return () => { bus.off('fg', f); watch('fg', false); }; } },
  batt: { ms: 3e5, async run() { return (await psJson(`Get-PnpDevice -PresentOnly | Where-Object { $_.InstanceId -like 'BTH*' } | ForEach-Object { $p = Get-PnpDeviceProperty -InstanceId $_.InstanceId -KeyName '{104EA319-6EE2-4701-BD47-8DDBF425BBE5} 2' -ErrorAction SilentlyContinue; if ($p.Data -ne $null) { [pscustomobject]@{ n = $_.FriendlyName; v = [int]$p.Data } } }`, 40000)).filter((x, i, a) => a.findIndex(y => y.n === x.n) === i); } },
  docker: { ms: 4000, async run() { const r = await run('docker', ['ps', '-a', '--format', '{{json .}}']); if (r.code) throw new Error('Docker çalışmıyor'); return r.out.trim().split('\n').filter(Boolean).map(l => { const j = JSON.parse(l); return { id: j.ID, n: j.Names, img: j.Image, s: j.State, st: j.Status }; }); } },
  cmd: { key: (o, id) => id, msOf: o => Math.max(2, o.sec || 30) * 1000, async run(o) { const r = await run('powershell.exe', (await import('./util.js')).psArgs(o.c), { ms: 25000 }); return { out: (r.out || r.err).trim().slice(0, 3000), code: r.code }; } },
  bright: { ms: 20000, run: () => call('bright') }, modes: { ms: 30000, run: () => call('modes') }, aprof: { ms: 36e5, run: () => state.aprof.map(x => x.n) },
  plans: { ms: 30000, async run() { return [...(await ps('powercfg /list')).matchAll(/([0-9a-f-]{36})\s+\((.+?)\)\s*(\*)?/gi)].map(m => ({ id: m[1], n: m[2], on: !!m[3] })); } },
  services: { key: o => o.s, ms: 10000, async run(o) { const n = o.s.split(',').map(x => x.trim()).filter(x => /^[\w .$-]+$/.test(x)); if (!n.length) return []; return psJson(`Get-Service -Name ${n.map(x => `'${x}'`).join(',')} -ErrorAction SilentlyContinue | ForEach-Object { [pscustomobject]@{ id = $_.Name; n = $_.DisplayName; on = ($_.Status -eq 'Running') } }`); } },
  photos: { key: (o, id) => id, ms: 3e5, async run(o) { if (!o.dir) throw new Error('Klasör yolunu widget ayarından yaz'); const l = (await fs.promises.readdir(o.dir).catch(() => { throw new Error('Klasör açılamadı'); })).filter(f => IMG.test(f)).slice(0, 2000); photoList.set(o.dir, l); return { n: l.length }; } },
  push: { key: o => o.key, ms: 36e5, run: o => state.push[o.key] || null }, inbox: { ms: 36e5, run: () => state.inbox },
  ai: { ms: 5000, run: ai },
};
export { steamGames };
