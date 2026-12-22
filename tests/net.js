// Çok oyunculu testi: gerçek sunucu (server/sunucu.mjs) + iki gerçek tarayıcı sayfası (dünya sahibi ve katılan).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const bad = [], ok = []; { const pu = bad.push.bind(bad); bad.push = (x) => (bad.includes(x) ? 0 : pu(x)); } let brw = null; const T0 = Date.now();
(async () => {
  const { startServer } = await import('../server/sunucu.mjs');
  const html = path.resolve(__dirname, 'out/test.html'), java = process.env.SUNUCU === 'java', J = java ? require('./relay/java.js').control(html) : null;
  // SUNUCU=java: telefondaki sunucu kodu (Relay.java) denenir; dünya sahibi uygulama köprüsünü taklit eder
  const srv = await startServer({ port: 0, lan: false, html: fs.readFileSync(html) });
  let URL0 = `http://localhost:${srv.port}/`;
  const b = brw = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const open = async (tag, name) => {
    const c = await b.newContext({ viewport: { width: 860, height: 400 }, hasTouch: true }), p = await c.newPage(); p.tag = tag; if (java && tag === 'SAHİP') await p.addInitScript(J.bridge);
    p.on('pageerror', (e) => bad.push(`${tag} PAGEERR ${e.message} @ ${(e.stack || '').split('\n').slice(1, 4).join('|')}`));
    p.on('console', (m) => { if (m.type() === 'error' && !/net::ERR|status of 503|WebSocket/.test(m.text())) bad.push(`${tag} CONSOLE ${m.text().slice(0, 400)}`); });
    await p.goto(URL0); await p.waitForTimeout(300);
    await p.evaluate((n) => { localStorage.setItem('yaban_name', n); localStorage.setItem('yaban_settings_v1', JSON.stringify({ quality: 'low', grass: 0, shadows: false, viewDist: 90, renderScale: 0.4, tex: 'low' })); }, name);
    await p.reload(); await p.waitForTimeout(300); return p;
  };
  // Çizimi kapat, dünyayı 20 Hz ilerlet
  const drive = (p) => p.evaluate(() => { app.loop = () => {}; app.bgTick = () => {}; clearInterval(window._dt); window._dt = setInterval(() => { if (app.game) { app.last = performance.now(); const g = app.game; if (!window._free) { g.food = Math.max(g.food, 60); g.water = Math.max(g.water, 60); g.temp = 20; } g.update(0.05); } }, 50); });
  const E = (p, f, a) => p.evaluate(f, a);
  const until = async (p, f, a, ms = 6000) => { const t = Date.now(); let v; do { v = await p.evaluate(f, a); if (v) return v; await wait(60); } while (Date.now() - t < ms); return v; };
  const check = (n, v, x) => { if (v) ok.push(`${((Date.now() - T0) / 1000).toFixed(0)}s ${n}`); else bad.push(`YANLIŞ ${n}${x !== undefined ? ' → ' + JSON.stringify(x).slice(0, 300) : ''}`); };
  const only = process.argv[2];

  // ---------- Kurulum ----------
  const H = await open('SAHİP', 'Sahip'); let C = java ? null : await open('KONUK', 'Konuk');
  await H.click('text=Yeni Dünya'); await H.fill('#nw-seed', '4242'); await H.click('[data-v=small]'); await H.click('#nw-go');
  await H.waitForFunction(() => window.app && app.game, null, { timeout: 120000 }); await H.waitForTimeout(500); await drive(H);
  // tehlikesiz, sakin dünya
  await E(H, () => { const g = app.game; g.raids.next = g.attackHeli.next = g.tank.next = g.hack.next = 1e9; g.sea.next = 1e9; if (g.tank.t) { g.scene.remove(g.tank.t.mesh); g.tank.t = null; } g.animals.spawn = () => {}; g.animals.spawnBandit = () => {}; for (const a of g.animals.list.slice()) g.animals.remove(a); });
  const base = await E(H, () => { const g = app.game, W = g.world; for (let i = 0; i < 40000; i++) { const x = (Math.random() - 0.5) * W.ext * 0.5, z = (Math.random() - 0.5) * W.ext * 0.2, ok = W.heightAt(x, z) > 2 && W.slopeAt(x, z) < 0.12 && !g.inMonument(x, z) && !g.safeAt(x, z, 60); if (!ok) continue; let n = 0; W.nearby(x, z, 9, () => { n++; }); if (!n) { g.pos.set(x, W.heightAt(x, z) + 0.1, z); return { x, z }; } } return null; });
  check('düz alan', base);
  await E(H, () => { app.pause(); }); await H.click('[data-p=lan]'); await H.click('#h-mode [data-v=ask]'); await H.click('#h-pvp [data-v="0"]'); if (java) { const jp = await J.free(); await H.fill('#h-port', String(jp)); URL0 = `http://localhost:${jp}/`; }
  await H.click('#h-go');
  await until(H, () => !!app.game.net); check('sunucu açıldı', await E(H, () => app.game.net && app.game.net.isHost));
  if (java) C = await open('KONUK', 'Konuk');
  const info = await (await fetch(URL0 + 'info')).json(); check('/info', info.yaban === 1 && info.host === 'Sahip' && info.n === 1, info);

  // ---------- Katılma: istek → kabul ----------
  await C.click('text=Çok Oyunculu'); await wait(700);
  check('sunucu sayfada listeleniyor', await C.$('[data-s=page]')); await C.click('[data-s=page]'); await wait(200);
  if (only === 'shot') await C.screenshot({ path: path.resolve(__dirname, 'out/mp-list.png') });
  await C.click('#mp-join'); await until(H, () => !!document.querySelector('.req'));
  check('istek kartı', await E(H, () => (document.querySelector('.req') || {}).textContent || ''), 'yok'); check('konuk bekliyor', /İstek gönderildi/.test(await C.textContent('#menu')));
  if (only === 'shot') { await H.screenshot({ path: path.resolve(__dirname, 'out/mp-req.png') }); await C.screenshot({ path: path.resolve(__dirname, 'out/mp-wait.png') }); }
  await H.click('.req [data-v=yes]');
  await C.waitForFunction(() => window.app && app.game && app.game.net, null, { timeout: 120000 }); await drive(C);
  check('istemci', await E(C, () => app.game.isClient && app.game.pid === 1));
  await until(H, () => app.game.net.plist().length === 2); check('sahip 2 oyuncu görüyor', await E(H, () => app.game.net.plist().length) === 2);
  await until(C, () => app.game.net.plist().length === 2); check('konuk 2 oyuncu görüyor', await E(C, () => app.game.net.plist().length) === 2);

  // ---------- Dünya birebir aynı mı ----------
  const dump = () => { const g = app.game, W = g.world, r = (v) => Math.round(v * 10) / 10; return { res: W.res.length, rh: W.res.reduce((a, q) => (a * 31 + Math.round(q.x * 10) * 7 + Math.round(q.z * 10) + (q.alive ? 1 : 0)) % 1e9, 7), mon: g.monuments.list.map((m) => [m.type, r(m.x), r(m.z)]), ents: g.ents.list.map((e) => [String(e.nk || e.id), e.type, r(e.x), r(e.y), r(e.z)]).sort((a, c) => (a[0] < c[0] ? -1 : 1)), rail: g.rail.path ? g.rail.path.length : 0, day: Math.abs(g.time.day) }; };
  const dh = await E(H, dump), dc = await E(C, dump);
  check('kaynaklar aynı', dh.res === dc.res && dh.rh === dc.rh, [dh.res, dc.res, dh.rh, dc.rh]); check('yapı bölgeleri aynı', JSON.stringify(dh.mon) === JSON.stringify(dc.mon));
  const mh = new Map(dh.ents.map((e) => [e[0], e])), diff = dc.ents.filter((e) => { const q = mh.get(e[0]); return !q || q[1] !== e[1] || Math.abs(q[2] - e[2]) > 0.3 || Math.abs(q[3] - e[3]) > 0.3 || Math.abs(q[4] - e[4]) > 0.3; });
  check('eşyalar aynı', dh.ents.length === dc.ents.length && !diff.length, [dh.ents.length, dc.ents.length, diff.slice(0, 4)]); check('ray aynı', dh.rail === dc.rail); check('saat aynı', Math.abs(dh.day - dc.day) < 0.01);

  // ---------- Hareket ve görünüm ----------
  const put = (p, dx, dz, yaw = 0) => E(p, ([x, z, y]) => { const g = app.game; g.pos.set(x, g.world.heightAt(x, z) + 0.05, z); g.vel.set(0, 0, 0); g.yaw = y; g.pitch = 0; g.hp = 100; g.bleed = 0; }, [base.x + dx, base.z + dz, yaw]);
  await put(H, 0, 0); await put(C, 3, 0); await wait(900);
  const far = await E(H, () => { const q = app.game.net.others()[0]; return Math.hypot(q.pos.x - app.game.pos.x, q.pos.z - app.game.pos.z); }); check('konum eşit', Math.abs(far - 3) < 0.4, far);
  await E(C, () => { const g = app.game; g.inv.s.fill(null); g.inv.s[0] = { id: 'rifle', n: 1, dur: 100, ammo: 10 }; g.wear.s[0] = { id: 'hqm_mask', n: 1 }; g.active = 0; g.onInvChanged(); }); await wait(700);
  check('eldeki silah görünüyor', await E(H, () => { const q = app.game.net.others()[0]; return q.info && q.info.h === 'rifle' && q.info.w[0]; }));

  // ---------- Yerleştirme, kapı, sandık ----------
  await E(C, () => { const g = app.game; g.inv.s.fill(null); g.inv.s[0] = { id: 'box', n: 2 }; g.active = 0; g.onInvChanged(); g.placement = { kind: 'ent', type: 'box', x: g.pos.x, y: g.pos.y, z: g.pos.z - 2, rot: 0, ok: true }; g.placeAction(); });
  await until(H, () => app.game.ents.list.some((e) => e.type === 'box')); check('konuk sandık koydu', await E(H, () => { const e = app.game.ents.list.find((q) => q.type === 'box'); return e && e.own === 1 && e.id < 1e6; }));
  await until(C, () => app.game.ents.list.find((e) => e.type === 'box').id < 1e6); check('numara gerçek oldu', await E(C, () => app.game.ents.list.filter((e) => e.type === 'box').length === 1 && app.game.ents.list.find((e) => e.type === 'box').id < 1e6));
  // sandığa eşya koy, öbür taraf alsın
  await E(C, () => { const g = app.game, e = g.ents.list.find((q) => q.type === 'box'); g.pos.set(e.x + 1, e.y, e.z); g.inv.s[3] = { id: 'wood', n: 500 }; g.hud.open('cont', e); const x = g.inv.s[3]; g.inv.s[3] = null; e.inv.s[2] = x; g.onInvChanged(); });
  await until(H, () => app.game.ents.list.find((q) => q.type === 'box').inv.count('wood') === 500); check('sandık içeriği geçti', await E(H, () => app.game.ents.list.find((q) => q.type === 'box').inv.count('wood')) === 500);
  await E(H, () => { const g = app.game, e = g.ents.list.find((q) => q.type === 'box'); g.pos.set(e.x - 1, e.y, e.z); g.inv.s.fill(null); e.inv.remove('wood', 200); g.inv.add('wood', 200); });
  await until(C, () => app.game.ents.list.find((q) => q.type === 'box').inv.count('wood') === 300); check('alınan eşya konukta da düştü', await E(C, () => app.game.ents.list.find((q) => q.type === 'box').inv.count('wood')) === 300);
  // aynı anda çekme: toplam korunmalı
  await Promise.all([E(H, () => { const g = app.game, e = g.ents.list.find((q) => q.type === 'box'); e.inv.remove('wood', 300); g.inv.add('wood', 300); }), E(C, () => { const g = app.game, e = g.ents.list.find((q) => q.type === 'box'); const n = e.inv.count('wood'); e.inv.remove('wood', n); g.inv.add('wood', n); g.onInvChanged(); })]); await wait(1200);
  const tot = (await E(H, () => { const g = app.game; return g.inv.count('wood') + g.ents.list.reduce((a, e) => a + (e.inv ? e.inv.count('wood') : 0), 0); })) + (await E(C, () => app.game.inv.count('wood')));
  check('eşzamanlı çekmede çoğalma yok', tot === 500, tot); await E(C, () => app.game.hud.close());

  // yapı
  await E(C, () => { const g = app.game, x = Math.round(g.pos.x), z = Math.round(g.pos.z) + 6, y = g.world.heightAt(x, z) + 0.4; g.building.add({ t: 'foundation', x, y, z, yb: y - 1, o: 0, g: 'twig', own: g.pid }); g.building.add({ t: 'doorway', x, y, z: z - 1.5, o: 0, g: 'twig', own: g.pid }); g.building.add({ t: 'door', x, y, z: z - 1.5, o: 0, g: 'wood', own: g.pid }); });
  await until(H, () => app.game.building.pieces.length === 3); check('yapı geçti', await E(H, () => app.game.building.pieces.map((p) => p.t + p.g).join()), 0); check('yapı sayısı', await E(H, () => app.game.building.pieces.length) === 3);
  await until(C, () => app.game.building.pieces.every((p) => p.id < 1e6)); await E(C, () => { const g = app.game, p = g.building.pieces.find((q) => q.t === 'foundation'); g.creative = true; g.upgradePiece(p, 'stone'); g.creative = false; });
  await until(H, () => app.game.building.pieces.find((p) => p.t === 'foundation').g === 'stone'); check('yükseltme geçti', await E(H, () => app.game.building.pieces.find((p) => p.t === 'foundation').g) === 'stone');
  // kilit: konuk kilitler, sahip şifresiz açamaz
  await E(C, () => { const g = app.game, d = g.building.pieces.find((q) => q.t === 'door'); d.lock = '1234'; d.la = [g.pid]; g.building.makeMesh(d); });
  await until(H, () => app.game.building.pieces.find((p) => p.t === 'door').lock === '1234'); check('kilit geçti', await E(H, () => { const g = app.game, d = g.building.pieces.find((p) => p.t === 'door'); return d.lock === '1234' && !g.net.knows(d, 0) && g.net.knows(d, 1); }));
  await E(C, () => { const g = app.game, d = g.building.pieces.find((q) => q.t === 'door'); g.building.toggleDoor(d); }); await until(H, () => app.game.building.pieces.find((p) => p.t === 'door').open); check('kapı açıldı', await E(H, () => app.game.building.pieces.find((p) => p.t === 'door').open));
  // konuk, bilmediği kilidi açamaz; doğru şifreyle açar
  await E(H, () => { const g = app.game, d = g.building.pieces.find((p) => p.t === 'door'); g.building.toggleDoor(d); d.lock = '7777'; d.la = [0]; }); await until(C, () => { const g = app.game, d = g.building.pieces.find((q) => q.t === 'door'); return !d.open && !g.net.knows(d, 1); });
  await E(C, () => { const g = app.game, d = g.building.pieces.find((q) => q.t === 'door'); g.building.toggleDoor(d); }); await wait(900); check('yetkisiz açma geri alındı', await E(C, () => !app.game.building.pieces.find((q) => q.t === 'door').open) && await E(H, () => !app.game.building.pieces.find((q) => q.t === 'door').open));
  await E(C, () => { const g = app.game, d = g.building.pieces.find((q) => q.t === 'door'); g.pos.set(d.x, d.y, d.z - 1.5); }); await wait(300);
  await E(C, () => { const g = app.game, d = g.building.pieces.find((q) => q.t === 'door'); g.net.tryCode(d, '0000', () => { window._go = 'yanlış'; }); }); await wait(500);
  await E(C, () => { const g = app.game, d = g.building.pieces.find((q) => q.t === 'door'); g.net.tryCode(d, '7777', () => { g.building.toggleDoor(d); }); }); await until(H, () => app.game.building.pieces.find((q) => q.t === 'door').open); check('doğru şifre açtı', await E(H, () => app.game.building.pieces.find((q) => q.t === 'door').open)); check('yanlış şifre açmadı', !(await E(C, () => window._go)));
  // başkasının alanı: sahip dolap koyar → konuk inşa edemez
  await E(H, () => { const g = app.game; g.ents.add({ type: 'cupboard', x: g.pos.x, y: g.pos.y, z: g.pos.z + 2, rot: 0, own: 0, auth: [0] }); }); await until(C, () => app.game.ents.list.some((e) => e.type === 'cupboard')); check('dolap alanı', await E(C, () => !app.game.net.mayBuild(app.game.pos.x, app.game.pos.z)));
  const n0 = await E(H, () => app.game.building.pieces.length); await E(C, () => { const g = app.game, x = Math.round(g.pos.x) + 9, z = Math.round(g.pos.z), y = g.world.heightAt(x, z) + 0.4; g.building.add({ t: 'foundation', x, y, z, yb: y - 1, o: 0, g: 'twig', own: g.pid }); }); await wait(900);
  check('yetkisiz inşa reddedildi', await E(H, () => app.game.building.pieces.length) === n0 && await E(C, () => app.game.building.pieces.length) === n0);
  await E(C, () => { const g = app.game, e = g.ents.list.find((q) => q.type === 'cupboard'); g.pos.set(e.x + 1, e.y, e.z); }); await wait(300); await E(C, () => { const g = app.game; g.net.use({ type: 'open', e: g.ents.list.find((q) => q.type === 'cupboard') }); }); await until(H, () => app.game.ents.list.find((e) => e.type === 'cupboard').auth.includes(1)); check('dolapta yetki', await E(C, () => app.game.net.mayBuild(app.game.pos.x, app.game.pos.z)));

  // ---------- Yere atma / alma, kaynaklar ----------
  await E(C, () => { const g = app.game; g.inv.s.fill(null); g.inv.s[1] = { id: 'scrap', n: 77 }; g.dropItem(g.inv, 1); }); await until(H, () => app.game.ents.list.some((e) => e.type === 'drop')); check('yere atılan görünüyor', await E(H, () => app.game.ents.list.find((e) => e.type === 'drop').inv.count('scrap')) === 77);
  await E(H, () => { const g = app.game, e = g.ents.list.find((q) => q.type === 'drop'); e.inv.s[0].n = 60; }); await wait(700); await E(C, () => { const g = app.game, e = g.ents.list.find((q) => q.type === 'drop'); g.pos.set(e.x, e.y, e.z); }); await wait(200); await E(C, () => { const g = app.game; g.net.use({ type: 'pick', e: g.ents.list.find((q) => q.type === 'drop') }); }); await until(C, () => app.game.inv.count('scrap') > 0); check('yerden alma', await E(C, () => app.game.inv.count('scrap')) === 60, await E(C, () => app.game.inv.count('scrap'))); check('yerden silindi', !(await E(H, () => app.game.ents.list.some((e) => e.type === 'drop'))));
  const tree = await E(C, () => { const g = app.game, r = g.world.res.find((q) => q.kind === 'tree' && q.alive && g.world.heightAt(q.x, q.z) > 1); g.pos.set(r.x + 1.2, g.world.heightAt(r.x + 1.2, r.z), r.z); return r.id; }); await wait(400);
  await E(C, (id) => { const g = app.game, r = g.world.res[id]; r.amt -= 30; g.world.dirty.add(r); }, tree); await until(H, (id) => app.game.world.res[id].amt < app.game.world.res[id].max, tree); check('ağaç eksildi', await E(H, (id) => app.game.world.res[id].max - app.game.world.res[id].amt, tree) === 30);
  await E(C, (id) => { const g = app.game; g.world.deplete(g.world.res[id], g.time.total, 1); }, tree); await until(H, (id) => !app.game.world.res[id].alive, tree); check('ağaç devrildi', !(await E(H, (id) => app.game.world.res[id].alive, tree)));
  await E(H, (id) => { const g = app.game; g.world.revive(g.world.res[id]); }, tree); await until(C, (id) => app.game.world.res[id].alive, tree); check('ağaç yeniden büyüdü', await E(C, (id) => app.game.world.res[id].alive, tree));
  const crate = await E(C, () => { const g = app.game, r = g.world.res.find((q) => q.kind === 'crate' && q.alive); if (!r) return null; g.pos.set(r.x + 1, r.y, r.z); return r.id; }); await wait(400);
  if (crate != null) { await E(C, (id) => { const g = app.game; g.net.use({ type: 'crate', r: g.world.res[id] }); }, crate); await until(C, (id) => !!app.game.world.res[id].cont, crate); check('sandık açıldı, içerik aynı', JSON.stringify(await E(C, (id) => app.game.world.res[id].cont.inv.s, crate)) === JSON.stringify(await E(H, (id) => app.game.world.res[id].cont.inv.s, crate))); await E(C, (id) => { const g = app.game, r = g.world.res[id]; for (const it of r.cont.inv.s) if (it) g.inv.addItem(it); r.cont.inv.s.fill(null); g.hud.close(); }, crate); await until(H, (id) => !app.game.world.res[id].alive, crate); check('boşalan sandık kayboldu', !(await E(H, (id) => app.game.world.res[id].alive, crate))); }

  // ---------- Hayvanlar ----------
  await put(H, 0, 0); await put(C, 2, 0); await wait(300); await E(H, () => { const g = app.game, x = g.pos.x + 5, z = g.pos.z + 5; g.animals.spawnRaider(x, z, { x, z, R: 5, raid: true, spots: [] }); const a = g.animals.list[0]; a.D = Object.assign({}, a.D, { dmg: 0, walk: 0, run: 0 }); });
  await until(C, () => app.game.animals.list.length === 1); check('haydut görünüyor', await E(C, () => app.game.animals.list.length) === 1); const hp0 = await E(H, () => app.game.animals.list[0].hp); await E(C, () => { const g = app.game; g.animals.damage(g.animals.list[0], 10, g, { dist: 5 }); }); await until(H, (h) => app.game.animals.list[0].hp < h, hp0); check('haydut hasar aldı', await E(H, () => app.game.animals.list[0].hp) === hp0 - 10);
  const k0 = await E(C, () => app.game.prog.stats.kill_bandit || app.game.prog.stats.kills || 0); await E(C, () => { const g = app.game; g.animals.damage(g.animals.list[0], 500, g, { dist: 5 }); }); await until(C, () => app.game.ents.list.some((e) => e.type === 'bag')); check('çanta düştü', await E(C, () => app.game.ents.list.some((e) => e.type === 'bag'))); await wait(500); check('öldürme sayıldı', JSON.stringify(await E(C, () => app.game.prog.stats)) !== '{}' && (await E(C, () => app.game.prog.stats.kill_bandit || app.game.prog.stats.kills || 0)) >= k0);

  // ---------- Sohbet, atış, savaş ----------
  await E(C, () => app.game.net.chat('selam <b>x</b>')); await until(H, () => /selam/.test(document.querySelector('#chatlog').textContent)); check('sohbet', await E(H, () => /Konuk:/.test(document.querySelector('#chatlog').textContent) && !document.querySelector('#chatlog b b')));
  await put(H, 0, 0); await put(C, 0, 6, 0); await wait(700); const shoot = () => E(C, () => { const g = app.game, q = g.net.others()[0]; g.inv.s[0] = { id: 'rifle', n: 1, dur: 100, ammo: 10 }; g.active = 0; g.onInvChanged(); const dx = q.pos.x - g.pos.x, dz = q.pos.z - g.pos.z, dy = q.pos.y + 1.1 - (g.pos.y + g.eyeH); g.yaw = Math.atan2(-dx, -dz); g.pitch = Math.atan2(dy, Math.hypot(dx, dz)); g.update(0.01); const G = Object.assign({}, window.__Y.ITEMS.rifle.gun, { spread: 0 }); g.fireGun(g.inv.s[0], G); });
  await shoot(); await wait(900); check('dostlukta zarar yok', await E(H, () => app.game.hp) >= 99.9, await E(H, () => app.game.hp));
  await E(H, () => { const n = app.game.net; n.menuAct('v'); }); await until(C, () => app.game.net.pvp); check('savaş ayarı geçti', await E(C, () => app.game.net.pvp));
  await E(H, () => { app.game.spawnT = 0; }); for (let i = 0; i < 3 && (await E(H, () => app.game.hp)) >= 99.9; i++) { await shoot(); await wait(900); } check('savaşta hasar', await E(H, () => app.game.hp) < 99, await E(H, () => app.game.hp));
  await E(H, () => { const g = app.game; g.net.hitPlayer(g.net.others()[0], 30, 'melee', { head: false }); }); await until(C, () => app.game.hp < 99); check('sahip konuğa vurdu', await E(C, () => app.game.hp) < 99);
  // ölüm: çanta ve duyuru
  await E(C, () => { const g = app.game; g.inv.s[4] = { id: 'cloth', n: 33 }; g.damage(500, true, true, 'bullet', { by: g.net.byId(0) }); g.damage(500, true, true, 'bullet', { by: g.net.byId(0) }); }); await until(H, () => app.game.ents.list.some((e) => e.type === 'bag' && e.corpse === 'Konuk')); check('ölüm çantası', await E(H, () => { const e = app.game.ents.list.find((q) => q.corpse === 'Konuk'); return e && e.inv.count('cloth') === 33; })); check('ölüm duyurusu', /Konuk.*Sahip.*öldürüldü/.test(await E(H, () => document.querySelector('#chatlog').textContent)));
  check('ölü görünüyor', await until(H, () => app.game.net.others()[0].dead)); await E(C, () => { app.game.respawn(null); document.getElementById('death').classList.remove('show'); }); await wait(400); check('yeniden doğdu', !(await E(H, () => app.game.net.others()[0].dead)));

  // ---------- Araç ----------
  await put(H, 0, 0); await put(C, 3, 0); await wait(400); await E(H, () => { const g = app.game; const e = g.ents.add({ type: 'car', x: g.pos.x + 5, y: g.pos.y, z: g.pos.z, rot: 0 }); e.inv.add('lowgrade', 50); }); await until(C, () => app.game.ents.list.some((e) => e.type === 'car')); await E(C, () => { const g = app.game, e = g.ents.list.find((q) => q.type === 'car'); g.boat = e; g.boatV = 0; }); await until(H, () => app.game.ents.list.find((e) => e.type === 'car').drv === 1); check('sürücü', await E(H, () => app.game.ents.list.find((e) => e.type === 'car').drv) === 1);
  await E(C, () => { const g = app.game; window._mv = g.controls.moveVector; g.controls.moveVector = () => ({ x: 0, y: -1, sprint: false }); }); await wait(1800); await E(C, () => { const g = app.game; g.controls.moveVector = window._mv; g.leaveBoat(); }); await wait(1500);
  const cp = await E(C, () => { const e = app.game.ents.list.find((q) => q.type === 'car'); return [e.x, e.z, e.drv]; }), hp = await E(H, () => { const e = app.game.ents.list.find((q) => q.type === 'car'); return [e.x, e.z, e.drv]; }); check('araç konumu eşit', Math.hypot(cp[0] - hp[0], cp[1] - hp[1]) < 1.2 && Math.hypot(hp[0] - base.x - 5, hp[1] - base.z) > 1, [cp, hp, base]); check('sürücü indi', hp[2] == null);
  // yolcu
  await E(H, () => { const g = app.game; g.boat = g.ents.list.find((q) => q.type === 'car'); }); await until(C, () => app.game.ents.list.find((q) => q.type === 'car').drv === 0); check('yolcu daveti', await E(C, () => { const g = app.game, c = g.net.rideCtx(g.ents.list.find((q) => q.type === 'car')); if (c) g.net.use(c); return !!c && g.seat === 1; })); await wait(500); check('yolcu görünüyor', await E(H, () => { const q = app.game.net.others()[0]; return q.boat && q.boat.type === 'car' && q.seat === 1; })); await E(C, () => app.game.leaveBoat()); await E(H, () => app.game.leaveBoat());

  // ---------- Hava, saat, veri miktarı ----------
  await E(H, () => { app.game.weather.set('fog'); }); await until(C, () => app.game.weather.state === 'fog'); check('hava', await E(C, () => app.game.weather.state) === 'fog');
  await E(H, () => { const n = app.game.net; window._b = 0; window._c = 0; const s = n.link.send; n.link.send = (t) => { window._b += t.length; window._c++; s(t); }; }); await wait(5000); const by = await E(H, () => window._b / 5), cn = await E(H, () => window._c / 5); ok.push(`trafik ${(by / 1024).toFixed(1)} KB/sn · ${cn.toFixed(0)} ileti/sn`); check('boşta trafik düşük', by < 12000, by);

  // ---------- Ayrılıp dönme ----------
  await E(C, () => { const g = app.game; g.inv.s.fill(null); g.inv.s[7] = { id: 'hqm', n: 21 }; window._p = [g.pos.x, g.pos.z]; app.exitToMenu(); }); await until(H, () => app.game.net.plist().length === 1); check('ayrıldı', /Konuk ayrıldı/.test(await E(H, () => document.querySelector('#chatlog').textContent)));
  const joinAgain = async (sel) => { await C.click('text=Çok Oyunculu'); await wait(500); await C.click('[data-s=page]'); await C.click('#mp-join'); if (sel) { await until(H, () => !!document.querySelector('.req')); await H.click(`.req [data-v=${sel}]`); } };
  await joinAgain('always'); await C.waitForFunction(() => window.app && app.game && app.game.net, null, { timeout: 60000 }); await drive(C); await wait(500);
  check('envanter korundu', await E(C, () => app.game.inv.count('hqm')) === 21); check('aynı kimlik', await E(C, () => app.game.pid) === 1);
  const persist = await E(H, () => { const g = app.game; g.save(); const d = JSON.parse(localStorage.getItem('yaban_world_v1_' + g.meta.id)); return { n: Object.keys(d.mp.players).length, la: d.pieces.some((p) => p.la && p.la.includes(1)), auth: d.ents.some((e) => e.auth && e.auth.includes(1)) }; }); check('kayda işlendi', persist.n === 1 && persist.la && persist.auth, persist);
  // çıkarma + her zaman kabul + şifre
  await E(H, () => { const n = app.game.net; n.menuAct('k1'); }); await until(C, () => !app.game && /çıkar/.test(document.querySelector('#menu').textContent)); check('çıkarılma mesajı', await E(C, () => /Sunucudan çıkarıldın/.test(document.querySelector('#menu').textContent)));
  if (only === 'shot') await C.screenshot({ path: path.resolve(__dirname, 'out/mp-lost.png') });
  await E(H, () => { const n = app.game.net; n.mode = n.opts.mode = 'pass'; n.opts.pass = 'gizli'; n.info(); }); await C.click('[data-go=again]'); await until(C, () => !!document.querySelector('#wp')); check('şifre soruldu', await C.$('#wp')); await C.fill('#wp', 'yanlis'); await C.click('[data-go=passgo]'); await until(C, () => /Şifre yanlış/.test(document.querySelector('#menu').textContent)); check('yanlış şifre', /Şifre yanlış/.test(await C.textContent('#menu')));
  await C.click('[data-go=again]'); await until(C, () => !!document.querySelector('#wp')); await C.fill('#wp', 'gizli'); await C.click('[data-go=passgo]'); await C.waitForFunction(() => window.app && app.game && app.game.net, null, { timeout: 60000 }); check('doğru şifre', true); await drive(C); await wait(400);
  if (only === 'shot') { await E(H, () => { app.game.net.playersMenu(); }); await H.screenshot({ path: path.resolve(__dirname, 'out/mp-players.png') }); }
  // sunucu kapanınca
  await E(H, () => app.closeLan()); await until(C, () => !app.game); check('kapanınca menü', await E(C, () => /Sunucu kapatıldı|Bağlantı/.test(document.querySelector('#menu').textContent))); check('sahip oynamaya devam ediyor', await E(H, () => app.game && !app.game.net)); await wait(400);
  console.log(ok.map((x) => 'ok ' + x).join('\n')); console.log(bad.join('\n')); console.log(`==== çok oyunculu: ${ok.length} geçti, ${bad.length} bulgu ====`);
  await b.close(); srv.close(); if (J) J.close(); process.exit(bad.length ? 1 : 0);
})().catch(async (e) => { console.log(ok.map((x) => 'ok ' + x).join('\n')); console.log(bad.join('\n')); console.error('TEST ÇÖKTÜ', e.message.slice(0, 500)); if (brw) await brw.close(); process.exit(2); });
