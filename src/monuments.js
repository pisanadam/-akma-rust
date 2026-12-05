// Yapı bölgeleri (monümanlar): terk edilmiş kamp, eski radar istasyonu. Ganimet, geri dönüştürücü ve haydutlar içerir.
import * as THREE from 'three';
import { mulberry32 } from './noise.js';
import { stoneTexture, metalTexture } from './textures.js';

export const MON_TYPES = {
  camp: { n: 'Terk Edilmiş Kamp', r: 18 },
  radar: { n: 'Eski Radar İstasyonu', r: 26 },
  station: { n: 'Terk Edilmiş Benzinlik', r: 16 },
  warehouse: { n: 'Eski Depo', r: 20 },
};

// Dünya üretiminde: yer seç
export function pickMonuments(world) {
  const rng = mulberry32((world.seed ^ 0x51ed27) >>> 0);
  const out = [];
  const count = world.size < 400 ? 2 : world.size < 600 ? 3 : 4;
  const types = ['radar', 'camp', 'camp', 'radar'];
  for (let k = 0; k < 600 && out.length < count; k++) {
    const x = (rng() - 0.5) * world.size * 0.8, z = (rng() - 0.5) * world.size * 0.8;
    const type = types[out.length];
    const R = MON_TYPES[type].r;
    const h = world.heightAt(x, z);
    if (h < 3 || h > 28) continue;
    let mn = 1e9, mx = -1e9;
    for (let a = 0; a < 8; a++) for (const rr of [R * 0.5, R]) {
      const hh = world.heightAt(x + Math.cos(a * 0.785) * rr, z + Math.sin(a * 0.785) * rr);
      mn = Math.min(mn, hh); mx = Math.max(mx, hh);
    }
    if (mx - mn > 3.5 || mn < 1.5) continue;
    if (out.some((m) => Math.hypot(m.x - x, m.z - z) < 140)) continue;
    out.push({ type, x, z, y: h, n: MON_TYPES[type].n, R });
  }
  // ikinci tur (yeni yapılar — eski kayıtları bozmamak için sona eklenir)
  const rng2 = mulberry32((world.seed ^ 0x2b3c4d) >>> 0);
  const extra = world.size < 400 ? ['station'] : ['station', 'warehouse'];
  for (let k = 0, i = 0; k < 800 && i < extra.length; k++) {
    const x = (rng2() - 0.5) * world.size * 0.8, z = (rng2() - 0.5) * world.size * 0.8;
    const type = extra[i], R = MON_TYPES[type].r, h = world.heightAt(x, z);
    if (h < 3 || h > 28) continue;
    let mn = 1e9, mx = -1e9;
    for (let a = 0; a < 8; a++) for (const rr of [R * 0.5, R]) { const hh = world.heightAt(x + Math.cos(a * 0.785) * rr, z + Math.sin(a * 0.785) * rr); mn = Math.min(mn, hh); mx = Math.max(mx, hh); }
    if (mx - mn > 3 || mn < 1.5) continue;
    if (out.some((m) => Math.hypot(m.x - x, m.z - z) < 110)) continue;
    out.push({ type, x, z, y: h, n: MON_TYPES[type].n, R });
    i++;
  }
  return out;
}

