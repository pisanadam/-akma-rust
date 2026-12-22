// Sunucu protokolü: aynı denemeler hem Node (server/sunucu.mjs) hem Android (Relay.java) sunucusunda çalışır.
const net = require('net'), dgram = require('dgram'), path = require('path'), crypto = require('crypto');
const R = require('./relay/java.js'), HTML = path.resolve(__dirname, 'out/test.html'), KEY = 'gizlianahtar';
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), bad = []; let n = 0, son = '';
const sock = (port, q = '/') => new Promise((ok) => { // tarayıcının WebSocket'i
  const w = new WebSocket(`ws://127.0.0.1:${port}${q}`), o = { w, in: [], open: false, code: 0 };
  w.onmessage = (e) => o.in.push(e.data); w.onopen = () => { o.open = true; ok(o); }; w.onclose = (e) => { o.code = e.code; ok(o); }; w.onerror = () => { setTimeout(() => ok(o), 50); };
});
const raw = (port, text, ms = 1500) => new Promise((ok) => { const s = net.connect(port, '127.0.0.1'); let b = Buffer.alloc(0); s.on('data', (d) => { b = Buffer.concat([b, d]); }); s.on('error', () => {}); s.on('close', () => ok(b.toString('latin1'))); s.write(text); setTimeout(() => s.destroy(), ms); });
const until = async (f, ms = 3000) => { const t = Date.now(); while (Date.now() - t < ms) { const v = f(); if (v) return v; await wait(10); } return f(); };

