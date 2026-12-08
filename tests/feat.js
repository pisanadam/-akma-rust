// v0.16 yeni özellik testleri
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 860, height: 400 }, hasTouch: true });
  const errs = [];
  p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join('|')));
  p.on('console', (m) => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 200)); });
  await p.goto('file://' + require('path').resolve(__dirname, 'out/test.html')); await p.waitForTimeout(400);
  await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
  await p.click('text=Yeni Dünya'); await p.click('#nw-go');
  await p.waitForFunction(() => window.app && window.app.game, null, { timeout: 120000 });
  await p.waitForTimeout(1500);
  const res = await p.evaluate(() => {
    const g = app.game, W = g.world, Y = window.__Y, I = Y.ITEMS, out = [], log = [];
    const bad = (s) => out.push(s);
    const tick = (n, dt = 0.05, keep = true) => { for (let i = 0; i < n; i++) { if (keep) { g.food = Math.max(g.food, 60); g.water = Math.max(g.water, 60); } g.update(dt); } };
    const sec = (name, fn) => { try { fn(); log.push('ok ' + name); } catch (e) { bad(`HATA ${name}: ${e.message} ${(e.stack || '').split('\n').slice(1, 3).join('|')}`); } };
    const useCtx = (c) => { const oc = g.computeCtx; g.computeCtx = () => { g.ctx = c; }; try { g.doUse(); } finally { g.computeCtx = oc; } };
    const click = (sel) => { const el = document.querySelector(sel); if (!el) throw new Error('yok: ' + sel); el.click(); };
    for (const a of g.animals.list.slice()) g.animals.remove(a); g.animals.spawn = () => {}; g.raids.next = 1e9; g.attackHeli.next = 1e9;
    if (g.tank.t) { g.scene.remove(g.tank.t.mesh); g.tank.t = null; } g.tank.next = 1e9; g.hack.next = 1e9;
    let base = null;
    for (let i = 0; i < 8000 && !base; i++) { const x = (Math.random() - 0.5) * W.ext * 0.3, z = (Math.random() - 0.5) * W.ext * 0.15; if (W.heightAt(x, z) > 3 && W.slopeAt(x, z) < 0.15 && !g.inMonument(x, z) && !g.safeAt(x, z, 40)) base = { x, z }; }
    const stand = () => { g.pos.set(base.x, W.heightAt(base.x, base.z) + 0.05, base.z); g.vel.set(0, 0, 0); g.hp = 100; g.bleed = 0; g.wounded = null; if (g.dead) g.respawn(); };
    const H = (x, z) => W.heightAt(x, z);
    stand();

    sec('kanama', () => {
      g.inv.s.fill(null); g.wear.s.fill(null);
      for (let k = 0; k < 10 && !g.bleed; k++) g.damage(5, false, true, 'bite');
      if (!g.bleed) bad('KANAMA: ısırık kanatmadı');
      const h0 = g.hp; g.food = 100; g.water = 100; tick(60, 0.1, false);
      if (!(g.hp < h0)) bad('KANAMA: can azalmadı');
      g.inv.add('bandage', 1); g.consume(g.inv, g.inv.s.findIndex(Boolean));
      if (g.bleed) bad('KANAMA: bandaj durdurmadı');
    });
    sec('zırh türleri', () => {
      stand(); g.wear.s.fill(null);
      g.hp = 100; g.damage(20, false, true, 'bullet'); const plain = 100 - g.hp; g.bleed = 0;
      g.wear.s[Y.WEAR_SLOTS.indexOf(I.kevlar_vest.wear.slot)] = { id: 'kevlar_vest', n: 1 };
      g.hp = 100; g.damage(20, false, true, 'bullet'); const kev = 100 - g.hp; g.bleed = 0;
      g.hp = 100; g.damage(20, false, true, 'melee'); const kevm = 100 - g.hp; g.bleed = 0;
      if (!(kev < plain)) bad(`ZIRH: kevlar mermiyi azaltmadı ${plain} -> ${kev}`);
      if (!(kevm > kev)) bad(`ZIRH: kevlar yakın dövüşe mermiden fazla koruyor ${kev} vs ${kevm}`);
      g.wear.s.fill(null); g.hp = 100;
    });
    sec('yaralı düşme', () => {
      stand(); g.hp = 5; g.damage(30, false, false, 'bullet');
      if (!g.wounded) { bad('YARALI: düşmedi (dead=' + g.dead + ')'); return; }
      if (!document.querySelector('#wnd-t')) bad('YARALI: açılır pencere yok');
      tick(10, 0.1, false);
      g.inv.s.fill(null); g.inv.add('syringe', 1);
      if (g.wounded.cd > 0) g.wounded.cd = 0;
      click('#wnd-up');
      if (g.wounded || g.dead) bad(`YARALI: şırıngayla kalkamadı w=${!!g.wounded} dead=${g.dead}`);
      if (g.hud.popupOpen()) bad('YARALI: pencere kapanmadı');
      // pes et
      g.hp = 5; g.damage(30, false, false, 'bullet');
      if (!g.wounded) bad('YARALI: ikinci kez düşmedi');
      else { const d = document.querySelector('[data-p=die]'); d.click(); if (!g.dead) bad('YARALI: pes et öldürmedi'); }
      if (g.dead) g.respawn();
      // süre bitince ölüm
      stand(); g.hp = 5; g.damage(30, false, false, 'bullet');
      if (g.wounded) { g.inv.s.fill(null); for (let k = 0; k < 900 && !g.dead; k++) g.update(0.1); if (!g.dead) bad('YARALI: süre dolunca ölmedi'); }
      if (g.hud.popupOpen()) g.hud.hidePopup();
      if (g.dead) g.respawn();
      if (document.querySelector('#death.show, .death.show')) { const s = document.querySelector('[data-spawn]'); if (s) s.click(); }
    });
    sec('silah ekleri', () => {
      stand(); g.inv.s.fill(null);
      g.inv.add('ak', 1); g.inv.add(I.ak.gun.ammo, 100); g.inv.add('att_silencer', 1); g.inv.add('att_scope', 1); g.inv.add('att_laser', 1); g.inv.add('att_flash', 1);
      let gi = g.inv.s.findIndex((x) => x && x.id === 'ak'); if (gi >= 6) { g.inv.s[0] = g.inv.s[gi]; g.inv.s[gi] = null; gi = 0; }
      g.hud.open('inv'); g.hud.sel = { k: 'p', i: gi }; g.hud.renderPanel();
      const btn = document.querySelector('[data-a="att+att_silencer"]');
      if (!btn) { bad('EK: tak düğmesi yok'); return; }
      btn.click();
      const it = g.inv.s[gi];
      if (!it.att || !it.att.includes('silencer')) bad('EK: susturucu takılmadı');
      if (g.inv.count('att_silencer') !== 0) bad('EK: susturucu envanterden düşmedi');
      for (const k of ['att_scope', 'att_laser', 'att_flash']) { const bb = document.querySelector(`[data-a="att+${k}"]`); if (bb) bb.click(); }
      if (it.att.length !== 3) bad('EK: 3 ek takılmadı: ' + JSON.stringify(it.att));
      const rm = document.querySelector('[data-a="att-silencer"]'); if (rm) rm.click(); else bad('EK: çıkar düğmesi yok');
      if (it.att.includes('silencer') || g.inv.count('att_silencer') !== 1) bad('EK: çıkarma çalışmadı');
      g.hud.close();
      g.selectSlot(gi); g.yaw = 0; g.pitch = 0.1; tick(5);
      const dbg = [it.ammo, g.reloading, g.inv.count(I.ak.gun.ammo)]; if (it.ammo == null || it.ammo <= 0) { app.controls.taps.push('piece'); tick(1); log.push('reloading ' + g.reloading); dbg.push(g.reloading, g.reloadT); tick(80); dbg.push(it.ammo, g.reloading, g.reloadT, g.inv.count(I.ak.gun.ammo), g.held() && g.held().id); } log.push('silah dbg ' + JSON.stringify(dbg));
      let shots = 0; const of = g.fireGun.bind(g); g.fireGun = (...a) => { shots++; return of(...a); };
      app.controls.held.attack = true; tick(40); app.controls.held.attack = false; tick(3); g.fireGun = of;
      if (!shots) bad(`EK: ekli silah ateş etmedi gi=${gi} act=${g.active} ammo=${it.ammo} held=${g.held() && g.held().id} reload=${g.reloadT}`);
      if (!(g.camera.fov < 50)) log.push('(dürbün fov ' + g.camera.fov + ')');
      // kaydet/yükle eklerini korur mu
      const S = g.serialize(); const fnd = S.player.inv.find((x) => x && x.id === 'ak');
      if (!fnd || !fnd.att || fnd.att.length !== 2) bad('EK: kayıtta ekler yok ' + JSON.stringify(fnd));
      g.selectSlot(5);
    });
    sec('tabela', () => {
      stand();
      const e = g.ents.add({ type: 'sign', x: base.x + 2, y: H(base.x + 2, base.z), z: base.z, rot: 0 });
      useCtx({ type: 'sign', e, label: 'Yaz' });
      const inp = document.querySelector('#sign-in'); if (!inp) { bad('TABELA: giriş yok'); return; }
      inp.value = 'Merhaba YABAN'; click('[data-p=ok]');
      if (e.text !== 'Merhaba YABAN') bad('TABELA: yazı kaydedilmedi: ' + e.text);
      const S = g.serialize(); if (!S.ents.some((x) => x.type === 'sign' && x.text === 'Merhaba YABAN')) bad('TABELA: kayıtta yazı yok');
      g.ents.remove(e);
    });
    sec('tüccar', () => {
      stand(); g.inv.s.fill(null); g.inv.add('scrap', 2000);
      for (const kind of ['weapons', 'farm', 'tools']) {
        useCtx({ type: 'trade', e: { kind }, label: 'Takas' });
        const row = document.querySelector('.shoprow:not(.off)'); if (!row) { bad('TÜCCAR ' + kind + ': alınabilir satır yok'); continue; }
        const s0 = JSON.stringify(g.inv.s); row.click();
        if (JSON.stringify(g.inv.s) === s0) bad('TÜCCAR ' + kind + ': takas olmadı');
        click('[data-p=x]');
      }
    });
    sec('karışım masası + çay', () => {
      stand(); g.inv.s.fill(null);
      for (const k of ['berry', 'mushroom', 'corn', 'pumpkin']) g.inv.add(k, 60);
      useCtx({ type: 'mix', e: {}, label: 'Karıştır' });
      const rows = document.querySelectorAll('.shoprow'); if (rows.length !== Y.TEAS.length) bad('ÇAY: satır sayısı ' + rows.length);
      for (let i = 0; i < Y.TEAS.length; i++) { const r = document.querySelector(`[data-p=m${i}]`); if (r) r.click(); }
      click('[data-p=x]');
      for (const t of Y.TEAS) {
        if (g.inv.count(t.id) !== 1) { bad('ÇAY: üretilmedi ' + t.id); continue; }
        g.consume(g.inv, g.inv.s.findIndex((x) => x && x.id === t.id));
        const B = I[t.id].buff; if (!g.buffs[B.k]) bad('ÇAY: etki yok ' + t.id);
      }
    });
    sec('kompost', () => {
      stand();
      const e = g.ents.add({ type: 'composter', x: base.x + 3, y: H(base.x + 3, base.z), z: base.z, rot: 0 });
      e.inv.add('raw_meat', 3); e.inv.add('horse_dung', 2);
      tick(160, 0.25);
      if (!(e.inv.count('fertilizer') > 0)) bad('KOMPOST: gübre yok ' + JSON.stringify(e.inv.s.filter(Boolean)));
      g.ents.remove(e);
    });
    sec('taş ocağı + pompa', () => {
      stand();
      for (const [t, want] of [['quarry', ['stone', 'metal_ore', 'sulfur_ore']], ['pumpjack', ['crude_oil']]]) {
        const e = g.ents.add({ type: t, x: base.x + 5, y: H(base.x + 5, base.z), z: base.z, rot: 0 });
        g.toggleFire(e); if (e.on) bad(t + ': yakıtsız çalıştı');
        e.inv.add('lowgrade', 5); g.toggleFire(e); if (!e.on) bad(t + ': çalışmadı');
        tick(60, 0.25);
        if (!want.some((k) => e.inv.count(k) > 0)) bad(t + ': ürün yok ' + JSON.stringify(e.inv.s.filter(Boolean)));
        if (e.inv.count('lowgrade') >= 5) bad(t + ': yakıt harcamadı');
        g.ents.remove(e);
      }
    });
    sec('yüksek kapı', () => {
      stand();
      for (const t of ['gate_high_wood', 'gate_high_stone']) {
        const e = g.ents.add({ type: t, x: base.x + 6, y: H(base.x + 6, base.z), z: base.z, rot: 0 });
        let n = 0; g.ents.boxesNear(base.x + 6, base.z, () => n++);
        useCtx({ type: 'gate', e, label: 'Aç' });
        if (!e.open) bad(t + ': açılmadı');
        tick(20);
        let n2 = 0; g.ents.boxesNear(base.x + 6, base.z, () => n2++);
        if (!(n2 < n)) bad(`${t}: açıkken çarpışma kalktı mı? ${n} -> ${n2}`);
        g.ents.remove(e);
      }
    });
    sec('zula görünürlüğü', () => {
      stand();
      const e = g.ents.add({ type: 'stash', x: base.x + 30, y: H(base.x + 30, base.z), z: base.z, rot: 0 });
      tick(3); if (e.mesh.visible) bad('ZULA: uzaktan görünüyor');
      g.pos.set(base.x + 27, H(base.x + 27, base.z) + 0.05, base.z); tick(3); if (!e.mesh.visible) bad('ZULA: yakından görünmüyor');
      g.ents.remove(e); stand();
    });
    sec('tohum kalitesi', () => {
      stand(); g.inv.s.fill(null);
      const pl = g.ents.add({ type: 'planter', x: base.x - 3, y: H(base.x - 3, base.z), z: base.z, rot: 0 });
      g.inv.add('seed_corn', 2, { q: 2 }); g.selectSlot(g.inv.s.findIndex((x) => x && x.id === 'seed_corn'));
      const hd = g.held(); if (!hd || hd.q !== 2) bad('TOHUM: kalite eklenmedi ' + JSON.stringify(hd));
      useCtx({ type: 'plant', e: pl, label: 'Ek' });
      if (pl.crop !== 'seed_corn' || pl.q !== 2) bad('TOHUM: ekim kalite taşımadı');
      g.inv.add('fertilizer', 2); g.selectSlot(g.inv.s.findIndex((x) => x && x.id === 'fertilizer'));
      useCtx({ type: 'fert', e: pl, label: 'Gübrele' });
      tick(3); pl.grow = 1e6; tick(3);
      useCtx({ type: 'harvest', e: pl, label: 'Hasat' });
      const sd = g.inv.s.filter((x) => x && x.id === 'seed_corn');
      if (!sd.some((x) => x.q >= 3)) bad('TOHUM: gübreyle kalite artmadı ' + JSON.stringify(sd));
      const S = g.serialize(); if (!S.player.inv.some((x) => x && x.id === 'seed_corn' && x.q)) bad('TOHUM: kalite kaydedilmedi');
      g.ents.remove(pl);
    });
    sec('güvenli kasaba', () => {
      const m = g.monuments.list.find((x) => x.safe); if (!m) { bad('KASABA: yok'); return; }
      g.pos.set(m.x, H(m.x, m.z) + 0.3, m.z); g.vel.set(0, 0, 0); tick(5);
      if (!g.inSafe) bad('KASABA: inSafe değil');
      g.hp = 100; g.damage(50, false, true, 'bullet'); if (g.hp !== 100) bad('KASABA: hasar aldı');
      const tr = g.ents.list.filter((e) => e.type === 'trader'); if (tr.length < 3) bad('KASABA: tüccar sayısı ' + tr.length);
      stand(); tick(3);
    });
    sec('sığınak bulmacası', () => {
      const fb = g.ents.list.find((e) => e.type === 'fusebox'), rd = g.ents.list.find((e) => e.type === 'cardreader'), dr = g.ents.list.find((e) => e.type === 'mondoor');
      if (!fb || !rd || !dr) { bad(`BULMACA: eksik fb=${!!fb} rd=${!!rd} dr=${!!dr}`); return; }
      g.inv.s.fill(null); g.inv.add('fuse', 1); g.inv.add('keycard', 1);
      g.pos.set(fb.x + 1, fb.y + 0.05, fb.z); g.vel.set(0, 0, 0);
      useCtx({ type: 'fuse', e: fb, label: 'Sigorta' });
      if (!fb.on) bad('BULMACA: sigorta takılmadı');
      useCtx({ type: 'reader', e: rd, label: 'Kart' });
      if (!dr.open) bad('BULMACA: kapı açılmadı');
      tick(10);
      g.time.total += 700; tick(30);
      if (dr.open) bad('BULMACA: kapı kendiliğinden kapanmadı');
      stand(); tick(3);
    });
    sec('hack sandığı', () => {
      stand(); g.hack.spawn();
      if (!g.hack.heli) { bad('HACK: helikopter gelmedi'); return; }
      g.hack.heli.x = g.hack.heli.tg.x + 1; g.hack.heli.z = g.hack.heli.tg.z;
      tick(5);
      const e = g.hack.crate; if (!e) { bad('HACK: sandık bırakılmadı'); return; }
      tick(200, 0.1);
      if (e.falling) bad('HACK: sandık yere düşmedi');
      useCtx({ type: 'hack', e, label: 'Hackle' });
      if (!e.hackUntil) bad('HACK: başlamadı');
      if (g.hack.guards.length < 1) bad('HACK: bilim adamı gelmedi');
      for (const a of g.animals.list.slice()) g.animals.remove(a);
      g.time.total = e.hackUntil + 1; tick(3);
      if (e.locked || !e.inv.s.some(Boolean)) bad('HACK: açılmadı/ganimet yok');
      g.ents.remove(e); tick(2);
    });
    sec('tank', () => {
      stand(); g.tank.next = 0; const m = g.tank.home();
      if (!m) { bad('TANK: üs yok'); return; }
      g.tank.spawn(m);
      const t = g.tank.t; if (!t) { bad('TANK: doğmadı'); return; }
      g.pos.set(t.x + 40, H(t.x + 40, t.z) + 0.1, t.z); g.vel.set(0, 0, 0);
      tick(100, 0.05);
      const crates0 = g.ents.list.length;
      g.tank.damage(2000);
      tick(5);
      if (g.tank.t) bad('TANK: ölmedi');
      if (!(g.ents.list.length > crates0)) log.push('(tank sandık bırakmadı? airdrop res olabilir)');
      if (g.dead) g.respawn();
      g.tank.next = 1e9; stand();
    });
    sec('köpek balığı + dalış', () => {
      g.inv.s.fill(null); g.wear.s.fill(null);
      let wpt = null; for (let i = 0; i < 20000 && !wpt; i++) { const x = (Math.random() - 0.5) * W.ext * 0.9, z = (Math.random() - 0.5) * W.ext * 0.9; if (H(x, z) < -8 && !g.safeAt(x, z, 30)) wpt = { x, z }; }
      if (!wpt) { bad('DALIŞ: derin su yok'); return; }
      g.inv.add('dive_tank', 1);
      g.wear.s[Y.WEAR_SLOTS.indexOf(I.diving_fins.wear.slot)] = { id: 'diving_fins', n: 1 };
      g.pos.set(wpt.x, -3, wpt.z); g.vel.set(0, 0, 0); g.hp = 100;
      tick(3); g.crouch = true; tick(40, 0.1, true);
      if (!g.underwater) bad('DALIŞ: su altında değil y=' + g.pos.y.toFixed(1));
      const tk = g.inv.s.find((x) => x && x.id === 'dive_tank');
      if (!(tk.o2 < 300)) bad('DALIŞ: tüp harcanmadı');
      if (g.o2 < 99) bad('DALIŞ: tüp varken nefes azaldı ' + g.o2);
      Y.spawnShark && Y.spawnShark(g);
      const sh = g.animals.list.filter((a) => a.type === 'shark');
      if (!sh.length) log.push('(köpek balığı doğmadı — konum uygun olmayabilir)');
      tick(100, 0.1, true);
      g.wear.s.fill(null); g.crouch = false;
      for (const a of g.animals.list.slice()) g.animals.remove(a);
      stand(); tick(5);
    });
    sec('araçlar', () => {
      let wpt = null; for (let i = 0; i < 20000 && !wpt; i++) { const x = (Math.random() - 0.5) * W.ext * 0.9, z = (Math.random() - 0.5) * W.ext * 0.9; if (H(x, z) < -6 && !g.safeAt(x, z, 30)) wpt = { x, z }; }
      for (const t of ['rhib', 'submarine', 'scrap_heli', 'balloon']) {
        const wet = t === 'rhib' || t === 'submarine';
        const x = wet ? wpt.x : base.x + 8, z = wet ? wpt.z : base.z;
        const e = g.ents.add({ type: t, x, y: wet ? 0 : H(x, z), z, rot: 0 });
        e.inv.add('lowgrade', 50);
        g.pos.set(x, (wet ? 0 : H(x, z)) + 0.5, z + 1);
        useCtx({ type: 'board', e, label: 'Bin' });
        if (g.boat !== e) { bad(t + ': binilemedi'); g.ents.remove(e); continue; }
        const x0 = e.x, z0 = e.z, y0 = e.y;
        app.controls.keys.KeyW = true;
        if (t !== 'rhib') app.controls.held.jump = true;
        tick(80, 0.05);
        app.controls.held.jump = false;
        if (t === 'submarine') { app.controls.held.crouch = true; g.crouch = true; tick(60); app.controls.held.crouch = false; g.crouch = false; }
        app.controls.keys.KeyW = false;
        const moved = Math.hypot(e.x - x0, e.z - z0), dy = e.y - y0;
        if (!(moved > 1 || Math.abs(dy) > 1)) bad(`${t}: hareket etmedi (yatay ${moved.toFixed(1)}, dikey ${dy.toFixed(1)})`);
        log.push(`${t}: yatay ${moved.toFixed(1)} dikey ${dy.toFixed(1)} yakıt ${e.inv.count('lowgrade')}`);
        if (t === 'scrap_heli' || t === 'balloon') { for (let k = 0; k < 400 && e.y - H(e.x, e.z) > 1.5; k++) { app.controls.held.crouch = true; g.crouch = true; g.update(0.05); } app.controls.held.crouch = false; g.crouch = false; }
        g.hp = 100; g.leaveBoat();
        if (g.boat) bad(t + ': inilemedi');
        tick(10); if (g.dead) { bad(t + ': inince öldü'); g.respawn(); }
        g.ents.remove(e); stand(); tick(3);
      }
    });
    sec('at nal', () => {
      stand();
      const e = g.ents.add({ type: 'horse', x: base.x + 2, y: H(base.x + 2, base.z), z: base.z, rot: 0 });
      useCtx({ type: 'board', e, label: 'Bin' });
      let sx = base.x + 2, sz = base.z, bestR = 0;
      const clear = (x, z) => { let c = H(x, z) > 1 && W.slopeAt(x, z) < 0.3 && !g.inMonument(x, z); if (c) W.nearby(x, z, 4, (r) => { if (r.cr && r.alive !== false) c = false; }); return c; };
      search: for (let k = 0; k < 3000; k++) { const x = (Math.random() - 0.5) * W.ext * 0.6, z = (Math.random() - 0.5) * W.ext * 0.6, r = Math.random() * 6.28; let ok = true; for (let s2 = 0; s2 <= 30 && ok; s2 += 2) ok = clear(x - Math.sin(r) * s2, z - Math.cos(r) * s2); if (ok) { sx = x; sz = z; bestR = r; break search; } }
      const run = () => { e.x = sx; e.z = sz; e.y = H(e.x, e.z); g.pos.set(sx, e.y, sz); e.v = 0; g.yaw = e.rot = bestR; app.controls.keys.KeyW = true; app.controls.keys.ShiftLeft = true; tick(40); app.controls.keys.KeyW = false; app.controls.keys.ShiftLeft = false; return e.v; };
      const st = [W.nearby, g.monuments.boxesNear, g.building.boxesNear]; W.nearby = () => {}; g.monuments.boxesNear = () => {}; g.building.boxesNear = () => {};
      let v1 = 0, v2 = 0; try { v1 = run(); e.inv.add('horse_shoes', 1); v2 = run(); } finally { [W.nearby, g.monuments.boxesNear, g.building.boxesNear] = st; }
      if (!(v2 > v1 * 1.1)) bad(`AT: nal hızlandırmadı ${v1.toFixed(2)} -> ${v2.toFixed(2)}`);
      g.leaveBoat(); g.ents.remove(e); stand();
    });
    sec('konfor', () => {
      stand();
      const c = g.ents.add({ type: 'chair', x: base.x + 1.5, y: H(base.x + 1.5, base.z), z: base.z, rot: 0 });
      const f = g.ents.add({ type: 'campfire', x: base.x - 1.5, y: H(base.x - 1.5, base.z), z: base.z, rot: 0 }); f.on = true; f.inv.add('wood', 50);
      tick(40, 0.1);
      if (!(g.comfort > 0)) bad('KONFOR: yok');
      g.ents.remove(c); g.ents.remove(f);
    });
    sec('su altı sandığı', () => {
      const u = g.ents.list.filter((e) => e.type === 'uwcrate');
      if (!u.length) { bad('SUALTI: sandık yok'); return; }
      if (!u.some((e) => e.inv.s.some(Boolean))) bad('SUALTI: sandıklar boş');
      if (!g.ents.list.some((e) => e.type === 'wreck')) bad('SUALTI: batık yok');
    });
    sec('kayıt', () => {
      const S = JSON.stringify(g.serialize());
      if (S.length < 100) bad('KAYIT: kısa');
      if (/hackcrate|"trader"|uwcrate|fusebox/.test(S)) bad('KAYIT: yapı bölgesi varlıkları kaydedilmiş');
      g.save();
    });
    return { out, log };
  });
  console.log(res.log.join('\n'));
  // yeniden yükle
  await p.reload(); await p.waitForTimeout(500);
  const btn = await p.$('text=Devam'); if (btn) await btn.click();
  await p.waitForFunction(() => window.app && window.app.game && window.app.game.time, null, { timeout: 120000 });
  await p.waitForTimeout(2000);
  const n2 = await p.evaluate(() => ({ uw: app.game.ents.list.filter((e) => e.type === 'uwcrate').length, tr: app.game.ents.list.filter((e) => e.type === 'trader').length }));
  console.log('yükleme sonrası', JSON.stringify(n2));
  const all = [...res.out, ...errs];
  console.log('==== yeni özellikler: ' + all.length + ' bulgu ====');
  for (const e of [...new Set(all)]) console.log(e);
  await b.close();
})();
