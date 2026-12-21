// Yapı bölgeleri (monümanlar): terk edilmiş kamp, eski radar istasyonu. Ganimet, geri dönüştürücü ve haydutlar içerir.
import * as THREE from 'three';
import { mulberry32 } from './noise.js';
import { stoneTexture, metalTexture, hdMaterial } from './textures.js';

export const MON_TYPES = {
  camp: { n: 'Terk Edilmiş Kamp', r: 18 },
  radar: { n: 'Eski Radar İstasyonu', r: 26 },
  station: { n: 'Terk Edilmiş Benzinlik', r: 16 },
  warehouse: { n: 'Eski Depo', r: 20 },
  tunnel: { n: 'Askerî Tüneller', r: 24 },
  water: { n: 'Su Arıtma Tesisi', r: 26 },
  launch: { n: 'Fırlatma Üssü', r: 30 },
  oilrig: { n: 'Petrol Platformu', r: 16 },
  outpost: { n: 'Güvenli Kasaba', r: 26 },
  cave: { n: 'Mağara', r: 20 },
  bunker: { n: 'Askerî Sığınak', r: 18 },
  metro: { n: 'Metro İstasyonu', r: 11 },
};

// Dünya üretiminde: yer seç
export function pickMonuments(world, avoid = [], avoid2 = []) {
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
  // üçüncü tur: büyük askerî yapılar (varsa yer bulunursa)
  const rng3 = mulberry32((world.seed ^ 0x6e7f81) >>> 0);
  const big = world.size < 400 ? ['tunnel'] : world.size < 600 ? ['tunnel', 'water'] : ['tunnel', 'water', 'launch'];
  for (let k = 0, i = 0; k < 1500 && i < big.length; k++) {
    const x = (rng3() - 0.5) * world.size * 0.8, z = (rng3() - 0.5) * world.size * 0.8;
    const type = big[i], R = MON_TYPES[type].r, h = world.heightAt(x, z);
    if (k === 1499) { i++; k = 0; continue; }
    if (h < 3 || h > 30) continue;
    let mn = 1e9, mx = -1e9;
    for (let a = 0; a < 8; a++) for (const rr of [R * 0.5, R]) { const hh = world.heightAt(x + Math.cos(a * 0.785) * rr, z + Math.sin(a * 0.785) * rr); mn = Math.min(mn, hh); mx = Math.max(mx, hh); }
    if (mx - mn > 4.5 || mn < 1.5) continue;
    if (out.some((m) => Math.hypot(m.x - x, m.z - z) < m.R + R + 40)) continue;
    if (avoid.some((q) => Math.hypot(q.x - x, q.z - z) < R + 8)) continue; // eski kayıtlardaki üslerin üstüne kurulmasın
    out.push({ type, x, z, y: h, n: MON_TYPES[type].n, R });
    i++; k = 0;
  }
  // bulunamayanlar için daha gevşek koşullarla ikinci arama (eski dünyalardaki yerleşimi bozmaz)
  const rng4 = mulberry32((world.seed ^ 0x51a7c3) >>> 0), late = [];
  for (const type of big) {
    if (out.some((m) => m.type === type)) continue;
    const R = MON_TYPES[type].r;
    let best = null, bs = 1e9;
    for (let k = 0; k < 3000; k++) {
      const x = (rng4() - 0.5) * world.size * 0.88, z = (rng4() - 0.5) * world.size * 0.88, h = world.heightAt(x, z);
      if (h < 2 || h > 36) continue;
      let mn = 1e9, mx = -1e9;
      for (let a = 0; a < 8; a++) for (const rr of [R * 0.5, R]) { const hh = world.heightAt(x + Math.cos(a * 0.785) * rr, z + Math.sin(a * 0.785) * rr); mn = Math.min(mn, hh); mx = Math.max(mx, hh); }
      if (mn < 1 || mx - mn > 6) continue;
      if (out.concat(late).some((m) => Math.hypot(m.x - x, m.z - z) < m.R + R + 15)) continue;
      if (avoid.some((q) => Math.hypot(q.x - x, q.z - z) < R + 8)) continue;
      const sc = mx - mn;
      if (sc < bs) { bs = sc; best = { type, x, z, y: Math.max(h, (mn + mx) / 2), n: MON_TYPES[type].n, R }; if (sc < 4.5) break; }
    }
    if (best) late.push(best);
  }
  // petrol platformu: denizde, adaya yakın derin su
  for (let k = 0; k < 2000; k++) {
    const a = rng3() * Math.PI * 2, r = world.ext * (0.3 + rng3() * 0.15);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(x) > world.ext / 2 - 40 || Math.abs(z) > world.ext / 2 - 40) continue;
    let ok = true;
    for (let b = 0; b < 8 && ok; b++) for (const rr of [0, 12, 24]) if (world.heightAt(x + Math.cos(b * 0.785) * rr, z + Math.sin(b * 0.785) * rr) > -4) ok = false;
    if (!ok) continue;
    let near = 1e9; for (let b = 0; b < 16; b++) for (let rr = 30; rr < 140; rr += 10) if (world.heightAt(x + Math.cos(b * 0.39) * rr, z + Math.sin(b * 0.39) * rr) > 0) near = Math.min(near, rr);
    if (near > 130) continue;
    out.push({ type: 'oilrig', x, z, y: 10, n: MON_TYPES.oilrig.n, R: 16, sea: true });
    break;
  }
  // v0.16 yapıları: ayrı tohumla, en sona (eski kayıtlarda ganimet sırası bozulmasın)
  const rng5 = mulberry32((world.seed ^ 0x7a3f19) >>> 0), v16 = [];
  const far = avoid.concat(avoid2);
  for (const type of ['outpost', 'cave', 'bunker']) {
    const R = MON_TYPES[type].r;
    let best = null, bs = 1e9;
    for (let k = 0; k < 2500; k++) {
      const x = (rng5() - 0.5) * world.size * 0.85, z = (rng5() - 0.5) * world.size * 0.85, h = world.heightAt(x, z);
      if (h < 2.5 || h > 34) continue;
      let mn = 1e9, mx = -1e9;
      for (let a = 0; a < 8; a++) for (const rr of [R * 0.5, R]) { const hh = world.heightAt(x + Math.cos(a * 0.785) * rr, z + Math.sin(a * 0.785) * rr); mn = Math.min(mn, hh); mx = Math.max(mx, hh); }
      if (mn < 1.5 || mx - mn > 5.5) continue;
      if (out.concat(late, v16).some((m) => Math.hypot(m.x - x, m.z - z) < m.R + R + 20)) continue;
      if (far.some((q) => q && Math.hypot(q.x - x, q.z - z) < R + 10)) continue;
      const sc = mx - mn;
      if (sc < bs) { bs = sc; best = { type, x, z, y: Math.max(h, (mn + mx) / 2), n: MON_TYPES[type].n, R }; if (sc < 2.5) break; }
    }
    if (best) v16.push(best);
  }
  // kayıt uyumu: sonradan bulunanlar listenin sonuna (ganimet sırası bozulmasın)
  return out.concat(late, v16);
}

