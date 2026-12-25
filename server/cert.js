// Yerel ağ bağlantısını şifrelemek için kendinden imzalı sertifika (EC P-256). Windows sertifika deposuna dokunmaz.
import crypto from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path'; import { DATA } from './store.js';
const len = n => n < 128 ? Buffer.from([n]) : n < 256 ? Buffer.from([0x81, n]) : Buffer.from([0x82, n >> 8, n & 255]);
const tlv = (t, ...c) => { const b = Buffer.concat(c.map(x => Buffer.isBuffer(x) ? x : Buffer.from(x))); return Buffer.concat([Buffer.from([t]), len(b.length), b]); };
const oid = s => { const a = s.split('.').map(Number), o = [a[0] * 40 + a[1]]; for (const v of a.slice(2)) { const p = [v & 127]; for (let r = v >>> 7; r; r >>>= 7) p.unshift(r & 127 | 128); o.push(...p); } return tlv(6, o); };
const time = d => tlv(0x17, d.toISOString().replace(/[-:T]/g, '').slice(2, 14) + 'Z');
export function makeCert(ips, ad) {
  const { privateKey, publicKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const alg = tlv(0x30, oid('1.2.840.10045.4.3.2')), name = tlv(0x30, tlv(0x31, tlv(0x30, oid('2.5.4.3'), tlv(0x0c, 'MasaDeck'))));
  const serial = crypto.randomBytes(16); serial[0] = serial[0] & 0x7f | 1; const now = Date.now();
  const san = tlv(0x30, tlv(0x82, 'localhost'), ...(ad ? [tlv(0x82, ad)] : []), ...ips.map(i => tlv(0x87, i.split('.').map(Number))));
  const ext = (o, crit, v) => tlv(0x30, oid(o), ...(crit ? [tlv(1, [255])] : []), tlv(4, v));
  const exts = tlv(0xa3, tlv(0x30, ext('2.5.29.19', true, tlv(0x30, tlv(1, [255]))), ext('2.5.29.17', false, san), ext('2.5.29.37', false, tlv(0x30, oid('1.3.6.1.5.5.7.3.1')))));
  const tbs = tlv(0x30, tlv(0xa0, tlv(2, [2])), tlv(2, serial), alg, name, tlv(0x30, time(new Date(now - 864e5)), time(new Date(now + 800 * 864e5))), name, publicKey.export({ type: 'spki', format: 'der' }), exts);
  const der = tlv(0x30, tbs, alg, tlv(3, [0], crypto.sign('sha256', tbs, privateKey)));
  return { cert: `-----BEGIN CERTIFICATE-----\n${der.toString('base64').match(/.{1,64}/g).join('\n')}\n-----END CERTIFICATE-----\n`, key: privateKey.export({ type: 'pkcs8', format: 'pem' }) };
}
export function loadCert(ips, ad) {
  const c = path.join(DATA, 'cert.pem'), k = path.join(DATA, 'key.pem');
  try { const cert = fs.readFileSync(c, 'utf8'), key = fs.readFileSync(k, 'utf8'); if (new Date(new crypto.X509Certificate(cert).validTo) - Date.now() > 7 * 864e5) return { cert, key }; } catch { /* ilk açılış */ }
  const m = makeCert(ips, ad); fs.writeFileSync(c, m.cert); fs.writeFileSync(k, m.key, { mode: 0o600 }); return m;
}
export const fingerprint = cert => new crypto.X509Certificate(cert).fingerprint256;