export class Monuments {
  constructor(scene, world, list) {
    this.scene = scene; this.world = world; this.list = list;
    this.boxes = [];
    this.group = new THREE.Group();
    scene.add(this.group);
    const conc = stoneTexture(); conc.repeat.set(2, 1);
    this.mats = {
      concrete: new THREE.MeshLambertMaterial({ map: conc, color: '#b8b4ac' }),
      floor: new THREE.MeshLambertMaterial({ color: '#77736c' }),
      metal: new THREE.MeshLambertMaterial({ map: metalTexture(), color: '#9a9890' }),
      red: new THREE.MeshLambertMaterial({ map: metalTexture(), color: '#b0503a' }),
      blue: new THREE.MeshLambertMaterial({ map: metalTexture(), color: '#4a72a0' }),
      green: new THREE.MeshLambertMaterial({ map: metalTexture(), color: '#5d7a4a' }),
      wood: new THREE.MeshLambertMaterial({ color: '#6b4a2b', flatShading: true }),
      tent: new THREE.MeshLambertMaterial({ color: '#8f8460', flatShading: true, side: THREE.DoubleSide }),
      dish: new THREE.MeshLambertMaterial({ color: '#d8d8d0', side: THREE.DoubleSide }),
    };
    this.geo = new THREE.BoxGeometry(1, 1, 1);
    for (const m of list) {
      m.crates = []; m.barrels = []; m.npcSpots = [];
      if (m.type === 'radar') {
        m.crates.push(['crate', -6, -5, 'elite'], ['crate', 8, 6], ['crate', -12, 3], ['crate', 4, 12]);
        m.barrels.push([-3, 3], [-9, 14.5], [15, -3], [6, -10], [-14, -9]);
        m.npcSpots.push([-6, -4], [8, 6], [2, -10], [-10, 8], [12, 2]);
        m.recycler = [0, 3];
      } else if (m.type === 'station') {
        m.crates.push(['crate', -3, -3], ['crate', 4, 5]);
        m.barrels.push([7, -4], [-8, 4], [-6, -7], [9, 6]);
        m.npcSpots.push([0, 3], [-5, -5]);
        m.recycler = [6, -1];
      } else if (m.type === 'warehouse') {
        m.crates.push(['crate', -5, -3, 'elite'], ['crate', 4, -3], ['crate', 0, 4], ['crate', 12, 10]);
        m.barrels.push([-12, 8], [12, -10], [-3, 2], [6, 3], [-14, -12]);
        m.npcSpots.push([-4, 0], [5, 2], [12, 6], [-10, 10]);
        m.recycler = [-12, -2];
      } else {
        m.crates.push(['crate', -4, -1], ['crate', 3, -2], ['crate', 7, 9]);
        m.barrels.push([-8, 3], [10, -1], [0, 11], [-10, -8]);
        m.npcSpots.push([0, 0], [-6, 4], [6, -3]);
        m.recycler = [-1, -9];
      }
      m.spots = m.npcSpots.map(([x, z]) => ({ x, z, alive: null, respawnAt: 0 }));
    }
  }

  box(m, x, y, z, sx, sy, sz, mat, collide = true) {
    const mesh = new THREE.Mesh(this.geo, this.mats[mat]);
    mesh.scale.set(sx, sy, sz);
    mesh.position.set(m.x + x, y + sy / 2, m.z + z);
    mesh.castShadow = true; mesh.receiveShadow = true;
    this.group.add(mesh);
    if (collide) this.boxes.push([m.x + x - sx / 2, y, m.z + z - sz / 2, m.x + x + sx / 2, y + sy, m.z + z + sz / 2]);
    return mesh;
  }

  // Kapı boşluklu oda
  room(m, cx, cz, w, d, h, door) {
    const y0 = m.y - 1.2, H = h + 1.2, t = 0.4;
    const wall = (x, z, sx, sz) => this.box(m, x, y0, z, sx, H, sz, 'concrete');
    // kuzey/güney
    for (const s of [-1, 1]) {
      const side = s < 0 ? 'n' : 's';
      if (door === side) {
        const seg = (w - 1.6) / 2;
        wall(cx - w / 2 + seg / 2, cz + s * d / 2, seg, t);
        wall(cx + w / 2 - seg / 2, cz + s * d / 2, seg, t);
        this.box(m, cx, m.y + 2.4, cz + s * d / 2, 1.6, h - 2.4, t, 'concrete');
      } else wall(cx, cz + s * d / 2, w, t);
    }
    for (const s of [-1, 1]) {
      const side = s < 0 ? 'w' : 'e';
      if (door === side) {
        const seg = (d - 1.6) / 2;
        wall(cx + s * w / 2, cz - d / 2 + seg / 2, t, seg);
        wall(cx + s * w / 2, cz + d / 2 - seg / 2, t, seg);
        this.box(m, cx + s * w / 2, m.y + 2.4, cz, t, h - 2.4, 1.6, 'concrete');
      } else wall(cx + s * w / 2, cz, t, d);
    }
    this.box(m, cx, m.y + h, cz, w + 0.4, 0.3, d + 0.4, 'concrete');
    this.box(m, cx, m.y - 1, cz, w, 1.05, d, 'floor');
  }

