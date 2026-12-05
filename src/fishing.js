// Balık tutma: oltayı suya at, şamandıra batınca çek
import * as THREE from 'three';
import { sfx } from './audio.js';

export class Fishing {
  constructor(game) {
    this.g = game;
    this.bob = new THREE.Group();
    const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), new THREE.MeshLambertMaterial({ color: '#e83a2a' }));
    const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#f4f4f4' }));
    b2.position.y = 0.02;
    this.bob.add(b1, b2);
    this.bob.visible = false;
    game.scene.add(this.bob);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    this.line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: '#dddddd' }));
    this.line.frustumCulled = false; this.line.visible = false;
    game.scene.add(this.line);
    this.state = null;
  }
  // Saldırı tuşu
  action() {
    const g = this.g;
    if (!this.state) {
      const o = g.camera.position, d = g.lookDir;
      if (d.y > -0.03) { g.hud.notify('Suya doğru nişan al', 'warn'); return; }
      const t = -o.y / d.y;
      if (t > 16) { g.hud.notify('Su çok uzak', 'warn'); return; }
      const p = o.clone().addScaledVector(d, t);
      const depth = g.world.heightAt(p.x, p.z);
      if (depth > -0.4) { g.hud.notify('Burası balık için çok sığ', 'warn'); return; }
      this.state = { p, wait: 4 + Math.random() * 10 * (depth < -3 ? 0.7 : 1), bite: 0, deep: depth < -3 };
      this.bob.position.copy(p); this.bob.visible = true; this.line.visible = true;
      g.vm.swing(0.5); sfx('swing');
      g.hud.setHint('🎣 Bekle… şamandıra batınca Vur!');
      return;
    }
    const s = this.state;
    if (s.bite > 0) {
      const big = s.deep ? Math.random() < 0.45 : Math.random() < 0.15;
      g.give(big ? 'fish_big' : 'fish_raw', 1);
      g.particles.burst(s.p, '#9ac8e8', 10);
      sfx('pick');
      g.hud.notify(big ? '🐠 Büyük balık yakaladın!' : '🐟 Balık yakaladın!');
    } else {
      g.hud.notify('Erken çektin, balık kaçtı');
    }
    g.vm.swing(0.4);
    this.stop();
  }
  stop() { this.state = null; this.bob.visible = false; this.line.visible = false; }
  update(dt) {
    const g = this.g, s = this.state;
    if (!s) return;
    const it = g.held();
    if (!it || it.id !== 'fishing_rod' || g.dead || Math.hypot(g.pos.x - s.p.x, g.pos.z - s.p.z) > 20) { this.stop(); return; }
    const t = g.time.total;
    if (s.bite > 0) {
      s.bite -= dt;
      this.bob.position.y = s.p.y - 0.12 + Math.sin(t * 30) * 0.03;
      if (s.bite <= 0) { g.hud.notify('Balık yemi aldı ve kaçtı…'); s.wait = 4 + Math.random() * 8; }
    } else {
      s.wait -= dt;
      this.bob.position.y = s.p.y + Math.sin(t * 2) * 0.03 + (s.wait < 1.5 && Math.random() < 0.05 ? -0.04 : 0);
      if (s.wait <= 0) { s.bite = 1.4; sfx('drink', 0.8); g.hud.notify('🎣 <b>VUR!</b>', 'big'); g.particles.burst(s.p, '#cfe6f6', 6); }
    }
    const a = this.line.geometry.attributes.position.array;
    const tip = g.camera.position.clone().addScaledVector(g.lookDir, 1.0).add(new THREE.Vector3(0, 0.35, 0));
    a[0] = tip.x; a[1] = tip.y; a[2] = tip.z; a[3] = this.bob.position.x; a[4] = this.bob.position.y; a[5] = this.bob.position.z;
    this.line.geometry.attributes.position.needsUpdate = true;
  }
}
