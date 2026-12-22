// Demiryolu: en uzak iki yapı bölgesi arasında ray hattı ve üzerinde sürülebilen maden treni.
import * as THREE from 'three';

export class Railway {
  // saved: sunucudan gelen hat ([x, z, zemin, y] noktaları; 0 = hat yok). undefined: rota hesaplanır
  constructor(game, saved) {
    this.g = game;
    this.path = null;
    if (saved !== undefined) {
      if (!Array.isArray(saved) || saved.length < 4 || saved.length > 2000 || !saved.every((p) => Array.isArray(p) && p.length >= 4 && p.every((v) => typeof v === 'number' && isFinite(v)))) return;
      this.setup(saved.map(([x, z, t, y]) => ({ x, z, t, y }))); return;
    }
    const land = game.monuments.list.filter((m) => !m.sea);
    // oyuncu yapıları (temeller) ve yerleştirilmiş eşyalar: hat bunlardan uzak geçmeli
    const pieces = (game.building ? game.building.pieces : []).filter((p) => p.t === 'foundation' || p.t === 'tri');
    const owned = game.ents.list.filter((e) => !e.mon);
    const pairs = [];
    for (let i = 0; i < land.length; i++) for (let j = i + 1; j < land.length; j++) { const d = Math.hypot(land[i].x - land[j].x, land[i].z - land[j].z); if (d >= 120) pairs.push([d, land[i], land[j]]); }
    pairs.sort((a, b) => b[0] - a[0]);
    let pts = null;
    // en uzak çiftten başlayarak, kıvrım biçimini de değiştirip üslerden geçmeyen bir rota ara
    for (const [bd, A, B] of pairs.slice(0, 8)) {
      for (const wk of [1, -1, 2, -2, 0, 3, -3]) {
        const cand = this.route(A, B, bd, wk);
        const clash = cand.some((p) => pieces.some((q) => Math.abs(q.x - p.x) < 9 && Math.abs(q.z - p.z) < 9) || owned.some((e) => Math.abs(e.x - p.x) < 6 && Math.abs(e.z - p.z) < 6));
        if (!clash) { pts = cand; break; }
      }
      if (pts) break;
    }
    if (!pts) return;
    const N = pts.length - 1;
    const mx = pts.map((p, i) => { let m = -1e9; for (let k = -4; k <= 4; k++) { const q = pts[Math.min(N, Math.max(0, i + k))]; m = Math.max(m, q.t); } return m; });
    pts.forEach((p, i) => { let s = 0, c = 0; for (let k = -6; k <= 6; k++) { s += mx[Math.min(N, Math.max(0, i + k))]; c++; } p.y = Math.max(s / c, p.t + 0.15); });
    this.setup(pts);
  }

