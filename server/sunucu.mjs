#!/usr/bin/env node
// YABAN bilgisayar sunucusu — ek paket gerekmez, Node 18+ yeterli.
//   node server/sunucu.mjs [--port 7777] [--anahtar GIZLI]
// Tek başına da çalışır: YABAN-sunucu.mjs ile YABAN.html dosyalarını aynı klasöre koy.
// Oyunu bu bilgisayardan yayınlar ve oyuncuları birbirine bağlar. Dünya, "Sunucu Aç" diyen tarayıcı sekmesinde çalışır.
// Bağlantı kuralları telefondaki sunucuyla (Relay.java) aynıdır.
import http from 'http';
import crypto from 'crypto';
import dgram from 'dgram';
import os from 'os';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const HERE = path.dirname(fileURLToPath(import.meta.url));
const LAN_PORT = 47777, MAX_MSG = 8 * 1024 * 1024, MAX_CLIENTS = 32, MAX_QUEUE = 24 * 1024 * 1024;

export function localIps() {
  const out = [];
  for (const l of Object.values(os.networkInterfaces())) for (const a of l || []) if (a.family === 'IPv4' && !a.internal) out.push(a.address);
  return out;
}

export function startServer({ port = 7777, key = '', html = null, lan = true, log = () => {} } = {}) {
  let host = null, info = null, nextId = 1;
  const clients = new Map();
  const page = () => { if (html != null) return html; for (const f of ['YABAN.html', '../dist/index.html']) { try { return fs.readFileSync(path.join(HERE, f)); } catch (e) { /* sıradaki */ } } return null; };

  const srv = http.createServer((q, r) => {
    const u = q.url.split('?')[0];
    const H = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
    if (q.method !== 'GET' && q.method !== 'HEAD') { r.writeHead(405, H); r.end(); return; }
    if (u === '/info') { r.writeHead(info ? 200 : 503, { ...H, 'Content-Type': 'application/json; charset=utf-8' }); r.end(info || '{}'); return; }
    if (u === '/' || u === '/index.html') {
      const b = page();
      if (!b) { r.writeHead(500, { ...H, 'Content-Type': 'text/plain; charset=utf-8' }); r.end('Oyun dosyası bulunamadı: YABAN.html dosyasını sunucuyla aynı klasöre koy (ya da depoda: npm run build)'); return; }
      r.writeHead(200, { ...H, 'Content-Type': 'text/html; charset=utf-8' }); r.end(b); return;
    }
    r.writeHead(404, H); r.end();
  });

  // ---- WebSocket çerçeveleri ----
  function frame(op, buf) {
    const n = buf.length; let h;
    if (n < 126) h = Buffer.from([0x80 | op, n]);
    else if (n < 65536) { h = Buffer.alloc(4); h[0] = 0x80 | op; h[1] = 126; h.writeUInt16BE(n, 2); }
    else { h = Buffer.alloc(10); h[0] = 0x80 | op; h[1] = 127; h.writeUInt32BE(Math.floor(n / 4294967296), 2); h.writeUInt32BE(n >>> 0, 6); }
    return Buffer.concat([h, buf]);
  }
  class Conn {
    constructor(s, onMsg, onEnd) {
      this.s = s; this.buf = Buffer.alloc(0); this.parts = []; this.plen = 0; this.op = 0; this.onMsg = onMsg; this.onEnd = onEnd; this.dead = false; this.alive = Date.now();
      s.setNoDelay(true); s.setTimeout(0);
      s.on('data', (d) => this.data(d)); s.on('error', () => this.end()); s.on('close', () => this.end());
      this.ping = setInterval(() => { if (Date.now() - this.alive > 60000) this.end(); else this.raw(frame(9, Buffer.alloc(0))); }, 15000);
    }
    raw(b) { if (this.dead) return; if (this.s.writableLength > MAX_QUEUE) { this.end(); return; } this.s.write(b); }
    send(t) { this.raw(frame(1, Buffer.isBuffer(t) ? t : Buffer.from(t))); }
    close(code = 1000, why = '') { if (this.dead) return; const w = Buffer.from(why).subarray(0, 120), b = Buffer.alloc(2 + w.length); b.writeUInt16BE(code, 0); w.copy(b, 2); this.raw(frame(8, b)); setTimeout(() => this.end(), 200); }
    end() { if (this.dead) return; this.dead = true; clearInterval(this.ping); this.s.destroy(); this.onEnd(); }
    data(d) {
      this.alive = Date.now();
      this.buf = this.buf.length ? Buffer.concat([this.buf, d]) : d;
      while (!this.dead) {
        const b = this.buf; if (b.length < 2) return;
        const fin = b[0] & 0x80, op = b[0] & 15, mask = b[1] & 0x80; let n = b[1] & 127, o = 2;
        if (b[0] & 0x70 || !mask) { this.close(1002, 'protokol'); return; }
        if (n === 126) { if (b.length < 4) return; n = b.readUInt16BE(2); o = 4; }
        else if (n === 127) { if (b.length < 10) return; if (b.readUInt32BE(2)) { this.close(1009, 'çok büyük'); return; } n = b.readUInt32BE(6); o = 10; }
        if (n > MAX_MSG || this.plen + n > MAX_MSG) { this.close(1009, 'çok büyük'); return; }
        if (b.length < o + 4 + n) return;
        const m = b.subarray(o, o + 4), p = Buffer.from(b.subarray(o + 4, o + 4 + n));
        for (let i = 0; i < n; i++) p[i] ^= m[i & 3];
        this.buf = b.subarray(o + 4 + n);
        if (op === 8) { this.raw(frame(8, p.subarray(0, 2))); this.end(); return; }
        if (op === 9) { this.raw(frame(10, p)); continue; }
        if (op === 10) continue;
        if (op) this.op = op;
        this.parts.push(p); this.plen += n;
        if (fin) { const t = Buffer.concat(this.parts); this.parts = []; this.plen = 0; if (this.op === 1) this.onMsg(t); }
      }
    }
  }

  srv.on('upgrade', (q, s, head) => {
    const no = (c, t) => { s.write(`HTTP/1.1 ${c} ${t}\r\nConnection: close\r\n\r\n`); s.destroy(); };
    s.on('error', () => {});
    const k = q.headers['sec-websocket-key'];
    if (!k || String(q.headers.upgrade).toLowerCase() !== 'websocket') return no(400, 'Bad Request');
    const u = new URL(q.url, 'http://x'), ip = (s.remoteAddress || '').replace(/^::ffff:/, '');
    const isHost = u.pathname === '/host';
    if (isHost) {
      // Dünyayı yalnızca bu bilgisayarda, bu sunucudan açılmış sayfa (ya da anahtarı bilen) sunabilir
      const local = ip === '127.0.0.1' || ip === '::1', o = q.headers.origin;
      let same = !o; try { same = same || new URL(o).host === q.headers.host; } catch (e) { /* null */ }
      const okKey = key && u.searchParams.get('key') === key;
      if (!okKey && !(local && same && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(q.headers.host || ''))) return no(403, 'Forbidden');
      if (host) return no(409, 'Conflict');
    } else if (u.pathname !== '/') return no(404, 'Not Found');
    else if (clients.size >= MAX_CLIENTS) return no(503, 'Full');
    s.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${crypto.createHash('sha1').update(k + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`);
    if (isHost) {
      host = new Conn(s, fromHost, () => { host = null; info = null; for (const c of clients.values()) c.close(4001, 'sunucu kapandı'); log('Dünya kapandı.'); });
      log('Dünya yayında.');
      for (const [id, c] of clients) host.send(`C${id}\n${c.ip}`);
      if (head.length) host.data(head);
      return;
    }
    const id = nextId++;
    const c = new Conn(s, (t) => {
      const now = Date.now(); if (now - c.rt > 1000) { c.rt = now; c.rn = 0; c.rb = 0; }
      if (++c.rn > 200 || (c.rb += t.length) > 4 * 1024 * 1024) { c.close(1008, 'çok hızlı'); return; }
      if (host) host.send(Buffer.concat([Buffer.from(`M${id}\n`), t]));
    }, () => { clients.delete(id); if (host) host.send(`D${id}`); });
    c.ip = ip; c.rt = 0; c.rn = 0; c.rb = 0;
    if (!host) { c.close(4004, 'dünya açık değil'); return; }
    clients.set(id, c);
    host.send(`C${id}\n${ip}`);
    if (head.length) c.data(head);
  });

  function fromHost(b) {
    const i = b.indexOf(10), h = b.subarray(0, i < 0 ? b.length : i).toString(), body = i < 0 ? Buffer.alloc(0) : b.subarray(i + 1);
    if (h[0] === 'S') { const c = clients.get(Number(h.slice(1))); if (c) c.send(body); }
    else if (h[0] === 'A') { const f = frame(1, body); for (const x of h.slice(1).split(',')) { const c = clients.get(Number(x)); if (c) c.raw(f); } }
    else if (h[0] === 'K') { const c = clients.get(Number(h.slice(1))); if (c) c.close(4003, 'çıkarıldın'); }
    else if (h[0] === 'I') info = body.toString();
  }

  // ---- Yerel ağda görünme ----
  let udp = null;
  if (lan) {
    udp = dgram.createSocket({ type: 'udp4', reuseAddr: true });
    udp.on('error', (e) => { log('Yerel ağ keşfi kapalı: ' + e.message); try { udp.close(); } catch (x) { /* */ } udp = null; });
    udp.on('message', (m, r) => { if (info && m.toString().startsWith('YABAN?')) { try { udp.send(info, r.port, r.address, () => {}); } catch (e) { /* */ } } });
    udp.bind(LAN_PORT);
  }
  return new Promise((ok, no) => {
    srv.once('error', no);
    srv.listen(port, () => ok({ port: srv.address().port, close() { for (const c of clients.values()) c.end(); if (host) host.end(); if (udp) udp.close(); srv.close(); srv.closeAllConnections && srv.closeAllConnections(); } }));
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(arg('port', 7777));
  startServer({ port, key: arg('anahtar', ''), log: (t) => console.log(t) }).then(() => {
    console.log(`YABAN sunucusu hazır.\n\n  1) Bu bilgisayarda tarayıcıdan aç:  http://localhost:${port}\n  2) Çok Oyunculu → Sunucu Aç de, dünyanı seç.\n\n  Aynı ağdaki arkadaşların bağlanacağı adres:`);
    for (const ip of localIps()) console.log(`     ${ip}:${port}`);
    console.log(`\n  İnternetten katılım için modeminde TCP ${port} portunu bu bilgisayara yönlendir.\n  Kapatmak için Ctrl+C.`);
  }).catch((e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} kullanımda — başka port dene: --port ${port + 1}` : e.message); process.exit(1); });
}
