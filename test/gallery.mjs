// Bütün widget'ları sayfalara dizen bir deneme ayarı yazar: node test/gallery.mjs <klasör>
import fs from 'node:fs'; import path from 'node:path'; import { CATALOG } from '../shared/catalog.js';
const dir = process.argv[2]; if (!dir) { console.error('klasör ver'); process.exit(1); } fs.mkdirSync(dir, { recursive: true });
const pages = []; const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
for (const d of CATALOG) { let ok = false; for (const p of [...pages.slice(-1), null]) { const l = p?.widgets || []; for (let y = 0; y + d.h <= 6 && !ok; y++) for (let x = 0; x + d.w <= 12 && !ok; x++) { const w = { id: 'g-' + d.type, type: d.type, x, y, w: d.w, h: d.h }; if (l.some(o => hit(o, w))) continue; if (p) p.widgets.push(w); else pages.push({ id: 's' + pages.length, name: 'S' + (pages.length + 1), widgets: [w] }); ok = true; } if (ok) break; } }
fs.writeFileSync(path.join(dir, 'config.json'), JSON.stringify({ port: 8797, lanPort: 8798, lan: true, pages })); console.log(pages.length, 'sayfa,', pages.reduce((a, p) => a + p.widgets.length, 0), 'widget');
