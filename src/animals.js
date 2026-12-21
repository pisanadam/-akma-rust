// Aşama 2: Hayvanlar (yapay zekâ, saldırı, leş) ve oklar
import * as THREE from 'three';
import { sfx } from './audio.js';
import { rollLoot } from './loot.js';

const SCI_MON = { tunnel: 1, water: 1, launch: 1, oilrig: 1, bunker: 1 };
export const ANIMALS = {
  chicken: { n: 'Tavuk', hp: 25, walk: 1.1, run: 4.4, r: 0.32, h: 0.5, behave: 'flee', sense: 9, loot: { raw_meat: 2, cloth: 4, animal_fat: 2 }, hits: 2, w: 3 },
  deer: { n: 'Geyik', hp: 70, walk: 1.6, run: 8.2, r: 0.6, h: 1.5, behave: 'flee', sense: 20, loot: { raw_meat: 6, leather: 20, animal_fat: 10 }, hits: 5, w: 3 },
  boar: { n: 'Yaban Domuzu', hp: 90, walk: 1.3, run: 6.2, r: 0.6, h: 0.95, behave: 'defend', sense: 5, dmg: 12, loot: { raw_meat: 5, leather: 15, animal_fat: 12 }, hits: 5, w: 3 },
  bandit: { n: 'Haydut', hp: 120, walk: 1.5, run: 4.2, r: 0.4, h: 1.8, behave: 'bandit', sense: 38, dmg: 9, loot: {}, hits: 1, w: 0 },
  scientist: { n: 'Bilim Adamı', hp: 170, walk: 1.5, run: 4.4, r: 0.4, h: 1.8, behave: 'bandit', sense: 48, dmg: 12, loot: {}, hits: 1, w: 0, acc: 1.15 },
  horse: { n: 'Yabani At', hp: 150, walk: 1.6, run: 9, r: 0.7, h: 1.7, behave: 'flee', sense: 14, loot: { raw_meat: 10, leather: 25, animal_fat: 15, horse_dung: 3 }, hits: 6, w: 1.5 },
  bear: { n: 'Ayı', hp: 220, walk: 1.3, run: 6.8, r: 0.85, h: 1.45, behave: 'hunt', sense: 13, dmg: 24, loot: { raw_meat: 12, leather: 35, animal_fat: 25 }, hits: 7, w: 1 },
  shark: { n: 'Köpek Balığı', hp: 160, walk: 2.6, run: 7.2, r: 0.8, h: 0.8, behave: 'shark', sense: 26, dmg: 18, loot: { fish_raw: 10, shark_fin: 2, animal_fat: 8 }, hits: 5, w: 0 },
  wolf: { n: 'Kurt', hp: 75, walk: 1.8, run: 7.4, r: 0.55, h: 0.95, behave: 'hunt', sense: 22, dmg: 11, loot: { raw_meat: 3, leather: 12, animal_fat: 8 }, hits: 4, w: 2 },
};

// Kafa isabet küresi: [öne mesafe, yükseklik, yarıçap]
const HEADS = {
  chicken: [0.18, 0.52, 0.15], deer: [0.75, 1.7, 0.32], boar: [0.72, 0.62, 0.32], wolf: [0.72, 0.98, 0.28], bear: [1.1, 1.38, 0.4], horse: [1.15, 2.15, 0.4], shark: [1.5, 0.4, 0.42],
  bandit: [0, 1.78, 0.24], scientist: [0, 1.78, 0.24],
};
// Doğru parçası – küre: en yakın kesişimin 0..1 oranı ya da -1
export function segSphere(p0, p1, cx, cy, cz, R) {
  const dx = p1.x - p0.x, dy = p1.y - p0.y, dz = p1.z - p0.z, fx = p0.x - cx, fy = p0.y - cy, fz = p0.z - cz;
  const a = dx * dx + dy * dy + dz * dz, c = fx * fx + fy * fy + fz * fz - R * R;
  if (c <= 0) return 0;
  if (a < 1e-12) return -1;
  const b = fx * dx + fy * dy + fz * dz, q = b * b - a * c;
  if (q < 0) return -1;
  const t = (-b - Math.sqrt(q)) / a;
  return t >= 0 && t <= 1 ? t : -1;
}
// İnsan gövdesi (dikey kapsül) + kafa. H: boy (ayakta 1.8, eğilince 1.15). Dönüş: { t, head } ya da null
export function segHuman(p0, p1, x, y, z, H = 1.8, pad = 0) {
  let best = null;
  const th = segSphere(p0, p1, x, y + H - 0.04, z, 0.2 + pad);
  if (th >= 0) best = { t: th, head: true };
  const R = 0.34 + pad, lo = R, hi = Math.max(lo + 0.05, H - 0.42);
  for (let k = 0, n = 5; k < n; k++) {
    const t = segSphere(p0, p1, x, y + lo + ((hi - lo) * k) / (n - 1), z, R);
    if (t >= 0 && (!best || t < best.t - (best.head ? 0 : 0))) if (!best || t < best.t) best = { t, head: false };
  }
  return best;
}

const mats = {};
function mat(c) { return mats[c] || (mats[c] = new THREE.MeshLambertMaterial({ color: c, flatShading: true })); }
const geo = new THREE.BoxGeometry(1, 1, 1);
function box(parent, w, h, d, c, x, y, z, rx = 0) {
  const m = new THREE.Mesh(geo, mat(c));
  m.scale.set(w, h, d); m.position.set(x, y, z); m.rotation.x = rx;
  m.castShadow = true;
  parent.add(m);
  return m;
}
function leg(parent, x, y, z, w, len, c) {
  const p = new THREE.Group(); p.position.set(x, y, z);
  box(p, w, len, w, c, 0, -len / 2, 0);
  parent.add(p);
  return p;
}

