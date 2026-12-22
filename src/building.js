// İnşa sistemi: temel, duvar, kapı çerçevesi, kapı, tavan/zemin, merdiven
import * as THREE from 'three';
import { ui } from './icons.js';
import { twigTexture, woodTexture, stoneTexture, metalTexture, hdMaterial } from './textures.js';

export const C = 3;
export const WALL_H = 3;
export const FLOOR_T = 0.2;
const HC = C / 2;

export const GRADES = {
  twig: { n: 'Dal', hp: 10, cost: { wood: 50 } },
  wood: { n: 'Ahşap', hp: 250, cost: { wood: 200 } },
  stone: { n: 'Taş', hp: 500, cost: { stone: 300 } },
  metal: { n: 'Metal', hp: 1000, cost: { metal_frag: 200 } },
  armored: { n: 'Zırhlı', hp: 2000, cost: { hqm: 25, metal_frag: 50 } },
};
export const GRADE_ORDER = ['twig', 'wood', 'stone', 'metal', 'armored'];
// Kapı türü parçaların azami canı
export function doorHp(t, g) { return { garage: 600, bars: 300, shutter: 150, double: g === 'metal' ? 500 : 250 }[t] || { wood: 200, metal: 350, armored: 900 }[g] || 200; }
export function maxHp(p) { return DOORLIKE[p.t] ? doorHp(p.t, p.g) : GRADES[p.g].hp; }

export const PIECES = {
  foundation: { n: 'Temel', i: '⬛' },
  wall: { n: 'Duvar', i: '🧱' },
  doorway: { n: 'Kapı Çerçevesi', i: '🚪' },
  floor: { n: 'Tavan / Zemin', i: '▭' },
  stairs: { n: 'Merdiven', i: '🪜' },
  window: { n: 'Pencereli Duvar', i: '🪟' },
  halfwall: { n: 'Yarım Duvar', i: '▬' },
  roof: { n: 'Çatı', i: '🔺' },
  wallframe: { n: 'Duvar Çerçevesi', i: '🔲' },
  embrasure: { n: 'Mazgallı Duvar', i: '🧱' },
  lowwall: { n: 'Korkuluk', i: '▬' },
  floorhole: { n: 'Delikli Tavan', i: '▭' },
  tri: { n: 'Üçgen Temel', i: '🔺' },
  trifloor: { n: 'Üçgen Tavan', i: '🔺' },
  diagwall: { n: 'Köşegen Duvar', i: '🧱' },
};
const PIECE_ICON = { tri: 'roof', trifloor: 'roof', diagwall: 'wall', wall: 'wall', wallframe: 'doorway', embrasure: 'window', lowwall: 'halfwall', floorhole: 'floor' };
for (const k in PIECES) PIECES[k].i = ui(PIECE_ICON[k] || k);
export const WALLISH = ['wall', 'doorway', 'window', 'halfwall', 'wallframe', 'embrasure', 'lowwall'];
const FULLWALL = ['wall', 'doorway', 'window', 'wallframe', 'embrasure'];
const FLOORS = ['floor', 'roof', 'floorhole'];
// Kapı benzeri parçalar ve takıldıkları yer
export const DOORLIKE = { door: 'doorway', garage: 'wallframe', shutter: 'window', bars: 'window', double: 'wallframe' };
export const OPENABLE = ['door', 'garage', 'shutter', 'double'];
export const DOOR_NAMES = { garage: 'Garaj Kapısı', shutter: 'Ahşap Panjur', bars: 'Pencere Parmaklığı', double: 'Çift Kapı' };
// Üçgen temel: hücrenin köşegenle kesilmiş yarısı. o = dik açılı köşe (0:-x-z 1:+x-z 2:+x+z 3:-x+z)
const TRI_C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
export function triCorner(p) { return TRI_C[p.o || 0]; }
export function doorName(p) { return p.t === 'door' ? ({ metal: 'Metal Kapı', armored: 'Zırhlı Kapı' }[p.g] || 'Ahşap Kapı') : DOOR_NAMES[p.t] || p.t; }

export function pieceTop(p) {
  if (p.t === 'foundation' || p.t === 'tri') return p.y;
  if (FLOORS.includes(p.t) || p.t === 'trifloor') return p.y + FLOOR_T;
  if (p.t === 'halfwall') return p.y + WALL_H / 2;
  if (p.t === 'lowwall') return p.y + 1.05;
  if (p.t === 'stairs') return p.y + WALL_H;
  return p.y + WALL_H;
}

