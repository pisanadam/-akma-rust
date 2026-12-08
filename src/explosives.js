// Patlayıcılar (atılabilir) ve haydut baskınları
import * as THREE from 'three';
import { ITEMS } from './items.js';
import { GRADES } from './building.js';
import { sfx } from './audio.js';

const GMULT = { twig: 4, wood: 1.6, stone: 1, metal: 0.6 };

export const ENT_HP = { wall_high_wood: 500, wall_high_stone: 1500, barricade: 250, autoturret: 400, ladder: 150, beartrap: 150, gate_high_wood: 500, gate_high_stone: 1500, sign: 100, torch_holder: 80, stash: 60 };
export class Explosives {
  constructor(game) {
    this.g = game;
    this.list = [];
    this.mats = {
      can: new THREE.MeshLambertMaterial({ color: '#8a8478' }),
      bag: new THREE.MeshLambertMaterial({ color: '#6b5a3a', flatShading: true }),
      c4: new THREE.MeshLambertMaterial({ color: '#c8c0a0' }),
      led: new THREE.MeshBasicMaterial({ color: '#ff3020' }),
      flash: new THREE.MeshBasicMaterial({ color: '#ffd070', transparent: true, opacity: 0.9, depthWrite: false }),
    };
    this.flashes = [];
  }
  mesh(id) {
    const g = new THREE.Group();
    let m;
    if (id === 'bomb_can') m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 8), this.mats.can);
    else if (id === 'satchel') m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.14), this.mats.bag);
    else if (id === 'rocket') m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 8).rotateX(Math.PI / 2), this.mats.can);
    else if (id === 'grenade') m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), this.mats.bag);
    else if (id === '_blast') m = new THREE.Object3D();
    else m = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.2), this.mats.c4);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.04), this.mats.led); led.position.y = 0.11;
    g.add(m, led); g.led = led;
    this.g.scene.add(g);
    return g;
  }
  // Atış
  throw(from, vel, id, owner = 'player') {
    const T = ITEMS[id] ? ITEMS[id].throw || ITEMS[id].proj : null;
    const e = { id, T, p: from.clone(), v: vel.clone(), fuse: T.fuse * (0.85 + Math.random() * 0.3), stuck: false, owner, mesh: this.mesh(id) };
    e.mesh.position.copy(e.p);
    this.list.push(e);
    sfx('swing');
    return e;
  }
  // Anında patlama (mayın vb.)
  blast(pt, T, owner = 'trap') {
    const e = { id: '_blast', T, p: pt.clone(), v: new THREE.Vector3(), fuse: 0, stuck: true, owner, mesh: this.mesh('_blast') };
    e.mesh.led = e.mesh.led || new THREE.Object3D();
    this.explode(e);
  }
  // Yapıya yapıştır (haydutlar kullanır)
  plant(pt, id) {
    const e = this.throw(pt, new THREE.Vector3(), id, 'raider');
    e.stuck = true;
    return e;
  }
  update(dt) {
    const g = this.g;
    for (const e of this.list.slice()) {
      e.fuse -= dt;
      e.mesh.led.visible = Math.sin(e.fuse * (e.fuse < 1.5 ? 30 : 10)) > 0;
      if (!e.stuck) {
        e.v.y -= 14 * dt * (e.T.grav != null ? e.T.grav : 1);
        if (e.T.impact) {
          if (Math.random() < 0.6) g.particles.burst(e.p.clone(), '#c8c0b0', 1);
          // hayvana çarpma
          const an = g.animals.list.find((a) => !a.dead && Math.hypot(a.x - e.p.x, a.z - e.p.z) < a.D.r + 0.3 && e.p.y > a.y && e.p.y < a.y + a.D.h + 0.2);
          if (an) { this.explode(e); continue; }
        }
        const step = e.v.clone().multiplyScalar(dt), L = step.length();
        if (L > 0) {
          const d = step.clone().divideScalar(L);
          const hb = g.building.rayCast(e.p, d, L) || g.monuments.rayCast(e.p, d, L);
          if (hb && e.T.impact) { e.p.copy(hb.point).addScaledVector(hb.n, 0.1); this.explode(e); continue; }
          if (hb) {
            e.p.copy(hb.point).addScaledVector(hb.n, 0.08);
            if (e.T.stick) { e.stuck = true; e.v.set(0, 0, 0); sfx('thud', 0.4); }
            else { const n = hb.n; const dot = e.v.dot(n); e.v.addScaledVector(n, -2 * dot).multiplyScalar(0.35); }
          } else e.p.add(step);
          const h = g.world.heightAt(e.p.x, e.p.z);
          if (e.T.impact && (e.p.y < h + 0.08 || e.p.y < -0.2)) { e.p.y = Math.max(e.p.y, h + 0.1); this.explode(e); continue; }
          if (e.p.y < h + 0.08) { e.p.y = h + 0.08; e.v.y = Math.abs(e.v.y) * 0.25; e.v.x *= 0.6; e.v.z *= 0.6; if (e.T.stick || e.v.length() < 0.5) { e.stuck = true; } }
        }
        e.mesh.position.copy(e.p);
        if (e.T.impact) e.mesh.lookAt(e.p.x + e.v.x, e.p.y + e.v.y, e.p.z + e.v.z);
        else e.mesh.rotation.x += dt * 6;
      }
      if (e.fuse <= 0) {
        if (e.T.dud && Math.random() < e.T.dud) { e.fuse = 2 + Math.random() * 2; e.T = Object.assign({}, e.T, { dud: 0 }); g.hud.notify('💨 Fitil söndü… yeniden tutuşuyor!', 'warn'); continue; }
        this.explode(e);
      }
    }
    for (const f of this.flashes.slice()) {
      f.t -= dt; f.m.scale.setScalar(f.r * (1.4 - f.t * 2)); f.m.material.opacity = Math.max(0, f.t * 3);
      if (f.t <= 0) { g.scene.remove(f.m); this.flashes = this.flashes.filter((x) => x !== f); }
    }
  }
  explode(e) {
    const g = this.g, T = e.T, P = e.p;
    this.count = (this.count || 0) + 1; this.byOwner = this.byOwner || {}; this.byOwner[e.owner] = (this.byOwner[e.owner] || 0) + 1;
    g.scene.remove(e.mesh);
    this.list = this.list.filter((x) => x !== e);
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), this.mats.flash.clone());
    m.position.copy(P); g.scene.add(m);
    this.flashes.push({ m, t: 0.4, r: T.r });
    g.particles.burst(P, '#5a4a3a', 18); g.particles.burst(P, '#ffb040', 10);
    const dp = Math.hypot(g.pos.x - P.x, g.pos.y + 1 - P.y, g.pos.z - P.z);
    sfx('shotgun', Math.max(0.15, 1.6 - dp / 60)); sfx('thud', Math.max(0.1, 1.2 - dp / 60));
    g.flashT = Math.max(g.flashT || 0, dp < 20 ? 0.12 : 0);
    g.shake = Math.max(g.shake || 0, Math.max(0, 1 - dp / 25) * 0.4);
    // yapılar
    const broken = [];
    for (const p of g.building.pieces) {
      const cy = p.y + 1.5;
      const d = Math.hypot(p.x - P.x, (cy - P.y) * 0.7, p.z - P.z);
      if (d > T.r + 1.6) continue;
      const k = Math.max(0.25, 1 - Math.max(0, d - 1.6) / T.r);
      const mult = p.t === 'door' || p.t === 'shutter' ? (p.g === 'metal' ? 0.7 : 1.6) : p.t === 'garage' || p.t === 'bars' ? 0.8 : GMULT[p.g] || 1;
      p.hp -= T.build * k * mult;
      if (p.hp <= 0) broken.push(p);
    }
    if (broken.length) {
      for (const p of broken) g.building.remove(p);
      const extra = g.building.collapseUnsupported();
      sfx('break');
      g.particles.burst(P, '#a08458', 16);
      if (e.owner === 'raider') g.hud.notify(`💥 Baskıncılar ${broken.length + extra.length} yapı parçanı yıktı!`, 'warn');
    }
    // savunma yapıları (yüksek duvar, barikat, taret)
    for (const en of g.ents.list.slice()) {
      const mx = ENT_HP[en.type]; if (!mx) continue;
      const d = Math.hypot(en.x - P.x, en.z - P.z);
      if (d > T.r + 2) continue;
      if (en.hp == null) en.hp = mx;
      en.hp -= T.build * Math.max(0.25, 1 - Math.max(0, d - 2) / T.r);
      if (en.hp <= 0) { g.ents.remove(en); g.particles.burst(new THREE.Vector3(en.x, en.y + 1, en.z), '#8a7a60', 16); sfx('break'); }
    }
    // canlılar
    for (const a of g.animals.list) {
      if (a.dead) continue;
      const d = Math.hypot(a.x - P.x, a.y + 0.8 - P.y, a.z - P.z);
      if (d < T.r) g.animals.damage(a, T.dmg * (1 - d / T.r), g);
    }
    if (dp < T.r) g.damage(T.dmg * (1 - dp / T.r), true, true, 'explosion');
    if (g.tank && g.tank.t && e.owner !== 'tank') { const t = g.tank.t; const dh = Math.hypot(t.x - P.x, t.y + 1.2 - P.y, t.z - P.z); if (dh < T.r + 3) g.tank.damage(T.build * 0.6 * (1 - dh / (T.r + 3)) + 30); }
    if (g.attackHeli && g.attackHeli.h && e.owner !== 'heli') { const h = g.attackHeli.h; const dh = Math.hypot(h.x - P.x, h.y - P.y, h.z - P.z); if (dh < T.r + 3) g.attackHeli.damage(T.build * 1.2 * (1 - dh / (T.r + 3)) + 60); }
    // varil/kaynak
    g.world.nearby(P.x, P.z, T.r, (r) => { if (r.alive && r.kind === 'barrel' && Math.hypot(r.x - P.x, r.z - P.z) < T.r) { r.amt = 0; g.breakBarrel && g.breakBarrel(r); } });
  }
  clear() { for (const e of this.list) this.g.scene.remove(e.mesh); this.list = []; }
}

