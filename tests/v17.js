// v0.17 özellik testleri: kafa vuruşu, mermi türleri, bombalar, onarım, kaplama, görev/başarım, metro, ses, yedek
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 860, height: 400 }, hasTouch: true });
  const errs = [];
  p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 4).join('|')));
  p.on('console', (m) => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 300)); });
  await p.goto('file://' + require('path').resolve(__dirname, 'out/test.html')); await p.waitForTimeout(400);
  await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
  await p.click('text=Yeni Dünya'); await p.fill('#nw-seed', '42'); await p.click('#nw-go');
  await p.waitForFunction(() => window.app && window.app.game, null, { timeout: 120000 });
  await p.waitForTimeout(1200);
  const res = await p.evaluate(() => {
    const g = app.game, W = g.world, Y = window.__Y, I = Y.ITEMS, out = [], log = [];
    const bad = (s) => out.push(s);
    app.loop = () => {}; // zamanı test ilerletir
    const V = (x, y, z) => g.pos.clone().set(x, y, z);
    const tick = (n, dt = 0.05, keep = true) => { for (let i = 0; i < n; i++) { if (keep) { g.food = Math.max(g.food, 60); g.water = Math.max(g.water, 60); g.hp = Math.max(g.hp, 60); g.bleed = 0; } g.update(dt); } };
    const sec = (name, fn) => { try { const r = fn(); log.push('ok ' + name + (r ? ' ' + r : '')); } catch (e) { bad(`HATA ${name}: ${e.message} ${(e.stack || '').split('\n').slice(1, 4).join('|')}`); } };
    const clearA = () => { for (const a of g.animals.list.slice()) g.animals.remove(a); };
    clearA(); const spawn0 = g.animals.spawn; g.animals.spawn = () => {}; g.raids.next = 1e9; g.attackHeli.next = 1e9;
    if (g.tank.t) { g.scene.remove(g.tank.t.mesh); g.tank.t = null; } g.tank.next = 1e9; g.hack.next = 1e9;
    let base = null;
    for (let i = 0; i < 20000 && !base; i++) { const x = (Math.random() - 0.5) * W.ext * 0.3, z = (Math.random() - 0.5) * W.ext * 0.15; if (W.heightAt(x, z) > 3 && W.slopeAt(x, z) < 0.12 && !g.inMonument(x, z) && !g.safeAt(x, z, 60) && (() => { let n = 0; W.nearby(x, z, 7, () => { n++; }); return n < 2; })()) base = { x, z }; }
    const stand = () => { g.pos.set(base.x, W.heightAt(base.x, base.z) + 0.05, base.z); g.vel.set(0, 0, 0); g.hp = 100; g.bleed = 0; g.wounded = null; if (g.dead) g.respawn(); g.yaw = 0; g.pitch = 0; };
    const A = Y.ANIMALS || Y.KIND || {};
    const mk = (type, dx, dz) => { const x = base.x + dx, z = base.z + dz; let a = null; if (type === 'bandit') a = g.animals.spawnScientist(x, W.heightAt(x, z), z, { x, z }) || g.animals.list[g.animals.list.length - 1]; return a; };
    const arm = (id, extra = {}) => { g.inv.s.fill(null); g.inv.s[0] = Object.assign({ id, n: 1, dur: I[id].dur, ammo: I[id].gun ? I[id].gun.mag : undefined }, extra); g.active = 0; g.onInvChanged(); };
    const aimAt = (x, y, z) => { const ex = g.pos.x, ey = g.pos.y + g.eyeH, ez = g.pos.z; g.yaw = Math.atan2(-(x - ex), -(z - ez)); g.pitch = Math.atan2(y - ey, Math.hypot(x - ex, z - ez)); };
    stand();

    sec('kafa vuruşu', () => {
      const a = mk('bandit', 0, -12); if (!a) throw new Error('hedef yok');
      a.home = null; const D = a.D; const fire = (y) => { a.hp = 1000; a.dead = false; const v = V(a.x, a.y + y, a.z).sub(V(a.x, a.y + y, a.z + 3)).normalize().multiplyScalar(100); g.arrows.fire(V(a.x, a.y + y, a.z + 3), v, { dmg: 20, hs: 2 }); for (let i = 0; i < 4; i++) g.arrows.update(0.02, g); return 1000 - a.hp; };
      const body = fire(D.h * 0.55), h0 = g.prog.stats.head || 0;
      let head = 0; for (let k = 0.8; k < 1.05; k += 0.02) head = Math.max(head, fire(D.h * k));
      if (!(body > 15 && body < 25)) bad('KAFA: gövde hasarı ' + body);
      if (!(head > body * 1.6)) bad(`KAFA: kafa ${head} gövde ${body}`);
      if (!((g.prog.stats.head || 0) > h0)) bad('KAFA: istatistik sayılmadı');
      g.animals.remove(a); return `gövde ${body.toFixed(0)} kafa ${head.toFixed(0)}`;
    });
    sec('mermi türleri', () => {
      for (const id in I) {
        const d = I[id]; if (!d.gun && !d.bow) continue;
        const b0 = g.ammoBase({ id }); if (!b0) continue;
        for (const k of Y.ammoKinds(b0)) {
          stand(); clearA(); arm(id); g.inv.add(k, 30); const it = g.inv.s[0];
          if (k !== b0) { g.setAmmoType(it, k); if (it.at !== k) bad(`MERMİ ${id}: ${k} seçilemedi`); }
          tick(120, 0.05);
          if (d.gun && !(it.ammo > 0)) { bad(`MERMİ ${id}/${k}: dolmadı`); continue; }
          g.pitch = 0.35; g.yaw = 0;
          const n0 = g.arrows.list.length + g.explosives.list.length, am = it.ammo, c0 = g.inv.count(k);
          if (d.gun) { g.nextShot = 0; g.attackCd = 0; g.fireGun(it, d.gun); } else g.fireArrow(1);
          const n1 = g.arrows.list.length + g.explosives.list.length;
          if (d.gun && !(it.ammo < am)) bad(`MERMİ ${id}/${k}: harcanmadı`);
          if (d.bow && !d.gun && !(g.inv.count(k) < c0)) bad(`MERMİ ${id}/${k}: ok harcanmadı`);
          if (n1 <= n0 && !d.gun?.flame) bad(`MERMİ ${id}/${k}: atış çıkmadı`);
          tick(80, 0.05);
        }
      }
    });
    sec('yangın mermisi', () => { stand(); clearA(); const a = mk('bandit', 0, -14); a.hp = 200; g.igniteAnimal(a, 4, 10); const h = a.hp; tick(40, 0.05); if (!(a.hp < h - 5)) bad('YANGIN: hayvan yanmadı ' + a.hp); clearA(); });
    sec('sis ve flaş', () => {
      stand(); clearA(); const pt = V(g.pos.x, g.pos.y + 1, g.pos.z - 6);
      g.explosives.smokeAt(pt, 10); tick(20);
      if (!g.explosives.smokeBlocks(g.pos.x, g.pos.y + 1.5, g.pos.z, g.pos.x, g.pos.y + 1.5, g.pos.z - 14)) bad('SİS: görüşü kesmiyor');
      tick(260); if (g.explosives.smokeBlocks(g.pos.x, g.pos.y + 1.5, g.pos.z, g.pos.x, g.pos.y + 1.5, g.pos.z - 14)) bad('SİS: dağılmadı');
      stand(); g.pitch = 0; g.yaw = 0; const T = I.flashbang.throw; g.explosives.flashAt(V(g.pos.x, g.pos.y + 1.5, g.pos.z - 4), T.flash ? T : T); if (!(g.blind > 0)) bad('FLAŞ: göz kamaştırmadı'); tick(200); if (g.blind > 0) bad('FLAŞ: geçmedi');
    });
    sec('el bombası atışı', () => { for (const id of ['smoke_grenade', 'flashbang', 'grenade', 'molotov'].filter((k) => I[k])) { stand(); arm(id, { n: 3 }); const n0 = g.explosives.list.length; g.handleTap ? g.handleTap('attack') : 0; g.explosives.throw(V(g.pos.x, g.pos.y + 1.5, g.pos.z), V(0, 4, -9), id); if (g.explosives.list.length <= n0) bad('ATIŞ ' + id); tick(160); } stand(); });
    sec('gece görüşü + dürbün', () => {
      stand(); const nv = Object.keys(I).find((k) => I[k].wear && I[k].wear.nv), bi = Object.keys(I).find((k) => I[k].bino);
      if (!nv || !bi) { bad('GÖZLÜK/DÜRBÜN eşyası yok'); return; }
      g.wear.s[0] = { id: nv, n: 1, dur: I[nv].dur }; g.toggleNv(); tick(20); if (!g.nvActive()) bad('NV açılmadı'); if (!(g.wear.s[0].dur < I[nv].dur)) bad('NV pil harcamıyor');
      g.wear.s[0].dur = 0.1; tick(10); if (g.nvActive()) bad('NV pil bitince kapanmadı'); g.wear.s[0] = null;
      arm(bi); g.bino = true; g.pitch = -0.1; tick(20); const m0 = g.markers.length; g.binoMark(); if (g.markers.length !== m0 + 1) bad('DÜRBÜN işaret koymadı'); g.bino = false; g.markers.length = 0; tick(2);
    });
    sec('tamir ve kaplama', () => {
      stand(); arm('hatchet'); const it = g.inv.s[0]; it.dur = 10; g.inv.add('wood', 500); g.inv.add('stone', 500); g.inv.add('metal_frag', 500); g.inv.add('scrap', 900);
      const m0 = g.maxDur(it); if (!g.repairItem(it)) bad('TAMİR olmadı'); if (!(it.dur > 50 && g.maxDur(it) < m0)) bad('TAMİR dayanıklılık ' + it.dur);
      const sk = Object.keys(Y.SKINS).find((k) => Y.SKINS[k].cost); g.applySkin(it, sk); if (it.sk !== sk || !Y.skinOpen(sk)) bad('KAPLAMA uygulanmadı'); g.render(); tick(3); g.render();
      for (const k of Object.keys(Y.SKINS)) { it.sk = k; g.vm && g.onInvChanged(); tick(1); g.render(); }
      for (const t of ['fix', 'skin']) { g.hud.repairMenu(t); if (!document.querySelector('#popup').textContent.length) bad('TAMİR menüsü boş'); } g.hud.hidePopup();
    });
    sec('zırhlı kademe', () => {
      const i = 'armored'; if (!Y.GRADES[i]) { bad('ZIRHLI kademe yok'); return; }
      const pc = g.building.add({ t: 'foundation', x: base.x + 12, y: W.heightAt(base.x + 12, base.z) + 0.4, z: base.z, r: 0, g: i }); if (pc) { pc.hp = Y.maxHp(pc) * 0.4; g.inv.s.fill(null); g.inv.add('hqm', 60); g.inv.add('metal_frag', 200); g.fixObj(pc, true); if (pc.hp !== Y.maxHp(pc)) bad('ONARIM: yapı ' + pc.hp + ' ' + JSON.stringify(g.fixCost(pc, true))); pc.hp *= 0.5; g.creative = true; g.fixAround(20); g.creative = false; if (pc.hp !== Y.maxHp(pc)) bad('TOPLU ONARIM'); g.building.remove(pc); }
    });
    sec('metro', () => {
      const M = g.metro; if (!M.ok) { bad('METRO yok'); return; }
      const fwd = (yaw, n) => { g.yaw = yaw; g.pitch = 0; for (let i = 0; i < n; i++) { g.controls.move.y = -1; g.controls.move.x = 0; g.hp = 100; g.bleed = 0; g.food = g.water = 80; g.update(0.05); } g.controls.move.y = 0; };
      const info = [];
      for (const [li, l] of M.legs.entries()) {
        for (const w of [0, -1, 1]) {
          const q = M.at(l, -2.5, w * 0.9); clearA(); stand(); g.pos.set(q.x, W.heightAt(q.x, q.z) + 0.3, q.z); g.vel.set(0, 0, 0); g.crouch = false;
          const yaw = Math.atan2(-l.dx, -l.dz);
          fwd(yaw, 110); const [s] = M.loc(l, g.pos.x, g.pos.z);
          if (!(s > l.run) || Math.abs(g.pos.y - M.y) > 0.4) { bad(`METRO in ${li}/${w}: s=${s.toFixed(1)}/${l.run} y=${g.pos.y.toFixed(2)} hedef ${M.y}`); continue; }
          if (!g.underG) bad('METRO underG false');
          fwd(yaw + Math.PI, 170); const [s2] = M.loc(l, g.pos.x, g.pos.z);
          if (s2 > 0 || Math.abs(g.pos.y - W.heightAt(g.pos.x, g.pos.z)) > 1.5) bad(`METRO çık ${li}/${w}: s=${s2.toFixed(1)} y=${g.pos.y.toFixed(2)} zemin ${W.heightAt(g.pos.x, g.pos.z).toFixed(2)}`);
        }
      }
      // tünelin tamamında zemin sağlam mı, tavandan çıkılamıyor mu
      for (const l of M.legs) for (let s = l.run + 1; s < l.L - 1; s += 4) { const q = M.at(l, s, 1.8); g.pos.set(q.x, M.y + 0.4, q.z); g.vel.set(0, 6, 0); tick(14); if (Math.abs(g.pos.y - M.y) > 1.3) bad(`METRO zemin s=${s.toFixed(0)} y=${g.pos.y.toFixed(2)}`); }
      // yüzeyde tünelin üstünden yürünebilir
      const l = M.legs[0], q = M.at(l, l.L * 0.6, 0), h = W.heightAt(q.x, q.z); if (h > 0.5) { g.pos.set(q.x, h + 0.5, q.z); g.vel.set(0, 0, 0); tick(20); if (g.pos.y < h - 0.6) bad('METRO üstünden aşağı düştü'); }
      for (const h2 of M.homes) for (let i = 0; i < 40; i++) { spawn0.call(g.animals, g); }
      info.push('sandık ' + W.res?.filter?.((r) => r.metro).length); clearA(); stand(); return info.join(' ');
    });
    sec('görevler', () => {
      stand(); g.prog.q = 0; g.prog.qn = 0; g.inv.s.fill(null);
      g.give('wood', 60); if (g.prog.qn !== 60) bad('GÖREV sayaç ' + g.prog.qn); g.give('wood', 50);
      if (g.prog.q !== 1 || !g.inv.count('bandage')) bad(`GÖREV tamamlanmadı q=${g.prog.q}`);
      for (const [i, Q] of Y.QUESTS.entries()) { g.prog.q = i; g.prog.qn = 0; g.prog.render(); const id = Array.isArray(Q.id) ? Q.id[0] : Q.id; if (id && ['get', 'craft', 'place', 'eat', 'light'].includes(Q.ev) && !I[id] && !Y.ENT[id]) bad('GÖREV eşyası yok ' + id); for (const k in Q.r) if (!I[k]) bad('GÖREV ödülü yok ' + k); g.inv.s.fill(null); g.prog.quest(Q.ev, id, Q.n); if (g.prog.q !== i + 1) bad('GÖREV ilerlemedi ' + Q.t); }
      for (const a of Y.ACHS) { if (a.skin && !Y.SKINS[a.skin]) bad('BAŞARIM kaplaması yok ' + a.skin); }
      Y.profile().stats.heli = 1; g.prog.check(); if (!Y.profile().ach.heli1 || !Y.skinOpen('lav')) bad('BAŞARIM verilmedi');
    });
    sec('sesler', () => {
      Y.initAudio(); const L = ['shot', 'step_grass', 'step_sand', 'step_stone', 'step_wood', 'step_metal', 'step_snow', 'step_water', 'level', 'msg', 'nvon', 'hiss', 'bang', 'explosion', 'hurt', 'craft', 'ui', 'build', 'reload', 'empty', 'thud', 'chop', 'mine'];
      for (const s of L) Y.sfx(s, 0.5, 0.3); tick(40); Y.setVolume({ volume: 0, volAmb: 0, volMus: 0 }); tick(5); Y.setVolume(app.settings); Y.suspendAudio(true); Y.suspendAudio(false);
    });
    sec('taret + tuzak', () => {
      stand(); g.inv.s.fill(null); const ax = base.x + 6, az = base.z;
      const t = g.ents.add({ type: 'autoturret', x: ax, y: W.heightAt(ax, az), z: az, rot: 0 }); if (t.inv) { t.inv.add('ammo_rifle', 60); t.inv.add('ammo_pistol', 60); } t.powered = true; t.on = true; t.charge = 100;
      const a = mk('bandit', 6, -12); a.hp = 60; tick(160); if (!a.dead && a.hp >= 60) bad('TARET ateş etmedi'); g.ents.remove(t); clearA();
      const T = g.ents.add({ type: 'beartrap', x: base.x, y: W.heightAt(base.x, base.z), z: base.z, rot: 0 }); g.hp = 100; g.food = g.water = 80; for (let i = 0; i < 6; i++) g.update(0.05); if (g.hp > 95) bad('KAPAN yaralamadı ' + g.hp); g.ents.remove(T); stand();
    });
    sec('kayıt', () => { g.inv.s.fill(null); arm('rifle' in I ? 'rifle' : 'pistol', { at: undefined }); g.save(); const d = Y.loadWorldData(g.meta.id); if (!d.metro || !d.mons || !d.prog) bad('KAYIT alanları eksik'); });
    return { out, log };
  });
  console.log(res.log.join('\n'));
  await p.reload(); await p.waitForTimeout(400);
  const m1 = await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /Devam/.test(x.textContent)); b.click(); return 1; });
  await p.waitForFunction(() => window.app && window.app.game && window.app.game.time, null, { timeout: 120000 }); await p.waitForTimeout(800);
  const m2 = await p.evaluate(() => ({ metro: app.game.metro.ok, n: app.game.monuments.list.length, cx: app.game.metro.p.cx }));
  if (!m2.metro) res.out.push('YÜKLEME: metro yok');
  const all = [...res.out, ...errs];
  console.log('==== v0.17: ' + all.length + ' bulgu ====');
  for (const e of [...new Set(all)]) console.log(e);
  await b.close(); process.exit(all.length ? 1 : 0);
})();