export function buildModel(type) {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  const legs = [];
  if (type === 'deer') {
    const c = '#8a5a34', l = '#c9a27a';
    box(body, 0.5, 0.55, 1.2, c, 0, 1.05, 0);
    box(body, 0.42, 0.18, 1.0, l, 0, 0.82, 0);
    box(body, 0.2, 0.55, 0.22, c, 0, 1.42, 0.55, -0.5);
    box(body, 0.24, 0.24, 0.45, c, 0, 1.68, 0.75);
    box(body, 0.1, 0.1, 0.1, '#222', 0, 1.66, 0.99);
    box(body, 0.12, 0.12, 0.1, '#eee', 0, 1.15, -0.62);
    for (const s of [-1, 1]) {
      box(body, 0.04, 0.35, 0.04, '#d8c8a8', s * 0.1, 1.95, 0.68, 0);
      box(body, 0.04, 0.2, 0.04, '#d8c8a8', s * 0.18, 2.05, 0.6, -0.6);
      box(body, 0.04, 0.18, 0.04, '#d8c8a8', s * 0.14, 2.06, 0.78, 0.6);
      box(body, 0.06, 0.14, 0.04, c, s * 0.15, 1.82, 0.62);
    }
    for (const [x, z] of [[-0.17, 0.45], [0.17, 0.45], [-0.17, -0.45], [0.17, -0.45]]) legs.push(leg(g, x, 0.85, z, 0.1, 0.85, '#6e4628'));
  } else if (type === 'boar') {
    const c = '#4a3a2e';
    box(body, 0.6, 0.6, 1.05, c, 0, 0.65, 0);
    box(body, 0.5, 0.2, 0.9, '#3a2c22', 0, 0.98, 0);
    box(body, 0.42, 0.42, 0.42, c, 0, 0.62, 0.65);
    box(body, 0.22, 0.2, 0.16, '#6b4a42', 0, 0.55, 0.9);
    for (const s of [-1, 1]) {
      box(body, 0.04, 0.14, 0.04, '#eee8d8', s * 0.1, 0.5, 0.86, -0.5);
      box(body, 0.1, 0.14, 0.05, c, s * 0.16, 0.9, 0.55);
      box(body, 0.06, 0.06, 0.04, '#111', s * 0.12, 0.7, 0.86);
    }
    for (const [x, z] of [[-0.18, 0.35], [0.18, 0.35], [-0.18, -0.35], [0.18, -0.35]]) legs.push(leg(g, x, 0.38, z, 0.13, 0.38, '#3a2c22'));
  } else if (type === 'wolf') {
    const c = '#6b6862', d = '#4e4b46';
    box(body, 0.42, 0.45, 1.0, c, 0, 0.8, 0);
    box(body, 0.46, 0.4, 0.35, d, 0, 0.85, 0.32);
    box(body, 0.3, 0.3, 0.33, c, 0, 1.0, 0.62);
    box(body, 0.16, 0.14, 0.22, d, 0, 0.94, 0.86);
    box(body, 0.05, 0.05, 0.05, '#ffcc33', 0.09, 1.06, 0.79);
    box(body, 0.05, 0.05, 0.05, '#ffcc33', -0.09, 1.06, 0.79);
    for (const s of [-1, 1]) box(body, 0.08, 0.14, 0.05, d, s * 0.1, 1.2, 0.58);
    box(body, 0.1, 0.1, 0.5, d, 0, 0.85, -0.68, 0.6);
    for (const [x, z] of [[-0.14, 0.38], [0.14, 0.38], [-0.14, -0.38], [0.14, -0.38]]) legs.push(leg(g, x, 0.6, z, 0.1, 0.6, d));
  } else if (type === 'bear') {
    const c = '#4a3424', d = '#3a281b';
    box(body, 0.85, 0.85, 1.6, c, 0, 1.05, 0);
    box(body, 0.9, 0.5, 0.6, d, 0, 1.4, 0.35);
    box(body, 0.55, 0.5, 0.5, c, 0, 1.25, 0.95);
    box(body, 0.3, 0.25, 0.25, '#6b5040', 0, 1.15, 1.25);
    box(body, 0.1, 0.08, 0.05, '#111', 0, 1.22, 1.38);
    for (const s of [-1, 1]) { box(body, 0.14, 0.14, 0.1, d, s * 0.2, 1.55, 0.95); box(body, 0.06, 0.06, 0.04, '#111', s * 0.13, 1.35, 1.2); }
    for (const [x, z] of [[-0.28, 0.55], [0.28, 0.55], [-0.28, -0.55], [0.28, -0.55]]) legs.push(leg(g, x, 0.72, z, 0.26, 0.72, d));
  } else if (type === 'scientist') {
    const cl = '#3a68a8', vz = '#1c2228';
    box(body, 0.52, 0.66, 0.3, cl, 0, 1.28, 0);
    box(body, 0.54, 0.1, 0.32, '#2a3a5a', 0, 0.98, 0);
    box(body, 0.3, 0.3, 0.3, cl, 0, 1.77, 0);
    box(body, 0.22, 0.12, 0.04, vz, 0, 1.8, 0.15);
    box(body, 0.2, 0.22, 0.18, '#3a3c40', 0, 1.3, -0.22);
    box(body, 0.13, 0.13, 0.5, cl, 0.22, 1.42, 0.22, 0);
    box(body, 0.13, 0.13, 0.45, cl, -0.18, 1.42, 0.3, 0);
    box(body, 0.07, 0.11, 0.55, '#222', 0.08, 1.48, 0.6);
    for (const x of [-0.13, 0.13]) legs.push(leg(g, x, 0.95, 0, 0.18, 0.95, '#2e4a78'));
  } else if (type === 'horse') {
    const c = ['#6a4026', '#2a2420', '#a07a50', '#d8d0c0'][Math.floor(Math.random() * 4)], m = '#1a1410';
    box(body, 0.6, 0.7, 1.7, c, 0, 1.35, 0);
    box(body, 0.32, 0.75, 0.38, c, 0, 1.85, 0.85, -0.6);
    box(body, 0.3, 0.3, 0.6, c, 0, 2.15, 1.15, 0.3);
    box(body, 0.06, 0.4, 0.45, m, 0, 1.98, 0.72, -0.6);
    box(body, 0.1, 0.55, 0.12, m, 0, 1.2, -0.95, 0.3);
    for (const s of [-1, 1]) box(body, 0.06, 0.06, 0.04, '#111', s * 0.14, 2.2, 1.38);
    for (const [x, z] of [[-0.2, 0.65], [0.2, 0.65], [-0.2, -0.65], [0.2, -0.65]]) legs.push(leg(g, x, 1.05, z, 0.14, 1.05, c));
  } else if (type === 'shark') {
    const c = '#6a7a88', w = '#d8dce0';
    box(body, 0.75, 0.7, 2.4, c, 0, 0.4, 0);
    box(body, 0.6, 0.2, 2.0, w, 0, 0.1, 0.1);
    box(body, 0.55, 0.5, 0.7, c, 0, 0.38, 1.45);
    box(body, 0.4, 0.12, 0.3, w, 0, 0.12, 1.7);
    box(body, 0.1, 0.7, 0.55, c, 0, 1.0, -0.05, -0.5);
    for (const s of [-1, 1]) { const f = box(body, 0.7, 0.06, 0.4, c, s * 0.6, 0.2, 0.5); f.rotation.z = s * -0.4; box(body, 0.05, 0.05, 0.05, '#111', s * 0.27, 0.5, 1.7); }
    const tail = new THREE.Group(); tail.position.set(0, 0.4, -1.2); body.add(tail);
    box(tail, 0.35, 0.4, 0.7, c, 0, 0, -0.3);
    box(tail, 0.08, 1.1, 0.35, c, 0, 0.15, -0.75, 0.4);
    body.userData.tail = tail;
  } else if (type === 'trader') {
    const cl = '#7a5a2a', sk = '#c99a78';
    box(body, 0.55, 0.85, 0.32, cl, 0, 1.2, 0);
    box(body, 0.6, 0.12, 0.36, '#4a2e14', 0, 0.98, 0);
    box(body, 0.26, 0.28, 0.26, sk, 0, 1.78, 0);
    box(body, 0.46, 0.06, 0.46, '#3a5a2a', 0, 1.96, 0);
    box(body, 0.28, 0.14, 0.28, '#3a5a2a', 0, 2.04, 0);
    box(body, 0.28, 0.06, 0.04, '#5a3a1a', 0, 1.7, 0.13);
    for (const s of [-1, 1]) box(body, 0.13, 0.55, 0.14, cl, s * 0.34, 1.3, 0.05);
    for (const x of [-0.13, 0.13]) legs.push(leg(g, x, 0.8, 0, 0.17, 0.8, '#3a2a1a'));
  } else if (type === 'bandit') {
    const cl = '#3d4034', sk = '#b98a68';
    box(body, 0.5, 0.65, 0.28, cl, 0, 1.28, 0);
    box(body, 0.52, 0.1, 0.3, '#2a2a24', 0, 0.98, 0);
    box(body, 0.26, 0.28, 0.26, sk, 0, 1.76, 0);
    box(body, 0.28, 0.1, 0.28, '#8a2a20', 0, 1.7, 0.01);
    box(body, 0.3, 0.1, 0.3, '#2a2a24', 0, 1.92, 0);
    box(body, 0.13, 0.13, 0.5, cl, 0.22, 1.42, 0.22, 0);
    box(body, 0.13, 0.13, 0.45, cl, -0.18, 1.42, 0.3, 0);
    box(body, 0.06, 0.1, 0.42, '#333', 0.08, 1.48, 0.55);
    for (const x of [-0.13, 0.13]) legs.push(leg(g, x, 0.95, 0, 0.17, 0.95, '#2e3028'));
  } else {
    box(body, 0.26, 0.26, 0.34, '#efe9dc', 0, 0.3, 0);
    box(body, 0.16, 0.18, 0.16, '#efe9dc', 0, 0.5, 0.16);
    box(body, 0.06, 0.05, 0.08, '#e0a030', 0, 0.49, 0.27);
    box(body, 0.04, 0.08, 0.1, '#c8302a', 0, 0.62, 0.16);
    box(body, 0.2, 0.18, 0.1, '#e8e0d0', 0, 0.38, -0.2, -0.5);
    for (const x of [-0.07, 0.07]) legs.push(leg(g, x, 0.18, 0, 0.04, 0.18, '#e0a030'));
  }
  return { g, body, legs };
}

