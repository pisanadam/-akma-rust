// Anlamsal testler: çökme olmadan yanlış çalışan şeyleri bulur
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 860, height: 400 }, hasTouch: true });
  const errs = [];
  p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join('|')));
  await p.goto('file://' + require('path').resolve(__dirname, 'out/test.html')); await p.waitForTimeout(400);
  await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
  await p.click('text=Yeni Dünya'); await p.click('#nw-go');
  await p.waitForFunction(() => window.app && window.app.game, null, { timeout: 120000 });
  await p.waitForTimeout(1500);
  const res = await p.evaluate(() => {
    const g = app.game, W = g.world, Y = window.__Y, I = Y.ITEMS, out = [];
    const tick = (n, dt = 0.05) => { for (let i = 0; i < n; i++) { g.hp = 100; g.food = Math.max(g.food, 60); g.water = Math.max(g.water, 60); g.update(dt); } };
    const bad = (s) => out.push(s);
    const od = g.damage.bind(g); g.damage = (x, ...r) => { g.__ld = `${x} ${new Error().stack.split('\n').slice(2, 4).map((q) => q.trim()).join(' | ')}`; return od(x, ...r); };
    const alive = (sec) => { if (g.dead) { bad(`ÖLÜM: ${sec} sırasında öldü (hp ${g.hp}, food ${g.food}, water ${g.water}, temp ${Math.round(g.temp)}, rads ${Math.round(g.rads||0)}, son hasar ${g.__ld})`); g.respawn(); } };
    for (const a of g.animals.list.slice()) g.animals.remove(a); g.animals.spawn = () => {}; g.raids.next = 1e9; g.attackHeli.next = 1e9; if (g.tank) { if (g.tank.t) { g.scene.remove(g.tank.t.mesh); g.tank.t = null; } g.tank.next = 1e9; } if (g.hack) g.hack.next = 1e9;
    let base = null;
    for (let i = 0; i < 8000 && !base; i++) { const x = (Math.random() - 0.5) * W.ext * 0.3, z = (Math.random() - 0.5) * W.ext * 0.15; let ok = W.heightAt(x, z) > 3 && !g.inMonument(x, z); for (let a = 0; a < 8 && ok; a++) for (const r of [3, 6, 9]) if (W.slopeAt(x + Math.cos(a) * r, z + Math.sin(a) * r) > 0.15) ok = false; if (ok) base = { x, z }; }
    // bölgedeki kaynakları kaldır (yerleşimi engellemesin)
    for (const r of W.res) if (Math.hypot(r.x - base.x, r.z - base.z) < 14 && r.alive) W.deplete(r, g.time.total);
    const stand = () => { g.pos.set(base.x, W.heightAt(base.x, base.z) + 0.05, base.z); g.vel.set(0, 0, 0); g.hp = 100; g.food = 100; g.water = 100; };
    stand();
    for (const t of ['workbench', 'workbench2', 'workbench3']) g.ents.add({ type: t, x: base.x - 2, y: W.heightAt(base.x - 2, base.z - 1), z: base.z - 1, rot: 0 });

    const rs0 = g.research; g.research = false;
    // 1) her tarif üretilebiliyor mu ve doğru miktar geliyor mu
    for (const r of Y.RECIPES) {
      g.inv.s.fill(null); g.craftQueue.length = 0;
      for (const k in r.cost) g.inv.add(k, r.cost[k]);
      const before = g.inv.count(r.id);
      g.queueCraft(r.id, 1);
      if (!g.craftQueue.length) { bad(`ÜRETİM ${r.id}: kuyruğa girmedi (wb=${r.wb} near=${[1,2,3].map((l)=>g.nearWorkbench(l))} known=${g.known(r.id)} has=${g.inv.has(r.cost)} cost=${JSON.stringify(r.cost)} inv=${JSON.stringify(g.inv.s.filter(Boolean))})`); continue; }
      tick(Math.ceil((r.t + 1) / 0.25), 0.25);
      const got = g.inv.count(r.id) - before;
      if (got !== (r.out || 1)) bad(`ÜRETİM ${r.id}: ${got} geldi, ${r.out || 1} bekleniyordu`);
    }

    g.research = rs0;
    alive('// 2) her');
    // 2) her yerleştirilebilir eşya yere konabiliyor mu
    const water = (() => { for (let i = 0; i < 40000; i++) { const x = (Math.random() - 0.5) * W.ext * 0.8, z = (Math.random() - 0.5) * W.ext * 0.8; if (W.heightAt(x, z) < -2 && W.heightAt(x + 5, z) > 0.5) return { x, z }; } })();
    for (const id in I) {
      const d = I[id]; if (!d.deploy || Y.DOORLIKE[d.deploy]) continue;
      g.inv.s.fill(null); g.inv.add(id, 1); g.selectSlot(0);
      let placed = false, reason = '';
      const wet = ['boat', 'fish_trap', 'rhib', 'submarine'].includes(d.deploy);
      for (let k = 0; k < 10 && !placed; k++) {
        if (wet && water) { g.pos.set(water.x + 5, W.heightAt(water.x + 5, water.z) + 0.05, water.z); g.yaw = Math.PI / 2 + (Math.random() - 0.5) * 0.6; g.pitch = -Math.atan((g.pos.y + 1.6) / 5); }
        else { stand(); g.yaw = Math.random() * 6.28; g.pitch = -0.45 - Math.random() * 0.2; }
        tick(3);
        const n0 = g.ents.list.length;
        g.placeAction(); tick(1);
        if (g.ents.list.length > n0 && g.ents.list[g.ents.list.length - 1].type === d.deploy) { placed = true; g.ents.remove(g.ents.list[g.ents.list.length - 1]); }
        else reason = g.placement ? (g.placement.reason || 'ok ama eklenmedi') : 'yerleşim yok';
      }
      if (!placed) bad(`YERLEŞTİRME ${id}: konamadı (${reason}) water=${JSON.stringify(water)} dead=${g.dead} w=${!!g.wounded} boat=${g.boat && g.boat.type} sel=${g.selected && g.selected.id} h=${g.inv.s[0] && g.inv.s[0].id} pos=${g.pos.x|0},${g.pos.y.toFixed(1)},${g.pos.z|0} sw=${g.swimming} ui=${g.uiOpen}`);
    }
    stand();

    alive('// 3) yiyecek');
    // 3) yiyecek/ilaç etkisi
    for (const id in I) {
      const f = I[id].food; if (!f || I[id].bp) continue;
      g.inv.s.fill(null); g.inv.add(id, 1); g.hp = 50; g.food = 50; g.water = 50; g.rads = 20;
      const s0 = [g.hp, g.food, g.water, g.rads].join();
      g.consume(g.inv, g.inv.s.findIndex(Boolean));
      if ([g.hp, g.food, g.water, g.rads].join() === s0) bad(`TÜKETİM ${id}: hiçbir şey değişmedi`);
      if (g.inv.count(id) !== 0) bad(`TÜKETİM ${id}: eşya azalmadı`);
    }
    alive('// 4) silahlar');
    // 4) silahlar ateş ediyor mu
    for (const id in I) {
      const G = I[id].gun; if (!G) continue;
      stand(); g.inv.s.fill(null); g.inv.add(id, 1); if (G.ammo) g.inv.add(G.ammo, 60); g.selectSlot(0); g.yaw = 0; g.pitch = 0.2;
      tick(5);
      const it = g.inv.s[0];
      if (it.ammo == null || it.ammo <= 0) { app.controls.taps.push('piece'); tick(Math.ceil(((G.reload || 3) + 0.5) / 0.05)); }
      const a0 = it.ammo; let shots = 0; const of = g.fireGun.bind(g); g.fireGun = (...a) => { shots++; return of(...a); };
      app.controls.held.attack = true; tick(90); app.controls.held.attack = false; tick(5);
      g.fireGun = of; if (!shots) bad(`SİLAH ${id}: ateş etmedi (mermi ${a0} -> ${it.ammo})`);
    }
    // yay ve tatar yayı / mızrak gibi atış
    alive('// 5) giyilebilirler');
    // 5) giyilebilirler koruma/sıcaklık veriyor mu
    for (const id in I) {
      const w = I[id].wear; if (!w) continue;
      g.wear.s.fill(null); const a0 = JSON.stringify(g.armor());
      g.wear.s[Y.WEAR_SLOTS.indexOf(w.slot)] = { id, n: 1 };
      if (JSON.stringify(g.armor()) === a0) bad(`GİYİM ${id}: koruma/sıcaklık değişmedi`);
    }
    g.wear.s.fill(null);
    alive('// 6) aletler');
    // 6) aletler toplama yapıyor mu
    const tree = W.res.find((r) => r.kind === 'tree' && r.alive && Math.hypot(r.x - base.x, r.z - base.z) > 20);
    const ore = W.res.find((r) => r.type === 'stone' && r.alive && Math.hypot(r.x - base.x, r.z - base.z) > 20);
    for (const id in I) {
      const T = I[id].tool; if (!T || !T.gather) continue;
      for (const [r, res, key] of [[tree, 'wood', 'tree'], [ore, 'stone', 'ore']]) {
        if (!r || !(T.gather[key] >= 5)) continue;
        g.inv.s.fill(null); g.inv.add(id, 1); g.selectSlot(0);
        r.alive = true; r.amt = r.max;
        const dx = r.x - 1.6, dz = r.z; g.pos.set(dx, W.heightAt(dx, dz) + 0.05, dz); g.yaw = -Math.PI / 2; g.pitch = key === 'tree' ? 0 : -0.45;
        tick(3); app.controls.held.attack = true; tick(40); app.controls.held.attack = false; tick(3);
        if (!(g.inv.count(res) > 0)) bad(`ALET ${id}: ${key} toplamadı`);
      }
    }
    alive('// 7) kayıt');
    // 7) kayıt-yükleme gidiş dönüşü
    stand();
    g.inv.s.fill(null); g.inv.add('wood', 77); g.inv.add('pistol', 1);
    const box = g.ents.add({ type: 'box', x: base.x + 2, y: W.heightAt(base.x + 2, base.z), z: base.z, rot: 0 }); box.inv.add('stone', 33);
    const tc = g.ents.add({ type: 'planter', x: base.x - 2, y: W.heightAt(base.x - 2, base.z), z: base.z, rot: 0 });
    g.building.add({ t: 'foundation', x: base.x + 9, z: base.z, y: W.heightAt(base.x + 9, base.z) + 0.5, yb: 0, o: 0 });
    g.toggleMarker(base.x + 40, base.z);
    { const od2 = g.die.bind(g); g.die = (...a) => { localStorage.setItem('__die', `last ${g.__ld} hp ${g.hp} temp ${g.temp} pos ${g.pos.x|0},${g.pos.y.toFixed(2)},${g.pos.z|0} ` + new Error().stack.split('\n').slice(2, 6).join('|')); return od2(...a); }; }
    window.__S1 = g.serialize();
    g.save();
    return out;
  });
  const after = async () => {
    await p.reload(); await p.waitForTimeout(500);
    const btn = await p.$('text=Devam'); if (btn) await btn.click();
    await p.waitForFunction(() => window.app && window.app.game && window.app.game.time, null, { timeout: 120000 });
    await p.evaluate(() => { const g = app.game; const od = g.die.bind(g); g.die = (...a) => { window.__dieStack = `hp ${g.hp} bleed ${g.bleed} temp ${g.temp} y ${g.pos.y} water ${g.water} food ${g.food} ` + new Error().stack.split('\n').slice(2, 6).join('|'); return od(...a); }; });
    await p.waitForTimeout(1500);
    const ds = await p.evaluate(() => window.__dieStack || localStorage.getItem('__die')); if (ds) console.log('ÖLÜM yüklemeden sonra:', ds);
    return p.evaluate(() => app.game.serialize());
  };
  const S1 = await p.evaluate(() => window.__S1);
  const S2 = await after();
  const cmp = (a, b, path, out) => {
    if (typeof a !== typeof b) { out.push(`KAYIT ${path}: tür ${typeof a} -> ${typeof b}`); return; }
    if (a && typeof a === 'object') {
      if (!b) { out.push(`KAYIT ${path}: nesne -> ${b}`); return; }
      if (Array.isArray(a) !== Array.isArray(b)) { out.push(`KAYIT ${path}: dizi farkı`); return; }
      if (Array.isArray(a) && a.length !== b.length) out.push(`KAYIT ${path}: uzunluk ${a.length} -> ${b.length}`);
      for (const k of Object.keys(a)) { if (!(k in b) && a[k] !== undefined && a[k] !== null) out.push(`KAYIT ${path}.${k} kayboldu`); else if (k in b) cmp(a[k], b[k], path + '.' + k, out); }
    } else if (typeof a === 'number') { if (Math.abs(a - b) > 1e-3 * Math.max(1, Math.abs(a)) && !/time|total|day|pos|yaw|pitch|temp|\.t$|hp|food|water|next|rads|charge|vel|buffs|player\.y|cargo\.u/.test(path)) out.push(`KAYIT ${path}: ${a} -> ${b}`); }
    else if (a !== b) out.push(`KAYIT ${path}: ${a} -> ${b}`);
  };
  const diffs = []; cmp(S1, S2, 'kayıt', diffs);
  const all = [...res, ...diffs.slice(0, 40), ...errs];
  console.log('==== anlamsal: ' + all.length + ' bulgu ====');
  for (const e of [...new Set(all)]) console.log(e);
  await b.close();
})();
