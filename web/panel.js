import { Net, mount, touch, place, shelves, look, toast, buzz, h, ic } from './core.js'; import './w/time.js'; import './w/pc.js'; import './w/sound.js'; import './w/net.js'; import './w/video.js'; import './w/cekim.js'; import './w/duzen.js';
const app = document.getElementById('app'), net = new Net(); let L = null, cur = 0, mounts = [];
const kids = w => w.type === 'stack' ? [w.id, ...(w.o.kids || []).map((_, i) => w.id + '/' + i)] : [w.id]; const subs = () => L.pages[cur]?.widgets.flatMap(kids) || [];
const env = { net, live: () => true, pages: () => L.pages, cur: () => cur, on: w => !document.hidden && !!L.pages[cur]?.widgets.some(x => x.id === w.id), page(n) { const p = app.querySelector('.pages'); p?.children[n]?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' }); } };
// Telefon ters çevrilince: yalnızca bunu kullanan bir kural varsa sensöre bakılır
let faceOn = false, down = false, faceT; const tilt = e => { if (e.beta == null) return; const d = Math.abs(e.beta) > 150 && Math.abs(e.gamma) < 35; if (d === down) return clearTimeout(faceT), faceT = 0; if (!faceT) faceT = setTimeout(() => { faceT = 0; down = d; if (net.ws?.readyState === 1) net.ws.send(JSON.stringify({ t: 'face', d })); }, 450); };
const bos = m => { const d = document.createElement('div'); d.className = 'msg bos'; d.textContent = m; return d; };
function draw(l) {
  if (!!l.face !== faceOn) { faceOn = !!l.face; (faceOn ? addEventListener : removeEventListener)('deviceorientation', tilt); }
  const keep = cur; mounts.forEach(m => m.destroy()); mounts = []; L = l; look(l); cur = Math.min(keep, l.pages.length - 1); app.innerHTML = '<div class="pages"></div><div class="dots"></div>'; const P = app.firstChild; if (!l.pages.length) { P.append(bos('Panelde hiç sayfa yok. Bilgisayardaki düzenleyicide + ile sayfa ekle.')); return; }
  for (const p of l.pages) { const s = document.createElement('section'); s.className = 'page'; s.setAttribute('aria-label', p.name); P.append(s); const sh = shelves(p.widgets); for (const w of [...p.widgets].sort((a, b) => a.y - b.y || a.x - b.x)) { const t = document.createElement('div'); t.className = 'tile'; place(t, w); sh.get(w.id).forEach((v, i) => t.style.setProperty(['--pw', '--ph', '--po'][i], v)); s.append(t); try { mounts.push(mount(t, w, env)); } catch (e) { console.error(w.type, e); } } if (!p.widgets.length) s.append(bos('Bu sayfa boş. Bilgisayardaki düzenleyicide bu sayfaya widget ekle.')); }
  app.lastChild.innerHTML = l.pages.map(() => '<i></i>').join(''); P.scrollLeft = cur * P.clientWidth; let t; P.onscroll = () => { clearTimeout(t); t = setTimeout(() => { const n = Math.round(P.scrollLeft / P.clientWidth); if (n !== cur) { cur = n; turn(); } }, 90); }; turn();
}
const turn = () => { app.querySelectorAll('.dots i').forEach((d, i) => d.classList.toggle('on', i === cur)); net.sub(subs()); }; touch(app, () => true);
addEventListener('resize', () => { const P = app.querySelector('.pages'); if (P) { P.scrollLeft = cur * P.clientWidth; mounts.forEach(m => m.sync()); } });
document.addEventListener('visibilitychange', () => { if (!L) return; if (document.hidden) net.sub([]); else { net.sub(subs()); wake(); } });
// Ekranı açık tut + OLED yanmasına karşı dakikada bir iki piksel kaydır
let lock; async function wake() { try { if (!document.hidden && (!lock || lock.released)) lock = await navigator.wakeLock?.request('screen'); } catch { /* izin yok */ } } addEventListener('pointerdown', wake); setInterval(() => { if (L?.shift) { const n = Math.floor(Date.now() / 6e4) % 4; app.style.transform = `translate(${[0, 1, 0, -1][n]}px,${[0, 0, 1, 1][n]}px)`; } }, 6e4);
// Prompter ya da izleyici açıkken düzen değişirse çizim o kapanana kadar bekler
let late = null; addEventListener('katkapandi', () => { if (late) { const l = late; late = null; draw(l); } });
let ver; net.ev = { ...net.ev, layout: l => { if (ver && ver !== l.v) return location.reload(); ver = l.v; if (document.querySelector('.sheet')) late = l; else draw(l); }, state: on => document.body.classList.toggle('off', !on), toast: m => { toast(m.m, m.bad); if (m.buzz) buzz([60, 60, 60]); }, page: m => env.page(m.n - 1) };
// Tam ekran: tarayıcı bunu yalnızca bir dokunuşla açtırır. Bu yüzden ilk dokunuş açar, tam ekrandan çıkılırsa sonraki dokunuş yeniden açar.
let fullOn; function full() {
  const d = document.documentElement; if (fullOn || !d.requestFullscreen || !matchMedia('(pointer:coarse)').matches) return; fullOn = true;
  const b = document.createElement('button'); b.className = 'key sm fs'; b.innerHTML = h`${ic('full')}<span>Tam ekran için dokun</span>`; document.body.append(b);
  const show = () => { b.hidden = !!document.fullscreenElement || matchMedia('(display-mode:fullscreen)').matches; }; const go = () => { if (!document.fullscreenElement) d.requestFullscreen({ navigationUI: 'hide' }).then(wake, () => {}); };
  addEventListener('click', go, true); document.addEventListener('fullscreenchange', show); show();
}
async function start() {
  const code = new URLSearchParams(location.hash.slice(1)).get('k'); if (code) history.replaceState(null, '', '/'); const lan = location.protocol === 'https:'; if (lan && !(await fetch('/api/me').then(r => r.json())).ok) return pairing(code); wake(); net.connect();
  if (lan && !/MasaDeckUygulama/.test(navigator.userAgent)) full(); // Android uygulaması zaten tam ekran
}
function pairing(code) {
  app.innerHTML = h`<form class="pair"><h1>Bu telefonu eşleştir</h1><p class="mu">Bilgisayardaki MasaDeck'te "Telefon ekle"ye bas, çıkan kodu buraya yaz.</p><input name="k" maxlength="9" autocomplete="off" aria-label="Eşleştirme kodu" value="${code || ''}"><button class="key on">Eşleştir</button></form>`; const f = app.firstChild;
  f.onsubmit = async e => { e?.preventDefault(); const m = navigator.userAgent.match(/Android[^;]*;\s*([^;)]+)/)?.[1]?.replace(/ Build.*/, ''); const r = await fetch('/api/pair', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: f.k.value, name: !m || m === 'K' ? 'Android telefon' : m }) }).then(x => x.json()).catch(() => ({ e: 'Bilgisayara ulaşılamadı' })); if (r.ok) start(); else toast(r.e, true); }; if (code) f.onsubmit();
}
start().catch(e => { console.error(e); dispatchEvent(new CustomEvent('acilmadi', { detail: e })); }); // web/bekci.js söyler
