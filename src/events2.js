// v0.16 olayları: helikopterle bırakılan hack sandığı ve devriye gezen zırhlı tank
import * as THREE from 'three';
import { sfx } from './audio.js';
import { rollLoot } from './loot.js';
import { glide } from './events.js';

const mat = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
const box = (g, w, h, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };

// ---------- Hack sandığı ----------
export class HackCrates {
  constructor(game) {
    this.g = game;
    this.next = game.time.total + 1500 + Math.random() * 900;
    this.heli = null; this.crate = null; this.guards = [];
  }
  chopper() {
    const g = new THREE.Group(), M = mat('#3a4038'), D = mat('#1e201c');
    box(g, 2.6, 2.4, 9, M, 0, 0, 0);
    box(g, 2.0, 1.2, 1.6, mat('#203040'), 0, 0.3, -5);
    box(g, 1.8, 1.4, 1.6, M, 0, 1.4, 3.6);
    const bm = new THREE.MeshLambertMaterial({ color: '#111', transparent: true, opacity: 0.35 });
    const rot = [];
    for (const [z, y] of [[-3.2, 1.5], [3.6, 2.3]]) { const r = new THREE.Group(); r.position.set(0, y, z); for (const a of [0, Math.PI / 3, Math.PI * 2 / 3]) { const b = new THREE.Mesh(new THREE.BoxGeometry(11, 0.06, 0.4), bm); b.rotation.y = a; r.add(b); } g.add(r); rot.push(r); }
    box(g, 0.2, 1.6, 0.2, D, 0, -1.9, 0);
    g.userData.rot = rot;
    this.g.scene.add(g);
    return g;
  }
  target() {
    const G = this.g, W = G.world;
    const ms = G.monuments.list.filter((m) => !m.sea && !m.safe && m.type !== 'cave');
    for (let k = 0; k < 60; k++) {
      let x, z;
      if (ms.length && k < 40) { const m = ms[Math.floor(Math.random() * ms.length)]; const a = Math.random() * 6.28, r = m.R + 6 + Math.random() * 10; x = m.x + Math.cos(a) * r; z = m.z + Math.sin(a) * r; }
      else { x = (Math.random() - 0.5) * W.size * 0.7; z = (Math.random() - 0.5) * W.size * 0.7; }
      const h = W.heightAt(x, z);
      if (h < 1.5 || W.slopeAt(x, z) > 0.35 || G.inMonument(x, z)) continue;
      if (G.building.pieces.some((p) => Math.abs(p.x - x) < 25 && Math.abs(p.z - z) < 25)) continue;
      return { x, z, h };
    }
    return null;
  }
  spawn() {
    const G = this.g, tg = this.target();
    if (!tg) return;
    const E = G.world.ext / 2 - 5, a = Math.random() * 6.28;
    this.heli = { x: Math.cos(a) * E, z: Math.sin(a) * E, y: 70, tg, dropped: false, mesh: this.chopper() };
    G.announce('🚁 Bir nakliye helikopteri <b>kilitli hack sandığı</b> bırakmaya geliyor! Haritada 💻 işaretli.', 'big');
    sfx('growl', 0.4);
  }
  hack(e) {
    const G = this.g;
    if (e.hackUntil || !e.locked) return;
    e.hackUntil = G.time.total + 120;
    sfx('ui'); G.announce('💻 Hackleme başladı! 2 dakika dayan — bilim adamları geliyor!', 'big');
    const home = { x: e.x, z: e.z, R: 30, raid: true };
    for (let i = 0, k = 0; i < 4 && k < 40; k++) {
      const a = Math.random() * 6.28, r = 16 + Math.random() * 10, x = e.x + Math.cos(a) * r, z = e.z + Math.sin(a) * r, h = G.world.heightAt(x, z);
      if (h < 0.8) continue;
      this.guards.push(G.animals.spawnScientist(x, h, z, home)); i++;
    }
  }
  clearGuards() { for (const a of this.guards) if (this.g.animals.list.includes(a)) this.g.animals.remove(a); this.guards = []; }
  snap() { const h = this.heli; return h ? [+h.x.toFixed(1), +h.y.toFixed(1), +h.z.toFixed(1), +h.mesh.rotation.y.toFixed(2)] : 0; }
  mirror(s) {
    if (!s) { if (this.heli) { this.g.scene.remove(this.heli.mesh); this.heli = null; } return; }
    if (!this.heli) this.heli = { x: s[0], y: s[1], z: s[2], rot: s[3], mesh: this.chopper() };
    this.heli.n = { x: s[0], y: s[1], z: s[2], rot: s[3] };
  }
  update(dt) {
    const G = this.g;
    if (G.isClient) {
      const h = this.heli;
      if (h) { for (const r of h.mesh.userData.rot) r.rotation.y += dt * 25; glide(h, h.n, dt); h.mesh.position.set(h.x, h.y, h.z); h.mesh.rotation.set(0.08, h.rot, 0, 'YXZ'); }
      for (const e of G.ents.list) if (e.type === 'hackcrate') {
        if (e.falling) { e.y = Math.max(e.ground || 0, e.y - 6 * dt); if (e.y <= (e.ground || 0)) e.falling = false; e.mesh.position.y = e.y; }
        if (e.led && e.hackUntil && e.locked) e.led.material.color.setHSL(0.55 + Math.sin(G.time.total * 6) * 0.05, 0.9, 0.55);
      }
      return;
    }
    if (G.creative) return;
    if (!this.heli && !this.crate && G.time.total >= this.next) { this.next = G.time.total + 2700 + Math.random() * 1500; this.spawn(); }
    const h = this.heli;
    if (h) {
      for (const r of h.mesh.userData.rot) r.rotation.y += dt * 25;
      const tx = h.dropped ? h.x + (h.x - h.tg.x) : h.tg.x, tz = h.dropped ? h.z + (h.z - h.tg.z) : h.tg.z;
      const dx = tx - h.x, dz = tz - h.z, d = Math.hypot(dx, dz) || 1;
      const sp = h.dropped ? 26 : Math.min(24, 4 + d * 0.5);
      h.x += dx / d * sp * dt; h.z += dz / d * sp * dt;
      h.y += ((h.dropped ? 80 : Math.max(h.tg.h + 30, 40)) - h.y) * Math.min(1, dt * 0.5);
      h.mesh.position.set(h.x, h.y, h.z); h.mesh.rotation.set(0.08, Math.atan2(-dx, -dz), 0, 'YXZ');
      if (!h.dropped && Math.hypot(h.tg.x - h.x, h.tg.z - h.z) < 2) {
        h.dropped = true;
        this.crate = G.ents.add({ type: 'hackcrate', x: h.x, y: h.y - 3, z: h.z, rot: Math.random() * 6, mon: true, locked: true, falling: true, ground: h.tg.h, expire: G.time.total + 1500 });
        sfx('thud', 0.5);
      }
      if (h.dropped && (Math.abs(h.x) > G.world.ext / 2 + 30 || Math.abs(h.z) > G.world.ext / 2 + 30)) { G.scene.remove(h.mesh); this.heli = null; }
    }
    const e = this.crate;
    if (e) {
      if (!G.ents.list.includes(e)) { this.crate = null; this.clearGuards(); return; }
      if (e.falling) {
        e.y -= 6 * dt;
        if (e.y <= e.ground) { e.y = e.ground; e.falling = false; sfx('thud', 0.6); }
        e.mesh.position.y = e.y;
      }
      if (e.hackUntil && e.locked) {
        e.led.material.color.setHSL(0.55 + Math.sin(G.time.total * 6) * 0.05, 0.9, 0.55);
        if (G.time.total >= e.hackUntil) {
          e.locked = false;
          for (const [id, n] of rollLoot('elite').concat(rollLoot('elite'), rollLoot('crate'))) e.inv.add(id, n);
          e.inv.add('keycard', 1);
          G.announce('🔓 Hack sandığı açıldı! Ganimeti al.', 'big'); G.sfxAll('door', e.x, e.y, e.z); if (e.hackBy !== undefined) (G.playerById(e.hackBy) || G).credit('hack', 1);
        }
      }
      if (G.time.total > e.expire && G.minPD(e.x, e.z) > 30) { G.ents.remove(e); this.crate = null; this.clearGuards(); }
    }
  }
}

