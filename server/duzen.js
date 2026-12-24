// Uygulama tuşları ve ekran düzenleri. Telefon yalnızca "şu tuş" ya da "şu düzen" der; hangi programın açılacağı ve nereye konacağı bilgisayardaki ayarda durur.
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { call } from './bridge.js'; import { config, state, saveConfig, saveState } from './store.js'; import { open, installed } from './program.js'; import { steamGames } from './local.js';
const sleep = ms => new Promise(r => setTimeout(r, ms)), low = s => String(s ?? '').toLowerCase(), EXPL = 'microsoft.windows.explorer', DISK = /^([a-z]:[\\/]|\\\\)/i; let tell = () => {}, say = () => {}, made = () => {}; export const dhook = h => { tell = h.tell; say = h.say; made = h.made; };

// ---- kurulu uygulamalar ----
// Belge, web kısayolu, kaldırma programı ve hedefi silinmiş kısayol uygulama sayılmaz
export const usable = (a, has = fs.existsSync) => !!a.n && !!a.id && !/^https?:/i.test(a.id) && !/\.(pdf|html?|txt|chm|rtf|url)$/i.test(a.x || a.id) && !/^uninstall\b|kaldır(ma)?$/i.test(a.n) && !(DISK.test(a.x) && !has(a.x));
let list = null, at = 0, busy = null; const known = new Set();
export function apps() { if (!busy && (!list || Date.now() - at > 6e5)) busy = installed().then(l => { list = l.filter(a => usable(a)).sort((a, b) => a.n.localeCompare(b.n, 'tr')); at = Date.now(); known.clear(); list.forEach(a => known.add(low(a.id))); return list; }).finally(() => { busy = null; }); return list ? Promise.resolve(list) : busy; }
const norm = a => DISK.test(a?.id || '') ? { ...a, x: a.id, id: '' } : a || {}; // listede olmayan program, dosya yoluyla tanınır
async function full(a) { a = norm(a); const f = a.id && (await apps().catch(() => [])).find(x => low(x.id) === low(a.id)), g = low(a.id).match(/^steam:\/\/rungameid\/(\d+)/)?.[1]; return { ...f, ...Object.fromEntries(Object.entries(a).filter(([, v]) => v)), ...(g ? { dir: (await steamGames().catch(() => [])).find(x => x.id === g)?.dir } : {}) }; }
const exe = p => low(p).replace(/\\app-[\d.]+\\/, '\\app\\'); // kendini güncelleyen programların klasör adı sürümle değişir
// Pencere bu uygulamanın mı? Önce kimlik, sonra aynı program dosyası. Tarayıcıdan kurulan web uygulamaları kendi kimliğini taşır, onlar karışmaz.
export function same(a, w) { const i = low(a.id), k = low(w.id); if (i && (k === i || (state.alias[a.id] && low(state.alias[a.id]) === k))) return true; if (a.dir && low(w.exe).startsWith(a.dir + '\\')) return true; return /\.exe$/i.test(a.x || '') && i !== EXPL && exe(a.x) === exe(w.exe) && !known.has(k); }
const trim = p => low(p).replace(/\//g, '\\').replace(/\\+$/, ''), there = (a, w) => !a.p || (w.dir || []).some(d => trim(d) === trim(a.p)); // klasör seçiliyse o klasörü gösteren pencere
const wins = () => call('wins'), mine = (a, l) => { const m = l.filter(w => same(a, w) && there(a, w)), k = m.filter(w => w.app); return k.length ? k : m; };
async function launch(a) { if (a.p && low(a.id) === EXPL) { if (!fs.existsSync(a.p)) throw new Error('Klasör bulunamadı'); return open(a.p); } if (/^[a-z][\w+.-]+:/i.test(a.id || '')) return open(a.id); if (a.id && (known.has(low(a.id)) || !a.x)) return open('shell:AppsFolder\\' + a.id); if (!fs.existsSync(a.x)) throw new Error(`${a.n} bilgisayarda bulunamadı`); return open(a.x); }
// Kimliği Başlat menüsündekiyle tutmayan program: açtıktan sonra gelen tek yeni pencereden öğrenilir ve hatırlanır
function learn(a, l, old, since, others = []) { const f = l.filter(w => w.app && !old.has(w.p) && w.born >= since - 1500 && !known.has(low(w.id)) && !others.some(o => same(o, w))); if (f.length !== 1 || !a.id || low(a.id) === EXPL) return null; state.alias[a.id] = f[0].id; saveState(); return f[0]; }

const going = new Map(); // açılması süren programa ikinci dokunuş onu ikinci kez açmasın
export async function openApp(ref, fresh) {
  const a = await full(ref), k = low(a.id || a.x) + '|' + trim(a.p); if (!a.id && !a.x) throw new Error('Bu tuşa uygulama seçilmemiş'); const l = await wins(), m = mine(a, l);
  if (m.length && !fresh) { const w = m[0].fg ? m.at(-1) : m[0]; if (w.fg) return `${a.n} zaten önde`; await call('front', { p: w.p }); return; } // zaten öndeyse aynı uygulamanın sıradaki penceresi
  if (!fresh && Date.now() - (going.get(k) || 0) < 8000) return `${a.n} açılıyor`; const old = new Set(l.map(w => w.p)), t0 = Date.now(); await launch(a); going.set(k, t0);
  (async () => { while (Date.now() - t0 < 25000) { await sleep(300); const now = await wins(), late = Date.now() - t0 > 4000, w = mine(a, now).find(x => !old.has(x.p)) || (late && a.p && mine({ ...a, p: '' }, now).find(x => !old.has(x.p))) || (late && !m.length && learn(a, now, old, t0)); if (w) { if (!w.fg) await call('front', { p: w.p }); return; } } })().catch(() => {}).finally(() => going.delete(k)); return `${a.n} açılıyor`;
}
export async function appDo(ref, o) {
  if (o.c === 'new') return openApp(ref, true); if (o.c === 'put') return run({ id: '', n: '', g: await call('screens'), s: [{ ...zone(o), a: ref }] }); if (o.c !== 'min' && o.c !== 'close') throw new Error('Bilinmeyen iş');
  const a = await full(ref), m = mine(a, await wins()); if (!m.length) throw new Error(`${a.n} açık değil`); if (o.c === 'min') { await call('place', { l: m.map(w => ({ p: w.p, min: true })) }); return; } await call('winclose', { l: m.map(w => w.p) }); return `${a.n} kapatılıyor`;
}

// ---- simgeler: telefon yalnızca ona gösterilmiş uygulamanın simgesini isteyebilir ----
const seen = new Map(), icons = new Map(); export function hid(r) { const a = norm(r), s = a.id || a.x; if (!s) return ''; const k = crypto.createHash('sha1').update(low(s)).digest('hex').slice(0, 12); if (!seen.has(k)) seen.set(k, { id: a.id || '', x: a.x || '' }); return k; }
export function appIcon(k) { const a = seen.get(k); if (!a) return null; if (!icons.has(k)) icons.set(k, call('appicon', a).then(b => { if (!b) icons.delete(k); return b && Buffer.from(b, 'base64'); }, () => { icons.delete(k); return null; })); return icons.get(k); }

// ---- ekranlar ----
const num = v => { const n = +v; if (!Number.isFinite(n)) throw new Error('Geçersiz sayı'); return n; };
const zone = a => { const [x, y, w, h] = [a.x, a.y, a.w, a.h].map(num); if (x < 0 || y < 0 || w < .04 || h < .04 || x + w > 1.001 || y + h > 1.001 || !Number.isInteger(a.m)) throw new Error('Geçersiz yer'); return { m: a.m, x, y, w, h }; };
// Düzendeki her ekranı şu an bağlı olanla eşle: aynı ekran, yoksa aynı model, yoksa aynı boy
export function match(g, now) { const free = new Set(now), out = g.map(() => null), T = [(a, b) => a.id === b.id, (a, b) => a.id?.split('#')[0] === b.id?.split('#')[0] && a.w === b.w && a.h === b.h, (a, b) => a.w === b.w && a.h === b.h]; for (const f of T) g.forEach((a, i) => { if (out[i]) return; const c = [...free].filter(b => f(a, b)).sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0]; if (c) { out[i] = c; free.delete(c); } }); return out; }
// Yerin pikselleri. Komşu pencereler arasında ne boşluk ne bindirme kalsın diye kenarlar tek tek yuvarlanır
export function rect(s, m, gap = 0) { const W = m.ww - gap, H = m.wh - gap, e = (o, k, S, d) => Math.round(o + gap / 2 + k * S + d * gap / 2), l = e(m.wx, s.x, W, 1), t = e(m.wy, s.y, H, 1); return { x: l, y: t, w: e(m.wx, s.x + s.w, W, -1) - l, h: e(m.wy, s.y + s.h, H, -1) - t, max: !gap && s.x < .001 && s.y < .001 && s.w > .999 && s.h > .999 }; }
const cross = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)), iou = (a, b) => { const c = cross(a, b); return c / (a.w * a.h + b.w * b.h - c || 1); }, near = (w, t) => t.max ? w.max && cross(w, t) > 0 : !w.max && !w.min && ['x', 'y', 'w', 'h'].every(k => Math.abs(w[k] - t[k]) <= 2);
// Bazı programlar belli bir boyun altına inmez: yeri tuttuysa ve yalnızca büyük kaldıysa uğraşma
const held = (w, t) => !t.max && !w.max && !w.min && Math.abs(w.x - t.x) < 4 && Math.abs(w.y - t.y) < 4 && w.w > t.w - 4 && w.h > t.h - 4;