  container(m, x, z, rotX, mat) {
    if (rotX) this.box(m, x, m.y - 0.3, z, 6, 2.9, 2.4, mat);
    else this.box(m, x, m.y - 0.3, z, 2.4, 2.9, 6, mat);
  }

  build(game) {
    const W = this.world;
    for (const m of this.list) {
      const rng = mulberry32(Math.floor(m.x * 1000 + m.z));
      if (m.type === 'radar') {
        this.room(m, -6, -4, 10, 8, 3.6, 's');
        this.room(m, 8, 6, 6, 6, 3.2, 'w');
        this.container(m, -8, 10, true, 'red');
        this.container(m, 12, -8, false, 'blue');
        this.box(m, 12, m.y + 2.6, -8, 2.4, 2.9, 6, 'green');
        // radar kulesi
        const tx = 2, tz = -14;
        for (const [a, b] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) this.box(m, tx + a, m.y - 1, tz + b, 0.35, 13, 0.35, 'metal');
        this.box(m, tx, m.y + 12, tz, 4, 0.3, 4, 'metal');
        const dish = new THREE.Mesh(new THREE.SphereGeometry(3, 12, 6, 0, Math.PI * 2, 0, Math.PI / 3), this.mats.dish);
        dish.position.set(m.x + tx, m.y + 14.5, m.z + tz); dish.rotation.x = 1.0;
        this.group.add(dish);
        m.dish = dish;
      } else if (m.type === 'station') {
        this.room(m, -2, -2, 8, 6, 3.2, 's');
        for (const [a, b] of [[-3, 5], [3, 5], [-3, 9], [3, 9]]) this.box(m, a, m.y - 1, b, 0.3, 5.4, 0.3, 'metal');
        this.box(m, 0, m.y + 4.4, 7, 8, 0.4, 6, 'red', false);
        for (const a of [-1.5, 1.5]) { this.box(m, a, m.y - 0.2, 7, 0.8, 1.9, 0.6, 'blue'); }
        this.box(m, 0, m.y + 3.4, -5.2, 6, 0.9, 0.2, 'red', false);
      } else if (m.type === 'warehouse') {
        // büyük hangar: 4 duvar, iki geniş giriş
        const y0 = m.y - 1.2, H = 7.2;
        this.box(m, -9, y0, 0, 0.5, H, 14, 'metal'); this.box(m, 9, y0, 0, 0.5, H, 14, 'metal');
        this.box(m, -5.5, y0, -7, 7, H, 0.5, 'metal'); this.box(m, 5.5, y0, -7, 7, H, 0.5, 'metal');
        this.box(m, 0, m.y + 3.5, -7, 4, 2.5, 0.5, 'metal');
        this.box(m, -6, y0, 7, 6, H, 0.5, 'metal'); this.box(m, 6, y0, 7, 6, H, 0.5, 'metal');
        this.box(m, 0, m.y + 3.5, 7, 6, 2.5, 0.5, 'metal');
        this.box(m, 0, m.y + 6, 0, 18.6, 0.4, 14.6, 'green');
        this.box(m, 0, m.y - 1, 0, 18, 1.05, 14, 'floor');
        // raflar ve konteynerler
        for (const z of [-4, 0]) this.box(m, -5, m.y, z, 6, 2.2, 1, 'wood');
        this.box(m, 5, m.y, -4, 1.2, 1.6, 1.2, 'wood'); this.box(m, 6.4, m.y, -4.2, 1.2, 1.2, 1.2, 'wood');
        this.container(m, 14, 0, false, 'blue');
        this.container(m, -14, 3, false, 'red');
      } else {
        // çit
        for (let i = 0; i < 26; i++) {
          const a = (i / 26) * Math.PI * 2;
          if (i % 13 === 0) continue;
          const x = Math.cos(a) * 15, z = Math.sin(a) * 15;
          const gh = W.heightAt(m.x + x, m.z + z);
          this.box({ x: m.x, z: m.z, y: gh }, x, gh - 1, z, 0.35, 3.4 + rng() * 0.6, 0.35, 'wood');
        }
        for (const [x, z, r] of [[-6, -4, 2.6], [5, -6, 2.4], [-2, 7, 2.8]]) {
          const gh = W.heightAt(m.x + x, m.z + z);
          const t = new THREE.Mesh(new THREE.ConeGeometry(r, 2.6, 4, 1, true), this.mats.tent);
          t.position.set(m.x + x, gh + 1.3, m.z + z); t.rotation.y = rng() * 3;
          this.group.add(t);
          this.boxes.push([m.x + x - r * 0.55, gh, m.z + z - r * 0.55, m.x + x + r * 0.55, gh + 1.2, m.z + z + r * 0.55]);
        }
        this.container(m, 8, 5, true, 'green');
      }
      // alanın içindeki ağaç/kayaları kaldır
      W.nearby(m.x, m.z, m.R + 2, (r) => {
        if (!r.mon && Math.hypot(r.x - m.x, r.z - m.z) < m.R + 1) { r.alive = false; r.gone = true; r.im.setMatrixAt(r.ii, new THREE.Matrix4().makeScale(0, 0, 0)); r.im.instanceMatrix.needsUpdate = true; }
      });
    }
  }

