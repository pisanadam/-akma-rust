// Menüler ve gerçek dokunmatik arayüz taraması
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 860, height: 400 }, hasTouch: true, isMobile: true });
  const errs = [];
  p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).map((s) => s.trim()).join('|')));
  p.on('console', (m) => { if (m.type() === 'error') errs.push('CONSOLE ' + m.text().slice(0, 300)); });
  p.on('dialog', (d) => { errs.push('DIALOG ' + d.message()); d.dismiss(); });
  await p.goto('file://' + require('path').resolve(__dirname, 'out/test.html')); await p.waitForTimeout(400);
  await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
  // menü ekranlarındaki tüm düğmeler (yıkıcı olanlar hariç)
  const clickAllIn = async (label) => {
    const n = await p.$$eval('#menu button, #menu [data-go], #menu [data-v], #menu input, #menu select', (els) => els.length);
    for (let i = 0; i < n; i++) {
      const info = await p.evaluate((i) => {
        const el = document.querySelectorAll('#menu button, #menu [data-go], #menu [data-v], #menu input, #menu select')[i];
        if (!el) return null;
        const t = (el.dataset.go || el.dataset.v || el.id || el.textContent || '').trim().slice(0, 30);
        if (/exit|del|Sil|play|nw-go|upd|cont|Oyna|Çık|Yükle|Devam|Sıfırla|reset/i.test(t + (el.dataset.del || '') + (el.dataset.play || '') + el.className)) return 'skip ' + t;
        if (el.tagName === 'INPUT' && el.type === 'range') { el.value = el.max; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); el.value = el.min; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); return 'range ' + t; }
        if (el.tagName === 'INPUT' && el.type === 'checkbox') { el.click(); el.click(); return 'cb ' + t; }
        if (el.tagName === 'SELECT') { for (const o of el.options) { el.value = o.value; el.dispatchEvent(new Event('change', { bubbles: true })); } return 'sel ' + t; }
        if (el.tagName === 'INPUT') return 'inp ' + t;
        if (el.dataset.go) return 'nav ' + t; // ekran değiştirenleri ayrı gez
        el.click(); return 'click ' + t;
      }, i);
      if (info === null) break;
    }
    console.log(label + ': ' + n + ' öğe');
  };
  for (const scr of ['main', 'worlds', 'newWorld', 'settings', 'howto']) {
    await p.evaluate((s) => app.menu.show(s), scr); await p.waitForTimeout(150);
    await clickAllIn('ekran ' + scr);
    await p.evaluate((s) => app.menu.show(s), scr); await p.waitForTimeout(100);
  }
  // kalite ön ayarları
  await p.evaluate(() => app.menu.show('settings'));
  const presets = await p.$$eval('#menu [data-v]', (els) => els.length);
  for (let i = 0; i < presets; i++) { await p.evaluate((i) => { const el = document.querySelectorAll('#menu [data-v]')[i]; if (el) el.click(); }, i); await p.waitForTimeout(50); }
  // düzen düzenleyicisi
  await p.evaluate(() => { try { app.menu.openEditor(); } catch (e) { throw e; } }); await p.waitForTimeout(300);
  await p.evaluate(() => { const ed = document.getElementById('editor'); const bs = ed.querySelectorAll('button'); for (const b of bs) if (!/save|kaydet/i.test(b.id + b.textContent)) b.click(); const s = ed.querySelector('#ed-save'); if (s) s.click(); });
  // dünya boyutları: her boyut + ayarlarla dünya kur
  await p.evaluate(() => { localStorage.setItem('__keep', '1'); });
  const sizes = await p.evaluate(() => { app.menu.show('newWorld'); const s = document.querySelector('#nw-size'); return s ? (s.tagName === 'SELECT' ? [...s.options].map((o) => o.value) : [...s.querySelectorAll('[data-v]')].map((o) => o.dataset.v)) : []; });
  console.log('boyutlar: ' + sizes.join(','));
  for (const sz of sizes) {
    await p.evaluate((sz) => { app.menu.show('newWorld'); const s = document.querySelector('#nw-size'); if (s.tagName === 'SELECT') { s.value = sz; s.dispatchEvent(new Event('change', { bubbles: true })); } else s.querySelector(`[data-v="${sz}"]`).click(); }, sz);
    await p.click('#nw-go');
    await p.waitForFunction(() => window.app && window.app.game && window.app.game.time, null, { timeout: 180000 });
    await p.waitForTimeout(1500);
    // gerçek dokunmalarla 25 sn oyna
    const btns = await p.$$eval('#hud .btn[data-btn], #hud [data-id]', (els) => els.map((e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, e.dataset.btn || e.dataset.id]; }).filter((x) => x[0] > 0));
    for (let k = 0; k < 120; k++) {
      const [x, y, id] = btns[Math.floor(Math.random() * btns.length)];
      if (id === 'pause' || id === 'full') continue;
      await p.touchscreen.tap(x, y);
      if (Math.random() < 0.3) await p.touchscreen.tap(200 + Math.random() * 500, 50 + Math.random() * 300);
      await p.waitForTimeout(60);
      if (k % 10 === 0) await p.evaluate(() => { const g = app.game; if (g.hud.isOpen()) { const bs = document.querySelectorAll('#panel [data-tab], #panel [data-r], #panel .slot[data-k]'); const b = bs[Math.floor(Math.random() * bs.length)]; if (b) { b.click(); b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); } } if (g.hud.popupOpen()) { const bs = document.querySelectorAll('#popup [data-p]'); const b = bs[Math.floor(Math.random() * bs.length)]; if (b && !/demolish/.test(b.dataset.p)) b.click(); } if (g.dead) { const d = document.querySelector('#death button'); if (d) d.click(); } });
    }
    await p.evaluate(() => app.pause()); await p.waitForTimeout(200);
    await p.evaluate(() => { for (const b of document.querySelectorAll('#pause button')) if (/Ayarlar|Nasıl/.test(b.textContent)) { b.click(); app.menu.back && app.menu.back(); } });
    await p.evaluate(() => app.resume());
    await p.evaluate(() => app.exitToMenu()); await p.waitForTimeout(400);
    console.log('boyut ' + sz + ' tamam');
  }
  // dünyalar listesinden geri yükle
  await p.evaluate(() => app.menu.show('worlds')); await p.waitForTimeout(200);
  const pl = await p.$('[data-play]'); if (pl) { await pl.click(); await p.waitForFunction(() => window.app && window.app.game && window.app.game.time, null, { timeout: 180000 }); await p.waitForTimeout(2000); console.log('yükleme tamam'); }
  const uniq = [...new Set(errs)];
  console.log('==== arayüz: ' + uniq.length + ' hata ====');
  for (const e of uniq) console.log(e);
  await b.close();
})();
