// Ağdaki başka bir oyuncu: ana cihazda yapay zekâ/tuzakların hedefi, herkeste görünen karakter.
import * as THREE from 'three';
import { Avatar } from './avatar.js';
import { ITEMS } from './items.js';
import { num, int, hasItem, safeStr } from './netutil.js';
import { SKINS } from './skins.js';

export const COLORS = ['#ffd98a', '#7fd0ff', '#9ce07a', '#ff9a86', '#d8a0ff', '#ffb45a', '#7af0d8', '#ff8ac0', '#c8d06a', '#a0b8ff'];
export const colOf = (pid) => COLORS[pid % COLORS.length];
// Durum bitleri
export const F = { crouch: 1, sprint: 2, water: 4, under: 8, dead: 16, wounded: 32, fly: 64, safe: 128, creative: 256, light: 512, ground: 1024, spawn: 2048, noise: 4096 };
const DELAY = 130; // ms: iki konum arasında yumuşak geçiş için bekleme

// Yerel oyuncunun ağa giden durumu
export function packSelf(g, sw) {
  let f = 0;
  if (g.crouch) f |= F.crouch; if (g.sprinting) f |= F.sprint; if (g.inWater) f |= F.water; if (g.underwater) f |= F.under; if (g.dead) f |= F.dead; if (g.wounded) f |= F.wounded;
  if (g.flying) f |= F.fly; if (g.inSafe) f |= F.safe; if (g.creative) f |= F.creative; if (g.onGround) f |= F.ground; if (g.spawnT > 0) f |= F.spawn; if (g.noise > 20) f |= F.noise;
  const it = g.held(); if (it && (it.id === 'torch' || (it.att && it.att.includes('flash')))) f |= F.light;
  const r = (v) => Math.round(v * 100) / 100, P = g.pos;
  return [r(P.x), r(P.y), r(P.z), r(Math.atan2(Math.sin(g.yaw), Math.cos(g.yaw))), r(g.pitch), f, sw];
}
export function packInfo(g, keyOf) {
  const it = g.dead ? null : g.held();
  return { h: it ? it.id : 0, k: (it && it.sk) || 0, w: g.wear.s.map((x) => (x ? [x.id, x.sk || 0] : 0)), b: g.boat ? keyOf(g.boat) : 0, s: g.boat ? g.seat || 0 : 0, hp: Math.round(g.hp / 5) * 5 };
}
export function cleanState(a) {
  if (!Array.isArray(a) || a.length < 7) return null;
  return [num(a[0], -4000, 4000), num(a[1], -200, 400), num(a[2], -4000, 4000), num(a[3], -7, 7), num(a[4], -1.6, 1.6), int(a[5], 0, 65535), int(a[6], 0, 1e9)];
}
export function cleanInfo(i) {
  if (!i || typeof i !== 'object') return null;
  const sk = (k) => (typeof k === 'string' && Object.prototype.hasOwnProperty.call(SKINS, k) ? k : 0);
  return { h: hasItem(i.h) ? i.h : 0, k: sk(i.k), w: [0, 1, 2, 3].map((n) => { const q = Array.isArray(i.w) ? i.w[n] : 0; return Array.isArray(q) && hasItem(q[0]) ? [q[0], sk(q[1])] : 0; }), b: typeof i.b === 'string' ? safeStr(i.b, 12) : int(i.b, 0, 2e9), s: int(i.s, 0, 8), hp: int(i.hp, 0, 100) };
}