// ---- düzeni uygula ----
let job = null, undo = null; const and = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' ve ' + l.at(-1) : l[0] || '', keep = l => l.map(({ p, x, y, w, h, min, max }) => ({ p, x, y, w, h, min, max }));
export function run(sc) {
  if (job && !job.end) job.stop = true; const j = job = { id: sc.id, n: sc.n, d: 0, t: 0, w: [], e: [] }; let early; const hint = new Promise(r => { early = r; }), end = work(sc, j, early).finally(() => { j.end = Date.now(); j.w = []; if (job === j) tell(); });
  end.then(r => { if (j.late && r) say(r); }, e => { if (j.late) say(e.message, true); }); return Promise.race([end, hint]); // yavaş açılan program telefonu bekletmez, sonucu sonra bildirilir
}
async function work(sc, j, early) {
  await apps().catch(() => []); const [mons, before] = await Promise.all([call('screens'), wins()]), map = match(sc.g, mons), todo = [], off = new Set(), used = new Set(), old = new Set(before.map(w => w.p));
  for (const s of sc.s) if (s.a) { const m = map[s.m]; if (m) todo.push({ a: await full(s.a), t: rect(s, m, sc.gap || 0), m, p: null, n: 0 }); else off.add(s.m); } j.t = todo.length; if (!todo.length) throw new Error(off.size ? 'Bu düzenin ekranı bağlı değil' : 'Bu düzende uygulama yok'); tell();
  const take = (t, w, fresh) => { t.p = w.p; t.at = Date.now(); t.fresh = fresh; used.add(w.p); }, by = [...todo].sort((a, b) => !!b.a.p - !!a.a.p); // klasörü belli olan önce seçer
  for (const f of [w => t => iou(w, t.t) > .85, () => () => true]) for (const t of by) if (!t.p) { const w = mine(t.a, before).find(w => !used.has(w.p) && f(w)(t)); if (w) take(t, w); } // yerinde duran yerinde kalsın: ikinci basışta aynı uygulamanın pencereleri yer değiştirmesin
  undo = keep(before); const put = async l => { if (!l.length) return; const r = await call('place', { l: l.map(t => ({ p: t.p, ...t.t })), top: true }); r.forEach((x, i) => { const t = l[i]; t.n++; t.at = Date.now(); if (/yönetici/.test(x.e || '')) { t.ok = true; j.e.push(`${t.a.n} yönetici olarak çalışıyor, Windows yerini değiştirtmiyor`); } }); };
  if (sc.min) { const M = new Set(todo.map(t => t.m)), o = before.filter(w => w.app && !w.min && !used.has(w.p) && mons.some(m => M.has(m) && cross(w, m) > w.w * w.h / 2)); if (o.length) await call('place', { l: o.map(w => ({ p: w.p, min: true })) }); }
  await put(todo.filter(t => t.p)); const t0 = Date.now(); for (const t of todo) if (!t.p) { t.from = Date.now(); await launch(t.a).catch(e => { t.ok = true; j.e.push(/bulunamadı/.test(e.message) ? e.message : `${t.a.n} açılamadı`); }); await sleep(120); }
  const count = () => { const d = todo.filter(t => t.ok).length, w = todo.filter(t => !t.ok && !t.p).map(t => t.a.n); if (d !== j.d || w.join() !== j.w.join()) { j.d = d; j.w = w; tell(); } }; count();
  while (!j.stop && todo.some(t => !t.ok)) {
    const age = Date.now() - t0; if (age > 7000 && !j.late) { j.late = true; early(j.w.length ? `${and(j.w)} açılıyor, gelince yerine koyacağım` : ''); } if (age > 90000) break; await sleep(age < 15000 ? 200 : 900); const now = await wins().catch(() => null); if (!now || j.stop) continue; const redo = [];
    for (const t of by) { if (t.ok) continue; let w = t.p && now.find(x => x.p === t.p); const wait = Date.now() - (t.from ?? Date.now());
      if (!w) { if (t.p) { used.delete(t.p); t.p = null; t.from ??= Date.now(); } const c = l => l.filter(x => !used.has(x.p)), m = c(mine(t.a, now)); w = m.find(x => x.app) || (wait > 3500 && (m[0] || (t.a.p && c(mine({ ...t.a, p: '' }, now)).find(x => !old.has(x.p))))) || (wait > 4000 && learn(t.a, now, old, t.from, todo.filter(o => o !== t).map(o => o.a))); // açılış ekranı değil asıl pencere
        if (w) { take(t, w, true); t.n = 0; t.first = Date.now(); redo.push(t); } else if (wait > 15000 && now.some(x => used.has(x.p) && same(t.a, x))) { t.ok = true; j.e.push(`${t.a.n} ikinci bir pencere açmadı`); } continue; }
      if (near(w, t.t) || (t.n > 1 && held(w, t.t))) { if (!t.fresh || Date.now() - t.first > 1600) t.ok = true; } else if (Date.now() - t.at > 260) { if (t.n > (t.fresh ? 7 : 3)) t.ok = true; else redo.push(t); } } // yeni açılan program yerini sonradan değiştirebilir: kısa süre gözle, gerekirse yeniden koy
    if (redo.length) await put(redo); count();
  }
  if (j.stop) return; for (const t of todo) if (!t.ok) j.e.push(`${t.a.n} açılmadı`); count();
  const f = (await wins()).find(w => w.fg), one = todo.find(t => t.p); if (one && (!f || (!used.has(f.p) && todo.some(t => t.p && cross(f, t.t) > f.w * f.h * .3)))) await call('front', { p: one.p }).catch(() => {}); // yazdığın pencere düzenin arkasında kaldıysa odak düzene geçsin
  if (off.size) j.e.push(off.size > 1 ? `${off.size} ekran bağlı değil` : 'Bir ekran bağlı değil'); if (j.e.length) throw new Error(j.e.slice(0, 2).join('. ')); return sc.n ? sc.n + ' hazır' : '';
}
export async function back() { if (!undo) throw new Error('Geri alınacak bir şey yok'); if (job && !job.end) job.stop = true; const l = undo; undo = null; await call('place', { l, top: true }); job = null; tell(); return 'Pencereler eski yerinde'; }

