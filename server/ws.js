// Küçük WebSocket sunucusu (RFC 6455): metin ve ikili çerçeve, ping, boyut sınırı.
import crypto from 'node:crypto'; import { EventEmitter } from 'node:events';
const MAX = 256 * 1024;
export function accept(req, sock, head) {
  const key = req.headers['sec-websocket-key']; if (!key || req.headers.upgrade?.toLowerCase() !== 'websocket') { sock.destroy(); return null; }
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
  sock.setNoDelay(true); sock.setTimeout(0); const c = new EventEmitter(); let buf = head?.length ? Buffer.from(head) : Buffer.alloc(0), frag = null, alive = true, closed = false;
  const frame = (op, d) => { if (closed || !sock.writable) return; const n = d.length, h = n < 126 ? Buffer.from([128 | op, n]) : n < 65536 ? Buffer.from([128 | op, 126, n >> 8, n & 255]) : (() => { const b = Buffer.alloc(10); b[0] = 128 | op; b[1] = 127; b.writeUInt32BE(n, 6); return b; })(); sock.write(Buffer.concat([h, d])); };
  c.send = s => frame(1, Buffer.from(s)); c.bin = b => { if (sock.writableLength < 200000) frame(2, b); }; c.busy = () => sock.writableLength > 500000;
  c.close = (code = 1000) => { const b = Buffer.alloc(2); b.writeUInt16BE(code); frame(8, b); end(); };
  const end = () => { if (closed) return; closed = true; clearInterval(iv); sock.destroy(); c.emit('close'); };
  const iv = setInterval(() => { if (!alive) return end(); alive = false; frame(9, Buffer.alloc(0)); }, 15000);
  const parse = () => {
    while (buf.length >= 2) {
      const fin = buf[0] & 128, op = buf[0] & 15, masked = buf[1] & 128; let n = buf[1] & 127, o = 2; if (!masked || buf[0] & 112) return end();
      if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); o = 4; } else if (n === 127) return end(); if (n > MAX) return end(); if (buf.length < o + 4 + n) return;
      const m = buf.subarray(o, o + 4), d = Buffer.from(buf.subarray(o + 4, o + 4 + n)); for (let i = 0; i < n; i++) d[i] ^= m[i & 3]; buf = buf.subarray(o + 4 + n);
      if (op === 8) return end(); if (op === 9) { frame(10, d); continue; } if (op === 10) { alive = true; continue; }
      if (op === 1 || op === 2) frag = [d]; else if (op === 0 && frag) frag.push(d); else return end();
      if (frag.reduce((a, x) => a + x.length, 0) > MAX) return end(); alive = true; if (fin) { const all = Buffer.concat(frag); frag = null; c.emit('message', all.toString()); }
    }
  };
  sock.on('data', d => { buf = Buffer.concat([buf, d]); parse(); }); sock.on('close', end); sock.on('error', end); if (buf.length) setImmediate(parse); return c;
}
