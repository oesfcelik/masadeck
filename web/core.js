// Panelin çekirdeği: bağlantı, widget kurma, dokunma. Panel ve düzenleyici ortak kullanır.
import { BY, defaults } from '/shared/catalog.js'; import { icon } from './icons.js';
export { icon };
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = s => new Raw(s); export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const val = v => v instanceof Raw ? v.s : Array.isArray(v) ? v.map(val).join('') : v === false || v == null ? '' : esc(v);
export const h = (s, ...v) => new Raw(s.reduce((a, x, i) => a + x + (i < v.length ? val(v[i]) : ''), '')); // ${...} her zaman kaçışlanır
export const ic = n => raw(icon(n)); export const js = o => raw(esc(JSON.stringify(o)));
export const R = {}; // widget çizicileri: R.tip = c => {...}
export class Net {
  constructor() { this.last = {}; this.hist = {}; this.map = {}; this.want = []; this.mounts = new Map(); this.wait = new Map(); this.id = 0; this.ev = {}; this.tries = 0; }
  connect() {
    const w = this.ws = new WebSocket(location.origin.replace('http', 'ws') + '/ws'); w.binaryType = 'arraybuffer';
    w.onopen = () => { this.tries = 0; this.ev.state?.(true); if (this.want.length) this.sub(this.want); };
    w.onclose = () => { this.ev.state?.(false); for (const p of this.wait.values()) p.rej(new Error('Bilgisayara ulaşılamıyor')); this.wait.clear(); setTimeout(() => this.connect(), Math.min(8000, 500 * 2 ** this.tries++)); };
    w.onmessage = e => {
      if (typeof e.data !== 'string') return this.ev.pcm?.(e.data); const m = JSON.parse(e.data);
      if (m.t === 'd') { if (m.h) this.hist[m.k] = m.h; else if (m.k === 'sys' || m.k === 'gpu') this.grow(m.k, m.d); this.last[m.k] = m; for (const x of this.mounts.values()) x.data(m); }
      else if (m.t === 'map') { this.map = m.m; for (const x of this.mounts.values()) x.sync(); }
      else if (m.t === 'r') { const p = this.wait.get(m.id); if (p) { this.wait.delete(m.id); m.e ? p.rej(new Error(m.e)) : p.res(m.d ?? m.r); } } else this.ev[m.t]?.(m);
    };
  }
  grow(k, d) { const o = this.hist[k] || (this.hist[k] = {}); for (const f in d) if (typeof d[f] === 'number') for (let i = 0; i < (k === 'gpu' ? 2 : 1); i++) { const a = o[f] || (o[f] = []); a.push(d[f]); if (a.length > 120) a.shift(); } }
  sub(ids) { this.want = ids; if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ t: 'sub', ids })); }
  op(w, op, a = {}) { return new Promise((res, rej) => { if (this.ws?.readyState !== 1) return rej(new Error('Bilgisayara ulaşılamıyor')); const id = ++this.id; this.wait.set(id, { res, rej }); this.ws.send(JSON.stringify({ t: 'op', id, w, op, a })); setTimeout(() => { if (this.wait.delete(id)) rej(new Error('Bilgisayar cevap vermedi')); }, 45000); }); }
}
let tt; export function toast(m, bad) { let t = document.querySelector('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); } t.textContent = m; t.classList.toggle('bad', !!bad); void t.offsetWidth; t.classList.add('in'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('in'), bad ? 4500 : 2600); }
export const buzz = p => { try { navigator.vibrate?.(p); } catch { /* yok */ } };
// Eski telefonlar (Chrome 105 öncesi) cqw, cqh ölçülerini bilmez: kutunun boyundan piksele çevrilir
const CQ = typeof CSS !== 'undefined' && CSS.supports('width', '1cqw'), IN = 'padding:clamp(6px,5cqmin,16px);gap:clamp(3px,3cqmin,10px);font-size:clamp(12px,min(10.5cqh,6cqw),17px)';
const olc = (s, t) => CQ ? s : s.replace(/([\d.]+)cq(w|h|min|max)/g, (_, n, b) => { const W = t.clientWidth, H = t.clientHeight; return (n * { w: W, h: H, min: Math.min(W, H), max: Math.max(W, H) }[b] / 100).toFixed(1) + 'px'; });
// Bir widget'ı kutusuna kurar. env: {net, page(n), pages, cur(), live()}
export function mount(tile, w, env) {
  const { net } = env, d = BY[w.type], el = document.createElement('div'); el.className = 'in'; tile.append(el); tile.dataset.type = w.type; const subs = {}, timers = [], ends = []; let html = '', next = null, held = false, shown = false;
  const c = {
    el, tile, w, o: { ...defaults(w.type), ...w.o }, env, net, d, busy: v => { held = v; if (!v && next != null) { const n = next; next = null; c.put(raw(n)); } },
    put(x) { const s = String(x); shown = true; if (s === html) return false; if (held) { next = s; return false; } const sc = [...el.querySelectorAll('.ls')].map(l => l.scrollTop); html = s; el.innerHTML = olc(s, tile); el.querySelectorAll('.ls').forEach((l, i) => { l.scrollTop = sc[i] || 0; }); return true; }, reset() { html = ''; },
    on(t, f, own) { subs[t] = { f, own }; }, get: t => net.last[c.key(t)]?.d, key: t => net.map[w.id]?.[t], hist: (t, k) => net.hist[t]?.[k] || [],
    every(ms, f) { f(); timers.push(setInterval(() => { if (env.on(w)) f(); }, ms)); }, end: f => ends.push(f), op: (op, a) => net.op(w.id, op, a), do: (op, a) => net.op(w.id, op, a).then(r => { if (r) toast(r); return r; }).catch(e => { buzz([30, 40, 30]); toast(e.message, true); }),
    save(v, extra) { const k = c.key('kv'); if (k) { const m = net.last[k] || (net.last[k] = { k, d: {} }); m.d = { ...m.d, ...v }; for (const x of net.mounts.values()) x.data(m); } return c.op('kv.set', { v, ...extra }).catch(e => toast(e.message, true)); }, msg: (t, i = d.icon) => c.put(h`<div class="msg">${ic(i)}<div>${t}</div></div>`),
  };
  if (!CQ) { const o = new ResizeObserver(() => { el.style.cssText = olc(tile.classList.contains('bare') ? IN.replace(/^[^;]*;/, '') : IN, tile); if (html && !held) el.innerHTML = olc(html, tile); }); o.observe(tile); ends.push(() => o.disconnect()); }
  const data = m => { for (const t in subs) if (c.key(t) === m.k) { if (m.e && !subs[t].own) { if (m.d == null) c.msg(m.e); } else if (m.d != null || subs[t].own) subs[t].f(m.d, m.e); } };
  try { if (R[w.type]) R[w.type](c); else c.msg('Çizimi yok: ' + w.type); if (!shown && !el.innerHTML) c.msg('Bekleniyor'); } catch (e) { console.error(w.type, e); c.msg('Bu widget açılamadı'); }
  const m = { c, data: x => { try { data(x); } catch (e) { console.error(w.type, e); } }, sync() { for (const t in subs) { const l = net.last[c.key(t)]; if (l) m.data(l); } }, destroy() { timers.forEach(clearInterval); ends.forEach(f => f()); net.mounts.delete(w.id); el.remove(); } }; net.mounts.set(w.id, m); tile._c = c; if (c.size) { const o = new ResizeObserver(() => c.size()); o.observe(tile); ends.push(() => o.disconnect()); } m.sync(); return m;
}
// ---- dokunma: tuş, basılı tutma, kaydırıcı ----
export function touch(root, live) {
  root.addEventListener('pointerdown', e => {
    if (!live() || e.button) return; const tile = e.target.closest('.tile'), c = tile?._c; if (!c) return; const s = e.target.closest('.sl[data-op]'), b = e.target.closest('[data-op],[data-fn]');
    if (s) { e.preventDefault(); s.setPointerCapture(e.pointerId); c.busy(true); s.classList.add('drag'); const a = JSON.parse(s.dataset.a || '{}'), vert = s.classList.contains('vert'), out = s.querySelector('.n'); let last = 0, tm, v, start = null; const x0 = e.clientX, y0 = e.clientY, v0 = +s.style.getPropertyValue('--v'); const go = f => { clearTimeout(tm); const n = performance.now(); if (f || n - last > 60) { last = n; c.op(s.dataset.op, { ...a, v }).catch(x => f && toast(x.message, true)); } else tm = setTimeout(() => go(true), 70); };
      const mv = q => { const r = s.getBoundingClientRect(), dlt = vert ? (y0 - q.clientY) / r.height : (q.clientX - x0) / r.width; if (start == null) { if (Math.abs(dlt) * (vert ? r.height : r.width) < 5) return; start = 1; } v = Math.max(0, Math.min(1, v0 + dlt)); s.style.setProperty('--v', v); if (out) out.textContent = Math.round(v * 100); s.dispatchEvent(new CustomEvent('v', { detail: v, bubbles: true })); if (!s.dataset.late) go(); };
      const up = q => { s.removeEventListener('pointermove', mv); s.removeEventListener('pointerup', up); s.removeEventListener('pointercancel', up); if (start == null && q.type === 'pointerup') { const r = s.getBoundingClientRect(); v = vert ? 1 - (q.clientY - r.top) / r.height : (q.clientX - r.left) / r.width; v = Math.max(0, Math.min(1, v)); s.style.setProperty('--v', v); if (out) out.textContent = Math.round(v * 100); } if (v != null) go(true); s.classList.remove('drag'); setTimeout(() => c.busy(false), 900); }; s.addEventListener('pointermove', mv); s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up); return; }
    if (!b) return; c.busy(true); b.classList.add('dn'); const { op, fn, a, hold, long } = b.dataset, x0 = e.clientX, y0 = e.clientY; let done = false, ht; const args = JSON.parse(a || '{}');
    const fire = () => { if (done) return; done = true; buzz(hold ? 40 : 12); if (fn) c[fn]?.(args, b); else c.do(op, hold ? { ...args, held: true } : args); }; if (hold) ht = setTimeout(fire, 800); else if (long) ht = setTimeout(() => { done = true; buzz(35); b.classList.remove('dn'); c[long]?.(args, b); }, 480); // basılı tutunca açılan menü
    const far = q => { if (long && q.pointerId === e.pointerId && Math.hypot(q.clientX - x0, q.clientY - y0) > 14) clearTimeout(ht); }; addEventListener('pointermove', far, true);
    const end = q => { if (q.pointerId !== e.pointerId) return; removeEventListener('pointermove', far, true); removeEventListener('pointerup', end, true); removeEventListener('pointercancel', end, true); clearTimeout(ht); b.classList.remove('dn'); c.busy(false); if (done || q.type === 'pointercancel' || Math.hypot(q.clientX - x0, q.clientY - y0) > 14) return; if (hold) return toast('Yapmak için basılı tut'); fire(); }; addEventListener('pointerup', end, true); addEventListener('pointercancel', end, true);
  });
  // Klavye ve ekran okuyucu
  root.addEventListener('keydown', e => { if ((e.key !== 'Enter' && e.key !== ' ') || !live()) return; const b = e.target.closest('button[data-op],button[data-fn]'), c = b?.closest('.tile')?._c; if (!c || b.dataset.hold) return; e.preventDefault(); const a = JSON.parse(b.dataset.a || '{}'); b.dataset.fn ? c[b.dataset.fn]?.(a, b) : c.do(b.dataset.op, a); });
  root.addEventListener('contextmenu', e => { if (live()) e.preventDefault(); });
}
// Tam ekran katman (izleyici, prompter, ışık). Geri hareketi ve Esc kapatır. fns: düğmelerin işleri; "_" ile başlayan kaydırıcılar bilgisayara gitmez, burada kalır.
export function sheet(c, html, fns = {}, { cls = '', end } = {}) {
  const el = document.createElement('div'); el.className = 'tile sheet ' + cls; el.innerHTML = String(html); document.body.append(el); let open = true;
  const shut = back => { if (!open) return; open = false; removeEventListener('popstate', pop); removeEventListener('keydown', esc); el.remove(); end?.(); if (back !== true) history.back(); dispatchEvent(new Event('katkapandi')); }, pop = () => shut(true), esc = e => { if (e.key === 'Escape') shut(); };
  history.pushState({ kat: 1 }, ''); addEventListener('popstate', pop); addEventListener('keydown', esc); el._c = { ...c, el, busy() {}, close: () => shut(), ...fns, op: (n, a) => n[0] === '_' ? Promise.resolve(fns[n]?.(a)) : c.op(n, a) }; touch(el, () => true); return { el, close: shut, $: s => el.querySelector(s), get open() { return open; } };
}
// Canlı görüntü: sayfa ekranda değilken akışı keser, koparsa yeniden bağlanır
export function feed(img, url, on) {
  let live = null, t; const go = () => { clearTimeout(t); img.src = url + '?' + Date.now(); }; img.onerror = () => { clearTimeout(t); img.classList.remove('up'); if (live) t = setTimeout(go, 2500); }; img.onload = () => img.classList.add('up');
  const look = () => { const v = on() && !document.hidden; if (v === live) return; live = v; if (v) go(); else { clearTimeout(t); img.removeAttribute('src'); img.classList.remove('up'); } }; look(); const iv = setInterval(look, 400); return () => { clearInterval(iv); clearTimeout(t); live = false; img.onerror = img.onload = null; img.removeAttribute('src'); };
}
export const mem = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem('masa:' + k)); localStorage.setItem('masa:' + k, JSON.stringify(v)); } catch { /* depolama kapalı */ } return null; };
// Dik ekran: 12 sütunluk düzeni 6 sütunluk raflara dizer, rafta boşluk kalırsa kutuları genişletir
export function shelves(ws) { const left = [...ws].sort((a, b) => a.y - b.y || a.x - b.x), out = new Map(); let ord = 0; while (left.length) { const row = [left.shift()], W = w => Math.min(6, w.w); let sum = W(row[0]); for (let i = 0; i < left.length && sum < 6;) if (sum + W(left[i]) <= 6) { sum += W(left[i]); row.push(...left.splice(i, 1)); } else i++; const big = row.reduce((a, b) => W(b) > W(a) ? b : a), ws2 = row.map(W); while (sum < 6) { let k = 0; ws2.forEach((v, i) => { if (row[i].w / v >= row[k].w / ws2[k] && (row[i].w > 1 || row.length === 1)) k = i; }); ws2[k]++; sum++; } row.forEach((w, i) => out.set(w.id, [ws2[i], big.h, ord++])); } return out; }
export function place(t, w) { t.style.gridArea = `${w.y + 1}/${w.x + 1}/span ${w.h}/span ${w.w}`; t.style.setProperty('--w', w.w); t.style.setProperty('--h', w.h); }
export function look(l) { document.documentElement.dataset.theme = l.theme; document.documentElement.style.setProperty('--ac', l.accent); }
// ---- ortak parçalar ----
export const btn = (l, i, op, a = {}, x = {}) => h`<button class="key ${x.cls || ''} ${x.on ? 'on' : ''}" ${raw(x.fn ? 'data-fn' : 'data-op')}="${op}" data-a="${js(a)}" ${raw(x.hold ? 'data-hold="1"' : '')} ${raw(x.on !== undefined ? `aria-pressed="${!!x.on}"` : '')} aria-label="${x.al || l}">${i ? ic(i) : ''}${l ? h`<span>${l}</span>` : ''}</button>`;
export const sl = (op, a, v, x = {}) => h`<div class="sl ${x.vert ? 'vert' : ''} ${x.off ? 'off' : ''}" ${raw(x.late ? 'data-late="1"' : '')} role="slider" aria-label="${x.l || 'Seviye'}" aria-valuenow="${Math.round(v * 100)}" data-op="${op}" data-a="${js(a)}" style="--v:${Math.max(0, Math.min(1, v))}">${x.pre || ''}${x.l ? h`<span class="el">${x.l}</span>` : ''}<span class="n">${Math.round(v * 100)}</span>${x.post || ''}</div>`;
export const hd = (t, r) => h`<div class="hd"><b class="el">${t}</b>${r != null ? h`<span class="rt n">${r}</span>` : ''}</div>`;
export const bar = (v, t = true) => h`<div class="bar ${t && v > 90 ? 'b' : t && v > 75 ? 'w' : ''}"><i style="width:${Math.max(0, Math.min(100, v || 0))}%"></i></div>`;
export const li = (t, s, x = {}) => { const tag = x.op ? 'button' : 'div'; return h`<${raw(tag)} class="it ${x.on ? 'on' : ''}" ${x.op ? h`${raw(x.fn ? 'data-fn' : 'data-op')}="${x.op}" data-a="${js(x.a || {})}" ${raw(x.hold ? 'data-hold="1"' : '')}` : ''}>${x.pre || ''}<div class="t"><div class="${x.wrap ? 'wrap' : ''}">${t}</div>${s ? h`<small class="el" style="display:block">${s}</small>` : ''}</div>${x.r != null ? h`<span class="n">${x.r}</span>` : ''}</${raw(tag)}>`; };
export const ls = a => h`<div class="ls">${a}</div>`;
export function spark(a, b, max) { const f = x => x.filter(v => v != null); if (f(a).length < 2) return ''; const all = f(b ? [...a, ...b] : a), hi = max || Math.max(...all) * 1.08 || 1, lo = max ? 0 : Math.min(...all) * .97, r = hi - lo || 1; const p = q => { const u = f(q); return u.map((v, i) => `${i ? 'L' : 'M'}${(i / (u.length - 1) * 100).toFixed(1)} ${(100 - (v - lo) / r * 100).toFixed(1)}`).join(''); }; return h`<svg class="sp" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="f" d="${p(a)}L100 100L0 100Z"/>${b ? h`<path class="s2" d="${p(b)}"/>` : ''}<path d="${p(a)}"/></svg>`; }
export function ring(v, big, small, cls = '') { const C = 2 * Math.PI * 42, A = C * .75, p = Math.max(0, Math.min(1, v || 0)); return h`<div class="gr"><svg viewBox="0 0 100 92" style="width:100%;height:100%" aria-hidden="true"><g transform="rotate(135 50 50)" fill="none" stroke-width="8" stroke-linecap="round"><circle cx="50" cy="50" r="42" stroke="var(--tile2)" stroke-dasharray="${A} ${C}"/><circle cx="50" cy="50" r="42" stroke="var(--${cls || 'ac'})" stroke-dasharray="${p < .004 ? 0 : A * p} ${C}" style="transition:stroke-dasharray .6s" ${raw(p < .004 ? 'opacity="0"' : '')}/></g><text x="50" y="56" text-anchor="middle" class="n" font-size="25" fill="var(--tx)">${big}</text><text x="50" y="84" text-anchor="middle" font-size="9.5" fill="var(--mu)">${small}</text></svg></div>`; }
export const bytes = (n, d = 0) => { if (n == null) return '–'; const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0; while (n >= 1000 && i < 4) { n /= 1024; i++; } return (i > 2 && n < 100 ? n.toFixed(1).replace('.', ',') : n.toFixed(i ? d : 0)) + ' ' + u[i]; };
export const nf = (n, d = 2) => n == null ? '–' : Number(n).toLocaleString('tr-TR', { maximumFractionDigits: d, minimumFractionDigits: d > 1 && Math.abs(n) < 1000 ? 2 : 0 });
export const dur = s => { s = Math.max(0, Math.round(s)); const H = Math.floor(s / 3600), M = Math.floor(s % 3600 / 60), S = s % 60, p = x => String(x).padStart(2, '0'); return H ? `${H}:${p(M)}:${p(S)}` : `${M}:${p(S)}`; };
export const span = s => { const d = Math.floor(s / 86400), H = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? `${d} gün ${H} sa` : H ? `${H} sa ${m} dk` : `${m} dk`; };
export const ago = t => { const s = (Date.now() - t) / 1000; return s < 60 ? 'şimdi' : s < 3600 ? Math.floor(s / 60) + ' dk önce' : s < 86400 ? Math.floor(s / 3600) + ' sa önce' : Math.floor(s / 86400) + ' gün önce'; };
export const kfmt = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + ' mn' : n >= 1e3 ? Math.round(n / 1e3) + ' bin' : String(n || 0); export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
