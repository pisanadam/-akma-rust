// Android sunucu kodunu (Relay.java) gerçek bir Java süreci olarak çalıştırır; sayfaya AndroidApp köprüsünü taklit eden betik verir.
const { spawn, spawnSync } = require('child_process'), http = require('http'), net = require('net'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), OUT = path.join(ROOT, 'tests/out/relay'), SRC = path.join(ROOT, 'android/app/src/main/java/com/yaban/game');

function compile() {
  const r = spawnSync('javac', ['--release', '11', '-Xlint:all', '-Xlint:-options', '-d', OUT, `${SRC}/Relay.java`, `${SRC}/Lan.java`, path.join(__dirname, 'Main.java')], { encoding: 'utf8' });
  const msg = (r.stderr || '').split('\n').filter((l) => l && !l.startsWith('Picked up')).join('\n');
  if (r.status || msg) throw new Error('javac: ' + (msg || r.error));
}
// Süreci başlat → { p, port, line(önek) }
function run(port, key, html) {
  return new Promise((ok, no) => {
    const p = spawn('java', ['-cp', OUT, 'Main', String(port), key, html]), lines = [], waits = []; let buf = '';
    p.stderr.on('data', () => {});
    p.stdout.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); lines.push(l); for (const w of waits.splice(0)) w(); } });
    p.on('exit', () => { for (const w of waits.splice(0)) w(); no(new Error('java çıktı: ' + lines.join('|'))); });
    const line = async (pre) => { for (;;) { const l = lines.find((x) => x.startsWith(pre)); if (l) return l; if (p.exitCode !== null) return null; await new Promise((r) => waits.push(r)); } };
    Promise.race([line('PORT'), line('HATA')]).then((l) => (l && l.startsWith('PORT') ? ok({ p, port: Number(l.slice(5)), line, stop() { p.stdin.write('dur\n'); } }) : no(new Error(l || 'java başlamadı'))));
  });
}
const free = () => new Promise((ok) => { const s = net.createServer(); s.listen(0, () => { const { port } = s.address(); s.close(() => ok(port)); }); });

function control(html) {
  compile(); let cur = null;
  const s = http.createServer(async (q, r) => {
    const u = new URL(q.url, 'http://x'); let t = '';
    if (u.pathname === '/start') { try { if (cur) cur.p.kill(); cur = await run(u.searchParams.get('port'), u.searchParams.get('key'), html); } catch (e) { t = e.message; } } else if (cur) { cur.stop(); cur = null; }
    r.writeHead(200, { 'access-control-allow-origin': '*' }); r.end(t);
  });
  s.listen(0); const c = s.address().port;
  const bridge = `{ const g = (u) => { const x = new XMLHttpRequest(); x.open('GET', 'http://localhost:${c}' + u, false); x.send(); return x.responseText; };
    window.AndroidApp = { startServer: (p, k) => g('/start?port=' + p + '&key=' + k), stopServer: () => { g('/stop'); }, localIps: () => '192.168.1.5' }; }`;
  return { bridge, free, close() { if (cur) cur.p.kill(); s.close(); } };
}
module.exports = { compile, run, free, control };
