import test from 'node:test'; import assert from 'node:assert'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import tls from 'node:tls'; import { execFileSync, spawnSync } from 'node:child_process';
process.env.MASADECK_DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'masa-'));
const { makeCert } = await import('../server/cert.js'); const { qr } = await import('../server/qr.js');
test('sertifika TLS ile gerçekten çalışır', async () => {
  const c = makeCert(['127.0.0.1', '192.168.1.20']); const s = tls.createServer({ cert: c.cert, key: c.key }, k => k.end('tamam')); await new Promise(r => s.listen(0, '127.0.0.1', r));
  const got = await new Promise((r, j) => { const k = tls.connect({ port: s.address().port, host: '127.0.0.1', ca: c.cert }, () => assert.ok(k.authorized)); let b = ''; k.on('data', d => b += d); k.on('end', () => r(b)); k.on('error', j); }); s.close(); assert.equal(got, 'tamam');
});
const hasQuirc = (() => { try { return /quirc/.test(spawnSync('ffmpeg', ['-hide_banner', '-filters']).stdout.toString()); } catch { return false; } })();
test('QR kodu bağımsız bir okuyucu çözer', { skip: !hasQuirc && 'ffmpeg quirc yok' }, () => {
  for (const t of ['A', 'https://192.168.1.20:8788/#k=ABCD2345', 'https://192.168.100.200:8788/#k=ABCD2345&uzun=' + 'x'.repeat(40), 'z'.repeat(130)]) {
    const m = qr(t), S = 8, q = 4, n = (m.length + 2 * q) * S, px = Buffer.alloc(n * n, 255); m.forEach((r, y) => r.forEach((d, x) => { if (d) for (let j = 0; j < S; j++) px.fill(0, ((y + q) * S + j) * n + (x + q) * S, ((y + q) * S + j) * n + (x + q + 1) * S); }));
    const f = path.join(process.env.MASADECK_DATA, 'q.pgm'); fs.writeFileSync(f, Buffer.concat([Buffer.from(`P5 ${n} ${n} 255\n`), px]));
    const r = spawnSync('ffmpeg', ['-hide_banner', '-i', f, '-vf', 'quirc,metadata=print:file=-', '-f', 'null', '-']); assert.match(r.stdout.toString(), new RegExp('payload=' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s'), `sürüm ${(m.length - 17) / 4}`);
  }
});
test('telefona giden kod eski tarayıcılarda da okunur, yoksa ekran siyah kalır', () => {
  const kok = path.resolve(import.meta.dirname, '..'), oku = f => fs.readFileSync(path.join(kok, f), 'utf8'), dosya = d => fs.readdirSync(path.join(kok, d)).filter(f => /\.(js|css)$/.test(f) && !/admin|ekran|secici|hazir/.test(f)).map(f => d + '/' + f);
  for (const f of [...dosya('web'), ...dosya('web/w'), ...dosya('shared')]) { const m = oku(f).match(/\?\?=|\|\|=|&&=|\bstructuredClone\(|\.findLast|\.at\(|\.replaceAll\(|Object\.hasOwn|\.toSorted\(|\.toReversed\(|Object\.groupBy|[^-\w]inset:/); assert.equal(m?.[0], undefined, f); }
  const b = oku('web/bekci.js').replace(/\/\/.*$/gm, ''); assert.doesNotMatch(b, /=>|\bconst\b|\blet\b|`|\?\.[a-z]|\?\?/, 'bekçi eski yazımla kalmalı'); const p = oku('web/panel.html'); assert.ok(p.indexOf('bekci.js') < p.indexOf('panel.js') && p.includes('bekci.js'));
});
