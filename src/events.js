// Dünya olayları: hava durumu (yağmur, kar, kum fırtınası, sis, bulut, şimşek) ve yardım kargosu (paraşütlü sandık)
import * as THREE from 'three';
import { rollLoot } from './loot.js';
import { sfx } from './audio.js';

// Ağdan gelen konuma yumuşak kayma (çok oyunculuda istemci tarafı)
export function glide(o, n, dt, sp = 8) {
  const k = Math.min(1, dt * sp);
  for (const c in n) { const d = n[c] - o[c]; o[c] += c === 'yaw' || c === 'rot' || c === 'ty' ? Math.atan2(Math.sin(d), Math.cos(d)) * k : Math.abs(d) > 40 ? d : d * k; }
}

export class Weather {
  constructor(scene) {
    this.scene = scene;
    this.state = 'clear'; this.k = 0; this.target = 0; this.t = 240;
    this.fogK = 0; this.fogTarget = 0;
    this.snowK = 0; this.sandK = 0; this.wet = 0; this.cover = 0.25; this.windA = Math.random() * 6.28;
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
    // kar taneleri ve kum zerreleri: kamerayı izleyen nokta bulutları
    // yumuşak yuvarlak tane dokusu
    const cv = document.createElement('canvas'); cv.width = cv.height = 16;
    const cx = cv.getContext('2d'), gr = cx.createRadialGradient(8, 8, 0, 8, 8, 8);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.8)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    cx.fillStyle = gr; cx.fillRect(0, 0, 16, 16);
    const dot = new THREE.CanvasTexture(cv);
    const pts = (n, w, h, color, size) => {
      const p = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) p.set([(Math.random() - 0.5) * w, Math.random() * h, (Math.random() - 0.5) * w], i * 3);
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(p, 3));
      const m = new THREE.Points(gg, new THREE.PointsMaterial({ color, size, map: dot, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false }));
      m.frustumCulled = false; m.visible = false; scene.add(m);
      return m;
    };
    const pr = Math.min(2, window.devicePixelRatio || 1);
    this.snow = pts(1600, 44, 24, '#f4f8ff', 4 * pr);
    this.sand = pts(1800, 44, 14, '#d2a464', 2.5 * pr);
    // şimşek
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(40 * 3), 3));
    this.bolt = new THREE.Line(bg, new THREE.LineBasicMaterial({ color: '#f4f6ff', transparent: true, fog: false }));
    this.bolt.frustumCulled = false; this.bolt.visible = false; scene.add(this.bolt);
    this.boltT = 0; this.thunder = [];
    // bulutlar: yassı küre kümeleri
    const NC = 26, PUFF = 4;
    const cg = new THREE.IcosahedronGeometry(1, 1);
    this.cloudMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.88, fog: false, depthWrite: false });
    this.clouds = new THREE.InstancedMesh(cg, this.cloudMat, NC * PUFF);
    this.clouds.frustumCulled = false; this.clouds.renderOrder = -1;
    scene.add(this.clouds);
    this.cl = [];
    for (let i = 0; i < NC; i++) {
      const c = { x: Math.random() * 2 - 1, z: Math.random() * 2 - 1, th: (i + Math.random() * 0.8) / NC, s: 0, size: 0.7 + Math.random() * 0.8, puffs: [] };
      for (let j = 0; j < PUFF; j++) c.puffs.push([(Math.random() - 0.5) * 22, (Math.random() - 0.3) * 3, (Math.random() - 0.5) * 12, 7 + Math.random() * 7]);
      this.cl.push(c);
    }
    this.cOff = 0;
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._v = new THREE.Vector3(); this._s = new THREE.Vector3();
  }
  set(state) {
    this.state = state;
    this.target = state === 'rain' ? 1 : state === 'storm' ? 1 : 0;
    this.fogTarget = state === 'fog' ? 1 : state === 'rain' ? 0.35 : state === 'storm' ? 0.5 : state === 'cloudy' ? 0.15 : 0;
  }
  // yağış türü: oyuncunun bulunduğu bölgeye göre
  kind() { return this.snowK > 0.5 ? 'snow' : this.sandK > 0.5 ? 'sand' : 'rain'; }
  label() {
    const s = this.state, k = this.kind();
    if (s === 'rain') return k === 'snow' ? '🌨️ Kar' : k === 'sand' ? '🌪️ Kum Fırtınası' : '🌧️ Yağmurlu';
    if (s === 'storm') return k === 'snow' ? '🌨️ Tipi' : k === 'sand' ? '🌪️ Şiddetli Kum Fırtınası' : '⛈️ Fırtına';
    return { clear: '☀️ Açık', cloudy: '☁️ Bulutlu', fog: '🌫️ Sisli' }[s];
  }
  // kum fırtınası sisi (0..1)
  dust() { return this.k * this.sandK; }

  strike(game) {
    const cam = game.camera.position, a = Math.random() * Math.PI * 2;
    const far = game.camera.far, d = 40 + Math.random() * Math.min(170, far * 0.75);
    const x = cam.x + Math.cos(a) * d, z = cam.z + Math.sin(a) * d;
    const gy = Math.max(0, game.world.heightAt(x, z)), top = gy + Math.min(110, far * 0.6);
    const p = this.bolt.geometry.attributes.position;
    let bx = x + (Math.random() - 0.5) * 20, bz = z + (Math.random() - 0.5) * 20;
    for (let i = 0; i < 40; i++) {
      const t = i / 39, y = top + (gy - top) * t;
      bx += (Math.random() - 0.5) * 5; bz += (Math.random() - 0.5) * 5;
      const k = t * t; p.setXYZ(i, bx + (x - bx) * k, y, bz + (z - bz) * k);
    }
    p.needsUpdate = true;
    this.bolt.visible = true; this.boltT = 0.3;
    game.lightning = Math.max(game.lightning || 0, 0.38 * (1 - d / 260));
    game.flashT = 0.12;
    this.thunder.push({ t: d / 110, m: Math.max(0.25, 1 - d / 240) });
  }

  update(dt, game) {
    const cam = game.camera.position;
    this.t -= dt;
    const bm = game.world.biome(cam.x, cam.z);
    this.snowK += (bm.snow - this.snowK) * Math.min(1, dt * 0.5);
    this.sandK += (bm.desert - this.sandK) * Math.min(1, dt * 0.5);
    if (this.t <= 0 && !game.isClient) {
      this.t = 180 + Math.random() * 300;
      const r = Math.random();
      const next = r < 0.4 ? 'clear' : r < 0.62 ? 'cloudy' : r < 0.82 ? 'rain' : r < 0.9 ? 'storm' : 'fog';
      if (next !== this.state) {
        this.set(next);
        const k = this.kind();
        if (next === 'rain' || next === 'storm') game.announce(k === 'snow' ? (next === 'storm' ? '🌨️ Tipi başladı — çok soğuk, sığınak bul!' : '🌨️ Kar yağmaya başladı — üşüyebilirsin') : k === 'sand' ? '🌪️ Kum fırtınası yaklaşıyor — görüş azalacak' : next === 'storm' ? '⛈️ Fırtına başladı — şimşekler çakıyor' : '🌧️ Yağmur başladı — üşüyebilirsin');
        if (next === 'fog') game.announce('🌫️ Sis çöktü');
      }
    }
    this.k += (this.target - this.k) * Math.min(1, dt * 0.25);
    this.fogK += (this.fogTarget - this.fogK) * Math.min(1, dt * 0.2);
    this.windA += (Math.random() - 0.5) * dt * 0.05;
    const wx = Math.cos(this.windA), wz = Math.sin(this.windA), storm = this.state === 'storm';
    // ıslaklık: yağmurda zemin koyulaşır, sonra yavaşça kurur
    const rainK = this.k * (1 - this.snowK) * (1 - this.sandK);
    this.wet += ((rainK > 0.3 ? 1 : 0) - this.wet) * Math.min(1, dt * (rainK > 0.3 ? 0.03 : 0.008));
    // yağmur
    const dry = (game.ugK || 0) > 0.4; // yer altında yağış görünmez
    this.rain.material.opacity = rainK * 0.55;
    this.rain.visible = rainK > 0.02 && !dry;
    if (this.rain.visible) {
      const p = this.rain.geometry.attributes.position.array, sp = (storm ? 34 : 24) * dt;
      for (let i = 0; i < this.N; i++) {
        const o = i * 6;
        p[o + 1] -= sp; p[o + 4] -= sp;
        if (p[o + 1] < 0) { const y = 30 + Math.random() * 2; p[o + 1] = y; p[o + 4] = y - 0.7; }
      }
      this.rain.geometry.attributes.position.needsUpdate = true;
      this.rain.position.set(cam.x, cam.y - 10, cam.z);
    }
    // kar: yavaş, savrulan taneler (tipide yatay)
    const snowA = this.k * this.snowK;
    this.snow.visible = snowA > 0.02 && !dry;
    if (this.snow.visible) {
      this.snow.material.opacity = Math.min(0.95, snowA * 1.1);
      this.snow.material.size = Math.max(1.5, game.renderer.domElement.height / 140);
      const p = this.snow.geometry.attributes.position.array, T = game.time.total, side = storm ? 7 : 1.2;
      for (let i = 0; i < p.length; i += 3) {
        p[i + 1] -= (storm ? 3.5 : 1.6) * dt;
        p[i] += (wx * side + Math.sin(T * 1.3 + i) * 0.4) * dt; p[i + 2] += (wz * side + Math.cos(T * 1.1 + i) * 0.4) * dt;
        if (p[i + 1] < 0) p[i + 1] += 24;
        if (p[i] > 22) p[i] -= 44; else if (p[i] < -22) p[i] += 44;
        if (p[i + 2] > 22) p[i + 2] -= 44; else if (p[i + 2] < -22) p[i + 2] += 44;
      }
      this.snow.geometry.attributes.position.needsUpdate = true;
      this.snow.position.set(cam.x, cam.y - 8, cam.z);
    }
    // kum: yatay savrulan zerreler
    const sandA = this.dust();
    this.sand.visible = sandA > 0.02 && !dry;
    if (this.sand.visible) {
      this.sand.material.opacity = Math.min(0.85, sandA);
      this.sand.material.size = Math.max(1, game.renderer.domElement.height / 220);
      const p = this.sand.geometry.attributes.position.array, sp = storm ? 22 : 14;
      for (let i = 0; i < p.length; i += 3) {
        p[i] += wx * sp * dt; p[i + 2] += wz * sp * dt; p[i + 1] += Math.sin(i + game.time.total * 3) * dt * 0.8;
        if (p[i] > 22) p[i] -= 44; else if (p[i] < -22) p[i] += 44;
        if (p[i + 2] > 22) p[i + 2] -= 44; else if (p[i + 2] < -22) p[i + 2] += 44;
        if (p[i + 1] < 0) p[i + 1] += 14; else if (p[i + 1] > 14) p[i + 1] -= 14;
      }
      this.sand.geometry.attributes.position.needsUpdate = true;
      this.sand.position.set(cam.x, cam.y - 5, cam.z);
    }
    // şimşek (kum fırtınasında yok)
    if (storm && this.k > 0.5 && this.sandK < 0.5 && Math.random() < dt * (this.snowK > 0.5 ? 0.02 : 0.09)) this.strike(game);
    if (this.boltT > 0) {
      this.boltT -= dt;
      this.bolt.material.opacity = this.boltT > 0.2 ? 1 : Math.random() < 0.5 ? 0.9 : 0.15;
      if (this.boltT <= 0) this.bolt.visible = false;
    }
    for (const th of this.thunder) { th.t -= dt; if (th.t <= 0) sfx('thunder', th.m); }
    this.thunder = this.thunder.filter((th) => th.t > 0);
    this.updateClouds(dt, game);
  }

  updateClouds(dt, game) {
    const cam = game.camera.position, far = game.camera.far;
    const coverT = { clear: 0.22, cloudy: 0.85, rain: 1, storm: 1, fog: 0.55 }[this.state] * (1 - this.sandK * 0.7);
    this.cover += (coverT - this.cover) * Math.min(1, dt * 0.05);
    const hRel = Math.min(70, far * 0.45), Y = Math.max(cam.y + hRel, 60);
    const R = Math.sqrt(Math.max(400, (far * 0.95) ** 2 - (Y - cam.y) ** 2));
    const sp = (this.state === 'storm' ? 6 : 2.5) / R;
    this.cOff += sp * dt;
    // renk: gündüz beyaz, fırtınada koyu gri, gece karanlık
    const dl = game.dayLight ?? 1, dark = Math.min(0.85, this.k * 0.75 + (this.state === 'storm' ? 0.15 : 0));
    this.cloudMat.color.setRGB(1, 1, 1).lerp(new THREE.Color('#5a6068'), dark).multiplyScalar(0.18 + dl * 0.82);
    if (game.skyCol) this.cloudMat.color.lerp(game.skyCol, 0.18 + this.sandK * 0.4);
    if (game.lightning > 0) this.cloudMat.color.lerp(new THREE.Color('#ffffff'), game.lightning * 1.6);
    let n = 0;
    const wx = Math.cos(this.windA), wz = Math.sin(this.windA);
    for (const c of this.cl) {
      c.s += ((c.th < this.cover ? 1 : 0) - c.s) * Math.min(1, dt * 0.08);
      let ux = c.x + wx * this.cOff - (cam.x / R), uz = c.z + wz * this.cOff - (cam.z / R);
      ux = ((ux + 1) % 2 + 2) % 2 - 1; uz = ((uz + 1) % 2 + 2) % 2 - 1;
      // kenarlarda küçülerek kaybolsun
      const edge = Math.max(0, 1 - Math.max(0, Math.hypot(ux, uz) - 0.7) / 0.3);
      const sc = c.s * edge * c.size * (R / 160 + 0.4);
      for (const p of c.puffs) {
        this._v.set(cam.x + ux * R + p[0] * sc, Y + p[1] * sc * 0.6 + c.size * 6, cam.z + uz * R + p[2] * sc);
        this._s.set(p[3] * sc, p[3] * sc * 0.42, p[3] * sc * 0.8);
        if (sc < 0.01) this._s.set(0, 0, 0);
        this.clouds.setMatrixAt(n++, this._m.compose(this._v, this._q, this._s));
      }
    }
    this.clouds.instanceMatrix.needsUpdate = true;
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
      g.announce('✈️ <b>Yardım kargosu</b> atıldı! Haritada 📦 olarak işaretli.', 'big');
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
    if (!g.isClient && g.time.total >= this.next) { this.next = g.time.total + 1200 + Math.random() * 900; this.spawn(); }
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
    this.g.announce('🚁 Bir saldırı helikopteri adada devriye geziyor! Saklan ya da düşür.', 'warn');
  }
  // mermi/ok çizgisi helikoptere değdi mi?
  segHit(p0, p1) {
    const h = this.h; if (!h || h.state === 'crash') return false;
    const c = new THREE.Vector3(h.x, h.y, h.z), d = p1.clone().sub(p0), L = d.length(); if (L <= 0) return false;
    d.divideScalar(L);
    const t = Math.max(0, Math.min(L, c.clone().sub(p0).dot(d)));
    return p0.clone().addScaledVector(d, t).distanceTo(c) < 3.2;
  }
  damage(n, by = null) {
    const h = this.h; if (!h || h.state === 'crash') return;
    if (this.g.isClient) { this.g.net.hurtBoss('heli', n); this.g.hud.hitMarker(); return; }
    h.hp -= n; h.by = by; h.state = 'attack'; h.life = Math.max(h.life, 90);
    if (!by) this.g.hud.hitMarker();
    if (h.hp <= 0) { h.state = 'crash'; h.vy = 0; this.g.announce('💥 Saldırı helikopteri vuruldu, düşüyor!', 'big'); (by || this.g).credit('heli', 1); }
  }
  // Ağ: konum özeti (sunucu) ve onu izleme (istemci)
  snap() { const h = this.h; return h ? [+h.x.toFixed(1), +h.y.toFixed(1), +h.z.toFixed(1), +h.yaw.toFixed(2), h.state === 'crash' ? 1 : 0] : 0; }
  mirror(s) {
    if (!s) { this.remove(); return; }
    if (!this.h) this.h = { x: s[0], y: s[1], z: s[2], yaw: s[3], hp: 1, state: 'patrol', mesh: this.build() };
    this.h.n = { x: s[0], y: s[1], z: s[2], yaw: s[3] }; this.h.state = s[4] ? 'crash' : 'patrol';
  }
  update(dt) {
    const G = this.g;
    if (G.isClient) { const h = this.h; if (h) { h.mesh.userData.rotor.rotation.y += dt * 30; glide(h, h.n, dt); this.place(); } return; }
    if (G.creative) { if (this.h) this.remove(); return; }
    if (!this.h) {
      if (G.time.total >= this.next) { this.next = G.time.total + 3000 + Math.random() * 2400; this.spawn(); }
      return;
    }
    const h = this.h, T = G.nearP(h.x, h.z, true) || G.nearP(h.x, h.z), P = T.pos;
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
        G.announce('📦 Helikopter enkazında değerli sandıklar var!', 'big');
        this.remove();
      }
      this.place();
      return;
    }
    const dp = Math.hypot(P.x - h.x, P.z - h.z);
    if (h.state === 'patrol' && dp < 90 && !T.dead && !T.inSafe && P.y > -0.5 && !(G.metro && G.metro.inside(P.x, P.y, P.z))) { h.state = 'attack'; h.life = Math.max(h.life, 120); sfx('growl', 0.3); }
    let tx = h.tx, tz = h.tz, ty = 60;
    if (h.state === 'attack') {
      if (T.dead || dp > 160) { h.state = 'patrol'; }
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
    if (h.state === 'attack' && !T.dead) {
      h.fireT -= dt;
      if (h.fireT <= 0) {
        h.fireT = 4;
        // görüş hattı: yapı arkasında saklanan oyuncuya ateş etmez
        const from = new THREE.Vector3(h.x, h.y - 0.6, h.z), to = new THREE.Vector3(P.x, P.y + 1.2, P.z);
        const d = to.clone().sub(from), L = d.length(); d.divideScalar(L);
        const blocked = G.building.rayCast(from, d, L - 0.5) || G.monuments.rayCast(from, d, L - 0.5) || G.explosives.smokeBlocks(from.x, from.y, from.z, to.x, to.y, to.z);
        for (let k = 0; k < 8; k++) {
          setTimeout(() => {
            if (!this.h || T.dead) return;
            const off = new THREE.Vector3((Math.random() - 0.5) * 3, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 3);
            G.tracer(from, to.clone().add(off));
            if (!blocked && Math.random() < 0.25) T.damage(3.5, true, true, 'bullet', { by: 'Saldırı Helikopteri' });
          }, k * 90);
        }
        G.sfxAll('gun', from.x, from.y, from.z, 1, 140);
      }
    }
    if (h.life <= 0 && (Math.abs(h.x) > G.world.ext / 2 + 20 || Math.abs(h.z) > G.world.ext / 2 + 20)) { this.remove(); return; }
    if (h.life <= -120) { this.remove(); return; }
    this.place();
  }
  place() { const h = this.h; h.mesh.position.set(h.x, h.y, h.z); h.mesh.rotation.set(h.state === 'crash' ? 0.4 : 0.12, h.yaw, 0, 'YXZ'); }
  remove() { if (this.h) { this.g.scene.remove(this.h.mesh); this.h = null; } }
}
