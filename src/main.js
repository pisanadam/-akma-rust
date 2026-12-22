// Uygulama girişi: renderer, menü, oyun döngüsü
import * as THREE from 'three';
import { loadSettings } from './settings.js';
import { Controls } from './controls.js';
import { Menu } from './menu.js';
import { Game } from './game.js';
import { initAudio, setVolume, tickAudio, suspendAudio } from './audio.js';
import { installEmojiReplacer } from './icons.js';
import { Joiner, Client, worldArgs } from './netclient.js';
import { openServer } from './nethub.js';

class App {
  constructor() {
    this.settings = loadSettings();
    setVolume(this.settings);
    this.canvas = document.getElementById('c');
    const hq = this.settings.quality === 'high' || this.settings.quality === 'ultra';
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: hq, powerPreference: 'high-performance' });
    this.renderer.autoClear = false;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.controls = new Controls(this.settings);
    this.menu = new Menu(this);
    this.game = null;
    this.last = performance.now();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.resize(), 300));
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.toBack(); else this.toFront(); });
    window.onAppPause = () => this.toBack();
    window.onAppResume = () => this.toFront();
    window.addEventListener('pagehide', () => { if (this.game && this.game.net) this.game.save(); });
    // Arka planda çizim durur: çok oyunculuda dünya yine de işlesin
    setInterval(() => this.bgTick(), 100);
    window.onAppBack = () => this.back();
    window.addEventListener('keydown', (e) => { if (e.code === 'Escape' && !this.game) this.back(); });
    document.getElementById('rotate').querySelector('button').onclick = () => document.body.classList.add('norotate');
    document.body.addEventListener('pointerdown', () => initAudio(), { once: false, passive: true });
    this.resize();
    this.menu.show('main');
    requestAnimationFrame((t) => this.loop(t));
  }

  resize() {
    const pr = Math.max(0.3, Math.min(2.5, Math.min(window.devicePixelRatio || 1, 2) * this.settings.renderScale * (this.dyn || 1)));
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    if (this.game) { this.game.camera.aspect = innerWidth / innerHeight; this.game.camera.updateProjectionMatrix(); }
  }

  applySettings() {
    setVolume(this.settings);
    if (this.game) this.game.applySettings(); else this.resize();
  }

  toBack() {
    suspendAudio(true); const g = this.game; if (!g) return;
    g.save(); if (g.net) g.controls.reset(); else if (!g.dead) this.pause();
  }
  toFront() { suspendAudio(false); this.last = performance.now(); }
  bgTick() {
    const g = this.game, now = performance.now(); if (!g || !g.net || now - this.last < 400) { this.bgT = now; return; }
    let dt = Math.min(1.2, (now - (this.bgT || now)) / 1000); this.bgT = now;
    try { while (dt > 0.001 && this.game === g) { g.update(Math.min(0.1, dt)); dt -= 0.1; } } catch (e) { this.reportError(e); }
  }

  // then: dünya açıldıktan sonra çalışır
  startWorld(meta, data, then) {
    const ld = document.getElementById('loading');
    ld.querySelector('.lt').textContent = data ? 'Dünya yükleniyor…' : 'Dünya oluşturuluyor…';
    ld.classList.add('show');
    this.menu.hide();
    try { if (!window.AndroidApp && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {}); } catch (e) { /* */ }
    try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* */ }
    setTimeout(() => {
      try {
        this.game = new Game(this, meta, data);
        document.body.classList.add('ingame');
        this.resize();
        this.last = performance.now();
        if (then) then(this.game);
      } catch (err) {
        console.error(err);
        if (this.game) { try { this.game.dispose(); } catch (e) { /* */ } }
        this.clearHud(); this.game = null;
        alert('Dünya yüklenemedi: ' + err.message);
        this.menu.show('main');
      }
      ld.classList.remove('show');
    }, 80);
  }

  // ---------- Çok oyunculu ----------
  joinServer(addr, pass) {
    const M = this.menu, a = { ip: addr.ip, port: addr.port }; if (this.joiner) this.joiner.cancel();
    const j = this.joiner = new Joiner(a, pass || '', {
      state: (st, name) => M.waitState({ fresh: st === 'connect', st, name, addr: a, join: this.joiner || null, fail: null }),
      fail: (r, x) => M.waitState({ fresh: true, addr: a, pass: r === 'pass' ? '' : j.pass, fail: M.failText(r, x) }),
      world: (w, jn) => {
        let args; try { args = worldArgs(w); } catch (e) { jn.fail('lost'); return; }
        this.startWorld(args.meta, args.data, (g) => { new Client(g, jn, w); g.hud.notify(`🌐 <b>${jn.title}</b> sunucusuna katıldın · 💬 sohbet, 👥 oyuncular`, 'big'); });
      },
    });
    if (M.wst) M.wst.join = j;
  }
  openLan(opts) {
    const g = this.game; if (!g || g.net) return;
    this.menu.hidePause(); this.menu.hide(); g.paused = false; this.controls.reset();
    openServer(g, opts, () => { if (this.game === g) g.hud.notify('⚠️ Sunucu kapandı. Dünya tek kişilik olarak sürüyor.', 'warn'); }).then((h) => {
      if (this.game !== g) { h.close(); return; }
      g.hud.notify(`🏠 Sunucu açıldı: <b>${h.title}</b>${opts.addr.length ? `<br>Yerel ağ adresi: <b>${opts.addr[0]}:${opts.port}</b>` : ` · port ${opts.port}`}<br>${opts.mode === 'ask' ? 'Katılmak isteyenler ekranda belirecek.' : opts.mode === 'pass' ? 'Katılmak için şifre gerekir.' : 'Herkes katılabilir.'}`, 'big');
      h.system(`Sunucu açık · ${opts.addr.length ? opts.addr.map((x) => x + ':' + opts.port).join(', ') : 'port ' + opts.port}`);
    }).catch((e) => { console.error(e); if (this.game === g) g.hud.notify(`⚠️ Sunucu açılamadı: ${e.message}`, 'warn'); });
  }
  closeLan() { const g = this.game; if (g && g.net && !g.isClient) { g.save(); g.net.close(); g.net = null; g.hud.notify('🏠 Sunucu kapatıldı'); } }
  // Sunucuyla bağlantı bitti: menüye dön, yeniden bağlanmayı öner
  netLost(addr, r, x) {
    if (!this.game) return; this.game.net = null; this.leaveGame();
    this.menu.waitState({ fresh: true, addr, title: 'Bağlantı kesildi', fail: this.menu.failText(r, x) });
  }
  clearHud() {
    document.body.classList.remove('ingame'); document.getElementById('hud').innerHTML = '';
    for (const id of ['panel', 'popup', 'death']) document.getElementById(id).classList.remove('show');
  }
  leaveGame() {
    this.game.dispose(); this.game = null; this.clearHud(); this.menu.hidePause();
    this.renderer.setClearColor('#000'); this.renderer.clear();
  }

  pause() {
    if (!this.game || this.game.paused) return;
    this.game.paused = true;
    this.controls.exitLock();
    this.controls.reset();
    this.menu.showPause();
  }

  showPause() { if (this.game) this.menu.showPause(); }

  resume() {
    if (!this.game) return;
    this.menu.hidePause();
    this.menu.hide();
    this.game.paused = false;
    this.controls.reset();
    this.last = performance.now();
  }

  exitToMenu() {
    if (!this.game) return;
    this.game.save();
    this.leaveGame();
    this.menu.show('main');
  }

  back() {
    const ed = document.getElementById('editor');
    if (ed.classList.contains('show')) { ed.querySelector('#ed-save').click(); return; }
    if (this.game) {
      const g = this.game;
      if (g.hud.isOpen()) g.hud.close();
      else if (g.hud.popupOpen()) g.hud.hidePopup();
      else if (this.menu.el.classList.contains('show')) this.menu.back();
      else if (g.paused) this.resume();
      else this.pause();
      return;
    }
    if (this.menu.screen === 'waiting' && this.joiner) this.joiner.cancel();
    if (this.menu.screen !== 'main') this.menu.show(['serverForm', 'direct', 'hostNew', 'waiting'].includes(this.menu.screen) ? 'multi' : ['backupOut', 'backupIn'].includes(this.menu.screen) ? 'worlds' : 'main');
    else if (window.AndroidApp) window.AndroidApp.exit();
  }

  reportError(e) {
    console.error(e);
    const key = String(e && e.message);
    this.errSeen = this.errSeen || new Set();
    if (this.errSeen.has(key) || !this.game || !this.game.hud) return;
    this.errSeen.add(key);
    try { this.game.hud.notify(`⚠️ Bir hata oluştu: ${key.slice(0, 120)} — lütfen bildir`, 'warn'); } catch (er) { /* */ }
  }

  loop(t) {
    requestAnimationFrame((tt) => this.loop(tt));
    const cap = this.settings.fpsCap;
    if (cap && t - this.last < 1000 / cap - 2) return;
    const dt = Math.min(0.05, Math.max(0.001, (t - this.last) / 1000));
    this.last = t;
    // Otomatik çözünürlük: FPS düşükse çözünürlüğü azalt, yüksekse geri artır
    if (this.game && this.settings.autoRes && !this.game.paused) {
      this.fpsAcc = (this.fpsAcc || 0) + dt; this.fpsN = (this.fpsN || 0) + 1;
      if (this.fpsAcc >= 2.5) {
        const fps = this.fpsN / this.fpsAcc, target = cap ? cap * 0.85 : 27;
        const d0 = this.dyn || 1;
        if (fps < target && d0 > 0.6) this.dyn = Math.max(0.6, d0 - 0.1);
        else if (fps > (cap ? cap * 0.97 : 50) && d0 < 1) this.dyn = Math.min(1, d0 + 0.05);
        if (this.dyn !== d0) this.resize();
        this.fpsAcc = 0; this.fpsN = 0;
      }
    }
    if (this.game) {
      // beklenmedik bir hata oyunu dondurmasın: çizmeye devam et, oyuncuya bir kez bildir
      try { this.game.update(dt); } catch (e) { this.reportError(e); }
      try { if (this.game) this.game.render(); } catch (e) { this.reportError(e); }
    } else tickAudio(null, dt);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  try { installEmojiReplacer(document.body); window.app = new App(); } catch (e) {
    document.body.innerHTML = `<div style="color:#fff;padding:20px;font-family:sans-serif">Başlatılamadı: ${e.message}<br>WebGL destekli bir tarayıcı gerekiyor.</div>`;
  }
});
