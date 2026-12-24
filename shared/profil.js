// "[uygulama, uygulama]" başlıkları altında "Ad = kısayol" satırları. Sunucu ve telefon aynı metni aynı kuralla okur;
// telefon kısayolun kendisini değil, yalnızca kaçıncı satır olduğunu yollar.
export function profiles(t) {
  const r = []; let cur;
  for (const l of String(t).split('\n')) {
    const m = l.match(/^\s*\[(.+)\]\s*$/); if (m) { r.push(cur = { a: m[1].split(',').map(x => x.trim().toLowerCase()).filter(Boolean), k: [] }); continue; }
    const i = l.indexOf('='); if (cur && i > 0) cur.k.push([l.slice(0, i).trim(), l.slice(i + 1).trim()]);
  }
  return r;
}
// Öndeki uygulamanın profili; yoksa [*]
export function pick(P, d) { const n = `${d?.app || ''} ${d?.desc || ''}`.toLowerCase(); const i = P.findIndex(p => p.a.some(a => a !== '*' && n.includes(a))); return i >= 0 ? i : P.findIndex(p => p.a.includes('*')); }
// Topuz: "Ad = geri / ileri" bir mod, "orta = tuş" ortadaki düğme
export const jogs = t => profiles(t).map(p => { const mid = p.k.find(([n]) => n.toLocaleLowerCase('tr') === 'orta'); return { a: p.a, mid: mid?.[1] || '', modes: p.k.filter(x => x !== mid).map(([n, v]) => [n, ...v.split(/\s+\/\s+/)]).filter(x => x.length === 3 && x[1] && x[2]) }; });
