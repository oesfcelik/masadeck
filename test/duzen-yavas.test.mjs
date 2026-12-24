// Yavaş açılan program: ayrı dosyada, ötekilerle aynı anda koşsun
import test from 'node:test'; import assert from 'node:assert/strict'; import { A, CL, GPT, OBS, GUN, b, D, state, W, sl, win, at, reset, T1, T2 } from './masaustu.mjs';

test('yavaş açılan program telefonu bekletmez, gelince yerine konur; Steam uygulaması öğrenilir', async () => {
  reset(win(CL, 0, 0, 900, 700, { fg: true })); b.cevap.open = () => { setTimeout(() => W.push(win(A('C:\\S\\obs64.exe', 'obs64', { x: 'C:\\S\\obs64.exe' }), 40, 40, 1100, 600, { born: Date.now() })), 8300); }; const r = await D.run({ ...GUN, n: 'Yayın', s: [GUN.s[0], { ...GUN.s[1], a: OBS }] }); assert.equal(r, 'OBS Studio açılıyor, gelince yerine koyacağım'); assert.deepEqual(at(CL), T1); assert.equal(D.topics.scenes.run().job.w[0], 'OBS Studio'); await sl(4500); const o = W.find(w => /obs64/.test(w.id)); assert.deepEqual([o.x, o.y, o.w, o.h], T2); assert.equal(state.alias[OBS.id], 'C:\\S\\obs64.exe'); assert.ok(D.topics.scenes.run().job.end); assert.ok(D.same({ id: OBS.id }, o)); assert.ok(!D.same(GPT, o));
});