export class Animals {
  constructor(scene, world, building) {
    this.scene = scene; this.world = world; this.building = building;
    this.list = [];
    this.spawnT = 0;
    this.max = Math.round(10 + (world.size / 460) * 8);
  }

  spawn(game, near) {
    const night = game.isNight();
    const w = { chicken: 3, deer: 3, boar: 3, wolf: night ? 4 : 2, bear: 0.8, horse: 1.5 };
    let tot = 0; for (const k in w) tot += w[k];
    let r = Math.random() * tot, type = 'chicken';
    for (const k in w) { r -= w[k]; if (r <= 0) { type = k; break; } }
    const pl = game.plist(), others = pl.length > 1, near0 = pl[Math.floor(Math.random() * pl.length)];
    for (let k = 0; k < 15; k++) {
      const a = Math.random() * Math.PI * 2, d = near ? 25 + Math.random() * 60 : 55 + Math.random() * 60;
      const x = near0.pos.x + Math.cos(a) * d, z = near0.pos.z + Math.sin(a) * d;
      const h = this.world.heightAt(x, z);
      if (others && game.minPD(x, z) < 25) continue;
      if (h < 1 || this.world.slopeAt(x, z) > 0.6) continue;
      if (game.safeAt && game.safeAt(x, z, 20)) continue;
      if (this.building.pieces.some((p) => Math.abs(p.x - x) < 15 && Math.abs(p.z - z) < 15)) continue;
      const D = ANIMALS[type];
      const m = buildModel(type);
      const an = { type, D, x, y: h, z, yaw: Math.random() * 6.28, hp: D.hp, state: 'wander', t: 0, tx: x, tz: z, speed: 0, phase: 0, atk: 0, hurt: 0, aggro: 0, dead: false, deadT: 0, ...m };
      an.g.position.set(x, h, z);
      this.scene.add(an.g);
      this.list.push(an);
      return;
    }
  }