  // Ganimet kaynaklarını dünyaya ekle (instancing'den önce çağrılır)
  addLoot(world) {
    const rng = mulberry32((world.seed ^ 0x77aa11) >>> 0);
    for (const m of this.list) {
      for (const c of m.crates) {
        const x = m.x + c[1], z = m.z + c[2];
        world.addRes('crate', x, m.type !== 'camp' ? Math.max(m.y, world.heightAt(x, z)) : world.heightAt(x, z), z, rng);
        const r = world.res[world.res.length - 1];
        if (c[3]) r.elite = true;
        r.mon = true;
      }
      for (const [bx, bz] of m.barrels) {
        const x = m.x + bx, z = m.z + bz;
        world.addRes('barrel', x, Math.max(m.type !== 'camp' ? m.y : 0, world.heightAt(x, z)), z, rng);
        world.res[world.res.length - 1].mon = true;
      }
    }
  }

  boxesNear(x, z, r, cb) {
    for (const b of this.boxes) if (x + r > b[0] && x - r < b[3] && z + r > b[2] && z - r < b[5]) cb(b);
  }

  rayCast(o, d, maxD) {
    let best = null;
    for (const b of this.boxes) {
      let tmin = 0, tmax = maxD, axis = -1, sign = 0, ok = true;
      for (let a = 0; a < 3; a++) {
        const oa = a === 0 ? o.x : a === 1 ? o.y : o.z, da = a === 0 ? d.x : a === 1 ? d.y : d.z;
        if (Math.abs(da) < 1e-8) { if (oa < b[a] || oa > b[a + 3]) { ok = false; break; } continue; }
        let t1 = (b[a] - oa) / da, t2 = (b[a + 3] - oa) / da, s = -1;
        if (t1 > t2) { const t = t1; t1 = t2; t2 = t; s = 1; }
        if (t1 > tmin) { tmin = t1; axis = a; sign = s; }
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) { ok = false; break; }
      }
      if (!ok || axis < 0) continue;
      if (!best || tmin < best.t) {
        const n = new THREE.Vector3(); n.setComponent(axis, sign);
        best = { t: tmin, n, point: new THREE.Vector3(o.x + d.x * tmin, o.y + d.y * tmin, o.z + d.z * tmin) };
      }
    }
    return best;
  }

  update(dt) { for (const m of this.list) if (m.dish) m.dish.rotation.z += dt * 0.3; }
}
