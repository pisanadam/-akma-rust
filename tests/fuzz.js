const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 860, height: 400 }, hasTouch: true });
  const errs = new Set();
  p.on('pageerror', e => errs.add('PAGEERR ' + e.message + ' ' + (e.stack||'').split('\n').slice(1,3).join('|')));
  p.on('console', m => { if (m.type() === 'error') errs.add('ERR ' + m.text()); });
  await p.goto('file:///home/user/-akma-rust/dist/index.html');
  await p.waitForTimeout(400);
  await p.click('text=Yeni Dünya'); await p.click('#nw-go');
  await p.waitForFunction(() => window.app && window.app.game, null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  const r = await p.evaluate(async () => {
    const g = app.game; const sleep = (t) => new Promise(r => setTimeout(r, t));
    const { ITEMS } = window.__yaban || {};
    const ids = Object.keys(g.inv.constructor.ITEMS || {});
    return ids.length;
  });
  // give all items via craft list in hud: use RECIPES ids + extra
  await p.evaluate(async () => {
    const g = app.game; const sleep = (t) => new Promise(r => setTimeout(r, t));
    const all = ['rock','torch','hatchet','pickaxe','hatchet_metal','pickaxe_metal','machete','spear','bow','arrow','pistol','ammo_pistol','shotgun','ammo_shell','rifle','ammo_rifle','hammer','plan','campfire','furnace','workbench','box','box_large','door','door_metal','sleepbag','planter','watercatch','cupboard','seed_hemp','seed_corn','bomb_can','satchel','c4','codelock','fishing_rod','boat','raw_meat','fish_raw','corn','bandage','medkit','wood','stone','metal_frag','cloth','burlap_shirt','hide_vest','metal_mask'];
    g.inv.s = g.inv.s.map(()=>null);
    for (const id of all) g.inv.add(id, id.startsWith('ammo')||id==='arrow'||['wood','stone','metal_frag','cloth'].includes(id)?100:3);
    g.onInvChanged(); g.hp=100;
  });
  const taps = ['attack','use','jump','crouch','piece','map','inv','craft','next','prev','slot0','slot1','slot2','slot3','slot4','slot5'];
  for (let round = 0; round < 260; round++) {
    await p.evaluate(async ({ taps, round }) => {
      const g = app.game, c = app.controls;
      if (g.hud.isOpen() && Math.random()<0.7) g.hud.close();
      if (g.hud.popupOpen() && Math.random()<0.7) g.hud.hidePopup();
      // rotate inventory into hotbar
      if (round % 4 === 0) { const i = 6 + Math.floor(Math.random()*24); const t=g.inv.s[i]; g.inv.s[i]=g.inv.s[round%6]; g.inv.s[round%6]=t; g.onInvChanged(); }
      g.hp = Math.max(g.hp, 60); g.food=80; g.water=80;
      if (g.dead) g.respawn && g.respawn();
      c.held.attack = Math.random() < 0.4;
      c.keys.KeyW = Math.random()<0.5; c.keys.KeyA = Math.random()<0.2;
      c.look.x += (Math.random()-0.5)*200; c.look.y += (Math.random()-0.5)*60;
      for (let k=0;k<2;k++) c.taps.push(taps[Math.floor(Math.random()*taps.length)]);
      if (round % 37 === 0) { g.weather.set(['rain','storm','fog','clear'][round%4]); }
      if (round === 50) g.airdrops.next = 0;
      if (round === 80) { g.time.total += 0; }
    }, { taps, round });
    await p.waitForTimeout(120);
    if (round === 130) {
      // save & reload world
      await p.evaluate(() => app.game.save());
    }
  }
  await p.evaluate(() => { app.game.save(); });
  console.log([...errs].join('\n') || 'no errors');
  await b.close();
})();