  spawnShark(game, T = game) {
    for (let k = 0; k < 20; k++) {
      const ang = Math.random() * Math.PI * 2, d = 30 + Math.random() * 25;
      const x = T.pos.x + Math.cos(ang) * d, z = T.pos.z + Math.sin(ang) * d;
      const fl = this.world.heightAt(x, z);
      if (fl > -4.5) continue;
      const D = ANIMALS.shark, md = buildModel('shark');
      const y = Math.max(fl + 0.8, -3);
      const an = { type: 'shark', D, x, y, z, yaw: Math.random() * 6.28, hp: D.hp, state: 'wander', t: 0, tx: x, tz: z, speed: 0, phase: 0, atk: 1, hurt: 0, aggro: 0, dead: false, deadT: 0, dry: 0, ...md };
      an.g.position.set(x, y, z);
      this.scene.add(an.g);
      this.list.push(an);
      return an;
    }
    return null;
  }

  // Köpek balığı: suda yüzeni kovalar, ısırır (kanama), botları rahat bırakır
  sharkAI(a, dt, game, dist, T) {
    const P = T.pos, D = a.D;
    const swim = (T.inWater || T.underwater) && !T.boat && !T.dead;
    a.dry = swim ? 0 : a.dry + dt;
    if (a.dry > 45 && dist > 35) { this.remove(a); return; }
    a.t -= dt; a.atk -= dt; a.hurt -= dt;
    let tx = a.tx, tz = a.tz, speed = D.walk, ty = -2.4;
    if (swim && (dist < D.sense || a.hurt > 0)) {
      tx = P.x; tz = P.z; speed = D.run; ty = P.y + 0.5;
      const dy = (P.y + 0.8) - (a.y + 0.4);
      if (Math.hypot(dist, dy) < 2.2) {
        speed = 1;
        if (a.atk <= 0) { a.atk = 1.5; T.damage(D.dmg, true, true, 'bite'); game.sfxAll('bite', a.x, a.y, a.z); }
      }
    } else if (a.t <= 0 || Math.hypot(tx - a.x, tz - a.z) < 2) {
      a.t = 4 + Math.random() * 5;
      for (let k = 0; k < 8; k++) { const an = Math.random() * 6.28, r = 6 + Math.random() * 16, x = a.x + Math.cos(an) * r, z = a.z + Math.sin(an) * r; if (this.world.heightAt(x, z) < -3.5) { a.tx = x; a.tz = z; break; } }
      tx = a.tx; tz = a.tz;
    }
    a.speed += (speed - a.speed) * Math.min(1, dt * 3);
    let dy = Math.atan2(tx - a.x, tz - a.z) - a.yaw;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    a.yaw += Math.max(-dt * 2.5, Math.min(dt * 2.5, dy));
    const nx = a.x + Math.sin(a.yaw) * a.speed * dt, nz = a.z + Math.cos(a.yaw) * a.speed * dt;
    const fl = this.world.heightAt(nx, nz);
    if (fl > -2.2) { a.t = 0; a.yaw += dt * 3; } else { a.x = nx; a.z = nz; }
    const floor = this.world.heightAt(a.x, a.z) + 0.5;
    const yy = Math.max(floor, Math.min(-0.7, ty));
    a.y += (yy - a.y) * Math.min(1, dt * 1.5);
    a.phase += dt * (2 + a.speed);
    if (a.body.userData.tail) a.body.userData.tail.rotation.y = Math.sin(a.phase * 2) * 0.35;
    a.g.position.set(a.x, a.y, a.z);
    a.g.rotation.y = a.yaw;
  }

  spawnBandit(mon, spot) {
    const kind = SCI_MON[mon.type] ? 'scientist' : 'bandit';
    const D = ANIMALS[kind], m = buildModel(kind);
    const x = mon.x + spot.x, z = mon.z + spot.z, h = mon.deck ? (mon.deckY ? mon.deckY(x, z) : mon.y) : Math.max(this.world.heightAt(x, z), mon.type !== 'camp' ? mon.y : -99);
    const an = { type: kind, D, x, y: h, z, yaw: Math.random() * 6.28, hp: D.hp, state: 'wander', t: 0, tx: x, tz: z, speed: 0, phase: 0, atk: 1, hurt: 0, aggro: 0, dead: false, deadT: 0, home: mon, spot, ...m };
    an.g.position.set(x, h, z);
    this.scene.add(an.g);
    this.list.push(an);
    spot.alive = an;
  }

  spawnScientist(x, y, z, home) {
    const D = ANIMALS.scientist, m = buildModel('scientist');
    const an = { type: 'scientist', D, x, y, z, yaw: Math.random() * 6.28, hp: D.hp, state: 'wander', t: 0, tx: x, tz: z, speed: 0, phase: 0, atk: 1, hurt: 0, aggro: 0, dead: false, deadT: 0, home, ...m };
    an.g.position.set(x, y, z);
    this.scene.add(an.g);
    this.list.push(an);
    return an;
  }

  spawnRaider(x, z, home) {
    const D = ANIMALS.bandit, m = buildModel('bandit');
    const h = this.world.heightAt(x, z);
    const an = { type: 'bandit', D, x, y: h, z, yaw: 0, hp: D.hp, state: 'wander', t: 0, tx: home.x, tz: home.z, speed: 0, phase: 0, atk: 1, hurt: 0, aggro: 0, dead: false, deadT: 0, home, raider: true, ...m };
    an.g.position.set(x, h, z);
    this.scene.add(an.g);
    this.list.push(an);
    return an;
  }

  los(game, ax, ay, az, bx, by, bz) {
    const d = new THREE.Vector3(bx - ax, by - ay, bz - az), L = d.length();
    d.divideScalar(L);
    if (game.explosives && game.explosives.smokeBlocks(ax, ay, az, bx, by, bz)) return false;
    const o = new THREE.Vector3(ax, ay, az);
    if (game.building.rayCast(o, d, L - 0.5) || game.monuments.rayCast(o, d, L - 0.5)) return false;
    const M = game.metro;
    for (let t = 2; t < L; t += 2) { const x = ax + d.x * t, y = ay + d.y * t, z = az + d.z * t; if (this.world.heightAt(x, z) > y && !(M && M.inside(x, y, z))) return false; }
    return true;
  }

