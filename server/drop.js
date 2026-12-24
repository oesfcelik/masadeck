// Telefondan bilgisayara dosya, fotoğraf ve metin. Dosya önce ".part" adıyla yazılır, tamamlanınca adını alır; var olan dosyanın üstüne yazılmaz.
import fs from 'node:fs'; import path from 'node:path'; import { pipeline } from 'node:stream/promises'; import { Transform } from 'node:stream';
import { call } from './bridge.js'; import { state, saveState } from './store.js'; import { folders, reveal } from './video.js'; import { open } from './keys.js';
// Çift tıklanınca çalışan türler telefondan kabul edilmez
const RUN = new Set('exe msi msix msixbundle appx appxbundle appinstaller application bat cmd com pif scr cpl ps1 psm1 psd1 ps1xml ps2 pssc cdxml vb vbe vbs js jse ws wsf wsh wsc sct hta jar jnlp reg inf lnk url scf msc msp mst dll sys ocx drv gadget chm hlp library-ms search-ms searchconnector-ms settingcontent-ms appref-ms website mht mhtml iso img vhd vhdx xll xlam ppam wll diagcab deskthemepack theme themepack rdp py pyw pyz rb pl sh'.split(' '));
export function safeName(s) {
  let n = path.win32.basename(String(s || '').normalize('NFC').replace(/[/\\]/g, '\\')).replace(/[<>:"|?*\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, '_').replace(/[. ]+$/g, '').replace(/^\s+/, ''); if (!n || /^\.*$/.test(n)) n = 'dosya';
  let e = path.extname(n), b = n.slice(0, n.length - e.length); if (/^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³]|conin\$|conout\$)$/i.test(b.split('.')[0].trim())) b = '_' + b; if (e.length > 16) { b += e; e = ''; } n = (b.slice(0, 120 - e.length) + e).replace(/[. ]+$/g, '') || 'dosya'; const last = path.extname(n).slice(1).trim().toLowerCase(); if (RUN.has(last)) throw new Error(`Güvenlik için .${last} dosyaları kabul edilmiyor`); return n;
}
const target = async o => { const d = String(o.dir || '').trim() || path.join((await folders()).downloads, 'MasaDeck'); if (!path.isAbsolute(d)) throw new Error('Klasör yolu tam olmalı, ör. D:\\Gelen'); return d; };
async function claim(dir, n) { const e = path.extname(n), b = n.slice(0, n.length - e.length); for (let i = 1; i < 1000; i++) { const p = path.join(dir, i === 1 ? n : `${b} (${i})${e}`); try { await (await fs.promises.open(p, 'wx')).close(); return p; } catch (x) { if (x.code !== 'EEXIST') throw new Error('Klasöre yazılamadı'); } } throw new Error('Bu adla çok dosya var'); }
export const drops = { key: (o, id) => id, ms: 36e5, run: (o, id) => (state.drops[id] || []).map(({ n, size, at }) => ({ n, size, at })) };
let live = 0; const check = (w, name, size) => { const n = safeName(name), max = Math.max(.001, +w.o.max || 8); if (!Number.isInteger(size) || size < 1) throw new Error('Dosya boş'); if (size > max * 1073741824) throw new Error(`Dosya ${String(max).replace('.', ',')} GB sınırını aşıyor`); return n; };
export async function upload(q, w, refresh) {
  if (w?.type !== 'drop') throw new Error('Bu widget artık panelde yok'); if (live >= 4) throw new Error('Aynı anda en fazla 4 dosya'); let raw = ''; try { raw = decodeURIComponent(q.headers['x-name'] || ''); } catch { /* bozuk ad */ } const size = +q.headers['content-length'], n = check(w, raw, size);
  const dir = await target(w.o); await fs.promises.mkdir(dir, { recursive: true }).catch(() => { throw new Error('Klasör açılamadı'); }); const fr = await fs.promises.statfs(dir); if (fr.bavail * fr.bsize < size + 5e8) throw new Error('Bilgisayarda yer kalmamış');
  live++; const part = path.join(dir, `.${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}.part`); let got = 0; try {
    await pipeline(q, new Transform({ transform(d, _, cb) { got += d.length; cb(got > size ? new Error('Boyut tutmuyor') : null, d); } }), fs.createWriteStream(part, { flags: 'wx' })); if (got !== size) throw new Error('Aktarım yarıda kaldı'); const p = await claim(dir, n); await fs.promises.rename(part, p);
    const l = state.drops[w.id] ??= []; l.unshift({ n: path.basename(p), size, at: Date.now(), p }); l.length = Math.min(l.length, 12); saveState(); refresh('drops'); let clip = false; if (q.headers['x-clip'] === '1' && /\.(jpe?g|png|bmp|gif)$/i.test(p)) clip = await call('clippic', { p }).then(() => true, () => false); return { n: path.basename(p), clip };
  } catch (e) { await fs.promises.rm(part, { force: true }).catch(() => {}); throw e.code === 'ERR_STREAM_PREMATURE_CLOSE' ? new Error('Aktarım yarıda kaldı') : e; } finally { live--; }
}
export const dropOps = {
  'drop.check': (a, x) => { check(x.w, a.n, a.size); }, // yüklemeden önce sorulur, böylece ret nedeni telefona düzgün ulaşır
  'drop.text': async a => { const t = String(a.t ?? '').slice(0, 100000); if (!t.trim()) throw new Error('Önce bir şey yaz'); await call('cliptext', { t }); return 'Bilgisayarın panosunda'; },
  'drop.open': a => { const u = String(a.t ?? '').trim(); let x; try { x = new URL(u); } catch { throw new Error('Bu bir adres değil'); } if (!/^https?:$/.test(x.protocol) || x.username || u.length > 4000) throw new Error('Yalnızca http ve https adresleri açılır'); return open(x.href).then(() => 'Bilgisayarda açıldı'); },
  'drop.show': async (a, x) => { const f = state.drops[x.w.id]?.[a.i]; if (!Number.isInteger(a.i) || !f) throw new Error('Dosya bulunamadı'); if (!fs.existsSync(f.p)) throw new Error('Dosya taşınmış ya da silinmiş'); await reveal(f.p); return 'Klasörü bilgisayarda açıldı'; },
  'drop.folder': async (a, x) => { const d = await target(x.w.o); await fs.promises.mkdir(d, { recursive: true }); await open(d); return 'Klasör bilgisayarda açıldı'; },
};
