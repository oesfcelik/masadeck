// Katalogdaki her widget'ın bir çizimi var mı? (tarayıcı nesnelerini sahteleyerek)
import { register } from 'node:module'; globalThis.addEventListener = () => {}; globalThis.window = globalThis;
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){return s.startsWith('/shared/')?n(new URL('..'+s,'${new URL('.', import.meta.url)}').href,c):n(s,c)}`));
const { R } = await import('../web/core.js'); for (const f of ['time', 'pc', 'sound', 'net', 'video', 'cekim', 'duzen']) await import(`../web/w/${f}.js`); const { CATALOG } = await import('../shared/catalog.js');
const no = CATALOG.filter(w => !R[w.type]).map(w => w.type); console.log(no.length ? 'çizimi olmayan: ' + no : `${CATALOG.length} widget'ın hepsinin çizimi var`); 
// Hazır sayfalar: her widget var mı, sayfaya sığıyor mu, üst üste biniyor mu, ayar adları doğru mu?
const { PAGES } = await import('../web/hazir.js'); const { BY } = await import('../shared/catalog.js'), kotu = [];
for (const p of PAGES) p.w.forEach(([t, x, y, w, h, o], i) => { if (!BY[t]) return kotu.push(p.n + ': ' + t + ' yok'); if (x < 0 || y < 0 || x + w > 12 || y + h > 6) kotu.push(p.n + ': ' + t + ' taşıyor'); for (const [u, a, b, c, d] of p.w.slice(i + 1)) if (x < a + c && a < x + w && y < b + d && b < y + h) kotu.push(`${p.n}: ${t} ile ${u} çakışıyor`); for (const k in o) if (!BY[t].opts.some(q => q.k === k)) kotu.push(`${p.n}: ${t} ayarı ${k} yok`); });
console.log(kotu.length ? 'hazır sayfalarda sorun: ' + kotu.join(', ') : `${PAGES.length} hazır sayfa sağlam`); process.exit(no.length || kotu.length ? 1 : 0);