export class RemotePlayer {
  constructor(net, pid, name) {
    this.net = net; this.g = net.g; this.pid = pid; this.name = name; this.isRemote = true;
    this.pos = new THREE.Vector3(0, -500, 0); this.vel = new THREE.Vector3(); this.yaw = 0; this.pitch = 0; this.eyeH = 1.62;
    this.crouch = this.sprinting = this.inWater = this.underwater = this.dead = this.wounded = this.flying = this.inSafe = this.creative = this.light = this.onGround = false;
    this.noise = 0; this.boat = null; this.seat = 0; this.hpv = 100; this.ping = 0;
    this.buf = []; this.st = null; this.info = null; this.sw = 0; this.seen = false; this.stepD = 0;
    this.col = colOf(pid);
    this.av = new Avatar(this.g.scene, this.g.vm, name, this.col); this.av.g.visible = false;
  }
  push(a) {
    const now = performance.now(), L = this.buf[this.buf.length - 1];
    // ağ dalgalanmasında örnekler üst üste gelmesin
    const t = L && now - L.t < 400 ? Math.max(now - 40, L.t + 30) : now;
    this.st = a; this.buf.push({ t, a }); if (this.buf.length > 12) this.buf.shift();
    const f = a[5];
    this.crouch = !!(f & F.crouch); this.sprinting = !!(f & F.sprint); this.inWater = !!(f & F.water); this.underwater = !!(f & F.under); this.wounded = !!(f & F.wounded); this.flying = !!(f & F.fly);
    this.inSafe = !!(f & F.safe); this.creative = !!(f & F.creative); this.light = !!(f & F.light); this.onGround = !!(f & F.ground); this.spawn = !!(f & F.spawn);
    if (f & F.noise) this.noise = 60;
    const d = !!(f & F.dead); if (d && !this.dead) this.deadT = 0; this.dead = d;
    if (!this.seen) { this.seen = true; this.pos.set(a[0], a[1], a[2]); this.yaw = a[3]; }
    if (a[6] !== this.sw) { if (this.sw) this.av.swing(); this.sw = a[6]; }
  }
  setInfo(i) {
    this.info = i; this.hpv = i.hp; this.seat = i.s;
    this.av.setGear(i.w); this.av.setItem(i.h || null, i.k || null);
  }
  update(dt) {
    const g = this.g, P = this.pos, i = this.info;
    this.noise = Math.max(0, this.noise - dt * 20);
    this.eyeH = this.wounded ? 0.45 : this.crouch ? 1.05 : 1.62;
    this.boat = i && i.b ? this.net.sync.byKey(i.b) || null : null;
    const ox = P.x, oy = P.y, oz = P.z;
    if (this.buf.length) {
      const T = performance.now() - DELAY, B = this.buf; let k = B.length - 1;
      while (k > 0 && B[k].t > T) k--;
      const A = B[k], C = B[Math.min(B.length - 1, k + 1)], q = C.t > A.t ? Math.max(0, Math.min(1, (T - A.t) / (C.t - A.t))) : 1;
      const far = Math.hypot(C.a[0] - A.a[0], C.a[1] - A.a[1], C.a[2] - A.a[2]) > 25, w = far ? 1 : q;
      P.set(A.a[0] + (C.a[0] - A.a[0]) * w, A.a[1] + (C.a[1] - A.a[1]) * w, A.a[2] + (C.a[2] - A.a[2]) * w);
      const d = C.a[3] - A.a[3]; this.yaw = A.a[3] + Math.atan2(Math.sin(d), Math.cos(d)) * w; this.pitch = A.a[4] + (C.a[4] - A.a[4]) * w;
    }
    const b = this.boat;
    if (b) { const o = this.net.seatPos(b, this.seat); P.set(o[0], o[1], o[2]); if (!this.seat) this.yaw = b.rot || 0; }
    if (dt > 0) { const jump = Math.hypot(P.x - ox, P.z - oz) > 20, K = Math.min(1, dt * 12), V = this.vel; if (jump) V.set(0, 0, 0); else { V.x += ((P.x - ox) / dt - V.x) * K; V.y += ((P.y - oy) / dt - V.y) * K; V.z += ((P.z - oz) / dt - V.z) * K; } }
    // görünüm
    this.deadT = this.dead ? (this.deadT || 0) + dt : 0;
    const c = g.camera.position, dist = Math.hypot(c.x - P.x, c.z - P.z), A = this.av;
    A.g.visible = this.seen && dist < g.s.viewDist + 20 && !(this.dead && this.deadT > 5);
    if (A.g.visible) {
      const sit = !!b && !['balloon', 'boat'].includes(b.type);
      A.update(dt, { pos: P, yaw: this.yaw, pitch: this.pitch, vel: this.vel, crouch: this.crouch, dead: this.dead, wounded: this.wounded, sit, inWater: this.inWater && !b, sprinting: this.sprinting }, c, this.net.pvp ? 28 : 220, !this.net.pvp);
    }
    if (!b && !this.dead && this.onGround && !this.flying && dist < 32) {
      this.stepD += Math.hypot(this.vel.x, this.vel.z) * dt;
      if (this.stepD > (this.sprinting ? 2.3 : this.crouch ? 1.5 : 1.8)) {
        this.stepD = 0; const hard = P.y > g.world.heightAt(P.x, P.z) + 0.12 || g.metro.inside(P.x, P.y + 0.5, P.z);
        g.sfxAt('step_' + (hard && P.y < g.world.heightAt(P.x, P.z) - 1 ? 'stone' : g.surface(P.x, P.y, P.z, hard)), P.x, P.y, P.z, this.crouch ? 0.25 : this.sprinting ? 1 : 0.7, 30);
      }
    }
  }
  height() { return this.dead ? 0.4 : this.wounded ? 0.75 : this.boat ? 1.3 : this.crouch ? 1.2 : 1.8; }
  // ---- Ana cihazdaki oyunun çağırdığı işlevler: karşı cihaza iletilir ----
  damage(x, flash = true, armored = false, kind = '', src = null) {
    if (this.dead || !this.net.toPlayer) return;
    const s = src ? { h: src.head ? 1 : 0, p: src.pierce ? 1 : 0, f: src.fire || 0, by: src.by == null ? undefined : typeof src.by === 'string' ? src.by : src.by.pid, n: typeof src.by === 'string' ? 1 : 0 } : 0;
    this.net.toPlayer(this, ['dm', Math.round(x * 10) / 10, flash ? 1 : 0, armored ? 1 : 0, kind, s]);
  }
  notify(t, cls) { if (this.net.toPlayer) this.net.toPlayer(this, ['n', t, cls || '']); }
  give(id, n, proto = null) { n = Math.round(n); if (n > 0 && this.net.toPlayer && ITEMS[id]) this.net.toPlayer(this, ['gv', Object.assign({}, proto || {}, { id, n })]); }
  credit(kind, type, src) { if (this.net.toPlayer) this.net.toPlayer(this, ['cr', kind, typeof type === 'number' || typeof type === 'string' ? type : 0, src && typeof src === 'object' ? { head: src.head ? 1 : 0, dist: src.dist || 0 } : typeof src === 'number' ? src : 0]); }
  dispose() { this.av.dispose(); }
}