// ---------- Zırhlı tank ----------
export class Tank {
  constructor(game) {
    this.g = game;
    this.t = null;
    this.next = game.time.total + 300;
    this.mats = { body: mat('#5a6040'), dark: mat('#262820'), glow: new THREE.MeshBasicMaterial({ color: '#ff3a2a' }) };
  }
  home() {
    const L = this.g.monuments.list;
    for (const ty of ['launch', 'water', 'tunnel', 'radar', 'warehouse']) { const m = L.find((q) => q.type === ty); if (m) return m; }
    return null;
  }
  build() {
    const g = new THREE.Group(), M = this.mats;
    box(g, 3.0, 1.1, 5.0, M.body, 0, 1.0, 0);
    for (const s of [-1, 1]) { box(g, 0.75, 0.95, 5.4, M.dark, s * 1.6, 0.5, 0); for (let k = 0; k < 5; k++) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.8, 10).rotateZ(Math.PI / 2), M.dark); w.position.set(s * 1.6, 0.42, -2 + k); g.add(w); } }
    box(g, 2.8, 0.3, 1.2, M.body, 0, 1.4, -2.3);
    const tur = new THREE.Group(); tur.position.y = 1.85;
    box(tur, 2.2, 0.8, 2.6, M.body, 0, 0, 0.2);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3, 8).rotateX(Math.PI / 2), M.dark); bar.position.set(0, 0.05, -2.4); tur.add(bar);
    box(tur, 0.4, 0.3, 0.8, M.dark, 0.7, 0.5, -0.4);
    const eye = box(tur, 0.3, 0.12, 0.05, M.glow, -0.6, 0.2, -1.1);
    g.add(tur); g.userData.tur = tur; g.userData.eye = eye;
    this.g.scene.add(g);
    return g;
  }
  spawn(m) {
    const W = this.g.world, pts = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, r = m.R + 9;
      const x = m.x + Math.cos(a) * r, z = m.z + Math.sin(a) * r;
      if (W.heightAt(x, z) > 1 && W.slopeAt(x, z) < 0.6) pts.push({ x, z });
    }
    if (pts.length < 3) { this.next = this.g.time.total + 1e9; return; }
    const p = pts[0];
    this.t = { x: p.x, z: p.z, y: W.heightAt(p.x, p.z), rot: 0, hp: 1500, pts, wi: 1, mgT: 2, canT: 5, mesh: this.build(), home: m };
  }
  segHit(p0, p1) {
    const t = this.t; if (!t) return false;
    const c = new THREE.Vector3(t.x, t.y + 1.4, t.z), d = p1.clone().sub(p0), L = d.length(); if (L <= 0) return false;
    d.divideScalar(L);
    const k = Math.max(0, Math.min(L, c.clone().sub(p0).dot(d)));
    return p0.clone().addScaledVector(d, k).distanceTo(c) < 2.5;
  }
  damage(n, by = null) {
    const t = this.t, G = this.g; if (!t || n <= 0) return;
    if (G.isClient) { G.net.hurtBoss('tank', n); G.hud.hitMarker(); return; }
    t.hp -= n; t.alert = 20;
    if (!by) G.hud.hitMarker();
    if (t.hp <= 0) {
      G.explosives.blast(new THREE.Vector3(t.x, t.y + 1.2, t.z), { r: 6, dmg: 70, build: 60 }, 'tank');
      for (let k = 0; k < 3; k++) {
        const a = k * 2.1, x = t.x + Math.cos(a) * 3.5, z = t.z + Math.sin(a) * 3.5;
        const e = G.ents.add({ type: 'airdrop', x, y: Math.max(G.world.heightAt(x, z), 0), z, rot: a, expire: G.time.total + 1500 });
        for (const [id, n2] of rollLoot('elite')) e.inv.add(id, n2);
        if (Math.random() < 0.5) e.inv.add('keycard', 1);
      }
      (by || G).credit('tank', 1);
      G.announce('💥 <b>Zırhlı tank imha edildi!</b> Enkazdaki sandıkları yağmala.', 'big');
      G.scene.remove(t.mesh); this.t = null; this.next = G.time.total + 1800;
    }
  }
  boxesNear(x, z, cb) { const t = this.t; if (!t || Math.abs(t.x - x) > 6 || Math.abs(t.z - z) > 6) return; cb([t.x - 1.9, t.y, t.z - 1.9, t.x + 1.9, t.y + 2.3, t.z + 1.9]); }
  snap() { const t = this.t; return t ? [+t.x.toFixed(1), +t.y.toFixed(1), +t.z.toFixed(1), +t.rot.toFixed(2), +t.mesh.userData.tur.rotation.y.toFixed(2), t.see || t.alert > 0 ? 1 : 0] : 0; }
  mirror(s) {
    if (!s) { if (this.t) { this.g.scene.remove(this.t.mesh); this.t = null; } return; }
    if (!this.t) this.t = { x: s[0], y: s[1], z: s[2], rot: s[3], ty: s[4], hp: 1, mesh: this.build() };
    this.t.n = { x: s[0], y: s[1], z: s[2], rot: s[3], ty: s[4] }; this.t.see = !!s[5];
  }
  update(dt) {
    const G = this.g;
    if (G.isClient) {
      const t = this.t;
      if (t) { glide(t, t.n, dt); t.mesh.position.set(t.x, t.y, t.z); t.mesh.rotation.set(0, t.rot, 0); t.mesh.userData.tur.rotation.y = t.ty; t.mesh.userData.eye.visible = t.see; }
      return;
    }
    if (G.creative) { if (this.t) { G.scene.remove(this.t.mesh); this.t = null; } return; }
    if (!this.t) {
      const m = this.home();
      if (m && G.time.total >= this.next && G.minPD(m.x, m.z) > 90) this.spawn(m);
      return;
    }
    const t = this.t, T = G.nearP(t.x, t.z, true) || G.nearP(t.x, t.z), P = T.pos;
    const dp = Math.hypot(P.x - t.x, P.z - t.z);
    if (dp > 220) return;
    t.alert = (t.alert || 0) - dt;
    // hedef
    t.losT = (t.losT || 0) - dt;
    if (t.losT <= 0) { t.losT = 0.5; t.see = !T.dead && !T.inSafe && dp < 75 && G.animals.los(G, t.x, t.y + 2.2, t.z, P.x, P.y + T.eyeH, P.z); }
    const engage = t.see;
    // devriye
    if (!engage || dp > 30) {
      const w = t.pts[t.wi], dx = w.x - t.x, dz = w.z - t.z, d = Math.hypot(dx, dz);
      if (d < 2) t.wi = (t.wi + 1) % t.pts.length;
      else {
        const want = Math.atan2(-dx, -dz); let dy = want - t.rot; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        t.rot += Math.max(-dt * 0.8, Math.min(dt * 0.8, dy));
        const sp = (engage ? 1.5 : 3.2) * (Math.abs(dy) > 0.6 ? 0.3 : 1);
        t.x -= Math.sin(t.rot) * sp * dt; t.z -= Math.cos(t.rot) * sp * dt;
      }
    }
    t.y = Math.max(G.world.heightAt(t.x, t.z), 0);
    const tur = t.mesh.userData.tur;
    if (engage) {
      const want = Math.atan2(-(P.x - t.x), -(P.z - t.z)) - t.rot;
      let dy = want - tur.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      tur.rotation.y += Math.max(-dt * 1.5, Math.min(dt * 1.5, dy));
      const aimed = Math.abs(dy) < 0.15;
      t.mgT -= dt; t.canT -= dt;
      const from = new THREE.Vector3(t.x, t.y + 2.4, t.z), to = new THREE.Vector3(P.x, P.y + 1.2, P.z);
      if (aimed && t.mgT <= 0) {
        t.mgT = 3;
        for (let k = 0; k < 6; k++) setTimeout(() => {
          if (!this.t || T.dead) return;
          G.tracer(from, to.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2.5, (Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 2.5)));
          if (Math.random() < Math.max(0.12, 0.4 - dp / 200)) T.damage(6, true, true, 'bullet', { by: 'Zırhlı Tank' });
        }, k * 110);
        G.sfxAll('gun', t.x, t.y, t.z, 1, 140);
      }
      if (aimed && t.canT <= 0 && dp > 8) {
        t.canT = 7;
        const yaw = t.rot + tur.rotation.y, dir = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
        const tip = from.clone().addScaledVector(dir, 3.2);
        const v = to.clone().sub(tip).normalize().multiplyScalar(45); v.y += dp * 0.02;
        G.explosives.throw(tip, v, 'rocket', 'tank');
        G.sfxAll('shotgun', t.x, t.y, t.z, 1.1, 150);
        G.particles.burst(tip, '#d8d0c0', 8);
      }
    }
    t.mesh.position.set(t.x, t.y, t.z); t.mesh.rotation.set(0, t.rot, 0);
    t.mesh.userData.eye.visible = engage || t.alert > 0;
  }
}