  banditAI(a, dt, game, dist, dx, dz, T) {
    const P = T.pos;
    const home = a.home;
    const hd = Math.hypot(a.x - home.x, a.z - home.z);
    const eyeY = a.y + 1.6, pe = P.y + T.eyeH;
    const sense = a.aggro > 0 ? 80 : a.D.sense * (T.crouch ? 0.65 : 1);
    a.losT = (a.losT || 0) - dt;
    if (a.losT <= 0 && dist < sense && !T.dead) { a.losT = 0.4; a.see = this.los(game, a.x, eyeY, a.z, P.x, pe, P.z); }
    if (dist >= sense || T.dead || T.inSafe || T.creative) a.see = false;
    let tx = a.tx, tz = a.tz, speed = 0;
    if (a.see) {
      a.state = 'combat'; a.lastSeen = 4;
      a.yaw = Math.atan2(dx, dz);
      if (dist > 16 && hd < home.R + 20) { tx = P.x; tz = P.z; speed = a.D.run; }
      else { a.strafe = (a.strafe || 0) - dt; if (a.strafe <= 0) { a.strafe = 1.5 + Math.random() * 2; const ang = Math.random() * 6.28; a.tx = a.x + Math.cos(ang) * 4; a.tz = a.z + Math.sin(ang) * 4; } tx = a.tx; tz = a.tz; speed = a.D.walk; }
      if (a.atk <= 0) {
        a.atk = 0.9 + Math.random() * 0.8;
        let p = Math.max(0.1, Math.min(0.55, 0.65 - dist / 55)) * (a.D.acc || 1);
        if (T.crouch) p *= 0.8;
        if (T.vel.lengthSq() > 9) p *= 0.75;
        const hit = Math.random() < p;
        const tgt = new THREE.Vector3(P.x, pe - 0.4, P.z);
        if (!hit) tgt.add(new THREE.Vector3((Math.random() - 0.5) * 3, (Math.random() - 0.3) * 2, (Math.random() - 0.5) * 3));
        game.tracer(new THREE.Vector3(a.x + Math.sin(a.yaw) * 0.6, eyeY - 0.15, a.z + Math.cos(a.yaw) * 0.6), tgt);
        game.sfxAll('gun', a.x, a.y, a.z, 1, 120);
        if (hit) { const hs = Math.random() < 0.08; T.damage(a.D.dmg * (hs ? 1.8 : 1), true, true, 'bullet', { head: hs, by: a.D.n }); }
      }
    } else {
      a.lastSeen = (a.lastSeen || 0) - dt;
      if (a.lastSeen > 0 && !T.dead) { tx = P.x; tz = P.z; speed = a.D.walk * 1.5; }
      else {
        a.state = 'wander';
        if (a.t <= 0 || (home.raid && hd > 24 && a.state !== 'wander')) {
          a.t = home.raid ? 2 + Math.random() * 3 : 4 + Math.random() * 6;
          const ang = Math.random() * 6.28, r = Math.random() * home.R * (home.raid ? 0.35 : 0.6);
          a.tx = home.x + Math.cos(ang) * r; a.tz = home.z + Math.sin(ang) * r;
          if (Math.random() < 0.4) { a.tx = a.x; a.tz = a.z; }
        }
        tx = a.tx; tz = a.tz;
        speed = Math.hypot(tx - a.x, tz - a.z) > 0.6 ? (home.raid && hd > 20 ? a.D.run * 0.8 : a.D.walk) : 0;
      }
    }
    return { tx, tz, speed, faceFixed: a.see };
  }

  remove(a) { this.scene.remove(a.g); this.list = this.list.filter((x) => x !== a); }

  pickWander(a) {
    for (let k = 0; k < 6; k++) {
      const ang = Math.random() * 6.28, d = 5 + Math.random() * 14;
      const x = a.x + Math.cos(ang) * d, z = a.z + Math.sin(ang) * d;
      if (this.world.heightAt(x, z) > 0.6) { a.tx = x; a.tz = z; return; }
    }
    a.tx = a.x; a.tz = a.z;
  }

  // src: { head, by: vuran uzak oyuncu, trap, fire }
  damage(a, amt, game, src = null) {
    if (a.dead) return;
    if (game.isClient) { game.net.hitAnimal(a, amt, src); return; }
    a.hp -= amt; a.hurt = 6; a.aggro = 12;
    const by = src && src.by;
    const tell = (t) => { if (by) by.notify(t); else game.hud.notify(t); };
    const human = a.D.behave === 'bandit';
    if (human) { a.aggro = 25; a.lastSeen = 6; } else if (a.type !== 'horse' && !(src && src.fire)) game.sfxAll(a.type === 'wolf' ? 'growl' : 'squeal', a.x, a.y, a.z);
    if (a.hp <= 0 && !(src && src.trap)) { if (by) by.credit('kill', a.type, src); else game.credit('kill', a.type, src); }
    if (a.hp <= 0 && human) {
      a.dead = true; a.deadT = 0; a.speed = 0;
      const e = game.ents.add({ type: 'bag', x: a.x, y: a.y, z: a.z, rot: 0, expire: game.time.total + 900, mon: !!(a.home && a.home.moving) });
      if (a.home && a.home.moving) { a.home.carry.push(e); game.sea.attach(e); }
      for (const [id, n] of rollLoot(a.type === 'scientist' ? 'scientist' : 'bandit')) e.inv.add(id, n);
      if (a.spot) { a.spot.alive = null; a.spot.respawnAt = game.time.total + 300; }
      tell((src && src.head ? '🎯 Kafadan! ' : '') + (a.type === 'scientist' ? '💀 Bilim adamı öldürüldü! Çantasını yağmala.' : '💀 Haydut öldürüldü! Çantasını yağmala.'));
      return;
    }
    if (a.hp <= 0) {
      a.dead = true; a.deadT = 0; a.speed = 0;
      a.left = Object.assign({}, a.D.loot); a.hitsLeft = a.D.hits;
      tell(`🎯 ${a.D.n} ${src && src.head ? 'kafadan vuruldu' : 'öldü'}! Leşe vurarak et ve deri topla.`);
    }
  }