async function suite(tag, port, tarama) {
  const ok = (t, v, x) => { n++; son = `${tag}: ${t}`; if (!v) bad.push(`${tag}: ${t}${x === undefined ? '' : ' → ' + JSON.stringify(x).slice(0, 200)}`); };
  const base = `http://127.0.0.1:${port}`, st = async (p, o) => (await fetch(base + p, o)).status;
  ok('/info dünya yokken 503', await st('/info') === 503); ok('sayfa', (await (await fetch(base)).text()).includes('YABAN')); ok('404', await st('/x') === 404); ok('405', await st('/', { method: 'POST' }) === 405);
  ok('dünya yokken 4004', (await sock(port).then(async (o) => { await until(() => o.code); return o; })).code === 4004);
  // yabancı bir site (Origin) ya da yanlış anahtar dünyayı sahiplenemez; bilgisayar sunucusunda yerel sayfa anahtarsız açabilir (tasarım gereği)
  const hs = (q, x) => raw(port, `GET ${q} HTTP/1.1\r\nHost: localhost:${port}\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n${x}\r\n`, 400);
  const evil = await hs('/host?key=yanlis', 'Origin: http://kotu.example\r\n'); ok('yabancı site sahip olamaz', evil.startsWith('HTTP/1.1 403'), evil.slice(0, 60));
  if (tag === 'JAVA') ok('yanlış anahtar', (await hs('/host?key=yanlis', '')).startsWith('HTTP/1.1 403'));
  const h = await sock(port, `/host?key=${KEY}`); ok('sahip bağlandı', h.open); ok('ikinci sahip olmaz', !(await sock(port, `/host?key=${KEY}`)).open);
  h.w.send('I\n{"yaban":1,"name":"Ağaçlık","port":1}'); await wait(100);
  const i = await fetch(base + '/info'); ok('/info', (await i.json()).name === 'Ağaçlık' && i.headers.get('access-control-allow-origin') === '*');
  const a = await sock(port), b = await sock(port); await until(() => h.in.length >= 2);
  const ids = h.in.filter((x) => x[0] === 'C').map((x) => x.slice(1).split('\n')); ok('C iletisi', ids.length === 2 && ids[0][1] === '127.0.0.1', h.in);
  a.w.send('merhaba şğü 🌲'); await until(() => h.in.length >= 3); ok('M iletisi', h.in[2] === `M${ids[0][0]}\nmerhaba şğü 🌲`, h.in[2]);
  h.w.send(`S${ids[0][0]}\ntek`); h.w.send(`A${ids[0][0]},${ids[1][0]}\nhepsi\nsatır`); await until(() => b.in.length && a.in.length > 1);
  ok('S ve A', a.in.join('|') === 'tek|hepsi\nsatır' && b.in.join('|') === 'hepsi\nsatır', [a.in, b.in]);
  for (const len of [125, 126, 65535, 65536, 3000000]) { const t = crypto.randomBytes(len / 2 + 1).toString('hex').slice(0, len); a.in.length = 0; h.in.length = 0; h.w.send(`S${ids[0][0]}\n${t}`); await until(() => a.in.length); ok('aşağı ' + len, a.in[0] === t); a.w.send(t); await until(() => h.in.length); ok('yukarı ' + len, h.in[0] === `M${ids[0][0]}\n${t}`); await wait(len > 1e6 ? 1050 : 0); }
  h.w.send('S999\nyok'); h.w.send('Sabc\nyok'); h.w.send('A\nyok'); h.w.send(''); h.w.send('Z\n?'); await wait(80); ok('bozuk başlık sahibi düşürmez', h.w.readyState === 1);
  h.w.send(`K${ids[1][0]}`); await until(() => b.code); ok('atılma 4003', b.code === 4003, b.code); await until(() => h.in.includes(`D${ids[1][0]}`)); ok('D iletisi', h.in.includes(`D${ids[1][0]}`));
  const c = await sock(port); for (let k = 0; k < 400; k++) c.w.send('x'); await until(() => c.code); ok('hız sınırı 1008', c.code === 1008, c.code);
  // ham bozuk veri
  const up = (p = '/', x = '') => `GET ${p} HTTP/1.1\r\nHost: a\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n${x}\r\n`;
  const r1 = await raw(port, up() + '\x81\x05hello', 800); ok('RFC kabul anahtarı', r1.includes('s3pPLMBiTxaQ9kYGzzhZRbK+xOo='), r1.slice(0, 200)); ok('maskesiz çerçeve 1002', r1.includes('\x03\xea'), r1.slice(-40));
  const big = Buffer.concat([Buffer.from(up(), 'latin1'), Buffer.from([0x81, 0xff, 0, 0, 0, 1, 0, 0, 0, 0, 1, 2, 3, 4])]); ok('dev çerçeve 1009', (await raw(port, big, 800)).includes('\x03\xf1'));
  await raw(port, 'GET / HTTP/1.1\r\nX: ' + 'a'.repeat(40000) + '\r\n\r\n', 500); await raw(port, '\x00\xff\r\n\r\n', 300);
  ok('hâlâ ayakta', await st('/info') === 200 && h.w.readyState === 1 && a.w.readyState === 1);
  // yerel ağ
  const u = dgram.createSocket('udp4'), got = []; u.on('message', (m) => got.push(m.toString())); u.send('YABAN?1', 47777, '127.0.0.1'); u.send('baska', 47777, '127.0.0.1'); await until(() => got.length); await wait(100); u.close(); ok('yerel ağ yanıtı', got.length === 1 && got[0].includes('Ağaçlık'), got);
  if (tarama) await tarama(ok);
  h.w.close(); await until(() => a.code); ok('sahip gidince 4001', a.code === 4001, a.code); await wait(100); ok('/info kapandı', await st('/info') === 503);
  const h2 = await sock(port, `/host?key=${KEY}`); ok('yeniden açılabiliyor', h2.open); h2.w.close(); await wait(100);
}
setTimeout(() => { console.log(bad.map((x) => 'YANLIŞ ' + x).join('\n')); console.log('TAKILDI, son geçen adım: ' + son); process.exit(2); }, 30000).unref();
(async () => {
  const { startServer } = await import('../server/sunucu.mjs');
  const s = await startServer({ port: 0, key: KEY, html: require('fs').readFileSync(HTML) }); await suite('NODE', s.port); s.close(); await wait(200);
  R.compile(); const j = await R.run(0, KEY, HTML); await suite('JAVA', j.port);
  await R.run(j.port, KEY, HTML).then(() => bad.push('JAVA: dolu port açıldı'), (e) => { n++; if (!/in use/i.test(e.message)) bad.push('JAVA: dolu port iletisi ' + e.message); });
  const t0 = Date.now(); j.stop(); await new Promise((r) => (j.p.exitCode !== null ? r() : j.p.on('exit', r))); if (Date.now() - t0 > 3000) bad.push('JAVA: kapanış uzun sürdü');
  console.log(bad.map((x) => 'YANLIŞ ' + x).join('\n')); console.log(`==== sunucu: ${n - bad.length} geçti, ${bad.length} bulgu ====`); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.log(bad.join('\n')); console.error('TEST ÇÖKTÜ', e); process.exit(2); });