// ---- öndeki pencere ----
const front = async () => { const l = await wins(), w = l.find(x => x.fg && x.app) || l.find(x => x.app && !x.min); if (!w) throw new Error('Önde pencere yok'); return w; };
export async function throwTo(o) { const z = zone(o), m = (await call('screens'))[z.m]; if (!m) throw new Error('Bu ekran bağlı değil'); const w = await front(), [r] = await call('place', { l: [{ p: w.p, ...rect(z, m) }], top: true }); if (r.e) throw new Error(`Pencere ${r.e}`); undo = keep([w]); tell(); }
export async function frontDo(c) { const w = await front(); if (c === 'close') { await call('winclose', { l: [w.p] }); return; } if (c !== 'min') throw new Error('Bilinmeyen iş'); await call('place', { l: [{ p: w.p, min: true }] }); undo = keep([w]); tell(); }

// ---- şu anki pencerelerden düzen çıkar ----
const nick = (w, L) => { const a = L.find(x => low(x.id) === low(w.id)) || L.find(x => same(x, w)); return a ? { id: a.id, n: a.n } : { id: DISK.test(w.id) ? '' : w.id, n: path.win32.basename(w.exe).replace(/\.exe$/i, ''), x: w.exe }; };
// Birbirine çok yakın kenarları birleştirir: elle dizilmiş pencerelerdeki küçük kayma düzene taşınmaz
export function align(v, tol) { const s = [...new Set([0, 1, ...v])].sort((a, b) => a - b), to = new Map(); for (let i = 0; i < s.length;) { let k = i + 1; while (k < s.length && s[k] - s[i] <= tol) k++; const g = s.slice(i, k), c = g.includes(0) ? 0 : g.includes(1) ? 1 : g.reduce((a, b) => a + b, 0) / g.length; g.forEach(x => to.set(x, c)); i = k; } return x => to.get(x); }
export async function capture() {
  const [L, mons, all] = [await apps().catch(() => []), await call('screens'), await wins()], l = all.filter(w => w.app && !w.min && w.w > 80 && w.h > 60), s = [];
  l.forEach((w, i) => { let n = 0; for (let a = 0; a < 144; a++) { const X = w.x + (a % 12 + .5) / 12 * w.w, Y = w.y + (Math.floor(a / 12) + .5) / 12 * w.h; if (!l.slice(0, i).some(o => X >= o.x && X < o.x + o.w && Y >= o.y && Y < o.y + o.h)) n++; } if (n < 50) return; // arkada kalanlar düzene girmez
    const m = mons.map((m, k) => [cross(w, m), k]).sort((a, b) => b[0] - a[0])[0]; if (!m?.[0]) return; const M = mons[m[1]], c = v => Math.max(0, Math.min(1, v)); s.push({ m: m[1], l: c((w.x - M.wx) / M.ww), t: c((w.y - M.wy) / M.wh), r: c((w.x + w.w - M.wx) / M.ww), b: c((w.y + w.h - M.wy) / M.wh), a: nick(w, L) }); });
  if (!s.length) throw new Error('Ekranda açık pencere yok'); for (const m of new Set(s.map(q => q.m))) { const q = s.filter(x => x.m === m), X = align(q.flatMap(x => [x.l, x.r]), 48 / mons[m].ww), Y = align(q.flatMap(x => [x.t, x.b]), 48 / mons[m].wh); for (const x of q) { x.l = X(x.l); x.r = X(x.r); x.t = Y(x.t); x.b = Y(x.b); } }
  return { g: mons.map(geo), s: s.filter(q => q.r - q.l > .04 && q.b - q.t > .04).sort((a, b) => a.m - b.m || a.t - b.t || a.l - b.l).map(q => ({ m: q.m, x: q.l, y: q.t, w: q.r - q.l, h: q.b - q.t, a: q.a })) };
}
const geo = m => ({ id: m.id, x: m.x, y: m.y, w: m.w, h: m.h, ...(m.main ? { main: true } : {}) });
const title = () => { const u = new Set(config.scenes.map(s => s.n)); for (let i = 1; ; i++) if (!u.has('Düzen ' + i)) return 'Düzen ' + i; };
const store = f => { f(); saveConfig(); made(); }, by = i => { const s = config.scenes.find(x => x.id === String(i)); if (!s) throw new Error('Bu düzen silinmiş'); return s; };
export const go = id => { const s = config.scenes.find(x => x.id === String(id)) || config.scenes.find(x => low(x.n) === low(id)); if (!s) throw new Error('Böyle bir ekran düzeni yok'); return run(s); };
export const byName = async n => { const l = await apps(), a = l.find(x => low(x.n) === low(n)) || l.find(x => low(x.n).startsWith(low(n))); if (!a) throw new Error('Böyle bir uygulama yok: ' + n); return openApp(a); };
export const openNow = async () => { const L = await apps().catch(() => []), u = new Map(); for (const w of await wins()) if (w.app) { const a = nick(w, L); u.set(a.id || a.x, { ...a, k: hid(a) }); } return [...u.values()]; };
// Düzenleyicinin istekleri: dene, geri al, şu anki pencerelerden çıkar
export async function desk(b) { if (b.c === 'go') return { m: await run(cleanScenes([b.s])[0]) || '' }; if (b.c === 'undo') return { m: await back() }; if (b.c === 'capture') return { s: iconed(await capture()) }; if (b.c === 'app') { const x = S(b.x, 400).trim().replace(/^"|"$/g, ''); if (!/^[a-z]:\\.+\.exe$/i.test(x)) throw new Error('Tam yolu yaz, ör. C:\\Programlar\\arac.exe'); if (!fs.existsSync(x)) throw new Error('Bu yolda program yok'); const a = { id: '', x, n: path.win32.basename(x).replace(/\.exe$/i, '') }; return { a: { ...a, k: hid(a) } }; } throw new Error('Bilinmeyen iş'); }