// Gece baskınları: üssün varsa haydutlar gelip duvarları patlatabilir
export class Raids {
  constructor(game) { this.g = game; this.next = game.time.total + 900 + Math.random() * 600; this.active = null; }
  baseCenter() {
    const fs = this.g.building.pieces.filter((p) => p.t === 'foundation');
    if (fs.length < 4) return null;
    let x = 0, z = 0; for (const p of fs) { x += p.x; z += p.z; }
    return { x: x / fs.length, z: z / fs.length, n: fs.length };
  }
  start() {
    const g = this.g, c = this.baseCenter();
    if (!c) return false;
    const n = Math.min(5, 2 + Math.floor(c.n / 8));
    const ang = Math.random() * 6.28;
    const home = { x: c.x, z: c.z, R: 30, raid: true };
    const out = [];
    let base = ang;
    for (let k = 0; k < 24; k++) { base = ang + k * 0.27; if (g.world.heightAt(c.x + Math.cos(base) * 70, c.z + Math.sin(base) * 70) > 0.8) break; }
    for (let i = 0, tries = 0; out.length < n && tries < 40; tries++, i++) {
      const a = base + (i - n / 2) * 0.12 + (tries > n ? (Math.random() - 0.5) * 1.5 : 0), r = (tries > n ? 45 : 70) + Math.random() * 10;
      const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
      if (g.world.heightAt(x, z) < 0.5) continue;
      const an = g.animals.spawnRaider(x, z, home);
      out.push(an);
    }
    if (!out.length) return false;
    this.active = { home, list: out, until: g.time.total + 420 };
    g.hud.notify(`⚠️ <b>BASKIN!</b> ${out.length} haydut üssüne geliyor!`, 'big');
    sfx('growl', 0.8);
    return true;
  }
  update(dt) {
    const g = this.g;
    if (!this.active) {
      if (g.time.total >= this.next) {
        this.next = g.time.total + 1500 + Math.random() * 1200;
        if (g.isNight() || Math.random() < 0.35) this.start();
      }
      return;
    }
    const R = this.active;
    for (const a of R.list) {
      if (a.dead) continue;
      const dh = Math.hypot(a.x - R.home.x, a.z - R.home.z);
      a.bombT = (a.bombT || 6) - dt;
      if (!a.see && dh < 30 && a.bombT <= 0) {
        // en yakın yapı parçasına patlayıcı yerleştir
        let best = null, bd = 1e9;
        for (const p of g.building.pieces) { if (p.t === 'foundation' || p.t === 'floor') continue; const d = Math.hypot(p.x - a.x, p.z - a.z); if (d < bd) { bd = d; best = p; } }
        const door = g.building.pieces.find((q) => q.t === 'door' && !q.open && !q.lock && Math.hypot(q.x - a.x, q.z - a.z) < 3);
        if (door) { g.building.toggleDoor(door); sfx('door', 0.6); a.bombT = 4; if (!R.doorMsg) { R.doorMsg = 1; g.hud.notify('🚪 Baskıncılar kilitsiz kapını açtı!', 'warn'); } continue; }
        if (best && bd >= 3.5) { a.tx = best.x + (a.x - best.x) / bd * 1.5; a.tz = best.z + (a.z - best.z) / bd * 1.5; a.t = 1.5; a.bombT = 0.5; }
        else if (best) {
          a.bombT = 22 + Math.random() * 10;
          g.explosives.plant(new THREE.Vector3(a.x + (best.x - a.x) * 0.7, best.y + 1.0, a.z + (best.z - a.z) * 0.7), 'satchel');
          a.tx = a.x - (best.x - a.x) * 2; a.tz = a.z - (best.z - a.z) * 2; a.t = 5;
        } else a.bombT = 3;
      }
    }
    if (R.list.every((a) => a.dead) || g.time.total > R.until) {
      if (R.list.every((a) => a.dead)) g.hud.notify('🛡️ Baskın püskürtüldü!', 'big');
      for (const a of R.list) if (!a.dead) g.animals.remove(a);
      this.active = null;
    }
  }
}