// üçgen biçimli parçaların basamaklı kutuları (y0..y1 arası)
function triBoxes(p, y0, y1) {
  const [sx, sz] = triCorner(p), out = [], N = 6;
  for (let k = 0; k < N; k++) {
    const a0 = (k / N) * C, a1 = ((k + 1) / N) * C, ext = C - a1 + C / N * 0.5;
    const x0 = p.x + sx * HC - sx * a0, x1 = p.x + sx * HC - sx * a1;
    const z0 = p.z + sz * HC, z1 = p.z + sz * HC - sz * Math.min(C, ext);
    out.push([Math.min(x0, x1), y0, Math.min(z0, z1), Math.max(x0, x1), y1, Math.max(z0, z1)]);
  }
  return out;
}
// köşegen duvar: hipotenüs boyunca küçük kutular
function diagBoxes(p) {
  const [sx, sz] = triCorner(p), out = [], N = 8, h = 0.17;
  for (let k = 0; k < N; k++) {
    const t = (k + 0.5) / N, x = p.x + (-sx + 2 * sx * t) * HC, z = p.z + (sz - 2 * sz * t) * HC;
    out.push([x - h, p.y, z - h, x + h, p.y + WALL_H, z + h]);
  }
  return out;
}

function wallBox(p, a0, a1, y0, y1, th = 0.12) {
  if (p.o === 0) return [p.x + a0, p.y + y0, p.z - th, p.x + a1, p.y + y1, p.z + th];
  return [p.x - th, p.y + y0, p.z + a0, p.x + th, p.y + y1, p.z + a1];
}

const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];

// Açık kapının kanadı: çarpışma yok ama nişan alınabilsin (kapatmak için)
export function rayBoxesOf(p) {
  if (p.t === 'garage' && p.open) return [wallBox(p, -1.3, 1.3, 2.25, 2.75, 0.1)];
  if (p.t === 'double' && p.open) return p.o === 0 ? [[p.x - 1.4, p.y, p.z, p.x - 1.25, p.y + 2.6, p.z + 1.3], [p.x + 1.25, p.y, p.z, p.x + 1.4, p.y + 2.6, p.z + 1.3]] : [[p.x, p.y, p.z - 1.4, p.x + 1.3, p.y + 2.6, p.z - 1.25], [p.x, p.y, p.z + 1.25, p.x + 1.3, p.y + 2.6, p.z + 1.4]];
  if (p.t === 'shutter' && p.open) return [wallBox(p, -0.6, 0.6, 1.1, 2.0, 0.05)];
  if (p.t !== 'door' || !p.open) return null;
  if (p.o === 0) return [[p.x - 0.65, p.y, p.z, p.x - 0.55, p.y + 2.2, p.z + 1.18]];
  return [[p.x, p.y, p.z - 0.65, p.x + 1.18, p.y + 2.2, p.z - 0.55]];
}

export function boxesOf(p) {
  switch (p.t) {
    case 'foundation': return [[p.x - HC, p.yb, p.z - HC, p.x + HC, p.y, p.z + HC]];
    case 'tri': return triBoxes(p, p.yb, p.y);
    case 'trifloor': return triBoxes(p, p.y, p.y + FLOOR_T);
    case 'diagwall': return diagBoxes(p);
    case 'double': return p.open ? [] : [wallBox(p, -1.3, 1.3, 0, 2.6, 0.06)];
    case 'floor': case 'roof': return [[p.x - HC, p.y, p.z - HC, p.x + HC, p.y + FLOOR_T, p.z + HC]];
    case 'window': return [wallBox(p, -HC, -0.6, 0, WALL_H), wallBox(p, 0.6, HC, 0, WALL_H), wallBox(p, -0.6, 0.6, 0, 1.1), wallBox(p, -0.6, 0.6, 2.0, WALL_H)];
    case 'halfwall': return [wallBox(p, -HC, HC, 0, WALL_H / 2)];
    case 'lowwall': return [wallBox(p, -HC, HC, 0, 1.05, 0.08)];
    case 'wallframe': return [wallBox(p, -HC, -1.3, 0, WALL_H), wallBox(p, 1.3, HC, 0, WALL_H), wallBox(p, -1.3, 1.3, 2.75, WALL_H)];
    case 'embrasure': return [wallBox(p, -HC, -0.45, 0, WALL_H), wallBox(p, 0.45, HC, 0, WALL_H), wallBox(p, -0.45, 0.45, 0, 1.35), wallBox(p, -0.45, 0.45, 1.6, WALL_H)];
    case 'floorhole': return [[p.x - HC, p.y, p.z - HC, p.x + HC, p.y + FLOOR_T, p.z - 0.6], [p.x - HC, p.y, p.z + 0.6, p.x + HC, p.y + FLOOR_T, p.z + HC], [p.x - HC, p.y, p.z - 0.6, p.x - 0.6, p.y + FLOOR_T, p.z + 0.6], [p.x + 0.6, p.y, p.z - 0.6, p.x + HC, p.y + FLOOR_T, p.z + 0.6]];
    case 'garage': return p.open ? [] : [wallBox(p, -1.3, 1.3, 0, 2.75, 0.06)];
    case 'shutter': return p.open ? [] : [wallBox(p, -0.6, 0.6, 1.1, 2.0, 0.05)];
    case 'bars': return [wallBox(p, -0.6, 0.6, 1.1, 2.0, 0.03)];
    case 'wall': return [wallBox(p, -HC, HC, 0, WALL_H)];
    case 'doorway': return [wallBox(p, -HC, -0.6, 0, WALL_H), wallBox(p, 0.6, HC, 0, WALL_H), wallBox(p, -0.6, 0.6, 2.2, WALL_H)];
    case 'door': return p.open ? [] : [wallBox(p, -0.6, 0.6, 0, 2.2, 0.05)];
    case 'stairs': {
      const [dx, dz] = DIRS[p.o];
      const out = [];
      const w = 1.0;
      for (let k = 0; k < 6; k++) {
        const a0 = -HC + k * 0.5, a1 = a0 + 0.5, top = p.y + 0.5 * (k + 1);
        if (dx === 0) {
          const z0 = p.z + dz * a0, z1 = p.z + dz * a1;
          out.push([p.x - w, p.y, Math.min(z0, z1), p.x + w, top, Math.max(z0, z1)]);
        } else {
          const x0 = p.x + dx * a0, x1 = p.x + dx * a1;
          out.push([Math.min(x0, x1), p.y, p.z - w, Math.max(x0, x1), top, p.z + w]);
        }
      }
      return out;
    }
    default: return [];
  }
}