// ---- ayar temizliği ve telefona giden özet (kimlik, yol ve klasör gitmez) ----
const S = (v, n) => String(v ?? '').slice(0, n), r5 = v => Math.round(Math.max(0, Math.min(1, +v || 0)) * 1e5) / 1e5;
export const cleanApp = a => ({ id: S(a.id, 400), n: S(a.n, 80), ...(a.x ? { x: S(a.x, 400) } : {}), ...(a.p && DISK.test(a.p) ? { p: S(a.p, 400) } : {}) });
export const cleanScenes = v => (Array.isArray(v) ? v : []).slice(0, 40).map(s => { const g = (s.g || []).slice(0, 12).map(m => geo({ id: S(m.id, 120), x: m.x | 0, y: m.y | 0, w: m.w | 0, h: m.h | 0, main: !!m.main })); return { id: S(s.id, 40).replace(/[^\w-]/g, ''), n: S(s.n, 40).trim() || 'Düzen', gap: Math.max(0, Math.min(80, s.gap | 0)), min: !!s.min, g, s: (s.s || []).slice(0, 48).filter(q => g[q.m] && q.w > .03 && q.h > .03).map(q => ({ m: q.m | 0, x: r5(q.x), y: r5(q.y), w: r5(q.w), h: r5(q.h), ...(q.a?.id || q.a?.x ? { a: cleanApp(q.a) } : {}) })) }; });
export const iconed = s => ({ ...s, s: s.s.map(q => q.a ? { ...q, a: { ...q.a, k: hid(q.a) } } : q) });
let mon = null, seenAt = 0; const plain = l => l.map(({ x, y, w, h, main }) => ({ x, y, w, h, main })), flat = async () => { if (!mon || Date.now() - seenAt > 8000) { mon = plain(await call('screens')); seenAt = Date.now(); } return mon; };
const brief = s => ({ i: s.id, n: s.n, g: plain(s.g), s: s.s.filter(q => q.a).map(q => ({ m: q.m, x: q.x, y: q.y, w: q.w, h: q.h, n: q.a.n, k: hid(q.a) })) });
export const topics = {
  apps: { ms: 6e5, run: apps, pub: d => d.map(a => [a.n, hid(a)]) }, mons: { ms: 1500, run: async () => { const L = await apps().catch(() => []), w = await front().catch(() => null), a = w && nick(w, L); return { g: await flat(), f: a && { n: a.n, k: hid(a) } }; } },
  scenes: { ms: 36e5, run: () => ({ l: config.scenes.map(brief), job: job && { i: job.id, d: job.d, t: job.t, w: job.w, end: !!job.end, bad: !!job.e.length }, undo: !!undo }) },
  // Hangi uygulama tuşlarının programı açık, hangisi önde
  appon: { key: (o, id) => id, ms: 1500, run: async o => { const l = await wins(), on = []; let fg = -1; for (const [i, x] of (o.keys || []).entries()) { if (x.t !== 'app' || !x.v) continue; const m = mine(await full({ id: x.v, x: x.x, p: x.p }), l); if (m.length) on.push(i); if (m.some(w => w.fg)) fg = i; } return { on, fg, g: await flat() }; } },
};
export const ops = {
  'scene.go': a => run(by(a.i)), 'scene.undo': back, 'scene.save': async () => { const n = title(), d = await capture(); store(() => config.scenes.push(...cleanScenes([{ ...d, id: 's' + crypto.randomBytes(4).toString('hex'), n }]))); return `${n} kaydedildi, ${d.s.length} pencere`; },
  'scene.over': async a => { const s = by(a.i), d = await capture(); store(() => Object.assign(s, cleanScenes([{ ...s, ...d }])[0])); return `${s.n} şu anki hâliyle güncellendi`; }, 'scene.del': a => { const s = by(a.i); store(() => { config.scenes = config.scenes.filter(x => x !== s); }); return `${s.n} silindi`; },
  'win.put': throwTo, 'win.do': a => frontDo(a.c), 'win.undo': back,
};