export class Monuments {
  constructor(scene, world, list) {
    this.scene = scene; this.world = world; this.list = list;
    this.boxes = [];
    this.ladders = [];
    this.group = new THREE.Group();
    scene.add(this.group);
    const conc = stoneTexture(); conc.repeat.set(2, 1);
    this.mats = {
      concrete: hdMaterial({ map: conc, color: '#b8b4ac' }, 2),
      floor: new THREE.MeshLambertMaterial({ color: '#77736c' }),
      metal: hdMaterial({ map: metalTexture(), color: '#9a9890' }),
      red: hdMaterial({ map: metalTexture(), color: '#b0503a' }),
      blue: hdMaterial({ map: metalTexture(), color: '#4a72a0' }),
      green: hdMaterial({ map: metalTexture(), color: '#5d7a4a' }),
      wood: new THREE.MeshLambertMaterial({ color: '#6b4a2b', flatShading: true }),
      tent: new THREE.MeshLambertMaterial({ color: '#8f8460', flatShading: true, side: THREE.DoubleSide }),
      rock: hdMaterial({ map: stoneTexture(), color: '#6e6a64', flatShading: true }, 1.5),
      awning: new THREE.MeshLambertMaterial({ color: '#b84a2a', flatShading: true, side: THREE.DoubleSide }),
      awning2: new THREE.MeshLambertMaterial({ color: '#3a6aa0', flatShading: true, side: THREE.DoubleSide }),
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
      } else if (m.type === 'tunnel') {
        m.crates.push(['crate', -8, 0, 'elite'], ['crate', 8, 0, 'elite'], ['crate', 0, -9], ['crate', 14, 10]);
        m.barrels.push([-14, -10], [12, -12], [-3, 12], [16, 4]);
        m.npcSpots.push([-6, 0], [6, 0], [0, 0], [12, 8], [-12, 8]);
        m.recycler = [0, 10]; m.locked = [3, -1.2];
      } else if (m.type === 'water') {
        m.crates.push(['crate', 12, -10], ['crate', -14, 8], ['crate', 3, 14]);
        m.barrels.push([-6, -14], [16, 4], [-18, -4], [8, 17], [0, -4]);
        m.npcSpots.push([10, -10], [-12, 8], [0, 12], [-4, -12]);
        m.recycler = [6, 6];
      } else if (m.type === 'launch') {
        m.crates.push(['crate', -14, -6, 'elite'], ['crate', -10, 6, 'elite'], ['crate', 16, 14, 'elite'], ['crate', 10, -18]);
        m.barrels.push([-20, 10], [20, -6], [4, 22], [-6, -22], [22, 20]);
        m.npcSpots.push([-12, 0], [12, 0], [0, 14], [0, -14], [18, 16], [-18, -14]);
        m.recycler = [-4, 16]; m.locked = [-15, 2];
      } else if (m.type === 'oilrig') {
        m.crates.push(['crate', -6, -6, 'elite', 10], ['crate', 6, 7, 0, 10], ['crate', 2, -2, 'elite', 16]);
        m.barrels.push([-8, 7, 10], [8, -8, 10], [-2, 2, 16]);
        m.npcSpots.push([-5, 3], [5, -4], [0, 8], [-7, -2]);
        m.recycler = [7, 2]; m.locked = [-3, 1, 16];
        m.deck = (x, z) => Math.abs(x - m.x) < 10.3 && Math.abs(z - m.z) < 10.3;
        m.deckY = () => m.y;
      } else if (m.type === 'outpost') {
        m.safe = true;
        m.recycler = [12, 3];
        m.traders = [[-8, 9.2, 'weapons'], [0, 9.2, 'farm'], [8, 9.2, 'tools']];
        m.vend = [-12, 3];
      } else if (m.type === 'cave') {
        m.crates.push(['crate', -1, 5.5], ['crate', 9, 1, 'elite']);
        m.barrels.push([-9, 1], [5, -1], [1, 4]);
        m.npcSpots.push([-6, 0], [2, 4]);
        m.nodes = [['metal', -11, -1], ['sulfur', 11, -1], ['metal', -3, 6], ['sulfur', 3, 6.2]];
        m.recycler = null;
      } else if (m.type === 'bunker') {
        m.crates.push(['crate', -3, -5.2, 'elite'], ['crate', 0, -5.8, 'elite'], ['crate', 3, -5.2]);
        m.barrels.push([-9, 6], [9, 8], [-8, -9]);
        m.npcSpots.push([-6, 8], [6, 9], [0, 4]);
        m.recycler = [9, 2];
        m.fuseAt = [-4.6, 2]; m.readerAt = [1.4, -0.6]; m.doorAt = [0, -1];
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

  cyl(m, x, y, z, r, h, mat, seg = 12) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), this.mats[mat]);
    mesh.position.set(m.x + x, y + h / 2, m.z + z); mesh.castShadow = true; mesh.receiveShadow = true;
    this.group.add(mesh);
    const k = r * 0.85;
    this.boxes.push([m.x + x - k, y, m.z + z - k, m.x + x + k, y + h, m.z + z + k]);
    return mesh;
  }

  ladder(m, x, z, y0, y1, rot = 0) {
    const g = new THREE.Group();
    for (const s of [-0.25, 0.25]) { const r = new THREE.Mesh(this.geo, this.mats.metal); r.scale.set(0.06, y1 - y0, 0.06); r.position.set(s, (y1 - y0) / 2, 0); g.add(r); }
    for (let y = 0.3; y < y1 - y0; y += 0.4) { const r = new THREE.Mesh(this.geo, this.mats.metal); r.scale.set(0.5, 0.04, 0.04); r.position.y = y; g.add(r); }
    g.position.set(m.x + x, y0, m.z + z); g.rotation.y = rot;
    this.group.add(g);
    this.ladders.push({ x: m.x + x, z: m.z + z, y0, y1 });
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
      } else if (m.type === 'tunnel') {
        // uzun beton tünel: iki yan duvar, tavan, ara odalar
        const y0 = m.y - 1.2, H = 5.2;
        this.box(m, 0, y0, -3.2, 26, H, 0.6, 'concrete'); this.box(m, 0, y0, 3.2, 26, H, 0.6, 'concrete');
        this.box(m, 0, m.y + 3.8, 0, 26.6, 0.6, 7, 'concrete');
        this.box(m, 0, m.y - 1, 0, 26, 1.05, 6, 'floor');
        for (const s of [-1, 1]) { this.box(m, s * 13.2, y0, -2.4, 0.6, H, 1.6, 'concrete'); this.box(m, s * 13.2, y0, 2.4, 0.6, H, 1.6, 'concrete'); this.box(m, s * 13.2, m.y + 2.6, 0, 0.6, 1.8, 3.2, 'concrete'); }
        for (const x of [-4, 4]) { this.box(m, x, y0, -1.8, 0.4, H, 2.2, 'concrete'); }
        const hill = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 6.5, 2.2, 8, 1), this.mats.green); hill.scale.set(3.2, 1, 1); hill.position.set(m.x, m.y + 5.2, m.z); this.group.add(hill);
        this.box(m, 6, m.y + 4.4, 0, 1.2, 1.6, 1.2, 'metal', false);
        this.room(m, 10, 11, 7, 6, 3, 'w');
        this.container(m, -12, 10, true, 'green'); this.container(m, 16, -9, false, 'red');
        for (const [x, z] of [[-17, -6], [-17, 6], [17, 6]]) { this.box(m, x, m.y - 1, z, 2.2, 2.4, 2.2, 'concrete'); }
      } else if (m.type === 'water') {
        for (const [x, z, r] of [[-10, -6, 4.5], [-9, 7, 4], [12, 8, 5]]) {
          this.cyl(m, x, m.y - 1, z, r, 5.2, 'concrete', 16);
          const wt = new THREE.Mesh(new THREE.CylinderGeometry(r - 0.3, r - 0.3, 0.1, 16), new THREE.MeshLambertMaterial({ color: '#4a7a5a' })); wt.position.set(m.x + x, m.y + 4.1, m.z + z); this.group.add(wt);
        }
        this.room(m, 6, -8, 12, 8, 4, 'w');
        this.box(m, 6, m.y + 4, -8, 4, 3, 3, 'blue', false);
        for (let i = 0; i < 4; i++) this.box(m, -2, m.y + 0.6, -2 + i * 4, 0.6, 0.6, 3.6, 'metal', false);
        this.box(m, 2, m.y + 1.5, 4, 12, 0.6, 0.6, 'metal', false);
        this.container(m, 18, -12, true, 'blue');
      } else if (m.type === 'launch') {
        const tx = 6, tz = -6;
        for (const [a, b] of [[-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [2.5, 2.5]]) this.box(m, tx + a, m.y - 1, tz + b, 0.5, 28, 0.5, 'red');
        for (let y = 4; y < 27; y += 5) { this.box(m, tx, m.y + y, tz - 2.5, 5.5, 0.3, 0.3, 'red', false); this.box(m, tx, m.y + y, tz + 2.5, 5.5, 0.3, 0.3, 'red', false); }
        const rk = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.6, 22, 14), this.mats.dish); rk.position.set(m.x + tx + 5, m.y + 11, m.z + tz); rk.castShadow = true; this.group.add(rk);
        const nose = new THREE.Mesh(new THREE.ConeGeometry(1.4, 4, 14), this.mats.red); nose.position.set(m.x + tx + 5, m.y + 24, m.z + tz); this.group.add(nose);
        this.boxes.push([m.x + tx + 3.8, m.y - 1, m.z + tz - 1.2, m.x + tx + 6.2, m.y + 26, m.z + tz + 1.2]);
        this.box(m, tx + 2.5, m.y + 26, tz, 6, 0.4, 0.4, 'red', false);
        const y0 = m.y - 1.2, H = 9;
        this.box(m, -20, y0, 0, 0.5, H, 16, 'metal'); this.box(m, -6, y0, -8, 28, H, 0.5, 'metal');
        this.box(m, -6, y0, 8, 10, H, 0.5, 'metal'); this.box(m, -17.5, y0, 8, 5, H, 0.5, 'metal'); this.box(m, -12, m.y + 4, 8, 6, 4, 0.5, 'metal');
        this.box(m, -10, m.y + 7.8, 0, 21, 0.4, 16.6, 'green');
        this.box(m, -10, m.y - 1, 0, 20, 1.05, 16, 'floor');
        this.box(m, -14, m.y, -4, 6, 2.4, 1.2, 'wood'); this.box(m, -8, m.y, 3, 1.2, 1.4, 1.2, 'wood');
        this.container(m, 18, 10, true, 'blue'); this.container(m, 18, 16, true, 'red'); this.container(m, -2, 20, false, 'green');
        for (const [x, z] of [[20, -20], [-22, 22]]) this.cyl(m, x, m.y - 1, z, 3, 7, 'dish', 14);
      } else if (m.type === 'oilrig') {
        const Y = m.y;
        for (const [a, b] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) this.cyl(m, a, -14, b, 0.9, Y + 14 - 0.6, 'red', 10);
        this.box(m, 0, Y - 0.6, 0, 22, 0.6, 22, 'metal');
        this.box(m, 0, Y - 2.2, 0, 22.4, 1.6, 22.4, 'concrete', false);
        this.box(m, 0, Y, -11, 22, 1.1, 0.15, 'metal'); this.box(m, -11, Y, 0, 0.15, 1.1, 22, 'metal');
        this.box(m, -5.5, Y, 11, 11, 1.1, 0.15, 'metal'); this.box(m, 7, Y, 11, 8, 1.1, 0.15, 'metal');
        this.box(m, 11, Y, -5, 0.15, 1.1, 12, 'metal'); this.box(m, 11, Y, 7.5, 0.15, 1.1, 7, 'metal');
        this.ladder(m, 11.45, 1.5, -2.2, Y + 0.2, Math.PI / 2);
        this.ladder(m, 1.5, 11.45, -2.2, Y + 0.2);
        for (const [a, b] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) this.box(m, a, Y, b, 0.5, 5.4, 0.5, 'metal');
        this.box(m, 0, Y + 5.4, 0, 11, 0.5, 11, 'metal');
        this.box(m, 0, Y + 5.9, -5.4, 11, 1.1, 0.15, 'metal'); this.box(m, -5.4, Y + 5.9, 0, 0.15, 1.1, 11, 'metal'); this.box(m, 5.4, Y + 5.9, 0, 0.15, 1.1, 11, 'metal'); this.box(m, -1.5, Y + 5.9, 5.4, 8, 1.1, 0.15, 'metal');
        this.ladder(m, 4.2, 5.9, Y, Y + 6.1);
        this.box(m, -7, Y, 7, 3, 3, 3, 'blue'); this.container(m, 6, -7, true, 'red');
        this.cyl(m, -7, Y, -7, 1.6, 4, 'dish', 10);
        this.box(m, 9, Y, 9, 0.4, 14, 0.4, 'metal', false);
        const flare = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2.2, 8), new THREE.MeshBasicMaterial({ color: '#ffa23a' })); flare.position.set(m.x + 9, Y + 15, m.z + 9); this.group.add(flare); m.flare = flare;
        continue;
      } else if (m.type === 'outpost') {
        // duvarlı kasaba: kuzey ve güneyde kapı boşlukları
        const y0 = m.y - 1.2, H = 5.2;
        for (const s of [-1, 1]) {
          this.box(m, s * 20, y0, 0, 0.6, H, 40, 'concrete');
          this.box(m, -12.5, y0, s * 20, 15, H, 0.6, 'concrete'); this.box(m, 12.5, y0, s * 20, 15, H, 0.6, 'concrete');
          for (const x of [-5, 5]) this.box(m, x, y0, s * 20, 0.9, H + 1.2, 0.9, 'metal');
        }
        this.box(m, 0, m.y - 1, 0, 40, 1.05, 40, 'floor');
        this.room(m, -11, -11, 9, 7, 3.4, 's'); this.room(m, 11, -11, 9, 7, 3.4, 's');
        // tezgâh tenteleri
        for (const [x, mt] of [[-8, 'awning'], [0, 'awning2'], [8, 'awning']]) {
          for (const sx of [-1.6, 1.6]) this.box(m, x + sx, m.y, 10.3, 0.15, 2.8, 0.15, 'wood', false);
          const aw = this.box(m, x, m.y + 2.8, 9.6, 3.8, 0.1, 2.2, mt, false); aw.rotation.x = 0.18;
        }
        // gözetleme kulesi
        for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this.box(m, 15 + a, m.y - 1, 15 + b, 0.3, 8, 0.3, 'wood');
        this.box(m, 15, m.y + 7, 15, 3, 0.3, 3, 'wood', false);
        this.box(m, 0, m.y, 0, 0.2, 9, 0.2, 'metal', false);
        const flag = this.box(m, 1.1, m.y + 7.6, 0, 2, 1.2, 0.05, 'awning2', false); m.flag = flag;
      } else if (m.type === 'cave') {
        // kayalık tepe içinde kıvrımlı geçit: doğu-batı tünel + kuzeyde oda
        const y0 = m.y - 1.2, H = 5.4;
        this.box(m, 0, m.y - 1, 1, 30, 1.05, 12, 'floor');
        this.box(m, -6, y0, -3.2, 18, H, 1.6, 'rock'); this.box(m, 9, y0, -3.2, 12, H, 1.6, 'rock');
        this.box(m, 3, y0, -3.6, 0.1, H, 0.1, 'rock');
        this.box(m, -10, y0, 3.0, 10, H, 1.6, 'rock'); this.box(m, 10, y0, 3.0, 10, H, 1.6, 'rock');
        this.box(m, -5.4, y0, 5.4, 1.6, H, 4.4, 'rock'); this.box(m, 5.4, y0, 5.4, 1.6, H, 4.4, 'rock');
        this.box(m, 0, y0, 8.4, 12.4, H, 1.6, 'rock');
        this.box(m, 0, m.y + 3.6, 0.8, 32, 2, 10, 'rock'); this.box(m, 0, m.y + 3.6, 7, 12, 2, 4.4, 'rock');
        for (let i = 0; i < 14; i++) {
          const b = new THREE.Mesh(new THREE.DodecahedronGeometry(2 + rng() * 2.5, 0), this.mats.rock);
          b.position.set(m.x + (rng() - 0.5) * 28, m.y + 5 + rng() * 2.5, m.z + 1 + (rng() - 0.5) * 12); b.rotation.set(rng() * 3, rng() * 3, 0); b.castShadow = true;
          this.group.add(b);
        }
        for (const [x, z] of [[-15.5, -3.2], [-15.5, 3], [15.5, -3.2], [15.5, 3]]) { const b = new THREE.Mesh(new THREE.DodecahedronGeometry(2.2, 0), this.mats.rock); b.position.set(m.x + x, m.y + 1, m.z + z); b.castShadow = true; this.group.add(b); this.boxes.push([m.x + x - 1.5, m.y - 1, m.z + z - 1.5, m.x + x + 1.5, m.y + 3, m.z + z + 1.5]); }
      } else if (m.type === 'bunker') {
        // dış oda (güneyde giriş) + güvenlik kapılı kasa odası
        const y0 = m.y - 1.2, H = 4.6, t = 0.5;
        this.room(m, 0, 2, 10, 6, 3.4, 's');
        this.box(m, -5, y0, -4, t, H, 6, 'concrete'); this.box(m, 5, y0, -4, t, H, 6, 'concrete');
        this.box(m, 0, y0, -7, 10.5, H, t, 'concrete');
        this.box(m, 0, m.y + 3.4, -4, 10.4, 0.3, 6.4, 'concrete');
        this.box(m, 0, m.y - 1, -4, 10, 1.05, 6, 'floor');
        this.box(m, 0, m.y + 2.7, -1, 2, 0.7, 0.4, 'concrete');
        this.box(m, 0, m.y + 3.7, 2, 6, 1.4, 4, 'green', false);
        for (const [x, z] of [[-9, -4], [9, -6]]) this.box(m, x, m.y - 1, z, 2.4, 2.4, 2.4, 'concrete');
        this.container(m, -10, 9, true, 'green');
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
        world.addRes('crate', x, c[4] != null ? c[4] : m.type !== 'camp' ? Math.max(m.y, world.heightAt(x, z)) : world.heightAt(x, z), z, rng);
        const r = world.res[world.res.length - 1];
        if (c[3]) r.elite = true;
        r.mon = true;
      }
      for (const [bx, bz, by] of m.barrels) {
        const x = m.x + bx, z = m.z + bz;
        world.addRes('barrel', x, by != null ? by : Math.max(m.type !== 'camp' ? m.y : 0, world.heightAt(x, z)), z, rng);
        world.res[world.res.length - 1].mon = true;
      }
      for (const [t, nx, nz] of m.nodes || []) {
        const x = m.x + nx, z = m.z + nz;
        world.addRes(t, x, Math.max(m.y, world.heightAt(x, z)), z, rng);
        world.res[world.res.length - 1].mon = true;
      }
    }
  }

  // kayda yazılacak yer listesi (metro ayrı saklanır)
  saveList() { return this.list.filter((m) => m.type !== 'metro').map((m) => ({ type: m.type, x: m.x, z: m.z, y: m.y, n: m.n, R: m.R, sea: m.sea })); }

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

  update(dt) { for (const m of this.list) { if (m.dish) m.dish.rotation.z += dt * 0.3; if (m.flare) m.flare.scale.set(1, 0.85 + Math.random() * 0.3, 1); if (m.flag) m.flag.rotation.y = Math.sin(performance.now() / 700) * 0.15; } }
}