  // Leşi parçala: vuruş başına ganimet ver
  harvest(a, mult, game) {
    if (game.isClient) { game.net.harvest(a, mult); return; }
    this.cut(a, mult, game, game);
  }
  // to: ganimeti alan oyuncu (yerel ya da uzak)
  cut(a, mult, game, to) {
    if (!a.left) return;
    const share = Math.max(1, a.hitsLeft) / mult;
    for (const k in a.left) {
      const n = Math.min(a.left[k], Math.ceil(a.left[k] / share));
      if (n > 0) { a.left[k] -= n; to.give(k, n); }
    }
    a.hitsLeft -= mult;
    if (Object.values(a.left).every((v) => v <= 0)) { this.remove(a); if (to === game) game.hud.notify('Leş tamamen parçalandı'); }
  }

  // Tek canlıyla kesişim: { t (0..1), head } ya da null
  hitOne(a, p0, p1, pad = 0) {
    const D = a.D;
    if (a.dead) { const t = segSphere(p0, p1, a.x, a.y + 0.3, a.z, D.r * 1.4 + pad); return t >= 0 ? { t, head: false } : null; }
    if (D.behave === 'bandit') return segHuman(p0, p1, a.x, a.y, a.z, 1.82, pad + 0.02);
    const H = HEADS[a.type], s = Math.sin(a.yaw), c = Math.cos(a.yaw);
    let best = null;
    if (H) { const t = segSphere(p0, p1, a.x + s * H[0], a.y + H[1], a.z + c * H[0], H[2] + pad * 0.5); if (t >= 0) best = { t, head: true }; }
    // gövde: boy eksenine dizilmiş üç küre
    const L = { deer: 0.45, boar: 0.35, wolf: 0.4, bear: 0.5, horse: 0.6, shark: 0.9 }[a.type] || 0;
    const by = a.y + D.h * (a.type === 'shark' ? 0.5 : 0.62), R = Math.max(0.2, D.r * (a.type === 'chicken' ? 0.9 : 0.85)) + pad;
    for (const k of L ? [-1, 0, 1] : [0]) {
      const t = segSphere(p0, p1, a.x + s * L * k, by, a.z + c * L * k, R);
      if (t >= 0 && (!best || t < best.t - 1e-6)) best = { t, head: false };
    }
    return best;
  }

  rayCast(o, d, maxD) {
    const p1 = { x: o.x + d.x * maxD, y: o.y + d.y * maxD, z: o.z + d.z * maxD };
    let best = null;
    for (const a of this.list) {
      if (Math.abs(a.x - o.x) > maxD + 3 || Math.abs(a.z - o.z) > maxD + 3) continue;
      const h = this.hitOne(a, o, p1, 0.12);
      if (h && (!best || h.t * maxD < best.t)) best = { a, t: h.t * maxD, head: h.head };
    }
    return best;
  }

  // Doğru parçası ile kesişim (ok ve mermiler için): { a, t, head } ya da null
  segHit(p0, p1, skip = null) {
    let best = null;
    for (const a of this.list) {
      if (a.dead || (skip && skip.includes(a))) continue;
      if (Math.min(p0.x, p1.x) - 3 > a.x || Math.max(p0.x, p1.x) + 3 < a.x || Math.min(p0.z, p1.z) - 3 > a.z || Math.max(p0.z, p1.z) + 3 < a.z) continue;
      const h = this.hitOne(a, p0, p1, 0.05);
      if (h && (!best || h.t < best.t)) best = { a, t: h.t, head: h.head };
    }
    return best;
  }

