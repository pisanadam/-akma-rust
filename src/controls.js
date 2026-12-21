// Dokunmatik (joystick + bakış + tuşlar) ve klavye/fare kontrolleri
export class Controls {
  constructor(settings) {
    this.settings = settings;
    this.move = { x: 0, y: 0 };
    this.look = { x: 0, y: 0 };
    this.held = {};
    this.taps = [];
    this.keys = {};
    this.enabled = true;
    this.joyId = null;
    this.lookId = null;
    this.lookLast = null;
    this.locked = false;
    this.isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    this._bind();
  }

  attach(hudEl, canvas) {
    this.hud = hudEl;
    this.canvas = canvas;
    this.joy = hudEl.querySelector('#joy');
    this.knob = hudEl.querySelector('#joy .knob');
    const look = hudEl.querySelector('#look');

    look.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      if (e.pointerType === 'mouse') {
        if (!this.locked && canvas.requestPointerLock) canvas.requestPointerLock();
        return;
      }
      if (this.lookId === null) { this.lookId = e.pointerId; this.lookLast = [e.clientX, e.clientY]; }
    });
    this.joy.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      e.preventDefault();
      this.joyId = e.pointerId;
      this._joyMove(e);
    });
    hudEl.querySelectorAll('[data-btn]').forEach((el) => {
      const b = el.dataset.btn;
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation();
        if (!this.enabled) return;
        this.held[b] = true; this.taps.push(b);
        el.classList.add('down');
        // Tuşa basarken parmağı kaydırarak bakmaya izin ver (saldırı tuşu)
        if (b === 'attack' && this.lookId === null) { this.lookId = e.pointerId; this.lookLast = [e.clientX, e.clientY]; this.lookFromBtn = true; }
      });
      const up = () => { this.held[b] = false; el.classList.remove('down'); };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
      el.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') up(); });
    });
    this._onMove = (e) => {
      if (e.pointerId === this.joyId) this._joyMove(e);
      else if (e.pointerId === this.lookId && this.lookLast) {
        this.look.x += e.clientX - this.lookLast[0];
        this.look.y += e.clientY - this.lookLast[1];
        this.lookLast = [e.clientX, e.clientY];
      }
    };
    this._onUp = (e) => {
      if (e.pointerId === this.joyId) { this.joyId = null; this.move.x = this.move.y = 0; this.knob.style.transform = 'translate(-50%,-50%)'; }
      if (e.pointerId === this.lookId) { this.lookId = null; this.lookLast = null; if (this.lookFromBtn) { this.lookFromBtn = false; this.held.attack = false; hudEl.querySelector('[data-btn=attack]').classList.remove('down'); } }
    };
    window.addEventListener('pointermove', this._onMove, { passive: true });
    window.addEventListener('pointerup', this._onUp);
    window.addEventListener('pointercancel', this._onUp);
  }

  detach() {
    window.removeEventListener('pointermove', this._onMove);
    window.removeEventListener('pointerup', this._onUp);
    window.removeEventListener('pointercancel', this._onUp);
  }

  _joyMove(e) {
    const r = this.joy.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
    let dx = (e.clientX - cx) / R, dy = (e.clientY - cy) / R;
    const m = Math.hypot(dx, dy);
    if (m > 1) { dx /= m; dy /= m; }
    this.move.x = dx; this.move.y = dy;
    this.knob.style.transform = `translate(calc(-50% + ${dx * R * 0.6}px), calc(-50% + ${dy * R * 0.6}px))`;
  }

  _bind() {
    const map = { Space: 'jump', KeyE: 'use', KeyC: 'crouch', Tab: 'inv', KeyI: 'inv', KeyQ: 'craft', KeyR: 'piece', Escape: 'pause', KeyP: 'pause', KeyM: 'map', KeyN: 'nv', KeyX: 'ammo', KeyT: 'chat', Enter: 'chat', KeyO: 'players' };
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
      this.keys[e.code] = true;
      if (e.repeat) return;
      if (map[e.code]) { this.taps.push(map[e.code]); this.held[map[e.code]] = true; if (e.code === 'Tab') e.preventDefault(); }
      if (/^Digit[1-6]$/.test(e.code)) this.taps.push('slot' + (Number(e.code.slice(5)) - 1));
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
      if (map[e.code]) this.held[map[e.code]] = false;
    });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === this.canvas; });
    window.addEventListener('mousemove', (e) => {
      if (this.locked && this.enabled) { this.look.x += e.movementX; this.look.y += e.movementY; }
    });
    window.addEventListener('mousedown', (e) => {
      if (!this.locked || !this.enabled) return;
      if (e.button === 0) { this.held.attack = true; this.taps.push('attack'); }
      if (e.button === 2) this.taps.push('piece');
    });
    window.addEventListener('mouseup', (e) => { if (e.button === 0) this.held.attack = false; });
    window.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('wheel', (e) => { if (this.locked) this.taps.push(e.deltaY > 0 ? 'next' : 'prev'); });
  }

  moveVector() {
    let x = this.move.x, y = this.move.y;
    if (this.keys.KeyW) y -= 1;
    if (this.keys.KeyS) y += 1;
    if (this.keys.KeyA) x -= 1;
    if (this.keys.KeyD) x += 1;
    const m = Math.hypot(x, y);
    if (m > 1) { x /= m; y /= m; }
    const sprint = this.keys.ShiftLeft || this.keys.ShiftRight || Math.hypot(this.move.x, this.move.y) > 0.92;
    return { x, y, sprint };
  }

  consumeLook() { const l = { x: this.look.x, y: this.look.y }; this.look.x = this.look.y = 0; return l; }
  consumeTaps() { const t = this.taps; this.taps = []; return t; }
  reset() {
    this.move.x = this.move.y = 0; this.look.x = this.look.y = 0; this.held = {}; this.taps = [];
    this.joyId = this.lookId = null;
    if (this.knob) this.knob.style.transform = 'translate(-50%,-50%)';
  }
  exitLock() { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); }
}
