// Ekranlar düzenleyicisinin hesapları: çekilebilir çizgiler, bölme kaldırma, ekran adları
import test from 'node:test'; import assert from 'node:assert/strict'; import { register } from 'node:module'; globalThis.addEventListener = () => {}; globalThis.window = globalThis;
register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s,c,n){return s.startsWith('/shared/')?n(new URL('..'+s,'${new URL('.', import.meta.url)}').href,c):n(s,c)}`));
const { seams, without, label } = await import('../web/ekran.js'), { cells } = await import('../web/w/duzen.js'), T = 1 / 3, c = (m, x, y, w, h) => ({ m, x, y, w, h }), L = l => l.map((q, i) => ({ q, i })), r = s => s.map(q => [q.x, q.y, q.w, q.h].map(v => +v.toFixed(3)).join());
test('çizgiler: üç alt alta iki çizgi, dörde bölünmüşte uçtan uca çizgi, tek pencerede yok', () => {
  assert.deepEqual(seams(L([c(0, 0, 0, 1, 1)])), []); const d = seams(L([c(2, 0, 0, 1, T), c(2, 0, T, 1, T), c(2, 0, 2 * T, 1, T)])); assert.deepEqual(d.map(z => [z.V, +z.v.toFixed(2), z.lo, z.hi]), [[false, .33, [0], [1]], [false, .67, [1], [2]]]);
  const q = seams(L([c(0, 0, 0, .5, .5), c(0, .5, 0, .5, .5), c(0, 0, .5, .5, .5), c(0, .5, .5, .5, .5)])); assert.equal(q.length, 4); for (const z of q) assert.ok(z.lo.length === 1 && z.hi.length === 1);
  const t = seams(L([c(0, 0, 0, .5, 1), c(0, .5, 0, .5, .5), c(0, .5, .5, .5, .5)])); assert.deepEqual(t.map(z => [z.V, z.lo, z.hi]), [[true, [0], [1, 2]], [false, [1], [2]]], 'solda tek, sağda iki pencere: orta çizgi üçünü birden boyutlandırır');
});
test('kaldırılan bölmenin yerini komşusu doldurur, başka ekrana karışmaz', () => {
  assert.deepEqual(r(without([c(2, 0, 0, 1, T), c(2, 0, T, 1, T), c(2, 0, 2 * T, 1, T)], 1)), ['0,0,1,0.667', '0,0.667,1,0.333']); assert.deepEqual(r(without([c(0, 0, 0, .5, 1), c(0, .5, 0, .5, .5), c(0, .5, .5, .5, .5)], 0)), ['0,0,1,0.5', '0,0.5,1,0.5']); assert.deepEqual(r(without([c(0, 0, 0, .5, 1), c(1, .5, 0, .5, 1)], 0)), ['0.5,0,0.5,1']); assert.deepEqual(without([c(0, 0, 0, 1, 1)], 0), []);
});
test('ekran adları yerinden çıkar', () => {
  const g = [{ x: 0, y: 0, w: 5120, h: 1440, main: true }, { x: 1244, y: -1440, w: 2560, h: 1440 }, { x: -1440, y: -1104, w: 1440, h: 2560 }]; assert.deepEqual(g.map((_, i) => label(g, i)), ['Ana ekran', 'Üst ekran', 'Sol dik ekran']); const s = [{ x: 0, y: 0, w: 10, h: 5, main: true }, { x: 10, y: 0, w: 10, h: 5 }, { x: 20, y: 0, w: 10, h: 5 }]; assert.deepEqual(s.map((_, i) => label(s, i)), ['Ana ekran', 'Sağ ekran', 'Sağ ekran 2']);
});
test('bölme seçici: dik ekran alt alta, yatay ekran yan yana bölünür ve boşluk kalmaz', () => {
  for (const k of ['1', '2', '3', 'o', '4']) for (const m of [{ w: 1440, h: 2560 }, { w: 2560, h: 1440 }]) assert.ok(Math.abs(cells(m, k).reduce((a, q) => a + q.w * q.h, 0) - 1) < 1e-9); assert.ok(cells({ w: 1440, h: 2560 }, '3').every(q => q.w === 1)); assert.ok(cells({ w: 5120, h: 1440 }, 'o').every(q => q.h === 1));
});