  update(dt, game) {
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = 2;
      for (const a of this.list.slice()) if ((a.D.behave !== 'bandit' && game.minPD(a.x, a.z) > 170) || (a.dead && a.deadT > (a.D.behave === 'bandit' ? 3 : 300))) this.remove(a);
      for (const m of game.monuments.list.concat(game.metro ? game.metro.homes : [])) for (const sp of m.spots || []) {
        if (!sp.alive && game.time.total >= (sp.respawnAt || 0) && game.minPD(m.x, m.z) > 70) this.spawnBandit(m, sp);
      }
      const alive = this.list.filter((a) => !a.dead && a.D.behave !== 'bandit' && a.D.behave !== 'shark').length;
      if (alive < this.max * (1 + (game.plist().length - 1) * 0.5)) this.spawn(game, this.list.length === 0);
      for (const T of game.plist()) {
        const wet = (T.inWater && !T.boat) || (T.boat && ['boat', 'rhib', 'submarine'].includes(T.boat.type));
        if (wet && !game.creative && this.list.filter((a) => a.type === 'shark' && !a.dead && Math.hypot(a.x - T.pos.x, a.z - T.pos.z) < 90).length < 2 && Math.random() < 0.3) this.spawnShark(game, T);
      }
    }
    const night = game.isNight();
    for (const a of this.list) {
      const D = a.D;
      if (a.dead) {
        a.deadT += dt;
        if (D.behave === 'shark') { a.y = Math.min(-0.45, a.y + dt * 0.6); a.g.position.y = a.y; a.body.rotation.z = Math.min(Math.PI, a.deadT * 2); continue; }
        const k = Math.min(1, a.deadT * 3);
        a.body.rotation.z = k * 1.45;
        a.body.position.y = -k * D.h * 0.25;
        for (const l of a.legs) l.rotation.z = k * 1.45;
        continue;
      }
      if (a.burn) {
        a.burn.t -= dt; a.burn.k = (a.burn.k || 0) + dt;
        if (Math.random() < dt * 14) game.particles.burst(new THREE.Vector3(a.x, a.y + D.h * (0.3 + Math.random() * 0.6), a.z), '#ff8a30', 1);
        if (a.burn.k >= 0.5) { const n = a.burn; n.k = 0; if (n.t <= 0) a.burn = null; this.damage(a, n.dps * 0.5, game, { fire: true, by: n.by }); if (a.dead) continue; }
      }
      const T = game.nearP(a.x, a.z), P = T.pos;
      const dx = P.x - a.x, dz = P.z - a.z, dist = Math.hypot(dx, dz);
      if (dist > 140 && !a.raider && !(a.home && a.home.moving)) continue;
      if (a.stunT > 0) { a.stunT -= dt; a.speed = 0; continue; }
      if (D.behave === 'shark') { this.sharkAI(a, dt, game, dist, T); continue; }
      a.t -= dt; a.hurt -= dt; a.aggro -= dt; a.atk -= dt;
      const pAlive = !T.dead && !(T.creative && T !== game);
      let want = 'wander';
      let bt = null;
      if (D.behave === 'bandit') { bt = this.banditAI(a, dt, game, dist, dx, dz, T); want = 'bandit'; }
      if (D.behave === 'flee') {
        const sense = Math.max(D.sense * (T.crouch ? 0.45 : T.sprinting ? 1.4 : 1), T.noise > 20 ? 45 : 0);
        if (pAlive && (dist < sense || a.hurt > 0)) want = 'flee';
      } else if (D.behave === 'defend') {
        if (pAlive && (a.aggro > 0 || dist < D.sense)) want = a.hp < D.hp * 0.25 ? 'flee' : 'chase';
      } else if (D.behave === 'hunt') {
        const sense = D.sense * (night ? 1.6 : 1) * (T.crouch ? 0.6 : 1);
        if (pAlive && (dist < sense || a.aggro > 0)) want = a.hp < D.hp * 0.3 ? 'flee' : 'chase';
      }
      if (want === 'chase' && T.inSafe) want = 'wander';
      if (want === 'chase' && a.state !== 'chase' && (a.type === 'wolf' || a.type === 'bear')) game.sfxAll('growl', a.x, a.y, a.z);
      a.state = want;

      let speed = 0;
      let tx = a.tx, tz = a.tz;
      if (bt) { tx = bt.tx; tz = bt.tz; speed = bt.speed; }
      else if (want === 'flee') {
        tx = a.x - dx * 10 / (dist || 1); tz = a.z - dz * 10 / (dist || 1); speed = D.run;
      } else if (want === 'chase') {
        tx = P.x; tz = P.z; speed = D.run;
        if (dist < D.r + 1.2) {
          speed = 0;
          if (a.atk <= 0 && Math.abs(P.y - a.y) < 2) { a.atk = 1.2; T.damage(D.dmg, true, true, 'melee', { by: D.n }); game.sfxAll('bite', a.x, a.y, a.z); }
        }
      } else {
        if (a.t <= 0) {
          a.t = 3 + Math.random() * 6;
          if (Math.random() < 0.35) { a.tx = a.x; a.tz = a.z; } else this.pickWander(a);
        }
        tx = a.tx; tz = a.tz;
        speed = Math.hypot(tx - a.x, tz - a.z) > 0.6 ? D.walk : 0;
      }
      a.speed += (speed - a.speed) * Math.min(1, dt * 5);
      if (a.speed > 0.05) {
        const want = bt && bt.faceFixed ? a.yaw : Math.atan2(tx - a.x, tz - a.z);
        let dy = want - a.yaw;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        a.yaw += Math.max(-dt * 5, Math.min(dt * 5, dy));
        const mvA = bt && bt.faceFixed ? Math.atan2(tx - a.x, tz - a.z) : a.yaw;
        const nx = a.x + Math.sin(mvA) * a.speed * dt, nz = a.z + Math.cos(mvA) * a.speed * dt;
        const nh = this.world.heightAt(nx, nz);
        const dk = a.home && a.home.deck;
        let blocked = dk ? !dk(nx, nz) : nh < 0.3 || (game.metro && game.metro.hole(nx, nz));
        if (!blocked && game.safeAt && game.safeAt(nx, nz) && !game.safeAt(a.x, a.z)) blocked = true;
        if (!blocked) {
          const chk = (b) => {
            if (!blocked && b[4] > a.y + 0.5 && b[1] < a.y + D.h && nx + D.r > b[0] && nx - D.r < b[3] && nz + D.r > b[2] && nz - D.r < b[5]) blocked = true;
          };
          this.building.boxesNear(nx, nz, 2, chk);
          game.monuments.boxesNear(nx, nz, D.r, chk);
          game.ents.boxesNear(nx, nz, chk);
        }
        if (blocked) { a.t = 0; this.pickWander(a); a.yaw += Math.PI * 0.5; }
        else {
          a.x = nx; a.z = nz;
          this.world.nearby(a.x, a.z, 2, (r) => {
            if (!r.cr || Math.abs(r.y - a.y) > 7) return;
            const ex = a.x - r.x, ez = a.z - r.z, d = Math.hypot(ex, ez), min = r.cr + D.r * 0.6;
            if (d < min && d > 1e-4) { a.x = r.x + ex / d * min; a.z = r.z + ez / d * min; }
          });
        }
      }
      a.y = a.home && a.home.deck && a.home.deck(a.x, a.z) ? a.home.deckY(a.x, a.z) : this.world.heightAt(a.x, a.z);
      if (a.home && a.home.type === 'radar' && Math.hypot(a.x - a.home.x, a.z - a.home.z) < a.home.R) a.y = Math.max(a.y, a.home.y + 0.05);
      this.pose(a, dt);
    }
  }

  pose(a, dt) {
    a.phase += a.speed * dt * (a.type === 'chicken' ? 9 : 3.2);
    const amp = Math.min(0.7, a.speed * 0.25);
    a.legs.forEach((l, i) => { l.rotation.x = Math.sin(a.phase + [0, Math.PI, Math.PI, 0][i]) * amp; });
    a.body.position.y = Math.abs(Math.sin(a.phase)) * amp * 0.05;
    a.g.position.set(a.x, a.y, a.z);
    a.g.rotation.y = a.yaw;
  }

  clear() { for (const a of this.list) this.scene.remove(a.g); this.list = []; }
}

// ---------- Oklar ----------
export function arrowMesh() {
  const g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 5).rotateX(Math.PI / 2), mat('#a07a4a'));
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.08, 4).rotateX(-Math.PI / 2), mat('#8b8680'));
  tip.position.z = -0.38;
  const f1 = new THREE.Mesh(geo, mat('#e8e0d0')); f1.scale.set(0.005, 0.06, 0.12); f1.position.z = 0.3;
  const f2 = f1.clone(); f2.rotation.z = Math.PI / 2;
  g.add(shaft, tip, f1, f2);
  return g;
}

const BUL_GEO = new THREE.BoxGeometry(0.02, 0.02, 0.9);
const BUL_MAT = {};
for (const [k, c] of [['std', '#ffe8a0'], ['fire', '#ff7a2a'], ['exp', '#ff4a3a'], ['pierce', '#a0e0ff']]) BUL_MAT[k] = new THREE.MeshBasicMaterial({ color: c });

