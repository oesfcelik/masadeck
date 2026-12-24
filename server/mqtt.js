// Küçük MQTT 3.1.1 istemcisi (QoS 0): bağlan, dinle, yolla.
import net from 'node:net'; import tls from 'node:tls'; import crypto from 'node:crypto';
const str = s => { const b = Buffer.from(s); return Buffer.concat([Buffer.from([b.length >> 8, b.length & 255]), b]); };
const pkt = (h, ...p) => { const b = Buffer.concat(p); let n = b.length; const l = []; do { let x = n % 128; n = n / 128 | 0; if (n) x |= 128; l.push(x); } while (n); return Buffer.concat([Buffer.from([h, ...l]), b]); };
export function mqtt({ host, port = 1883, user, pass, secure, topics, onMsg, onState }) {
  let s, stop = false, ka, t, pid = 1; const open = () => {
    let buf = Buffer.alloc(0); onState?.('bağlanıyor'); const up = () => s.write(pkt(0x10, str('MQTT'), Buffer.from([4, 2 | (user ? 128 : 0) | (pass ? 64 : 0), 0, 60]), str('masadeck-' + crypto.randomBytes(4).toString('hex')), ...(user ? [str(user)] : []), ...(pass ? [str(pass)] : [])));
    // Yerel aygıtların (ör. Bambu) sertifikası kendinden imzalıdır; yalnızca secure:'yerel' iken kabul edilir
    s = secure ? tls.connect({ host, port, rejectUnauthorized: secure !== 'yerel' }, up) : net.connect({ host, port }, up); s.setTimeout(90000, () => s.destroy());
    s.on('data', d => { buf = Buffer.concat([buf, d]); if (buf.length > 4e6) return s.destroy(); for (;;) { if (buf.length < 2) return; let n = 0, m = 1, i = 1; do { if (i >= buf.length) return; n += (buf[i] & 127) * m; m *= 128; } while (buf[i++] & 128 && i < 5); if (buf.length < i + n) return; const h = buf[0], b = buf.subarray(i, i + n); buf = buf.subarray(i + n);
      if (h >> 4 === 2) { if (b[1]) { onState?.('giriş reddedildi'); stop = true; return s.destroy(); } onState?.('bağlı'); s.write(pkt(0x82, Buffer.from([0, pid++ & 255 || 1]), ...topics.flatMap(x => [str(x), Buffer.from([0])]))); ka = setInterval(() => s.write(Buffer.from([0xc0, 0])), 45000); api.ready?.(); }
      if (h >> 4 === 3) { const l = b.readUInt16BE(0), tp = b.toString('utf8', 2, 2 + l); onMsg(tp, b.subarray(2 + l + (h & 6 ? 2 : 0))); } } });
    s.on('error', e => onState?.('hata: ' + (e.code || e.message))); s.on('close', () => { clearInterval(ka); if (!stop) { t = setTimeout(open, 8000); } });
  }; const api = { pub: (tp, m) => s?.writable && s.write(pkt(0x30, str(tp), Buffer.from(m))), close: () => { stop = true; clearTimeout(t); clearInterval(ka); s?.destroy(); } }; open(); return api;
}
