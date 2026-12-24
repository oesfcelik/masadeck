// Biten videolar. Seçilen klasörleri izler, yazması biten videoyu fark eder, küçük resmini çıkarır, telefona parça parça yollar, notlarını saklar.
// Telefon dosya yolunu hiç görmez: her videonun yol + boyut + tarihten üretilmiş bir kodu vardır, video yeniden render edilince kod da değişir.
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import crypto from 'node:crypto'; import { spawn } from 'node:child_process'; import { pipeline } from 'node:stream';
import { call, bus, state as win } from './bridge.js'; import { state, saveState } from './store.js'; import { run, lines, list } from './util.js';
const VID = /\.(mp4|mov|mkv|webm|avi)$/i, SKIP = /^([._~$]|node_modules$|adobe premiere pro |media cache|system volume)/i, MIME = { mp4: 'video/mp4', mov: 'video/mp4', webm: 'video/webm', mkv: 'video/x-matroska', avi: 'video/x-msvideo' };
const low = s => s.toLowerCase(), stat = p => fs.promises.stat(p).catch(() => null); export const vhook = { done() {} };
const up = () => win.ready || new Promise(r => { const t = setTimeout(r, 15000); bus.once('ready', () => { clearTimeout(t); r(); }); });
let known; export async function folders() { if (!known) { await up(); known = await call('folders').catch(() => null); } return { videos: known?.videos || path.join(os.homedir(), 'Videos'), downloads: known?.downloads || path.join(os.homedir(), 'Downloads') }; }
// Aynı anda en fazla n iş
const pool = n => { let on = 0; const q = [], next = () => { while (on < n && q.length) { on++; const [f, res, rej] = q.shift(); f().then(res, rej).finally(() => { on--; next(); }); } }; return f => new Promise((res, rej) => { q.push([f, res, rej]); next(); }); }; const slow = pool(2);
export async function probe(p) {
  const r = await run('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height,avg_frame_rate:stream_side_data=rotation:format=duration', '-of', 'json', p], { ms: 15000 }); const j = JSON.parse(r.out || '{}'), s = j.streams?.[0], d = +j.format?.duration; if (r.code || !s?.width || !(d > 0)) return null;
  const [a, b] = String(s.avg_frame_rate).split('/').map(Number), turn = Math.abs(s.side_data_list?.find(x => x.rotation)?.rotation || 0) % 180 === 90; return { d, w: turn ? s.height : s.width, h: turn ? s.width : s.height, f: a && b ? Math.round(a / b * 1000) / 1000 : 30 };
}
// only: "teslim, final" yazılırsa yalnızca adı böyle başlayan klasörlerin içindekiler alınır (ham çekimler listeye karışmasın)
const CAM = /^\d{8}_\d{6}/, starts = s => { const l = list(s).map(low); return Object.assign(n => l.some(x => low(n).startsWith(x)), { any: l.length > 0 }); };
export async function scan(roots, skip, only) {
  const sk = starts(skip), hit = starts(only), no = n => SKIP.test(n) || sk(n), out = [], q = roots.map(r => [r, 0, r, hit(path.basename(r))]); let n = 0;
  while (q.length && n++ < 6000) { const [d, k, root, inn] = q.shift(); let es; try { es = await fs.promises.readdir(d, { withFileTypes: true }); } catch { continue; } for (const e of es) { if (no(e.name)) continue; const p = path.join(d, e.name); if (e.isDirectory()) { if (k < 8) q.push([p, k + 1, root, inn || hit(e.name)]); } else if (e.isFile() && VID.test(e.name) && !CAM.test(e.name) && (inn || !hit.any)) out.push([p, root]); } } return out;
}
const boxes = new Map(), KEEP = 18, STILL = 3500;
export const renders = {
  key: (o, id) => id,
  start(emit, o, id) {
    const least = (+o.min || 0) * 1048576, all = new Map(), box = { all, sig: JSON.stringify(o), dead: false, touch: () => push() }; boxes.set(id, box); let ready = false, roots = [], ws = [], tScan, tPush, busy = false, again = false, born = Date.now(); const timers = [];
    const hit = starts(o.only), where = f => { const a = path.dirname(path.relative(f.root, f.p)).split(path.sep).filter(x => x !== '.'), i = hit.any ? a.findIndex(hit) : -1; return (i < 0 ? a.slice(-2) : a.slice(Math.max(0, i - 1), i + 1)).join(' / '); };
    const view = f => ({ id: f.id, n: path.basename(f.p).replace(VID, ''), dir: where(f), at: f.at, size: f.size, s: f.s, ...f.meta, k: state.notes[f.id]?.l.length || 0 });
    const push = () => { if (box.dead || !ready) return; tPush ??= setTimeout(() => { tPush = null; const l = [...all.values()].filter(f => f.s !== 'bad' && (f.s === 'yaz' ? f.size >= least : f.meta)).sort((a, b) => b.at - a.at); emit({ l: l.slice(0, KEEP).map(view) }); }, 250); };
    const ident = f => { f.id = crypto.createHash('sha1').update(`${f.p}|${f.size}|${f.mt}`).digest('hex').slice(0, 16); };
    const done = async f => { const m = await slow(() => probe(f.p)).catch(() => null); if (box.dead) return false; if (!m) { f.s = f.fresh ? 'yaz' : 'bad'; return false; } f.meta = m; f.s = 'ok'; push(); return true; };
    async function look() {
      if (busy) { again = true; return; } busy = true; try {
        const found = await scan(roots, o.skip, o.only), now = Date.now(), here = new Set(); for (const [p, root] of found) { here.add(p); const st = await stat(p); if (!st || box.dead) continue; const f = all.get(p); if (f && f.size === st.size && f.mt === st.mtimeMs) continue; if (st.size < least && !f?.fresh && now - st.mtimeMs > 20000) { all.delete(p); continue; }
          const at = Math.max(st.mtimeMs, st.birthtimeMs), young = now - at < 9000, g = { p, root, size: st.size, mt: st.mtimeMs, at, s: young ? 'yaz' : 'ok', fresh: young || (ready && at > born - 6e5), still: now, tries: 0 }; if (f?.fresh) g.fresh = true; if (g.fresh && ready) g.s = 'yaz'; ident(g); all.set(p, g); }
        for (const p of all.keys()) if (!here.has(p)) all.delete(p); const top = [...all.values()].sort((a, b) => b.at - a.at).slice(0, KEEP); ready = true; push(); await Promise.all(top.filter(f => f.s === 'ok' && !f.meta).map(done)); push();
      } finally { busy = false; if (again && !box.dead) { again = false; soon(); } }
    }
    const soon = () => { tScan ??= setTimeout(() => { tScan = null; look().catch(() => {}); }, 1200); };
    // Yazılmakta olanlar: boyutu durulunca ffprobe açabiliyorsa bitmiştir. 1,5 dakika büyümeyen ve açılmayan dosya yarım ya da bozuktur.
    let fin = [], tFin, ticking = false; timers.push(setInterval(async () => {
      if (ticking || box.dead) return; ticking = true; try { for (const f of all.values()) { if (f.s !== 'yaz') continue; const st = await stat(f.p), now = Date.now(); if (!st) { all.delete(f.p); push(); continue; } if (st.size !== f.size || st.mtimeMs !== f.mt) { f.size = st.size; f.mt = st.mtimeMs; f.at = Math.max(st.mtimeMs, st.birthtimeMs); f.still = now; f.tries = 0; ident(f); push(); continue; }
        if (now - f.still < STILL + f.tries * 3000) continue; if (f.size < least) { if (now - f.still > 6e4) { all.delete(f.p); push(); } continue; } if (await done(f)) { f.fresh = false; fin.push(f); clearTimeout(tFin); tFin = setTimeout(() => { const l = fin; fin = []; if (!box.dead) vhook.done({ o, id }, l.map(x => ({ p: x.p, n: path.basename(x.p).replace(VID, ''), d: x.meta.d }))); }, 2500); } else { f.tries++; if (now - f.still > 9e4) { f.s = 'bad'; push(); } } } } finally { ticking = false; }
    }, 1500));
    (async () => {
      roots = lines(o.dir); if (!roots.length) roots = [(await folders()).videos]; const ok = []; for (const r of roots) if ((await stat(r))?.isDirectory()) ok.push(path.resolve(r)); if (box.dead) return; if (!ok.length) return emit({ err: 'Klasör bulunamadı, widget ayarından kontrol et' }); roots = ok;
      let blind = false; ws = roots.map(r => { try { const w = fs.watch(r, { recursive: true }, (e, f) => { if (!f || VID.test(f) || (e === 'rename' && !path.extname(f))) soon(); }); w.on('error', () => { blind = true; }); return w; } catch { blind = true; } }).filter(Boolean); if (box.dead) return ws.forEach(w => w.close());
      await look(); let n = 0; timers.push(setInterval(() => { if (blind || ++n % 4 === 0) soon(); }, 15000)); if (box.dead) stop();
    })().catch(e => emit({ err: e.message }));
    const stop = () => { box.dead = true; ws.forEach(w => { try { w.close(); } catch { /* kapalı */ } }); timers.forEach(clearInterval); clearTimeout(tScan); clearTimeout(tPush); }; return stop;
  },
};
// Yalnızca o widget'ın bulduğu ve ayarı değişmemiş listeden
export function find(w, fid) { const b = w?.type === 'renders' && boxes.get(w.id); if (!b || b.sig !== JSON.stringify(w.o)) return null; for (const f of b.all.values()) if (f.id === fid && f.s === 'ok') return f; return null; }
const need = (w, fid) => { const f = find(w, String(fid)); if (!f) throw new Error('Bu video artık yok ya da yeniden render edildi'); return f; };
// ---- küçük resim ve video akışı ----
const thumbs = new Map(); const grab = (args, ms = 20000) => new Promise(res => { const p = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', ...args, 'pipe:1'], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }), b = []; const t = setTimeout(() => p.kill(), ms); p.stdout.on('data', d => b.push(d)); p.on('error', () => { clearTimeout(t); res(null); }); p.on('close', () => { clearTimeout(t); res(b.length ? Buffer.concat(b) : null); }); });
export { grab };
function thumb(f) { if (!thumbs.has(f.id)) { thumbs.set(f.id, slow(() => grab(['-ss', String(Math.min(6, (f.meta?.d || 1) * .2).toFixed(2)), '-i', f.p, '-frames:v', '1', '-vf', "scale='if(gt(iw,ih),400,-2)':'if(gt(iw,ih),-2,460)'", '-q:v', '5', '-f', 'mjpeg'])).then(b => { if (!b) thumbs.delete(f.id); return b; })); if (thumbs.size > 80) thumbs.delete(thumbs.keys().next().value); } return thumbs.get(f.id); }
export function range(h, size) { const m = /^bytes=(\d*)-(\d*)$/.exec(h || ''); if (!m || (!m[1] && !m[2])) return { a: 0, b: size - 1, code: 200 }; const a = m[1] ? +m[1] : Math.max(0, size - m[2]), b = m[1] && m[2] ? Math.min(size - 1, +m[2]) : size - 1; return a > b || a >= size || (!m[1] && !+m[2]) ? { code: 416 } : { a, b, code: 206 }; }
export async function serve(q, r, u, head, w, fid, what) {
  const f = find(w, fid), no = c => { r.writeHead(c, head); r.end(); }; if (!f) return no(404); if (what === 'thumb') { const b = await thumb(f); if (!b) return no(404); r.writeHead(200, { ...head, 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=86400' }); return r.end(b); }
  const st = await stat(f.p); if (what !== 'file' || !st) return no(404); const g = range(q.headers.range, st.size); if (g.code === 416) { r.writeHead(416, { ...head, 'content-range': 'bytes */' + st.size }); return r.end(); } const ext = path.extname(f.p).slice(1).toLowerCase();
  r.writeHead(g.code, { ...head, 'content-type': MIME[ext], 'accept-ranges': 'bytes', 'content-length': g.b - g.a + 1, 'cache-control': 'private, max-age=3600', ...(g.code === 206 ? { 'content-range': `bytes ${g.a}-${g.b}/${st.size}` } : {}), ...(u.searchParams.has('dl') ? { 'content-disposition': `attachment; filename*=UTF-8''${encodeURIComponent(path.basename(f.p))}` } : {}) }); pipeline(fs.createReadStream(f.p, { start: g.a, end: g.b, highWaterMark: 1 << 18 }), r, () => {});
}
// ---- notlar ----
export const TAGS = ['Kesim', 'Altyazı', 'Ses', 'MG', 'Renk', 'Güzel', ''];
export const tc = (t, f) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}${f ? ` (kare ${Math.floor(t * f + .01)})` : ''}`;
// Aynı işin önceki sürümü: "emaar/teslim_v2/ana_V3.mp4" ile "emaar/teslim_v3/ana_V4.mp4" aynı iştir
export const stem = (root, p) => { const a = path.relative(root, p).split(path.sep), c = a.pop().replace(VID, '').toLowerCase().replace(/(^|[\s_\-.(]+)(v\d+(\.\d+)?|rev\d*|final|teslim|son|yeni|\d{6,}|\d+\))(?=$|[\s_\-.(])/g, ' ').replace(/[\s_\-.]+/g, ' ').trim(); return low(root) + '|' + low(a[0] || '') + '|' + c; };
const cleanNotes = l => { if (!Array.isArray(l)) throw new Error('Geçersiz not'); return l.slice(0, 200).map(x => ({ t: Math.max(0, Math.min(86400, +x?.t || 0)), g: TAGS.includes(x?.g) ? x.g : '', m: String(x?.m ?? '').replace(/\s+/g, ' ').trim().slice(0, 400) })).sort((a, b) => a.t - b.t); };
function report(f, l) { const m = f.meta; return [`Revizyon notları: ${f.p}`, `${tc(m.d)} · ${m.w}×${m.h} · ${String(m.f).replace('.', ',')} kare/sn · ${new Date(f.at).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}`, '', ...l.map((x, i) => `${i + 1}) ${tc(x.t, m.f)}${x.g ? ` [${x.g}]` : ''}${x.m ? ' ' + x.m : ''}`)].join('\r\n'); }
async function caption(f) { const d = path.dirname(f.p), b = low(path.basename(f.p).replace(VID, '')); let es; try { es = await fs.promises.readdir(d); } catch { return null; } const c = []; for (const n of es) if (/\.txt$/i.test(n) && (low(n) === b + '.txt' || /^(aciklama|açıklama|caption|paylasim|paylaşım)/i.test(n))) { const st = await stat(path.join(d, n)); if (st && st.size < 20000) c.push([low(n) === b + '.txt' ? Infinity : st.mtimeMs, n]); } if (!c.length) return null; return (await fs.promises.readFile(path.join(d, c.sort((x, y) => y[0] - x[0])[0][1]), 'utf8').catch(() => '')).replace(/^\ufeff/, '').trim().slice(0, 6000) || null; }
export const videoOps = Out => ({
  'video.notes': async (a, x) => { const f = need(x.w, a.id), s = stem(f.root, f.p), old = Object.entries(state.notes).filter(([k, n]) => k !== f.id && n.s === s && n.l.length && n.at < f.at).sort((p, q) => q[1].at - p[1].at)[0]?.[1]; return new Out({ l: state.notes[f.id]?.l || [], old: old ? { n: old.n, l: old.l } : null, cap: await caption(f) }); },
  'video.save': async (a, x) => {
    const f = need(x.w, a.id), l = cleanNotes(a.l); if (l.length) state.notes[f.id] = { n: path.basename(f.p), s: stem(f.root, f.p), at: f.at, l }; else delete state.notes[f.id]; const ks = Object.entries(state.notes); if (ks.length > 150) delete state.notes[ks.sort((p, q) => p[1].at - q[1].at)[0][0]]; saveState(); boxes.get(x.w.id)?.touch();
    if (x.w.o.side) { const t = f.p.replace(VID, '_notlar.txt'); if (l.length) await fs.promises.writeFile(t, '\ufeff' + report(f, l) + '\r\n').catch(() => { throw new Error('Not dosyası yazılamadı'); }); else if ((await fs.promises.readFile(t, 'utf8').catch(() => '')).replace(/^\ufeff/, '').startsWith('Revizyon notları:')) await fs.promises.unlink(t).catch(() => {}); }
  },
  'video.send': async (a, x) => { const f = need(x.w, a.id), l = state.notes[f.id]?.l || []; if (!l.length) throw new Error('Önce bir not ekle'); await call('cliptext', { t: report(f, l) }); return `${l.length} not bilgisayarın panosunda`; },
  'video.frame': async (a, x) => { const f = need(x.w, a.id), n = Math.max(0, Math.floor(Math.min(+a.t || 0, f.meta.d) * f.meta.f + .01)), t = path.join(os.tmpdir(), `masadeck-kare-${process.pid}.png`), r = await run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-ss', String(Math.max(0, (n - .5) / f.meta.f)), '-i', f.p, '-frames:v', '1', '-update', '1', t], { ms: 20000 }); try { if (r.code || !fs.existsSync(t)) throw new Error('Kare alınamadı'); await call('clippic', { p: t }); } finally { fs.rmSync(t, { force: true }); } return 'Kare bilgisayarın panosunda'; },
  'video.show': (a, x) => reveal(need(x.w, a.id).p).then(() => 'Klasörü bilgisayarda açıldı'),
});
export const reveal = p => new Promise((res, rej) => { const c = spawn('explorer.exe', [`/select,"${p}"`], { detached: true, stdio: 'ignore', windowsVerbatimArguments: true }); c.on('error', () => rej(new Error('Klasör açılamadı'))); c.on('spawn', () => { c.unref(); res(); }); });