export class Arrows {
  constructor(scene) { this.scene = scene; this.list = []; this.q = new THREE.Quaternion(); this.fwd = new THREE.Vector3(0, 0, -1); }

  // bullet: { dmg, hs, pierce, fire, exp, arrow, ghost }
  fire(pos, vel, bullet = null) {
    const isB = bullet && !bullet.arrow;
    const m = isB ? new THREE.Mesh(BUL_GEO, bullet.fire ? BUL_MAT.fire : bullet.exp ? BUL_MAT.exp : bullet.pierce ? BUL_MAT.pierce : BUL_MAT.std) : arrowMesh();
    m.position.copy(pos);
    this.scene.add(m);
    const a = { m, p: pos.clone(), v: vel.clone(), life: isB ? 1.5 : 6, bullet: isB ? bullet : null, ar: isB ? null : bullet, ghost: !!(bullet && bullet.ghost) };
    this.list.push(a);
    return a;
  }

  // Zırhlı araçlara etkisi
  static vsArmor(b, base) { return base * (b ? (b.exp ? 1.6 : b.pierce ? 1.35 : 1) : 1); }

  update(dt, game) {
    for (const a of this.list.slice()) {
      a.life -= dt;
      const p0 = a.p.clone();
      a.v.y -= (a.bullet ? 2 : 9.8) * dt;
      a.p.addScaledVector(a.v, dt);
      const dir = a.v.clone().normalize();
      a.m.position.copy(a.p);
      a.m.quaternion.setFromUnitVectors(this.fwd, dir);
      const B = a.bullet || a.ar || {};
      let end = false;
      // bu adımda çizgi üzerindeki en yakın çarpışma
      const seg = a.p.clone().sub(p0), L = seg.length(), sd = seg.clone().divideScalar(L || 1);
      let hit = null;
      const take = (k, t, o) => { if (t != null && t >= 0 && t <= 1 && (!hit || t < hit.t)) hit = Object.assign({ k, t }, o); };
      if (L > 0) {
        const bh = game.building.rayCast(p0, sd, L), mh = game.monuments.rayCast(p0, sd, L);
        if (bh) take('wall', bh.t / L, { point: bh.point });
        if (mh) take('wall', mh.t / L, { point: mh.point });
      }
      const gh = game.world.heightAt(a.p.x, a.p.z);
      if (a.p.y <= gh && !(game.metro && game.metro.inside(a.p.x, a.p.y, a.p.z))) take('ground', 1);
      const an = game.animals.segHit(p0, a.p, a.skip); if (an) take('animal', an.t, an);
      const pl = game.net ? game.net.segHit(p0, a.p, a) : null; if (pl) take('player', pl.t, pl);
      if (game.tank && game.tank.segHit(p0, a.p)) take('tank', 0.5);
      if (game.attackHeli && game.attackHeli.segHit(p0, a.p)) take('heli', 0.5);
      if (hit) {
        const at = hit.point || p0.clone().addScaledVector(seg, hit.t);
        if (hit.k === 'ground') at.y = Math.max(gh, at.y);
        if (a.ghost) {
          if (hit.k === 'animal' || hit.k === 'player') game.particles.burst(at, '#8a1a12', 6); else game.particles.burst(at, '#9a8a70', 2);
          end = true;
        } else {
          const base = a.bullet ? B.dmg : 14 + a.v.length() * 0.75 * (B.dmgK || 1);
          if (hit.k === 'animal' || hit.k === 'player') {
            const dmg = base * (hit.head ? B.hs || 2 : 1);
            const src = { head: hit.head, dist: Math.hypot(at.x - game.pos.x, at.z - game.pos.z) };
            if (hit.k === 'animal') {
              game.animals.damage(hit.a, dmg, game, src);
              if (B.fire && !hit.a.dead) game.igniteAnimal(hit.a, 5, 7);
            } else game.net.hitPlayer(hit.p, dmg, 'bullet', { head: hit.head, pierce: !!B.pierce, fire: B.fire ? 4 : 0 });
            game.particles.burst(at, '#8a1a12', hit.head ? 16 : 10);
            game.hud.hitMarker(hit.head);
            game.credit('hit', 1 / (B.n || 1));
            if (hit.head) game.credit('head', 1);
            // delici mermi bir hedefin arkasına geçer
            if (B.pierce && !a.skip && hit.k === 'animal') { a.skip = [hit.a]; B.dmg *= 0.6; a.bullet = Object.assign({}, B); hit = null; } else end = true;
          } else if (hit.k === 'tank') {
            game.tank.damage(Arrows.vsArmor(a.bullet, base) * (a.bullet ? 0.3 : 0.1));
            game.particles.burst(at, '#ffcc66', 4); sfx('thud', 0.4); end = true;
          } else if (hit.k === 'heli') {
            game.attackHeli.damage(a.bullet ? Arrows.vsArmor(a.bullet, base) : 10);
            game.particles.burst(at, '#ffcc66', 4); end = true;
          } else {
            sfx('thud', Math.max(0.1, 1 - Math.hypot(at.x - game.pos.x, at.z - game.pos.z) / 60));
            if (a.bullet) { game.particles.burst(at, B.fire ? '#ff9a40' : '#9a8a70', 3); if (B.fire && Math.random() < 0.25) game.explosives.fireAt(at, 0.8, 4, 6); }
            else if (B.fire) game.explosives.fireAt(at, 1.1, 7, 7);
            else if (Math.random() < 0.75 && at.y > -1) {
              const e = game.ents.add({ type: 'arrow', x: at.x, y: at.y, z: at.z, rot: Math.atan2(-dir.x, -dir.z), pit: Math.asin(Math.max(-1, Math.min(1, dir.y))), expire: game.time.total + 600 });
              e.inv.s[0] = { id: B.id || 'arrow', n: 1 };
            }
            end = true;
          }
          if (end && B.exp) game.explosives.boom(at, B.exp);
        }
      }
      if (end || a.life <= 0) { this.scene.remove(a.m); this.list = this.list.filter((x) => x !== a); }
    }
  }
}
