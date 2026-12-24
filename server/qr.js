// QR kod üretici: bayt kipi, M düzeyi, sürüm 1-9. Eşleştirme adresi için yeter.
const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22], BLK = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5], TOT = [0, 26, 44, 70, 100, 134, 172, 196, 242, 292];
const ALN = [0, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46]];
const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
const mul = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;
function rs(data, n) { let g = [1]; for (let i = 0; i < n; i++) { const h = [...g, 0]; g.forEach((c, j) => { h[j + 1] ^= mul(c, EXP[i]); }); g = h; } const r = [...data, ...Array(n).fill(0)]; for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) for (let j = 0; j < g.length; j++) r[i + j] ^= mul(g[j], f); } return r.slice(data.length); }
export function qr(text) {
  const bytes = [...Buffer.from(text)]; let v = 1; while (v < 10 && TOT[v] - ECC[v] * BLK[v] < bytes.length + 2) v++; if (v > 9) throw new Error('QR için metin çok uzun');
  const cap = TOT[v] - ECC[v] * BLK[v], bits = []; const put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push(x >> i & 1); };
  put(4, 4); put(bytes.length, 8); bytes.forEach(x => put(x, 8)); put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let p = 0xec; cw.length < cap; p ^= 0xec ^ 0x11) cw.push(p);
  const nb = BLK[v], short = Math.floor(cap / nb), long = cap % nb, D = [], C = []; for (let i = 0, o = 0; i < nb; i++) { const l = short + (i >= nb - long ? 1 : 0); D.push(cw.slice(o, o + l)); C.push(rs(D[i], ECC[v])); o += l; }
  const out = []; for (let i = 0; i <= short; i++) for (const d of D) if (i < d.length) out.push(d[i]); for (let i = 0; i < ECC[v]; i++) for (const c of C) out.push(c[i]);
  const N = v * 4 + 17, M = Array.from({ length: N }, () => Array(N).fill(0)), F = M.map(r => r.map(() => false)); const set = (x, y, d) => { if (x >= 0 && y >= 0 && x < N && y < N) { M[y][x] = +d; F[y][x] = true; } };
  for (let i = 0; i < N; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [N - 4, 3], [3, N - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, d !== 2 && d !== 4); }
  for (const a of ALN[v]) for (const c of ALN[v]) { if ((a === 6 && c === 6) || (a === 6 && c === N - 7) || (a === N - 7 && c === 6)) continue; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(a + x, c + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }
  if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >> 11) * 0x1f25; const b = v << 12 | r; for (let i = 0; i < 18; i++) { const x = N - 11 + i % 3, y = Math.floor(i / 3); set(x, y, b >> i & 1); set(y, x, b >> i & 1); } }
  const fmt = m => { let r = m; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 0x537; const b = (m << 10 | r) ^ 0x5412, g = i => b >> i & 1; for (let i = 0; i <= 5; i++) set(8, i, g(i)); set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, g(i)); for (let i = 0; i < 8; i++) set(N - 1 - i, 8, g(i)); for (let i = 8; i < 15; i++) set(8, N - 15 + i, g(i)); set(8, N - 8, 1); };
  fmt(0); let i = 0; for (let r = N - 1; r >= 1; r -= 2) { if (r === 6) r = 5; for (let k = 0; k < N; k++) for (let j = 0; j < 2; j++) { const x = r - j, y = (r + 1 & 2) === 0 ? N - 1 - k : k; if (!F[y][x] && i < out.length * 8) { M[y][x] = out[i >> 3] >> (7 - (i & 7)) & 1; i++; } } }
  const MS = [(x, y) => (x + y) % 2, (x, y) => y % 2, x => x % 3, (x, y) => (x + y) % 3, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2, (x, y) => x * y % 2 + x * y % 3, (x, y) => (x * y % 2 + x * y % 3) % 2, (x, y) => ((x + y) % 2 + x * y % 3) % 2];
  const flip = m => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!F[y][x] && MS[m](x, y) === 0) M[y][x] ^= 1; };
  const pen = () => { let p = 0, dark = 0; for (let y = 0; y < N; y++) for (const get of [x => M[y][x], x => M[x][y]]) { let run = 1; for (let x = 1; x < N; x++) { if (get(x) === get(x - 1)) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } } for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { dark += M[y][x]; if (x && y && M[y][x] === M[y - 1][x] && M[y][x] === M[y][x - 1] && M[y][x] === M[y - 1][x - 1]) p += 3; } return p + Math.floor(Math.abs(dark * 20 - N * N * 10) / (N * N)) * 10; };
  let best = 0, bp = 1e9; for (let m = 0; m < 8; m++) { fmt(m); flip(m); const p = pen(); if (p < bp) { bp = p; best = m; } flip(m); } fmt(best); flip(best); return M;
}
export const qrSvg = t => { const m = qr(t), n = m.length + 8; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path d="${m.map((r, y) => r.map((d, x) => d ? `M${x + 4} ${y + 4}h1v1h-1z` : '').join('')).join('')}"/></svg>`; };
