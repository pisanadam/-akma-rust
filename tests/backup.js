// Yedek, başarım/istatistik ekranları ve ağ yardımcılarının (sha256, adres) testi. `shot` verilirse ekran görüntüsü alır.
const { chromium } = require('playwright'), crypto = require('crypto'), fs = require('fs'), path = require('path');
const OUT = path.resolve(__dirname, 'out'), shot = process.argv[2] === 'shot', bad = []; let n = 0, b = null;
const ok = (t, v, x) => { n++; if (!v) bad.push(`YANLIŞ ${t}${x === undefined ? '' : ' → ' + JSON.stringify(x).slice(0, 300)}`); };
(async () => {
  // ---- saf işlevler ----
  const code = require('esbuild').buildSync({ entryPoints: [path.resolve(__dirname, '../src/netutil.js')], bundle: true, platform: 'node', format: 'cjs', write: false }).outputFiles[0].text;
  const M = { exports: {} }; new Function('module', 'exports', 'require', 'localStorage', code)(M, M.exports, require, { getItem: () => null, setItem() {} }); const U = M.exports;
  for (const s of ['', 'abc', 'şğüİ🌲', 'a'.repeat(55), 'a'.repeat(56), 'a'.repeat(64), 'b'.repeat(1000)]) ok('sha256 ' + s.length, U.sha256(s) === crypto.createHash('sha256').update(s).digest('hex'));
  const A = (s, p) => { const a = U.parseAddr(s, p); return a ? `${a.ip}:${a.port}` : null; };
  for (const [s, p, r] of [['1.2.3.4', 0, '1.2.3.4:7777'], [' 1.2.3.4:99 ', 0, '1.2.3.4:99'], ['http://Oyun.Ornek.com/x', 25565, 'oyun.ornek.com:25565'], ['1.2.3', 0, null], ['1.2.3.999', 0, null], ['a b', 0, null], ['', 0, null], ['x.com', 70000, null], ['<img>', 0, null]]) ok('adres ' + s, A(s, p) === r, A(s, p));
  const evil = U.safeParse('{"a":"<img src=x onerror=1>","__proto__":{"x":1},"<b>":1,"c":[1,"it\'s"]}'); ok('safeParse', evil.a === 'img src=x onerror=1' && !('x' in {}) && !evil['<b>'] && evil.c[1] === 'it’s', evil);

  // ---- ekranlar ----
  b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 800, height: 360 }, hasTouch: true, acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] }), p = await ctx.newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', (e) => bad.push('PAGEERR ' + e.message)); p.on('console', (m) => { if (m.type() === 'error') bad.push('CONSOLE ' + m.text().slice(0, 300)); }); p.on('dialog', (d) => { bad.push('ALERT ' + d.message()); d.dismiss(); });
  const S = (name) => (shot ? p.screenshot({ path: path.join(OUT, name + '.png') }) : null), E = (f, a) => p.evaluate(f, a), ls = () => E(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) o[localStorage.key(i)] = localStorage.getItem(localStorage.key(i)); return o; });
  await p.goto('file://' + path.join(OUT, 'test.html'));
  await E(() => localStorage.setItem('yaban_settings_v1', JSON.stringify({ quality: 'low', grass: 0, shadows: false, viewDist: 90, renderScale: 0.4, tex: 'low' }))); await p.reload(); await p.waitForTimeout(200);
  await p.click('text=Yeni Dünya'); await p.fill('#nw-name', 'Çakıl Adası'); await p.fill('#nw-seed', '4242'); await p.click('[data-v=small]'); await p.click('#nw-go');
  await p.waitForFunction(() => window.app && app.game, null, { timeout: 90000 }); await p.waitForTimeout(300);
  await E(() => { const g = app.game; g.prog.add('wood', 6000); g.prog.add('hunt', 7); g.prog.add('shot', 10); g.prog.add('hit', 4); g.give('rifle', 1); g.give('wood', 777); app.pause(); });
  await p.waitForTimeout(100); await S('pause'); await p.click('[data-p=records]'); await p.waitForTimeout(100);
  await p.click('[data-t=quest]'); ok('görev listesi', (await p.$$('.ach')).length === 20 && (await p.$$('.ach.cur')).length === 1); await S('rec-quest');
  await p.click('[data-t=stat]'); const st = await p.textContent('#menu'); ok('istatistik', /Bu Dünya/.test(st) && /6\.777/.test(st) && /%40/.test(st), st.slice(0, 300)); await S('rec-stat');
  await p.click('[data-go=back]'); ok('duraklatmaya döner', await p.isVisible('[data-p=resume]')); await p.click('[data-p=quit]'); await p.waitForTimeout(300);
  await E(() => { const k = 'yaban_profile_v1', q = JSON.parse(localStorage.getItem(k) || '{}'); q.ach = { wood1k: 1.7e12 }; q.stats = Object.assign({ wood: 6000 }, q.stats); q.skins = ['orman']; localStorage.setItem(k, JSON.stringify(q)); localStorage.setItem('yaban_servers_v1', '[{"name":"Ev","ip":"1.2.3.4","port":7777}]'); }); await p.reload(); await p.waitForTimeout(200);
  await S('main'); const over = await E(() => { const m = document.querySelector('#menu'); return m.scrollHeight - m.clientHeight; }); ok('ana menü 360 px ekrana sığıyor', over <= 0, over);
  await p.click('[data-go=records]'); ok('başarım kazanıldı', (await p.$$('.ach.got')).length === 1); await S('rec-ach'); await p.click('[data-go=back]');

  // ---- dünya yedeği ----
  const before = await ls(), wid = JSON.parse(before.yaban_worlds_v1)[0].id, D = 'yaban_world_v1_';
  await p.click('[data-go=worlds]'); await S('worlds'); await p.click(`[data-bk="${wid}"]`); await E(() => app.menu.bkReady);
  const code1 = await p.inputValue('#bk-txt'); await S('bk-out');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#bk-file')]); ok('dosya adı', /^yaban-cakil-adasi-\d{4}-\d\d-\d\d\.json$/.test(dl.suggestedFilename()), dl.suggestedFilename());
  const file = path.join(OUT, 'yedek.json'); await dl.saveAs(file); ok('metin sıkıştırılmış', code1.startsWith('YABAN1:') && code1.length < fs.statSync(file).size, code1.length);  await p.click('#bk-copy'); await p.waitForTimeout(150); ok('panoya kopyalandı', await E(() => navigator.clipboard.readText()) === code1);
  const same = (x, y) => { const f = (o) => JSON.stringify(JSON.parse(o), (k, v) => (typeof v === 'string' ? v.replace(/'/g, '’') : v)); return f(x) === f(y); };
  await E((id) => { localStorage.removeItem('yaban_world_v1_' + id); localStorage.setItem('yaban_worlds_v1', '[]'); app.menu.show('backupIn'); }, wid);
  for (const [t, x] of [['boş', ''], ['saçma', 'merhaba'], ['yarım metin', code1.slice(0, 900)], ['başka json', '{"a":1}'], ['dünyasız', '{"yaban":1,"worlds":[5,null,{"meta":{}}]}']]) { await p.fill('#bi-txt', x); await p.click('#bi-go'); await p.waitForTimeout(120); ok('hata iletisi: ' + t, /⚠|seç|değil|bozuk|yok/.test(await p.textContent('#bi-out')) && !(await p.$('#bi-add')), await p.textContent('#bi-out')); }
  await p.setInputFiles('#bi-file', file); await p.waitForSelector('#bi-add'); await S('bk-in'); await p.click('#bi-add'); await p.waitForTimeout(150);
  let now = await ls(); ok('dünya birebir geri geldi', JSON.parse(now.yaban_worlds_v1).length === 1 && JSON.parse(now.yaban_worlds_v1)[0].id === wid && same(now[D + wid], before[D + wid]));
  // aynı dünya varken: kopya ve üzerine yaz
  await p.fill('#bi-txt', code1); await p.click('#bi-go'); await p.waitForSelector('#bi-over'); await p.click('#bi-add'); await p.waitForTimeout(150); now = await ls(); let L = JSON.parse(now.yaban_worlds_v1);
  const cp = L.find((w) => w.id !== wid); ok('kopya eklendi', L.length === 2 && cp && cp.name === 'Çakıl Adası (yedek)' && cp.mpid === wid && same(now[D + cp.id], before[D + wid]), L);
  await E((id) => localStorage.setItem('yaban_world_v1_' + id, '{}'), wid); await p.fill('#bi-txt', code1); await p.click('#bi-go'); await p.waitForSelector('#bi-over'); await p.click('#bi-over'); await p.waitForTimeout(50); ok('üzerine yazma onay ister', (await ls())[D + wid] === '{}'); await p.click('#bi-over'); await p.waitForTimeout(150); now = await ls(); ok('üzerine yazıldı', JSON.parse(now.yaban_worlds_v1).length === 2 && same(now[D + wid], before[D + wid]));
  // zararlı yedek
  const ev = JSON.parse(fs.readFileSync(file, 'utf8')); ev.worlds[0].meta.name = '<img src=x onerror=window.HACK=1>'; ev.worlds[0].meta.id = 'x"><b'; ev.worlds[0].data.player.inv[0] = { id: 'yok_boyle_esya', n: 5 };
  await p.fill('#bi-txt', JSON.stringify(ev)); await p.click('#bi-go'); await p.click('#bi-add'); await p.click('#bi-out [data-go=worlds]'); await p.waitForTimeout(200); ok('zararlı ad etkisiz', !(await E(() => window.HACK || document.querySelector('#menu img[src=x]')))); L = JSON.parse((await ls()).yaban_worlds_v1); ok('zararlı kimlik yenilendi', L.length === 3 && L.every((w) => /^w[a-z0-9]+$/.test(w.id)), L.map((w) => w.id));
  // yüklenen dünya açılıyor mu
  const evId = L.find((w) => w.name.startsWith('img')).id; await p.click(`[data-play="${evId}"]`); await p.waitForFunction(() => window.app && app.game, null, { timeout: 60000 }); await p.waitForTimeout(400); ok('yedekten açılan dünya oynanıyor', await E(() => app.game.inv.count('wood') === 777 && !app.game.inv.s[0])); await E(() => app.exitToMenu()); await p.waitForTimeout(200);

  // ---- tam yedek → temiz cihaz ----
  await E(() => app.menu.show('worlds')); await p.click('[data-go=backupAll]'); await E(() => app.menu.bkReady); const all = await p.inputValue('#bk-txt'), src = await ls(); await S('bk-all');
  await E(() => { localStorage.clear(); localStorage.setItem('yaban_profile_v1', '{"stats":{"wood":9000,"stone":5},"ach":{},"skins":["kan"]}'); }); await p.reload(); await p.waitForTimeout(200); await E(() => app.menu.show('backupIn')); await p.fill('#bi-txt', all); await p.click('#bi-go'); await p.click('#bi-add'); await p.waitForTimeout(250);
  now = await ls(); const pr = JSON.parse(now.yaban_profile_v1); ok('tam yedek: dünyalar', JSON.parse(now.yaban_worlds_v1).length === 3 && same(now[D + wid], src[D + wid])); ok('tam yedek: profil birleşti', pr.stats.wood === 9000 && pr.stats.stone === 5 && pr.stats.hunt === 7 && pr.ach.wood1k && pr.skins.includes('kan') && pr.skins.includes('orman'), pr); ok('tam yedek: sunucular ve kimlik', JSON.parse(now.yaban_servers_v1)[0].name === 'Ev' && now.yaban_pid === src.yaban_pid && now.yaban_name === src.yaban_name);
  // depolama dolu
  await E(() => { localStorage.setItem('dolgu', 'x'.repeat(100)); let k = 2e6; let s = 'x'; while (k > 1000) { try { localStorage.setItem('dolgu', localStorage.getItem('dolgu') + s.repeat(k)); } catch (e) { k = Math.floor(k / 2); } } app.menu.show('backupIn'); }); await p.fill('#bi-txt', code1); await p.click('#bi-go'); await p.waitForSelector('#bi-add'); await p.click('#bi-add'); await p.waitForTimeout(150); ok('dolu depolama bildirilir', /sığmadı/.test(await p.textContent('#bi-out')), await p.textContent('#bi-out')); ok('dolu depolama listeyi bozmaz', JSON.parse((await ls()).yaban_worlds_v1).length === 3);
  await b.close(); console.log(bad.join('\n')); console.log(`==== yedek: ${n} denetim, ${bad.length} bulgu ====`); process.exit(bad.length ? 1 : 0);
})().catch(async (e) => { console.log(bad.join('\n')); console.error('TEST ÇÖKTÜ', e.message.slice(0, 700)); if (b) await b.close(); process.exit(2); });