function boxOverlap(a, b, eps = 0.14) {
  return a[3] - b[0] > eps && b[3] - a[0] > eps && a[4] - b[1] > eps && b[4] - a[1] > eps && a[5] - b[2] > eps && b[5] - a[2] > eps;
}

const near = (a, b, e = 0.06) => Math.abs(a - b) < e;

export class Building {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.pieces = [];
    this.nextId = 1;
    const tw = twigTexture(), wd = woodTexture(), st = stoneTexture();
    this.mats = {
      twig: hdMaterial({ map: tw, color: '#c9b597' }, 2.5),
      wood: hdMaterial({ map: wd }, 1.6),
      stone: hdMaterial({ map: st }, 2.4),
      metal: hdMaterial({ map: metalTexture() }, 1.0),
      armored: hdMaterial({ map: metalTexture(), color: '#6c7680' }, 0.8),
      doorArmor: hdMaterial({ map: metalTexture(), color: '#4e565e' }, 0.8),
      doorMetal: hdMaterial({ map: metalTexture(), color: '#a8a8a8' }, 1.0),
      garage: hdMaterial({ map: metalTexture(), color: '#8a9098' }, 1.0),
      bars: new THREE.MeshLambertMaterial({ color: '#4a4c50' }),
      door: hdMaterial({ map: wd, color: '#b08860' }, 1.6),
      handle: new THREE.MeshLambertMaterial({ color: '#333' }),
      lock: new THREE.MeshLambertMaterial({ color: '#2a6a3a' }),
    };
    this.ghostOk = new THREE.MeshBasicMaterial({ color: '#4cff70', transparent: true, opacity: 0.35, depthWrite: false });
    this.ghostBad = new THREE.MeshBasicMaterial({ color: '#ff4040', transparent: true, opacity: 0.35, depthWrite: false });
    this.ghost = new THREE.Group();
    this.ghost.renderOrder = 3;
    scene.add(this.ghost);
    this.ghostKey = '';
    this.boxGeo = new THREE.BoxGeometry(1, 1, 1);
  }

  makeMesh(p) {
    if (p.mesh) { this.group.remove(p.mesh); }
    const g = new THREE.Group();
    if (p.t === 'door') {
      const pivot = new THREE.Group();
      const hinge = -0.6;
      if (p.o === 0) pivot.position.set(p.x + hinge, p.y, p.z); else pivot.position.set(p.x, p.y, p.z + hinge);
      const leaf = new THREE.Mesh(this.boxGeo, p.g === 'armored' ? this.mats.doorArmor : p.g === 'metal' ? this.mats.doorMetal : this.mats.door);
      const hand = new THREE.Mesh(this.boxGeo, this.mats.handle);
      if (p.o === 0) {
        leaf.scale.set(1.18, 2.18, 0.08); leaf.position.set(0.6, 1.1, 0);
        hand.scale.set(0.08, 0.08, 0.2); hand.position.set(1.0, 1.05, 0);
      } else {
        leaf.scale.set(0.08, 2.18, 1.18); leaf.position.set(0, 1.1, 0.6);
        hand.scale.set(0.2, 0.08, 0.08); hand.position.set(0, 1.05, 1.0);
      }
      pivot.add(leaf, hand);
      pivot.rotation.y = p.open ? (p.o === 0 ? -Math.PI / 2 : Math.PI / 2) : 0;
      g.add(pivot);
    } else if (p.t === 'tri' || p.t === 'trifloor') {
      const [sx, sz] = triCorner(p);
      const sh = new THREE.Shape();
      sh.moveTo(sx * HC, -sz * HC); sh.lineTo(-sx * HC, -sz * HC); sh.lineTo(sx * HC, sz * HC); sh.closePath();
      const y0 = p.t === 'tri' ? p.yb : p.y, y1 = p.t === 'tri' ? p.y : p.y + FLOOR_T;
      const geo = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, this.mats[p.g] || this.mats.twig);
      m.position.set(p.x, y0, p.z); m.castShadow = true; m.receiveShadow = true;
      g.add(m);
    } else if (p.t === 'diagwall') {
      const [sx, sz] = triCorner(p);
      const m = new THREE.Mesh(this.boxGeo, this.mats[p.g] || this.mats.twig);
      m.scale.set(C * Math.SQRT2 + 0.12, WALL_H, 0.24);
      m.rotation.y = Math.atan2(sz, sx);
      m.position.set(p.x, p.y + WALL_H / 2, p.z); m.castShadow = true; m.receiveShadow = true;
      g.add(m);
    } else if (p.t === 'double') {
      const mat = p.g === 'metal' ? this.mats.doorMetal : this.mats.door;
      for (const s of [-1, 1]) {
        const pivot = new THREE.Group();
        if (p.o === 0) pivot.position.set(p.x + s * 1.3, p.y, p.z); else pivot.position.set(p.x, p.y, p.z + s * 1.3);
        const leaf = new THREE.Mesh(this.boxGeo, mat), hand = new THREE.Mesh(this.boxGeo, this.mats.handle);
        if (p.o === 0) { leaf.scale.set(1.28, 2.58, 0.08); leaf.position.set(-s * 0.65, 1.3, 0); hand.scale.set(0.08, 0.08, 0.2); hand.position.set(-s * 1.15, 1.2, 0); }
        else { leaf.scale.set(0.08, 2.58, 1.28); leaf.position.set(0, 1.3, -s * 0.65); hand.scale.set(0.2, 0.08, 0.08); hand.position.set(0, 1.2, -s * 1.15); }
        leaf.castShadow = true;
        pivot.add(leaf, hand);
        pivot.rotation.y = p.open ? (p.o === 0 ? s * Math.PI / 2 : -s * Math.PI / 2) : 0;
        g.add(pivot);
      }
      if (p.lock && !p.open) { const lk = new THREE.Mesh(this.boxGeo, this.mats.lock); lk.scale.set(p.o === 0 ? 0.14 : 0.24, 0.2, p.o === 0 ? 0.24 : 0.14); lk.position.set(p.x + (p.o === 0 ? -0.3 : 0), p.y + 1.35, p.z + (p.o === 1 ? -0.3 : 0)); g.add(lk); }
    } else if (p.t === 'garage' || p.t === 'shutter' || p.t === 'bars') {
      const add = (b, m) => { const x = new THREE.Mesh(this.boxGeo, m); x.scale.set(b[3] - b[0], b[4] - b[1], b[5] - b[2]); x.position.set((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2); x.castShadow = true; g.add(x); };
      if (p.t === 'garage') {
        if (p.open) add(wallBox(p, -1.3, 1.3, 2.25, 2.75, 0.1), this.mats.garage);
        else for (let k = 0; k < 6; k++) add(wallBox(p, -1.3, 1.3, k * 0.46, k * 0.46 + 0.43, 0.06), this.mats.garage);
      } else if (p.t === 'shutter') {
        if (p.open) { add(wallBox(p, -1.2, -0.62, 1.1, 2.0, 0.1), this.mats.door); add(wallBox(p, 0.62, 1.2, 1.1, 2.0, 0.1), this.mats.door); }
        else { add(wallBox(p, -0.6, -0.01, 1.1, 2.0, 0.05), this.mats.door); add(wallBox(p, 0.01, 0.6, 1.1, 2.0, 0.05), this.mats.door); }
      } else {
        for (let k = -2; k <= 2; k++) add(wallBox(p, k * 0.24 - 0.025, k * 0.24 + 0.025, 1.1, 2.0, 0.025), this.mats.bars);
        add(wallBox(p, -0.6, 0.6, 1.52, 1.58, 0.025), this.mats.bars);
      }
    } else {
      const mat = this.mats[p.g] || this.mats.twig;
      for (const b of boxesOf(p)) {
        const m = new THREE.Mesh(this.boxGeo, mat);
        m.scale.set(b[3] - b[0], b[4] - b[1], b[5] - b[2]);
        m.position.set((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2);
        m.castShadow = true; m.receiveShadow = true;
        g.add(m);
      }
      if (p.t === 'roof') {
        const r = new THREE.Mesh(new THREE.ConeGeometry(HC * 1.414, 1.3, 4, 1), mat);
        r.rotation.y = Math.PI / 4; r.position.set(p.x, p.y + FLOOR_T + 0.65, p.z); r.castShadow = true;
        g.add(r);
      }
    }
    if (p.t === 'door' && p.lock) {
      const lk = new THREE.Mesh(this.boxGeo, this.mats.lock);
      lk.scale.set(p.o === 0 ? 0.14 : 0.24, 0.2, p.o === 0 ? 0.24 : 0.14);
      lk.position.set(p.x + (p.o === 0 ? 0.35 : 0), p.y + 1.25, p.z + (p.o === 1 ? 0.35 : 0));
      if (!p.open) g.add(lk);
    }
    p.mesh = g;
    this.group.add(g);
  }

  add(p) {
    p.id = p.id || this.nextId++;
    this.nextId = Math.max(this.nextId, p.id + 1);
    if (!p.g) p.g = p.t === 'door' || p.t === 'shutter' || p.t === 'double' ? 'wood' : DOORLIKE[p.t] ? 'metal' : 'twig';
    p.hp = p.hp || (!DOORLIKE[p.t] && GRADES[p.g] ? GRADES[p.g].hp : doorHp(p.t, p.g));
    p.boxes = boxesOf(p);
    p.rayBoxes = rayBoxesOf(p);
    this.makeMesh(p);
    this.pieces.push(p);
    return p;
  }

  remove(p) {
    this.group.remove(p.mesh);
    this.pieces = this.pieces.filter((x) => x !== p);
  }

  setGrade(p, g) {
    p.g = g; p.hp = GRADES[g].hp;
    this.makeMesh(p);
  }

  toggleDoor(p) {
    p.open = !p.open;
    p.boxes = boxesOf(p);
    p.rayBoxes = rayBoxesOf(p);
    this.makeMesh(p);
  }

  boxesNear(x, z, r, cb) {
    for (const p of this.pieces) {
      if (Math.abs(p.x - x) > r + 3 || Math.abs(p.z - z) > r + 3) continue;
      for (const b of p.boxes) cb(b, p);
    }
  }

  rayCast(o, d, maxD) {
    let best = null;
    for (const p of this.pieces) {
      if (Math.abs(p.x - o.x) > maxD + 4 || Math.abs(p.z - o.z) > maxD + 4) continue;
      for (const b of p.rayBoxes ? p.boxes.concat(p.rayBoxes) : p.boxes) {
        let tmin = 0, tmax = maxD, axis = -1, sign = 0;
        let ok = true;
        for (let a = 0; a < 3; a++) {
          const oa = a === 0 ? o.x : a === 1 ? o.y : o.z, da = a === 0 ? d.x : a === 1 ? d.y : d.z;
          const lo = b[a], hi = b[a + 3];
          if (Math.abs(da) < 1e-8) { if (oa < lo || oa > hi) { ok = false; break; } continue; }
          let t1 = (lo - oa) / da, t2 = (hi - oa) / da, s = -1;
          if (t1 > t2) { const t = t1; t1 = t2; t2 = t; s = 1; }
          if (t1 > tmin) { tmin = t1; axis = a; sign = s; }
          if (t2 < tmax) tmax = t2;
          if (tmin > tmax) { ok = false; break; }
        }
        if (!ok || axis < 0) continue;
        if (!best || tmin < best.t) {
          const n = new THREE.Vector3();
          n.setComponent(axis, sign);
          best = { piece: p, t: tmin, n, point: new THREE.Vector3(o.x + d.x * tmin, o.y + d.y * tmin, o.z + d.z * tmin) };
        }
      }
    }
    return best;
  }

  find(fn) { return this.pieces.find(fn); }
  cellPieces(x, z, types) { return this.pieces.filter((p) => near(p.x, x) && near(p.z, z) && types.includes(p.t)); }

  wallsAround(x, z, top) {
    let n = 0;
    for (const p of this.pieces) {
      if (FULLWALL.includes(p.t) && near(p.y + WALL_H, top, 0.1)) {
        if ((p.o === 0 && near(p.x, x) && (near(p.z, z - HC) || near(p.z, z + HC))) ||
          (p.o === 1 && near(p.z, z) && (near(p.x, x - HC) || near(p.x, x + HC)))) n++;
      }
    }
    return n;
  }

  overlaps(boxes, ignore) {
    for (const p of this.pieces) {
      if (p === ignore || DOORLIKE[p.t]) continue;
      for (const b of p.boxes) for (const a of boxes) if (boxOverlap(a, b)) return true;
    }
    return false;
  }

  supported(p) {
    if (p.t === 'foundation' || p.t === 'tri') return true;
    if (WALLISH.includes(p.t)) {
      const cells = p.o === 0 ? [[p.x, p.z - HC], [p.x, p.z + HC]] : [[p.x - HC, p.z], [p.x + HC, p.z]];
      for (const [cx, cz] of cells) {
        if (this.pieces.some((q) => (q.t === 'foundation' || q.t === 'floor' || q.t === 'floorhole' || ((q.t === 'tri' || q.t === 'trifloor') && this.triLeg(q, p))) && near(q.x, cx) && near(q.z, cz) && near(pieceTop(q), p.y, 0.1))) return true;
      }
      return this.pieces.some((q) => FULLWALL.includes(q.t) && q.o === p.o && near(q.x, p.x) && near(q.z, p.z) && near(q.y + WALL_H, p.y, 0.1));
    }
    if (FLOORS.includes(p.t)) {
      if (this.wallsAround(p.x, p.z, p.y) > 0) return true;
      return this.pieces.some((q) => FLOORS.includes(q.t) && near(q.y, p.y, 0.1) && Math.abs(Math.abs(q.x - p.x) + Math.abs(q.z - p.z) - C) < 0.1);
    }
    if (p.t === 'trifloor') {
      // dik kenarlarındaki bir duvar, altındaki köşegen duvar ya da bitişik bir tavan taşır
      if (this.pieces.some((q) => FULLWALL.includes(q.t) && near(q.y + WALL_H, p.y, 0.1) && this.triLeg(p, q))) return true;
      if (this.pieces.some((q) => q.t === 'diagwall' && near(q.x, p.x) && near(q.z, p.z) && near(q.y + WALL_H, p.y, 0.1))) return true;
      return this.pieces.some((q) => (FLOORS.includes(q.t) || q.t === 'trifloor') && q !== p && near(q.y, p.y, 0.1) && Math.abs(Math.abs(q.x - p.x) + Math.abs(q.z - p.z) - C) < 0.1);
    }
    if (p.t === 'diagwall') {
      return this.pieces.some((q) => ((q.t === 'tri' || q.t === 'trifloor') && near(pieceTop(q), p.y, 0.1)) || (q.t === 'diagwall' && near(q.y + WALL_H, p.y, 0.1)) ? near(q.x, p.x) && near(q.z, p.z) && q.o === p.o : false);
    }
    if (p.t === 'stairs') {
      return this.pieces.some((q) => (q.t === 'foundation' || q.t === 'floor') && near(q.x, p.x) && near(q.z, p.z) && near(pieceTop(q), p.y, 0.1));
    }
    return false;
  }

  // duvar, üçgenin dik kenarlarından birinde mi
  triLeg(t, w) {
    const [sx, sz] = triCorner(t);
    if (w.o === 1) return near(w.x, t.x + sx * HC) && near(w.z, t.z);
    return near(w.z, t.z + sz * HC) && near(w.x, t.x);
  }

  // Nişan alınan noktaya göre yerleşim hesapla
  computePlacement(type, hit, look, player, world, resBlock) {
    const domDir = () => (Math.abs(look.x) > Math.abs(look.z) ? [Math.sign(look.x), 0] : [0, Math.sign(look.z)]);
    let p = null;
    let reason = '';
    const hp = hit && hit.piece;
    if (type === 'tri') {
      // kare temelin bir kenarına bitişik yarım hücre
      if (!hp || hp.t !== 'foundation') return null;
      let dx, dz;
      if (Math.abs(hit.n.y) < 0.5) { dx = Math.round(hit.n.x); dz = Math.round(hit.n.z); } else [dx, dz] = domDir();
      const cx = hp.x + dx * C, cz = hp.z + dz * C;
      // dik açı ortak kenar üzerinde; nişanın yakın olduğu uca
      let sx, sz;
      if (dx !== 0) { sx = -dx; sz = hit.point.z >= hp.z ? 1 : -1; } else { sz = -dz; sx = hit.point.x >= hp.x ? 1 : -1; }
      const o = TRI_C.findIndex((c) => c[0] === sx && c[1] === sz);
      let minH = 1e9;
      for (const [ox, oz] of [[sx * HC, sz * HC], [-sx * HC, sz * HC], [sx * HC, -sz * HC]]) minH = Math.min(minH, world.heightAt(cx + ox, cz + oz));
      p = { t: 'tri', x: cx, z: cz, y: hp.y, yb: Math.min(hp.yb, minH - 0.6), o };
      if (minH > hp.y + 0.3) reason = 'Zemin çok yüksek';
      else if (minH < -0.8) reason = 'Su içine kurulamaz';
      else if (resBlock(cx, cz, HC * 0.7)) reason = 'Ağaç / kaya engelliyor';
    } else if (type === 'trifloor') {
      if (hp && (hp.t === 'floor' || hp.t === 'floorhole')) {
        // kare tavanın kenarına bitişik
        let dx, dz;
        if (Math.abs(hit.n.y) < 0.5) { dx = Math.round(hit.n.x); dz = Math.round(hit.n.z); } else [dx, dz] = domDir();
        let sx, sz;
        if (dx !== 0) { sx = -dx; sz = hit.point.z >= hp.z ? 1 : -1; } else { sz = -dz; sx = hit.point.x >= hp.x ? 1 : -1; }
        p = { t: 'trifloor', x: hp.x + dx * C, z: hp.z + dz * C, y: hp.y, o: TRI_C.findIndex((c) => c[0] === sx && c[1] === sz) };
      } else if (hp && hp.t === 'diagwall') {
        p = { t: 'trifloor', x: hp.x, z: hp.z, y: hp.y + WALL_H, o: hp.o };
      } else if (hp && FULLWALL.includes(hp.t)) {
        // altında, bu duvarın dik kenarında durduğu bir üçgen var mı
        const q = this.pieces.find((q) => (q.t === 'tri' || q.t === 'trifloor') && near(pieceTop(q), hp.y, 0.1) && this.triLeg(q, hp));
        if (!q) return null;
        p = { t: 'trifloor', x: q.x, z: q.z, y: hp.y + WALL_H, o: q.o };
      } else return null;
      if (this.find((q) => q.t === 'trifloor' && near(q.x, p.x) && near(q.z, p.z) && near(q.y, p.y, 0.1) && q.o === p.o)) reason = 'Burada zaten var';
    } else if (type === 'diagwall') {
      if (hp && (hp.t === 'tri' || hp.t === 'trifloor')) p = { t: 'diagwall', x: hp.x, z: hp.z, y: pieceTop(hp), o: hp.o };
      else if (hp && hp.t === 'diagwall') p = { t: 'diagwall', x: hp.x, z: hp.z, y: hp.y + WALL_H, o: hp.o };
      else return null;
    } else if (type === 'foundation') {
      let cx, cz, top = null;
      if (hp && hp.t === 'foundation') {
        let dx, dz;
        if (Math.abs(hit.n.y) < 0.5) { dx = Math.round(hit.n.x); dz = Math.round(hit.n.z); } else [dx, dz] = domDir();
        cx = hp.x + dx * C; cz = hp.z + dz * C; top = hp.y;
      } else if (hit) {
        cx = (Math.floor(hit.point.x / C) + 0.5) * C; cz = (Math.floor(hit.point.z / C) + 0.5) * C;
      } else return null;
      let minH = 1e9, maxH = -1e9;
      for (const [ox, oz] of [[-HC, -HC], [HC, -HC], [-HC, HC], [HC, HC], [0, 0]]) {
        const h = world.heightAt(cx + ox, cz + oz); minH = Math.min(minH, h); maxH = Math.max(maxH, h);
      }
      if (top === null) {
        top = maxH + 0.25;
        for (const [dx, dz] of DIRS) {
          const n = this.find((q) => q.t === 'foundation' && near(q.x, cx + dx * C) && near(q.z, cz + dz * C));
          if (n && Math.abs(n.y - top) < 1.6 && n.y >= maxH - 0.3) { top = n.y; break; }
        }
      }
      p = { t: 'foundation', x: cx, z: cz, y: top, yb: minH - 0.6, o: 0 };
      if (maxH > top + 0.35) reason = 'Zemin çok engebeli';
      else if (top - minH > 4) reason = 'Çok yüksek';
      else if (minH < -0.8) reason = 'Su içine kurulamaz';
      else if (resBlock(cx, cz, HC)) reason = 'Ağaç / kaya engelliyor';
    } else if (WALLISH.includes(type)) {
      if (hp && (hp.t === 'tri' || hp.t === 'trifloor') && hit.n.y > 0.5) {
        const [sx, sz] = triCorner(hp), lx = hit.point.x - hp.x, lz = hit.point.z - hp.z, top = pieceTop(hp);
        // dik kenarlardan hangisine daha yakın
        if (Math.abs(lx - sx * HC) < Math.abs(lz - sz * HC)) p = { t: type, x: hp.x + sx * HC, z: hp.z, y: top, o: 1 };
        else p = { t: type, x: hp.x, z: hp.z + sz * HC, y: top, o: 0 };
      } else if (hp && (hp.t === 'foundation' || hp.t === 'floor' || hp.t === 'floorhole') && hit.n.y > 0.5) {
        const top = pieceTop(hp), lx = hit.point.x - hp.x, lz = hit.point.z - hp.z;
        if (Math.abs(lx) > Math.abs(lz)) p = { t: type, x: hp.x + Math.sign(lx) * HC, z: hp.z, y: top, o: 1 };
        else p = { t: type, x: hp.x, z: hp.z + Math.sign(lz) * HC, y: top, o: 0 };
      } else if (hp && FULLWALL.includes(hp.t)) {
        p = { t: type, x: hp.x, z: hp.z, y: hp.y + WALL_H, o: hp.o };
      } else return null;
    } else if (FLOORS.includes(type)) {
      if (hp && FULLWALL.includes(hp.t)) {
        const top = hp.y + WALL_H;
        const cells = hp.o === 0 ? [[hp.x, hp.z - HC], [hp.x, hp.z + HC]] : [[hp.x - HC, hp.z], [hp.x + HC, hp.z]];
        let bestC = null, bs = -1;
        for (const [cx, cz] of cells) {
          if (this.cellPieces(cx, cz, FLOORS).some((q) => near(q.y, top, 0.1))) continue;
          const s = this.wallsAround(cx, cz, top) * 10 - Math.hypot(cx - player.x, cz - player.z) * 0.1;
          if (s > bs) { bs = s; bestC = [cx, cz]; }
        }
        if (!bestC) bestC = cells[0];
        p = { t: type, x: bestC[0], z: bestC[1], y: top, o: 0 };
      } else if (hp && FLOORS.includes(hp.t)) {
        let dx, dz;
        if (Math.abs(hit.n.y) < 0.5) { dx = Math.round(hit.n.x); dz = Math.round(hit.n.z); } else [dx, dz] = domDir();
        p = { t: type, x: hp.x + dx * C, z: hp.z + dz * C, y: hp.y, o: 0 };
      } else return null;
    } else if (type === 'stairs') {
      if (hp && (hp.t === 'foundation' || hp.t === 'floor' || hp.t === 'floorhole') && hit.n.y > 0.5) {
        const [dx, dz] = domDir();
        const o = DIRS.findIndex((v) => v[0] === dx && v[1] === dz);
        p = { t: 'stairs', x: hp.x, z: hp.z, y: pieceTop(hp), o: o < 0 ? 0 : o };
      } else return null;
    } else if (DOORLIKE[type]) {
      const host = DOORLIKE[type];
      if (hp && (hp.t === host || DOORLIKE[hp.t])) {
        const base = hp.t === host ? hp : this.find((q) => q.t === host && near(q.x, hp.x) && near(q.z, hp.z) && near(q.y, hp.y));
        if (!base) return null;
        p = { t: type, x: base.x, z: base.z, y: base.y, o: base.o, open: false };
        if (this.find((q) => DOORLIKE[q.t] === host && near(q.x, p.x) && near(q.z, p.z) && near(q.y, p.y))) reason = 'Burada zaten bir şey takılı';
      } else return null;
    }
    if (!p) return null;
    const isDL = !!DOORLIKE[p.t];
    const boxes = boxesOf(isDL ? Object.assign({}, p, { open: false }) : p);
    if (!reason && !isDL && this.overlaps(boxes)) reason = 'Başka bir yapıyla çakışıyor';
    if (!reason && !isDL && !this.supported(p)) reason = 'Destek yok';
    if (!reason) {
      const pb = [player.x - 0.3, player.y + 0.05, player.z - 0.3, player.x + 0.3, player.y + 1.7, player.z + 0.3];
      if (boxes.some((b) => boxOverlap(b, pb, 0.02))) reason = 'Oyuncu engelliyor';
    }
    return { p, boxes, ok: !reason, reason };
  }

  showGhost(pl) {
    if (!pl) { this.ghost.visible = false; return; }
    const key = JSON.stringify([pl.p.t, pl.p.x, pl.p.y, pl.p.z, pl.p.o]);
    if (key !== this.ghostKey) {
      this.ghostKey = key;
      while (this.ghost.children.length) this.ghost.remove(this.ghost.children[0]);
      for (const b of pl.boxes) {
        const m = new THREE.Mesh(this.boxGeo, this.ghostOk);
        m.scale.set(b[3] - b[0] + 0.02, b[4] - b[1] + 0.02, b[5] - b[2] + 0.02);
        m.position.set((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2);
        this.ghost.add(m);
      }
    }
    for (const m of this.ghost.children) m.material = pl.ok ? this.ghostOk : this.ghostBad;
    this.ghost.visible = true;
  }

  hideGhost() { this.ghost.visible = false; }

  // Bağlı yapıları kaldırırken üstündeki desteksiz parçaları da yık
  collapseUnsupported() {
    const removed = [];
    let changed = true;
    while (changed) {
      changed = false;
      for (const p of this.pieces.slice()) {
        if (p.t === 'foundation') continue;
        let ok;
        if (DOORLIKE[p.t]) ok = !!this.find((q) => q.t === DOORLIKE[p.t] && near(q.x, p.x) && near(q.z, p.z) && near(q.y, p.y));
        else ok = this.supported(p);
        if (!ok) { this.remove(p); removed.push(p); changed = true; }
      }
    }
    return removed;
  }

  serialize() {
    return this.pieces.map((p) => ({ id: p.id, t: p.t, g: p.g, x: p.x, y: p.y, z: p.z, yb: p.yb, o: p.o, open: p.open, hp: p.hp, lock: p.lock, la: p.lock ? p.la : undefined, own: p.own || undefined }));
  }

  load(arr) {
    for (const p of arr || []) this.add(Object.assign({}, p));
  }
}
