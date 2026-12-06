// Dünya olayları: hava durumu (yağmur, sis) ve yardım kargosu (paraşütlü sandık)
import * as THREE from 'three';
import { rollLoot } from './loot.js';
import { sfx } from './audio.js';

export class Weather {
  constructor(scene) {
    this.scene = scene;
    this.state = 'clear'; this.k = 0; this.target = 0; this.t = 240;
    this.fogK = 0; this.fogTarget = 0;
    const N = 1400;
    const pos = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) {
      const x = (Math.random() - 0.5) * 50, y = Math.random() * 30, z = (Math.random() - 0.5) * 50;
      pos.set([x, y, z, x + 0.05, y - 0.7, z], i * 6);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.rain = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#a8b8c8', transparent: true, opacity: 0 }));
    this.rain.frustumCulled = false;
    scene.add(this.rain);
    this.N = N;
  }
  set(state) {
    this.state = state;
    this.target = state === 'rain' ? 1 : state === 'storm' ? 1 : 0;
    this.fogTarget = state === 'fog' ? 1 : state === 'rain' ? 0.35 : state === 'storm' ? 0.5 : state === 'cloudy' ? 0.15 : 0;
  }
  label() { return { clear: '☀️ Açık', cloudy: '☁️ Bulutlu', rain: '🌧️ Yağmurlu', storm: '⛈️ Fırtına', fog: '🌫️ Sisli' }[this.state]; }
  update(dt, game) {
    this.t -= dt;
    if (this.t <= 0) {
      this.t = 180 + Math.random() * 300;
      const r = Math.random();
      const next = r < 0.4 ? 'clear' : r < 0.62 ? 'cloudy' : r < 0.82 ? 'rain' : r < 0.9 ? 'storm' : 'fog';
      if (next !== this.state) { this.set(next); if (next === 'rain' || next === 'storm') game.hud.notify('🌧️ Yağmur başladı — üşüyebilirsin'); if (next === 'fog') game.hud.notify('🌫️ Sis çöktü'); }
    }
    this.k += (this.target - this.k) * Math.min(1, dt * 0.25);
    this.fogK += (this.fogTarget - this.fogK) * Math.min(1, dt * 0.2);
    this.rain.material.opacity = this.k * 0.55;
    this.rain.visible = this.k > 0.02;
    if (this.rain.visible) {
      const p = this.rain.geometry.attributes.position.array, sp = (this.state === 'storm' ? 34 : 24) * dt;
      for (let i = 0; i < this.N; i++) {
        const o = i * 6;
        p[o + 1] -= sp; p[o + 4] -= sp;
        if (p[o + 1] < 0) { const y = 30 + Math.random() * 2; p[o + 1] = y; p[o + 4] = y - 0.7; }
      }
      this.rain.geometry.attributes.position.needsUpdate = true;
      this.rain.position.set(game.camera.position.x, game.camera.position.y - 10, game.camera.position.z);
      if (this.state === 'storm' && Math.random() < dt * 0.06) { game.flashT = 0.15; game.lightning = 0.25; sfx('thud', 0.8); }
    }
  }
}

export class Airdrops {
  constructor(game) {
    this.g = game;
    this.next = game.time.total + 600 + Math.random() * 600;
    this.chute = new THREE.MeshLambertMaterial({ color: '#d8d0c0', side: THREE.DoubleSide });
    this.smoke = new THREE.MeshBasicMaterial({ color: '#d84a2a', transparent: true, opacity: 0.35, depthWrite: false });
  }
  spawn() {
    const g = this.g, W = g.world;
    for (let k = 0; k < 200; k++) {
      const x = (Math.random() - 0.5) * W.size * 0.8, z = (Math.random() - 0.5) * W.size * 0.8, h = W.heightAt(x, z);
      if (h < 2 || W.slopeAt(x, z) > 0.4 || g.inMonument(x, z)) continue;
      const e = g.ents.add({ type: 'airdrop', x, y: h + 90, z, rot: Math.random() * 6, falling: true, ground: h, expire: g.time.total + 1800 });
      for (const [id, n] of rollLoot('elite').concat(rollLoot('crate'))) e.inv.add(id, n);
      this.decorate(e);
      g.hud.notify('✈️ <b>Yardım kargosu</b> atıldı! Haritada 📦 olarak işaretli.', 'big');
      sfx('growl', 0.4);
      return;
    }
  }
  decorate(e) {
    const cone = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2.5), this.chute);
    cone.position.y = 5;
    e.mesh.add(cone);
    e.chuteMesh = cone;
    const sm = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 2.5, 40, 8, 1, true), this.smoke);
    sm.position.y = 20; sm.visible = !e.falling;
    e.mesh.add(sm);
    e.smokeMesh = sm;
  }
  update(dt) {
    const g = this.g;
    if (g.time.total >= this.next) { this.next = g.time.total + 1200 + Math.random() * 900; this.spawn(); }
    for (const e of g.ents.list) {
      if (e.type !== 'airdrop') continue;
      if (!e.chuteMesh) this.decorate(e);
      if (e.falling) {
        e.y -= 4 * dt;
        if (e.y <= e.ground) { e.y = e.ground; e.falling = false; e.chuteMesh.visible = false; e.smokeMesh.visible = true; sfx('thud', 0.5); }
        e.mesh.position.y = e.y;
        e.mesh.rotation.z = Math.sin(g.time.total * 0.8) * 0.06;
      } else {
        e.mesh.rotation.z = 0; e.chuteMesh.visible = false;
        e.smokeMesh.scale.set(1 + Math.sin(g.time.total * 2) * 0.1, 1, 1 + Math.cos(g.time.total * 2) * 0.1);
      }
    }
  }
}