  setup(pts) {
    const game = this.g; let acc = 0;
    pts.forEach((p, i) => { if (i) acc += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y, p.z - pts[i - 1].z); p.s = acc; });
    this.path = pts; this.len = acc;
    this.buildMesh();
    this.cart = game.ents.add({ type: 'workcart', x: pts[2].x, y: pts[2].y, z: pts[2].z, rot: 0, mon: true });
    this.cart.s = pts[2].s; this.cart.v = 0;
    this.placeCart(this.cart);
  }

  route(A, B, bd, wk) {
    const W = this.g.world;
    const dx = (B.x - A.x) / bd, dz = (B.z - A.z) / bd;
    const x0 = A.x + dx * (A.R + 8), z0 = A.z + dz * (A.R + 8), x1 = B.x - dx * (B.R + 8), z1 = B.z - dz * (B.R + 8);
    const L = Math.hypot(x1 - x0, z1 - z0), N = Math.max(2, Math.round(L / 3));
    // yatay olarak hafif kıvrımlı rota
    const pts = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const wob = (Math.abs(wk) < 2 ? Math.sin(t * Math.PI * 2) * Math.sin(t * Math.PI) * wk : Math.sin(t * Math.PI) * Math.sign(wk) * (Math.abs(wk) - 1)) * Math.min(25, L * 0.06);
      const x = x0 + (x1 - x0) * t - dz * wob, z = z0 + (z1 - z0) * t + dx * wob;
      pts.push({ x, z, t: Math.max(0.8, W.heightAt(x, z)) });
    }
    return pts;
  }

  buildMesh() {
    const pts = this.path, n = pts.length - 1;
    const railM = new THREE.MeshLambertMaterial({ color: '#5a5450' }), sleepM = new THREE.MeshLambertMaterial({ color: '#4a3424', flatShading: true }), pilM = new THREE.MeshLambertMaterial({ color: '#8a867e', flatShading: true });
    const box = new THREE.BoxGeometry(1, 1, 1);
    const rails = new THREE.InstancedMesh(box, railM, n * 2), sl = new THREE.InstancedMesh(box, sleepM, n * 2);
    const pil = []; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    let ri = 0, si = 0;
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[i + 1];
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz);
      const yaw = Math.atan2(dx, dz), pitch = -Math.asin(dy / L);
      e.set(pitch, yaw, 0, 'YXZ'); q.setFromEuler(e);
      const px = -Math.cos(yaw), pz = Math.sin(yaw);
      for (const sd of [-0.55, 0.55]) {
        m4.compose(new THREE.Vector3((a.x + b.x) / 2 + px * sd, (a.y + b.y) / 2 + 0.22, (a.z + b.z) / 2 + pz * sd), q, new THREE.Vector3(0.08, 0.12, L + 0.02));
        rails.setMatrixAt(ri++, m4);
      }
      for (const f of [0.25, 0.75]) {
        m4.compose(new THREE.Vector3(a.x + dx * f, a.y + dy * f + 0.08, a.z + dz * f), q, new THREE.Vector3(1.8, 0.12, 0.25));
        sl.setMatrixAt(si++, m4);
      }
      if (i % 3 === 0 && a.y - a.t > 1.2) pil.push(a);
    }
    rails.castShadow = true; sl.receiveShadow = true;
    this.g.scene.add(rails, sl);
    if (pil.length) {
      const pm = new THREE.InstancedMesh(box, pilM, pil.length);
      pil.forEach((p, i) => { const h = p.y - Math.min(p.t, 0) + 1.5; m4.compose(new THREE.Vector3(p.x, p.y - h / 2, p.z), new THREE.Quaternion(), new THREE.Vector3(0.7, h, 0.7)); pm.setMatrixAt(i, m4); });
      this.g.scene.add(pm);
    }
  }

  at(s) {
    const pts = this.path;
    s = Math.max(0, Math.min(this.len, s));
    let lo = 0, hi = pts.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m].s < s) lo = m; else hi = m; }
    const a = pts[lo], b = pts[hi], k = (s - a.s) / ((b.s - a.s) || 1);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k, rot: Math.atan2(-(b.x - a.x), -(b.z - a.z)), pitch: Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)) };
  }

  placeCart(e) {
    const p = this.at(e.s);
    e.x = p.x; e.y = p.y + 0.2; e.z = p.z; e.rot = p.rot;
    if (e.mesh) { e.mesh.position.set(e.x, e.y, e.z); e.mesh.rotation.set(p.pitch, p.rot, 0, 'YXZ'); }
  }

  // oyuncu sürerken
  drive(dt, mv, game) {
    const e = this.cart, fwd = -mv.y;
    const max = mv.sprint ? 16 : 10;
    e.v += (fwd * max - e.v) * Math.min(1, dt * (fwd ? 0.6 : 0.9));
    const ns = e.s + e.v * dt;
    if (ns < 2 || ns > this.len - 2) { e.v = 0; if (!this._endT || game.time.total - this._endT > 3) { this._endT = game.time.total; game.hud.notify('🚂 Hattın sonu'); } }
    else e.s = ns;
    this.placeCart(e);
    const sn = Math.sin(e.rot), cs = Math.cos(e.rot);
    game.pos.set(e.x + sn * 0.6, e.y + 1.0, e.z + cs * 0.6);
    game.vel.set(-sn * e.v, 0, -cs * e.v);
    if (e.wheels) for (const w of e.wheels) w.rotation.x -= e.v * dt * 2.2;
    if (Math.abs(e.v) > 3 && Math.random() < dt * 3) game.particles.burst(new THREE.Vector3(e.x, e.y + 3.2, e.z), '#8a8680', 2);
  }
}
