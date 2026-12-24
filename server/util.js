import { spawn } from 'node:child_process';
export const UA = 'MasaDeck/0.1';
export async function get(url, { headers = {}, ms = 10000, max = 4e6, ...o } = {}) {
  const r = await fetch(url, { ...o, headers: { 'user-agent': UA, ...headers }, signal: AbortSignal.timeout(ms) }).catch(e => { throw new Error(e.name === 'TimeoutError' ? 'Sunucu cevap vermedi' : ({ ECONNREFUSED: 'Program açık değil', ENOTFOUND: 'Adres bulunamadı', EHOSTUNREACH: 'Cihaza ulaşılamadı', ETIMEDOUT: 'Sunucu cevap vermedi', UND_ERR_CONNECT_TIMEOUT: 'Sunucu cevap vermedi', DEPTH_ZERO_SELF_SIGNED_CERT: 'Sertifikası güvenilir değil' })[e.cause?.code] || 'Bağlanılamadı: ' + (e.cause?.code || e.message)); });
  if (!r.ok) throw new Error(r.status === 401 || r.status === 403 ? `Erişim reddedildi (${r.status})` : r.status === 429 ? 'Çok sık soruldu, birazdan yine denenecek' : `Sunucu ${r.status} döndürdü`);
  const t = await r.text(); if (t.length > max) throw new Error('Cevap çok büyük'); return t;
}
export const json = async (u, o) => { const t = await get(u, o); return t ? JSON.parse(t) : null; };
export function run(cmd, args, { ms = 20000, max = 400000, ...o } = {}) {
  return new Promise((res, rej) => { const p = spawn(cmd, args, { windowsHide: true, ...o }); let out = '', err = ''; const t = setTimeout(() => { p.kill(); rej(new Error('Komut çok uzun sürdü')); }, ms); p.stdout.on('data', d => { if (out.length < max) out += d; }); p.stderr.on('data', d => { if (err.length < 8000) err += d; }); p.on('error', e => { clearTimeout(t); rej(e.code === 'ENOENT' ? new Error(cmd + ' kurulu değil') : e); }); p.on('close', c => { clearTimeout(t); res({ code: c, out, err }); }); });
}
export const psArgs = s => ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', '[Console]::OutputEncoding=[Text.Encoding]::UTF8;$ProgressPreference="SilentlyContinue";' + s];
export async function ps(s, ms) { const r = await run('powershell.exe', psArgs(s), { ms }); if (r.code && !r.out) throw new Error(r.err.trim().split('\n')[0] || 'PowerShell hatası'); return r.out.trim(); }
export const psJson = async (s, ms) => { const t = await ps(s + ' | ConvertTo-Json -Compress -Depth 4', ms); if (!t) return []; const j = JSON.parse(t); return Array.isArray(j) ? j : [j]; };
export const lines = s => String(s || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
export const list = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const base = u => String(u || '').replace(/\/+$/, '');