// Devriye gezen saldırı helikopteri: oyuncuyu görürse etrafında döner ve ateş eder.
// Vurulup düşürülürse enkazdan değerli sandıklar çıkar.
export class AttackHeli {
  constructor(game) {
    this.g = game;
    this.next = 2400 + Math.random() * 1800;
    this.h = null;
    this.mat = new THREE.MeshLambertMaterial({ color: '#3c4436', flatShading: true });
    this.dark = new THREE.MeshLambertMaterial({ color: '#22241f', flatShading: true });
    this.glass = new THREE.MeshLambertMaterial({ color: '#203040', flatShading: true });
  }
  build() {
    const g = new THREE.Group(), M = this.mat;
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2, 6), M); body.position.y = 0; g.add(body);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.4, 1.6), this.glass); nose.position.set(0, -0.2, -3.6); g.add(nose);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 6), M); tail.position.set(0, 0.4, 5.6); g.add(tail);
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.8, 1), M); fin.position.set(0, 1.2, 8.3); g.add(fin);
    for (const x of [-1.6, 1.6]) { const w = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.2, 1.2), M); w.position.set(x, -0.3, 0); g.add(w); const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.6, 6).rotateX(Math.PI / 2), this.dark); gun.position.set(x * 1.3, -0.5, -0.6); g.add(gun); }
    const rotor = new THREE.Group(); rotor.position.y = 1.35;
    const bm = new THREE.MeshLambertMaterial({ color: '#1a1a1a', transparent: true, opacity: 0.35 });
    for (const a of [0, Math.PI / 2]) { const bl = new THREE.Mesh(new THREE.BoxGeometry(12, 0.08, 0.5), bm); bl.rotation.y = a; rotor.add(bl); }
    g.add(rotor); g.userData.rotor = rotor;
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    this.g.scene.add(g);
    return g;
  }
  spawn() {
    const W = this.g.world, E = W.ext / 2 - 10;
    const a = Math.random() * Math.PI * 2;
    const x = Math.cos(a) * E, z = Math.sin(a) * E;
    const tx = -x * 0.8 + (Math.random() - 0.5) * E, tz = -z * 0.8 + (Math.random() - 0.5) * E;
    this.h = { x, y: 60, z, tx, tz, yaw: 0, hp: 1000, max: 1000, state: 'patrol', t: 0, fireT: 3, life: 300, mesh: this.build() };
    this.g.hud.notify('🚁 Bir saldırı helikopteri adada devriye geziyor! Saklan ya da düşür.', 'warn');
  }
  // mermi/ok çizgisi helikoptere değdi mi?
  segHit(p0, p1) {
    const h = this.h; if (!h || h.state === 'crash') return false;
    const c = new THREE.Vector3(h.x, h.y, h.z), d = p1.clone().sub(p0), L = d.length(); if (L <= 0) return false;
    d.divideScalar(L);
    const t = Math.max(0, Math.min(L, c.clone().sub(p0).dot(d)));
    return p0.clone().addScaledVector(d, t).distanceTo(c) < 3.2;
  }
  damage(n) {
    const h = this.h; if (!h || h.state === 'crash') return;
    h.hp -= n; h.state = 'attack'; h.life = Math.max(h.life, 90);
    this.g.hud.hitMarker && this.g.hud.hitMarker();
    if (h.hp <= 0) { h.state = 'crash'; h.vy = 0; this.g.hud.notify('💥 Saldırı helikopteri vuruldu, düşüyor!', 'big'); }
  }
  update(dt) {
    const G = this.g;
    if (G.creative) { if (this.h) this.remove(); return; }
    if (!this.h) {
      if (G.time.total >= this.next) { this.next = G.time.total + 3000 + Math.random() * 2400; this.spawn(); }
      return;
    }
    const h = this.h, P = G.pos;
    h.t += dt; h.life -= dt;
    h.mesh.userData.rotor.rotation.y += dt * 30;
    if (h.state === 'crash') {
      h.vy = (h.vy || 0) - 9 * dt; h.y += h.vy * dt; h.yaw += dt * 3;
      h.x += Math.sin(h.yaw) * dt * 8; h.z += Math.cos(h.yaw) * dt * 8;
      if (Math.random() < dt * 20) G.particles.burst(new THREE.Vector3(h.x, h.y, h.z), '#2a2a2a', 2);
      const gh = Math.max(G.world.heightAt(h.x, h.z), 0);
      if (h.y <= gh + 1) {
        G.explosives.blast(new THREE.Vector3(h.x, gh + 1, h.z), { r: 7, dmg: 80, build: 120 }, 'heli');
        for (let k = 0; k < 3; k++) {
          const a = k * 2.1, x = h.x + Math.cos(a) * 3, z = h.z + Math.sin(a) * 3;
          const e = G.ents.add({ type: 'airdrop', x, y: Math.max(G.world.heightAt(x, z), 0), z, rot: a, expire: G.time.total + 1500 });
          for (const [id, n] of rollLoot('elite')) e.inv.add(id, n);
          if (Math.random() < 0.6) e.inv.add('keycard', 1);
        }
        G.hud.notify('📦 Helikopter enkazında değerli sandıklar var!', 'big');
        this.remove();
      }
      this.place();
      return;
    }
    const dp = Math.hypot(P.x - h.x, P.z - h.z);
    if (h.state === 'patrol' && dp < 90 && !G.dead && G.pos.y > -0.5) { h.state = 'attack'; h.life = Math.max(h.life, 120); sfx('growl', 0.3); }
    let tx = h.tx, tz = h.tz, ty = 60;
    if (h.state === 'attack') {
      if (G.dead || dp > 160) { h.state = 'patrol'; }
      const a = h.t * 0.35;
      tx = P.x + Math.cos(a) * 32; tz = P.z + Math.sin(a) * 32; ty = Math.max(P.y, 0) + 24;
    }
    if (h.life <= 0 && h.state !== 'attack') { h.tx = h.x * 3; h.tz = h.z * 3; }
    else if (h.state === 'patrol' && Math.hypot(h.tx - h.x, h.tz - h.z) < 6) { const E = G.world.ext / 2 - 20; h.tx = (Math.random() - 0.5) * 2 * E; h.tz = (Math.random() - 0.5) * 2 * E; }
    const dx = tx - h.x, dz = tz - h.z, dd = Math.hypot(dx, dz);
    const sp = h.state === 'attack' ? 16 : 22;
    if (dd > 1) { h.x += dx / dd * Math.min(sp * dt, dd); h.z += dz / dd * Math.min(sp * dt, dd); }
    const gh = Math.max(G.world.heightAt(h.x, h.z), 0);
    h.y += (Math.max(ty, gh + 18) - h.y) * Math.min(1, dt * 0.8);
    const face = h.state === 'attack' ? Math.atan2(-(P.x - h.x), -(P.z - h.z)) : Math.atan2(-dx, -dz);
    let dy = face - h.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); h.yaw += dy * Math.min(1, dt * 2);
    // ateş
    if (h.state === 'attack' && !G.dead) {
      h.fireT -= dt;
      if (h.fireT <= 0) {
        h.fireT = 4;
        // görüş hattı: yapı arkasında saklanan oyuncuya ateş etmez
        const from = new THREE.Vector3(h.x, h.y - 0.6, h.z), to = new THREE.Vector3(P.x, P.y + 1.2, P.z);
        const d = to.clone().sub(from), L = d.length(); d.divideScalar(L);
        const blocked = G.building.rayCast(from, d, L - 0.5) || G.monuments.rayCast(from, d, L - 0.5);
        for (let k = 0; k < 8; k++) {
          setTimeout(() => {
            if (!this.h || G.dead) return;
            const off = new THREE.Vector3((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 3);
            G.tracer(from, to.clone().add(off));
            if (!blocked && Math.random() < 0.25) G.damage(3.5, true, true);
          }, k * 90);
        }
        const dpp = from.distanceTo(to);
        sfx('gun', Math.max(0.2, 1 - dpp / 120));
      }
    }
    if (h.life <= 0 && (Math.abs(h.x) > G.world.ext / 2 + 20 || Math.abs(h.z) > G.world.ext / 2 + 20)) { this.remove(); return; }
    if (h.life <= -120) { this.remove(); return; }
    this.place();
  }
  place() { const h = this.h; h.mesh.position.set(h.x, h.y, h.z); h.mesh.rotation.set(h.state === 'crash' ? 0.4 : 0.12, h.yaw, 0, 'YXZ'); }
  remove() { if (this.h) { this.g.scene.remove(this.h.mesh); this.h = null; } }
}
