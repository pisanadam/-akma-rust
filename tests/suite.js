// Kapsamlı hata taraması: her eşya, her yerleştirilebilir, her panel düğmesi, her etkileşim
const { chromium } = require('playwright');
const MODE = process.argv[2] || 'survival'; // survival | creative | research
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 860, height: 400 }, hasTouch: true });
  const errs = [];
  p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 4).map((s) => s.trim()).join(' | ')));
  p.on('console', (m) => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 400)); });
  p.on('dialog', (d) => { errs.push('DIALOG ' + d.message()); d.dismiss(); });
  await p.goto('file://' + require('path').resolve(__dirname, 'out/test.html')); await p.waitForTimeout(400);
  await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
  await p.click('text=Yeni Dünya');
  if (MODE === 'creative') await p.click('[data-v=creative]');
  if (MODE === 'research') { const r = await p.$('#nw-res'); if (r) await r.check().catch(() => r.click()); }
  await p.click('#nw-go');
  await p.waitForFunction(() => window.app && window.app.game, null, { timeout: 120000 });
  await p.waitForTimeout(1500);
  // ortak yardımcılar
  await p.evaluate(() => {
    window.__E = [];
    window.addEventListener('error', (e) => window.__E.push(`[${window.__L}] ${e.message}`));
    window.__N = 0; window.__step = (label, fn) => { window.__N++; window.__L = label; try { const r = fn(); return r; } catch (e) { window.__E.push(`[${label}] THROW ${e.message} @ ${(e.stack || '').split('\n').slice(1, 4).map((s) => s.trim()).join(' | ')}`); } };
    window.__tick = (n, dt = 0.05) => { const g = app.game; for (let i = 0; i < n; i++) { g.update(dt); if (i % 10 === 0) g.render(); } };
    window.__face = (x, y, z, d = 2) => {
      const g = app.game, W = g.world; const a = Math.random() * 6.28;
      const px = x - Math.cos(a) * d, pz = z - Math.sin(a) * d;
      g.pos.set(px, Math.max(W.heightAt(px, pz), y) + 0.05, pz); g.vel.set(0, 0, 0);
      g.yaw = Math.atan2(-(x - px), -(z - pz)); g.pitch = Math.atan2(y + 0.4 - (g.pos.y + 1.6), d);
    };
    window.__clickAll = (root, sel, label, after) => {
      const n = root.querySelectorAll(sel).length;
      for (let i = 0; i < n; i++) {
        const el = root.querySelectorAll(sel)[i]; if (!el) break;
        const lab = `${label} ${sel}#${i}(${(el.dataset.a || el.dataset.p || el.dataset.tab || el.dataset.r || el.textContent || '').slice(0, 20)})`;
        __step(lab, () => { el.click(); if (after) after(); });
      }
    };
  });
  const run = async (name, fn, arg) => {
    const t0 = Date.now();
    try { await p.evaluate(fn, arg); } catch (e) { errs.push(`[${name}] EVAL ${e.message.split('\n')[0]}`); }
    const e2 = await p.evaluate(() => { const e = window.__E; window.__E = []; return e; }).catch(() => []);
    errs.push(...e2);
    const st = await p.evaluate(() => ({ n: window.__N, pieces: app.game.building.pieces.length, ents: app.game.ents.list.length, an: app.game.animals.list.length })).catch(() => ({}));
    console.log(`${name}: ${((Date.now() - t0) / 1000).toFixed(1)}s, toplam hata ${errs.length}`, JSON.stringify(st));
  };

  // 1) veri bütünlüğü
  await run('veri', () => __step('veri', () => {
    const Y = window.__Y, bad = [];
    const I = Y.ITEMS, E = Y.ENT;
    for (const r of Y.RECIPES) { if (!I[r.id]) bad.push('tarif eşyası yok: ' + r.id); for (const k in r.cost) if (!I[k]) bad.push(`tarif ${r.id} maliyeti yok: ${k}`); }
    const ids = new Set(Y.RECIPES.map((r) => r.id)); if (ids.size !== Y.RECIPES.length) bad.push('çift tarif');
    for (const k in Y.LOOT) for (const row of Y.LOOT[k][0]) if (!I[row[1]]) bad.push(`ganimet ${k}: ${row[1]}`);
    for (const k in Y.RECYCLE) { if (!I[k]) bad.push('geri dönüşüm girdi: ' + k); for (const o in Y.RECYCLE[k]) if (!I[o]) bad.push(`geri dönüşüm ${k} -> ${o}`); }
    for (const k in I) {
      const d = I[k]; if (!d.n) bad.push('isimsiz eşya ' + k); if (!d.i) bad.push('ikonsuz ' + k);
      if (d.deploy && !E[d.deploy] && !Y.DOORLIKE[d.deploy]) bad.push(`deploy ${k} -> ${d.deploy} yok`);
      if (d.gun && d.gun.ammo && !I[d.gun.ammo]) bad.push(`silah ${k} mermi ${d.gun.ammo} yok`);
      if (d.wear && !Y.WEAR_SLOTS.includes(d.wear.slot)) bad.push(`giyilebilir ${k} yuva ${d.wear.slot}`);
    }
    for (const k in E) if (!E[k].n) bad.push('isimsiz ent ' + k);
    for (const k in Y.ELEC) if (!E[k]) bad.push('ELEC ent yok ' + k);
    for (const k in Y.ANIMALS) { const L = Y.ANIMALS[k].loot; if (L && typeof L === 'object') for (const id of Object.keys(L)) if (!I[id] && !Y.LOOT[id]) bad.push(`hayvan ${k} ganimet ${id}`); }
    if (bad.length) throw new Error(bad.join('; '));
  }));

  // 2) her yerleştirilebilir/ent: ekle, panel aç, tüm düğmeler, etkileşim, güncelle
  await run('entler', () => {
    const g = app.game, W = g.world, Y = window.__Y;
    let base = null;
    for (let i = 0; i < 5000 && !base; i++) { const x = (Math.random() - 0.5) * W.ext * 0.3, z = (Math.random() - 0.5) * W.ext * 0.1; if (W.heightAt(x, z) > 3 && W.slopeAt(x, z) < 0.2 && !g.inMonument(x, z)) base = { x, z }; }
    window.__base = base;
    const types = Object.keys(Y.ENT);
    const fill = { campfire: [['wood', 50], ['raw_meat', 3]], furnace: [['wood', 50], ['metal_ore', 20], ['sulfur_ore', 20]], large_furnace: [['wood', 100], ['metal_ore', 50]], bbq: [['wood', 30], ['raw_meat', 3]], lantern: [['lowgrade', 10]], generator: [['lowgrade', 10]], refinery: [['wood', 30], ['crude_oil', 10]], autoturret: [['ammo_rifle', 50]], shotgun_trap: [['ammo_shell', 10]], flame_turret: [['lowgrade', 20]], sam_site: [['sam_ammo', 5]], fish_trap: [['raw_meat', 3]], planter: [['seed_hemp', 2], ['seed_corn', 2]], minicopter: [['lowgrade', 50]], car: [['lowgrade', 50]], horse: [['corn', 5]], electric_furnace: [['metal_ore', 10]], recycler: [['gears', 3], ['rope', 2]], research_table: [['pistol', 1], ['scrap', 500]], vending: [], cupboard: [['wood', 500], ['stone', 500]] };
    let i = 0;
    for (const t of types) {
      const a = (i++ / types.length) * Math.PI * 2, r = 8 + (i % 4) * 5;
      const x = base.x + Math.cos(a) * r, z = base.z + Math.sin(a) * r, y = W.heightAt(x, z);
      const e = __step(`ent-ekle ${t}`, () => g.ents.add({ type: t, x, y, z, rot: 0 }));
      if (!e) continue;
      __step(`ent-doldur ${t}`, () => { if (e.inv) for (const [id, n] of (fill[t] || [])) if (Y.ITEMS[id]) e.inv.add(id, n); });
      // panel
      if (e.inv) {
        __step(`panel-aç ${t}`, () => g.hud.open('cont', e));
        const P = document.getElementById('panel');
        __step(`panel-kontrol ${t}`, () => { if (!g.hud.isOpen() || g.hud.tab !== 'cont' || !P.querySelector('.tabs') || !P.querySelector('.tabs').textContent.includes(Y.ENT[t].n)) throw new Error('kap paneli doğru açılmadı'); });
        __clickAll(P, '[data-a]:not([data-a=close]):not([data-a=takeall])', `panel ${t}`);
        // kaptaki ilk eşyayı seç ve eylemleri dene
        __step(`panel-sec ${t}`, () => { if (e.inv.s.some(Boolean)) { g.hud.slotClick('c', e.inv.s.findIndex(Boolean)); g.hud.renderPanel(); } });
        __clickAll(P, '.info [data-a]:not([data-a=drop])', `panel-eşya ${t}`);
        __clickAll(P, '[data-tab]', `panel-sekme ${t}`);
        __step(`panel-kapa ${t}`, () => g.hud.close());
      }
      // bakıp etkileşim (normal ve eğilerek)
      for (const cr of [false, true]) {
        __step(`etkileşim ${t} eğil=${cr}`, () => {
          __face(e.x, e.y, e.z, 2.2); g.crouch = cr; __tick(2);
          g.computeCtx(); g.doUse(); __tick(2);
          if (g.boat) { g.leaveBoat(); __tick(2); }
          if (g.hud.isOpen()) g.hud.close();
          if (g.hud.popupOpen()) { __clickAll(document.getElementById('popup'), '[data-p]', `popup ${t}`, () => { if (!g.hud.popupOpen()) return; }); if (g.hud.popupOpen()) g.hud.hidePopup(); }
        });
      }
      g.crouch = false;
    }
    // hepsi birlikte çalışsın (elektrik, fırınlar, taretler, bitkiler)
    __step('ent-güncelle', () => { for (const e of g.ents.list) if ('on' in e || e.inv) e.on = true; __tick(300, 0.1); });
    __step('ent-uzun', () => { g.time.total += 600; __tick(50, 0.5); });
  });

  // 3) her eşya: elde tut, vur/yapı/etkileşim, envanterde seç ve tüm düğmeler
  await run('eşyalar', () => {
    const g = app.game, Y = window.__Y, P = document.getElementById('panel');
    for (const id of Object.keys(Y.ITEMS)) {
      __step(`eşya-ver ${id}`, () => { g.inv.s.fill(null); g.inv.add(id, Math.min(Y.ITEMS[id].s || 1, 5)); g.inv.add('ammo_pistol', 50); g.inv.add('ammo_rifle', 50); g.inv.add('ammo_shell', 20); g.inv.add('arrow', 20); g.inv.add('rocket', 2); g.inv.add('wood', 1000); g.selectSlot(0); g.onInvChanged(); });
      const bs = window.__base; __face(bs.x + 3, app.game.world.heightAt(bs.x + 3, bs.z), bs.z, 4);
      __step(`eşya-kullan ${id}`, () => {
        const c = app.controls;
        c.held.attack = true; __tick(15); c.held.attack = false; __tick(10);
        for (const t of ['attack', 'piece', 'use']) { c.taps.push(t); __tick(3); if (g.hud.popupOpen()) g.hud.hidePopup(); if (g.hud.isOpen()) g.hud.close(); if (g.boat) g.leaveBoat(); }
        __tick(10);
      });
      __step(`eşya-envanter ${id}`, () => {
        g.inv.s.fill(null); g.inv.add(id, Math.min(Y.ITEMS[id].s || 1, 4)); if (!g.inv.s[0]) return; const k = g.inv.s.findIndex(Boolean);
        g.hud.open('craft'); g.hud.slotClick('p', k); g.hud.renderPanel();
      });
      __clickAll(P, '.info [data-a]', `eşya-düğme ${id}`, () => { if (!g.hud.isOpen()) g.hud.open('craft'); });
      if (g.hud.isOpen()) g.hud.close();
      for (let w = 0; w < 4; w++) g.wear.s[w] = null;
      if (g.dead) { g.respawn(); }
      g.hp = 100; g.food = 100; g.water = 100;
    }
    __step('envanter-bitti', () => __tick(30));
  });

  // 4) üretim paneli: tüm tarifler, adet, üret, öğren
  await run('üretim', () => {
    const g = app.game, Y = window.__Y, P = document.getElementById('panel');
    g.inv.s.fill(null); for (const k of ['wood', 'stone', 'metal_frag', 'cloth', 'scrap', 'leather', 'hq_metal', 'gunpowder', 'lowgrade', 'sulfur', 'charcoal', 'fat', 'rope', 'gears', 'pipe', 'spring', 'blade', 'tarp', 'sewing']) if (Y.ITEMS[k]) g.inv.add(k, 1000);
    for (const t of ['workbench', 'workbench2', 'workbench3']) g.ents.add({ type: t, x: g.pos.x + 1.5, y: g.pos.y, z: g.pos.z + 1.5, rot: 0 });
    g.hud.open('craft');
    for (const r of Y.RECIPES) {
      __step(`tarif-seç ${r.id}`, () => { const el = P.querySelector(`[data-r="${r.id}"]`); if (!el) throw new Error('tarif listede yok'); el.click(); });
      __clickAll(P, '.rdet [data-a]', `tarif ${r.id}`);
    }
    __step('üretim-kuyruk', () => { g.hud.renderQueue(); __tick(200, 0.2); });
    __step('üretim-iptal', () => { for (let i = 0; i < 5; i++) g.cancelCraft && g.cancelCraft(0); });
    __clickAll(P, '[data-tab]', 'üretim-sekme');
    if (g.creative) { g.hud.tab = 'cre'; g.hud.renderPanel(); __clickAll(P, '[data-cg],[data-ct],[data-cw]', 'yaratıcı'); __clickAll(P, '[data-give]', 'yaratıcı-ver'); }
    g.hud.close();
  });

  // 5) açılır menüler: yapı seçimi, araştırma, dükkan, harita, çekiç menüsü
  await run('menüler', () => {
    const g = app.game, Y = window.__Y, pop = document.getElementById('popup');
    for (const m of ['pieceMenu', 'researchMenu', 'shop']) {
      __step(`menü ${m}`, () => g.hud[m]());
      __clickAll(pop, '[data-p]', `menü ${m}`, () => { if (!g.hud.popupOpen()) g.hud[m](); });
      if (g.hud.popupOpen()) g.hud.hidePopup();
    }
    __step('harita', () => { g.hud.toggleMap(); __tick(3); const cv = document.querySelector('#mapov canvas'); if (cv) { const r = cv.getBoundingClientRect(); cv.dispatchEvent(new PointerEvent('pointerdown', { clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, bubbles: true })); cv.dispatchEvent(new MouseEvent('click', { clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, bubbles: true })); } __tick(3); if (g.hud.mapOpen()) g.hud.toggleMap(); });
    __step('ölüm-ekranı', () => { g.damage(500); __tick(5); });
    __step('yeniden-doğ', () => { const d = document.getElementById('death'); const btn = d && d.querySelector('button'); if (btn) btn.click(); else g.respawn(); __tick(5); if (g.dead) throw new Error('hâlâ ölü'); });
  });

  // 6) inşa: her parça, her kademe, çekiç menüsü, kapılar, yıkım, patlayıcılar
  await run('inşa', () => {
    const g = app.game, W = g.world, B = g.building, Y = window.__Y, pop = document.getElementById('popup');
    const bs = window.__base; const X = Math.round((bs.x + 30) / 3) * 3 + 1.5, Z = Math.round(bs.z / 3) * 3 + 1.5;
    let top = -1e9; for (const [dx, dz] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) top = Math.max(top, W.heightAt(X + dx, Z + dz));
    top += 0.3;
    const f = __step('temel', () => B.add({ t: 'foundation', x: X, z: Z, y: top, yb: top - 3, o: 0 }));
    const ply = { x: X - 30, y: 0, z: Z };
    const tryPl = (t, hit, look = { x: 1, y: 0, z: 0 }) => __step(`yerleşim ${t}`, () => { const pl = B.computePlacement(t, hit, look, ply, W, () => false); if (pl && pl.ok) return B.add(Object.assign({}, pl.p)); return pl ? pl.reason : null; });
    const wall = tryPl('doorway', { piece: f, n: { x: 0, y: 1, z: 0 }, point: { x: X + 1.2, y: top, z: Z } });
    for (const t of Object.keys(Y.PIECES)) tryPl(t, { piece: f, n: { x: 0, y: 1, z: 0 }, point: { x: X - 1.2, y: top, z: Z + 0.3 } });
    for (const t of Object.keys(Y.DOORLIKE)) if (wall && wall.t) tryPl(t, { piece: wall, n: { x: -1, y: 0, z: 0 }, point: { x: wall.x, y: top + 1, z: wall.z } });
    const tri = tryPl('tri', { piece: f, n: { x: 0, y: 0, z: 1 }, point: { x: X + 0.5, y: top - 0.2, z: Z + 1.5 } }, { x: 0, y: 0, z: 1 });
    if (tri && tri.t) { tryPl('diagwall', { piece: tri, n: { x: 0, y: 1, z: 0 }, point: { x: tri.x, y: top, z: tri.z } }); tryPl('wall', { piece: tri, n: { x: 0, y: 1, z: 0 }, point: { x: tri.x + 1.3, y: top, z: tri.z } }); }
    // tüm parçalar için çekiç menüsü + her kademe + kapı aç/kapa
    for (const pc of B.pieces.slice()) {
      __step(`çekiç ${pc.t}`, () => { g.hud.hammerMenu(pc); });
      __clickAll(pop, '[data-p]:not([data-p=demolish]):not([data-p=x])', `çekiç ${pc.t}`, () => { if (!g.hud.popupOpen()) g.hud.hammerMenu(pc); });
      if (g.hud.popupOpen()) g.hud.hidePopup();
      if (Y.OPENABLE.includes(pc.t)) __step(`kapı ${pc.t}`, () => { B.toggleDoor(pc); B.toggleDoor(pc); });
    }
    // kilit
    const door = B.pieces.find((q) => q.t === 'door');
    if (door) __step('kodlu kilit', () => { g.inv.add('codelock', 1); __face(door.x, door.y + 1, door.z, 1.8); g.selectSlot(g.inv.s.findIndex((s) => s && s.id === 'codelock')); __tick(3); g.computeCtx(); g.doUse(); __tick(3); if (g.hud.popupOpen()) { const k = document.querySelectorAll('#popup [data-p]'); for (const kk of ['1', '2', '3', '4', 'ok']) { const el = [...k].find((e) => e.dataset.p === kk); if (el) el.click(); } } if (g.hud.popupOpen()) g.hud.hidePopup(); });
    // dolap (TC) + bozulma
    __step('dolap', () => { g.ents.add({ type: 'cupboard', x: X, y: top, z: Z, rot: 0 }); g.time.total += 3600 * 3; __tick(40, 0.5); });
    // patlayıcılar
    for (const ex of ['c4', 'satchel', 'bomb_can', 'grenade', 'rocket', 'molotov']) if (Y.ITEMS[ex]) __step(`patlat ${ex}`, () => { if (g.explosives.plant) g.explosives.plant(g.pos.clone().set(X + 1.5, top + 1, Z), ex); __tick(150, 0.1); });
    console.log('parçalar: ' + B.pieces.map((q) => q.t).join(','));
    __step('yıkım', () => { for (const pc of B.pieces.slice()) g.demolish(pc); __tick(5); });
  });

  // 7) hayvanlar ve düşmanlar
  await run('hayvanlar', () => {
    const g = app.game, Y = window.__Y;
    for (let i = 0; i < 25; i++) __step('hayvan-spawn', () => g.animals.spawn(g, true));
    for (const m of g.monuments.list.slice(0, 3)) if (m.npcSpots && m.npcSpots.length) __step(`haydut ${m.type}`, () => g.animals.spawnBandit(m, { x: m.npcSpots[0][0], z: m.npcSpots[0][1] }));
    __step('hayvan-güncelle', () => __tick(200, 0.05));
    __step('hayvan-öldür', () => { for (const a of g.animals.list.slice()) { a.x = g.pos.x + 2; a.z = g.pos.z + 1; g.animals.damage(a, 9999, g); } __tick(20); });
    __step('hayvan-yüz', () => { for (const a of g.animals.list) if (a.dead) { __face(a.x, a.y, a.z, 1.5); __tick(2); g.computeCtx(); g.doUse(); if (g.hud.isOpen()) g.hud.close(); g.controls.held.attack = true; __tick(10); g.controls.held.attack = false; } });
    __step('hayvan-uzun', () => __tick(300, 0.1));
  });

  // 8) yapılar (monument), sandıklar, kilitli sandık, araçlar, olaylar
  await run('dünya', () => {
    const g = app.game, W = g.world;
    for (const m of g.monuments.list) {
      __step(`yapı ${m.type}`, () => { g.pos.set(m.x + 3, (m.sea ? m.y : Math.max(m.y, W.heightAt(m.x + 3, m.z))) + 1, m.z); g.vel.set(0, 0, 0); __tick(60, 0.05); });
      __step(`yapı-sandık ${m.type}`, () => { for (const e of g.ents.list.filter((e) => e.mon && Math.hypot(e.x - m.x, e.z - m.z) < m.R + 5)) { __face(e.x, e.y, e.z, 1.8); __tick(2); g.computeCtx(); g.doUse(); __tick(3); if (g.hud.isOpen()) g.hud.close(); if (g.hud.popupOpen()) g.hud.hidePopup(); if (g.boat) g.leaveBoat(); } });
    }
    __step('dünya-sandık', () => { for (const r of W.res.filter((r) => r.kind === 'crate' || r.kind === 'barrel').slice(0, 6)) { __face(r.x, r.y, r.z, 2); __tick(2); g.computeCtx(); g.doUse(); if (g.hud.isOpen()) { if (g.hud.tab !== 'cont') throw new Error('sandık yerine ' + g.hud.tab + ' açıldı'); g.hud.close(); } g.controls.held.attack = true; __tick(20); g.controls.held.attack = false; } });
    __step('olay-kargo', () => { g.airdrops.next = 0; g.raids.next = 0; g.attackHeli.next = 0; g.sea.next = 0; __tick(400, 0.1); });
    __step('olay-hava', () => { for (const s of ['clear', 'cloudy', 'rain', 'storm', 'fog']) { g.weather.set(s); g.weather.k = s === 'rain' || s === 'storm' ? 1 : 0; g.weather.strike(g); __tick(30); } });
    __step('gece-gündüz', () => { for (let d = 0; d < 1; d += 0.1) { g.time.day = d; __tick(5); } });
  });

  // 9) araçlar
  await run('araçlar', () => {
    const g = app.game, W = g.world, c = app.controls;
    const sea = (() => { for (let i = 0; i < 4000; i++) { const x = (Math.random() - 0.5) * W.ext * 0.9, z = (Math.random() - 0.5) * W.ext * 0.9; if (W.heightAt(x, z) < -3) return { x, z }; } })();
    const bs = window.__base;
    const veh = [['boat', sea], ['minicopter', bs], ['car', bs], ['horse', bs]];
    let vi = 0;
    for (const [t, at0] of veh) {
      if (!at0) continue;
      const at = { x: at0.x + (vi++) * 7, z: at0.z };
      __step(`araç ${t}`, () => {
        const y = t === 'boat' ? 0 : W.heightAt(at.x + 5, at.z);
        const e = g.ents.add({ type: t, x: at.x + 5, y, z: at.z, rot: 0 });
        if (e.inv) { e.inv.add('lowgrade', 50); e.inv.add('corn', 3); }
        for (let k = 0; k < 8; k++) { __face(e.x, e.y + 0.5, e.z, 2); __tick(2); g.crouch = false; g.computeCtx(); if (g.ctx && g.ctx.type === 'board') break; }
        g.doUse(); __tick(2);
        if (!g.boat) throw new Error(t + ' binilemedi (ctx=' + (g.ctx && g.ctx.type) + ')');
        c.move.y = -1; c.keys.Space = true; __tick(60); c.keys.Space = false; c.move.x = 1; __tick(40); c.move.x = 0; c.move.y = 0; __tick(20);
        g.computeCtx(); g.doUse(); __tick(5); if (g.boat) g.leaveBoat(); __tick(5);
      });
    }
    if (g.rail && g.rail.cart) __step('tren', () => { const e = g.rail.cart; __face(e.x, e.y, e.z, 2); __tick(2); g.computeCtx(); g.doUse(); c.move.y = -1; __tick(80); c.move.y = 0; g.leaveBoat(); __tick(5); });
    __step('balık', () => { g.inv.add('fishing_rod', 1); if (sea) __face(sea.x, 0, sea.z, 6); __tick(5); });
  });

  // 10) kaydet - yeniden yükle - kontrol
  await run('kaydet', () => { app.game.save(); });
  await p.reload(); await p.waitForTimeout(500);
  try {
    const btn = await p.$('text=Devam'); if (btn) await btn.click(); else { await p.click('text=Dünyalar').catch(() => {}); await p.waitForTimeout(300); const w = await p.$('.wl button, .world button'); if (w) await w.click(); }
    await p.waitForFunction(() => window.app && window.app.game && window.app.game.time, null, { timeout: 120000 });
    await p.waitForTimeout(2000);
    await p.evaluate(() => { window.__E = []; window.addEventListener('error', (e) => window.__E.push('[yüklenmiş] ' + e.message)); });
    await p.waitForTimeout(3000);
    errs.push(...await p.evaluate(() => window.__E));
    console.log('yeniden yükleme ok');
  } catch (e) { errs.push('YÜKLEME ' + e.message.split('\n')[0]); }

  // menü ekranları
  try {
    await p.evaluate(() => app.pause()); await p.waitForTimeout(300);
    const btns = await p.$$eval('#pause button', (bs) => bs.map((b) => b.textContent));
    console.log('duraklat düğmeleri: ' + btns.join(', '));
    await p.evaluate(() => app.resume());
  } catch (e) { errs.push('MENÜ ' + e.message.split('\n')[0]); }

  const uniq = [...new Set(errs)];
  console.log('\n==== ' + MODE + ': ' + uniq.length + ' farklı hata ====');
  for (const e of uniq) console.log(e);
  await b.close();
})();
