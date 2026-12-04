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
