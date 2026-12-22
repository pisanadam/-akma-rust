// Ada arazisi, su, kaynaklar (ağaçlar, kayalar, kenevir...) ve parçalı (chunk) çizim
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Noise2D, mulberry32 } from './noise.js';
import { pineGeoHD, oakGeoHD, rockGeoHD, treeMaterials, rockDetailTexture, groundDetailTexture } from './foliage.js';

const CHUNK = 64;
const GRID = 8;
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- Geometri yardımcıları (köşe renkli, düşük poligon) ----
function paint(geo, color, jitter = 0, rng = null, spot = null) {
  if (geo.index) geo = geo.toNonIndexed();
  if (geo.attributes.uv) geo.deleteAttribute('uv');
  const n = geo.attributes.position.count;
  const col = new Float32Array(n * 3);
  const c = new THREE.Color();
  for (let i = 0; i < n; i += 3) {
    if (spot && rng && rng() < spot[1]) c.set(spot[0]); else c.set(color);
    if (jitter && rng) c.multiplyScalar(1 + (rng() - 0.5) * jitter);
    for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (i + k) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

function jitterGeo(geo, amt, seed) {
  const p = geo.attributes.position;
  const r = mulberry32(seed);
  const map = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    if (!map.has(k)) map.set(k, [(r() - 0.5) * amt, (r() - 0.5) * amt, (r() - 0.5) * amt]);
    const o = map.get(k);
    p.setXYZ(i, p.getX(i) + o[0], p.getY(i) + o[1], p.getZ(i) + o[2]);
  }
  return geo;
}

// Karlı malzeme: yukarı bakan yüzeyleri beyaza boyar (aynı malzemenin karlı kopyası)
const SNOWY = new Map();
function snowyMaterial(base) {
  if (SNOWY.has(base)) return SNOWY.get(base);
  const m = base.clone();
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying float vSnowN;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      #ifdef USE_INSTANCING
        vSnowN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * objectNormal).y;
      #else
        vSnowN = normalize(mat3(modelMatrix) * objectNormal).y;
      #endif`);
    sh.fragmentShader = 'varying float vSnowN;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.93, 0.97), smoothstep(-0.25, 0.45, vSnowN) * 0.88);`);
  };
  m.customProgramCacheKey = () => 'snowy';
  SNOWY.set(base, m);
  return m;
}

function pineGeo() {
  const r = mulberry32(7);
  const parts = [paint(new THREE.CylinderGeometry(0.13, 0.24, 3.2, 6).translate(0, 1.6, 0), '#4e3622', 0.2, r)];
  for (const [rad, h, y] of [[1.75, 2.4, 2.4], [1.4, 2.2, 3.5], [1.05, 2.0, 4.5], [0.65, 1.6, 5.4]]) {
    parts.push(paint(jitterGeo(new THREE.ConeGeometry(rad, h, 7, 1), 0.25, Math.floor(y * 10)).translate(0, y, 0), '#2d4524', 0.35, r));
  }
  return mergeGeometries(parts);
}

function oakGeo() {
  const r = mulberry32(11);
  const parts = [
    paint(new THREE.CylinderGeometry(0.2, 0.32, 3.0, 6).translate(0, 1.5, 0), '#55402a', 0.2, r),
    paint(new THREE.CylinderGeometry(0.07, 0.11, 1.4, 5).rotateZ(-0.8).translate(0.55, 2.6, 0), '#55402a', 0.2, r),
  ];
  for (const [rad, x, y, z] of [[1.8, 0, 4.1, 0], [1.25, 1.1, 3.5, 0.4], [1.3, -0.9, 3.7, -0.5], [1.1, 0.2, 3.4, 1.0]]) {
    parts.push(paint(jitterGeo(new THREE.IcosahedronGeometry(rad, 0), 0.35, Math.floor(rad * 100)).translate(x, y, z), '#4a6326', 0.35, r));
  }
  return mergeGeometries(parts);
}

function rockGeo(seed, base, spot, chance) {
  const r = mulberry32(seed);
  const g = jitterGeo(new THREE.IcosahedronGeometry(1, 1), 0.38, seed);
  g.scale(1.35, 0.85, 1.1).translate(0, 0.35, 0);
  return paint(g, base, 0.25, r, [spot, chance]);
}

function hempGeo() {
  const r = mulberry32(21);
  const parts = [];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    parts.push(paint(new THREE.ConeGeometry(0.05, 1.3, 4).translate(0, 0.65, 0).rotateZ(Math.cos(a) * 0.25).rotateX(Math.sin(a) * 0.25), '#5d7d2e', 0.2, r));
    parts.push(paint(new THREE.ConeGeometry(0.18, 0.5, 5).translate(Math.cos(a) * 0.12, 0.95 + i * 0.05, Math.sin(a) * 0.12), '#7a9a3a', 0.3, r));
  }
  return mergeGeometries(parts);
}

function mushroomGeo() {
  const r = mulberry32(31);
  const parts = [];
  for (const [x, z, s] of [[0, 0, 1], [0.18, 0.1, 0.7], [-0.12, 0.15, 0.6]]) {
    parts.push(paint(new THREE.CylinderGeometry(0.05 * s, 0.07 * s, 0.26 * s, 5).translate(x, 0.13 * s, z), '#e6dfcf', 0.1, r));
    parts.push(paint(new THREE.SphereGeometry(0.17 * s, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2).translate(x, 0.25 * s, z), '#a8432c', 0.2, r));
  }
  return mergeGeometries(parts);
}

function stonePileGeo(color, spot) {
  const r = mulberry32(41);
  const parts = [];
  for (const [x, z, s] of [[0, 0, 0.32], [0.35, 0.15, 0.24], [-0.25, 0.25, 0.22], [0.1, -0.3, 0.2]]) {
    parts.push(paint(new THREE.DodecahedronGeometry(s, 0).translate(x, s * 0.6, z), color, 0.25, r, [spot, 0.3]));
  }
  return mergeGeometries(parts);
}

function woodPileGeo() {
  const r = mulberry32(51);
  const parts = [];
  for (const [x, y, z] of [[-0.14, 0.12, 0], [0.14, 0.12, 0.02], [0, 0.33, -0.02]]) {
    parts.push(paint(new THREE.CylinderGeometry(0.12, 0.12, 1.2, 6).rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(x, y, z), '#6b4a2b', 0.25, r));
  }
  return mergeGeometries(parts);
}

function barrelGeo() {
  const r = mulberry32(61);
  const parts = [paint(new THREE.CylinderGeometry(0.4, 0.4, 1.1, 10).translate(0, 0.55, 0), '#2f5a7a', 0.15, r, ['#7a4a2a', 0.25])];
  for (const y of [0.2, 0.55, 0.9]) parts.push(paint(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 10).translate(0, y, 0), '#25475f', 0.1, r));
  parts.push(paint(new THREE.CylinderGeometry(0.36, 0.36, 0.02, 10).translate(0, 1.11, 0), '#3a3a3a', 0.1, r));
  return mergeGeometries(parts);
}

function crateGeo() {
  const r = mulberry32(71);
  const parts = [paint(new THREE.BoxGeometry(1.1, 0.6, 0.7).translate(0, 0.3, 0), '#55602f', 0.15, r)];
  parts.push(paint(new THREE.BoxGeometry(1.14, 0.08, 0.74).translate(0, 0.62, 0), '#434c24', 0.1, r));
  for (const x of [-0.45, 0.45]) parts.push(paint(new THREE.BoxGeometry(0.06, 0.62, 0.74).translate(x, 0.31, 0), '#3a4120', 0.1, r));
  parts.push(paint(new THREE.BoxGeometry(0.16, 0.12, 0.04).translate(0, 0.45, 0.37), '#b8a040', 0.1, r));
  return mergeGeometries(parts);
}

// kind: tree | node | hemp | food | pile | barrel | crate
export const RT = {
  pine: { kind: 'tree', geo: pineGeo, hp: [180, 320], scale: [0.85, 1.6], r: 0.28, hr: 0.45, h: 5.8, respawn: 1200, shadow: true },
  oak: { kind: 'tree', geo: oakGeo, hp: [240, 400], scale: [0.85, 1.4], r: 0.34, hr: 0.5, h: 5, respawn: 1200, shadow: true },
  stone: { kind: 'node', ore: 'stone', geo: () => rockGeo(3, '#8a8580', '#6d6964', 0.25), hp: [450, 600], scale: [0.9, 1.25], r: 1.05, hr: 1.25, h: 1.6, respawn: 720, shadow: true },
  metal: { kind: 'node', ore: 'metal', geo: () => rockGeo(4, '#7a7570', '#8c5734', 0.35), hp: [450, 600], scale: [0.9, 1.25], r: 1.05, hr: 1.25, h: 1.6, respawn: 900, shadow: true },
  sulfur: { kind: 'node', ore: 'sulfur', geo: () => rockGeo(5, '#88826f', '#d1b53a', 0.35), hp: [450, 600], scale: [0.9, 1.25], r: 1.05, hr: 1.25, h: 1.6, respawn: 900, shadow: true },
  hemp: { kind: 'hemp', geo: hempGeo, scale: [0.9, 1.2], hr: 0.6, h: 1.3, respawn: 420, give: ['cloth', 10] },
  mushroom: { kind: 'food', geo: mushroomGeo, scale: [0.9, 1.3], hr: 0.45, h: 0.3, respawn: 500, give: ['mushroom', 1] },
  stonepile: { kind: 'pile', geo: () => stonePileGeo('#8b8682', '#77726e'), scale: [1, 1.2], hr: 0.7, h: 0.5, respawn: 700, give: ['stone', 50] },
  metalpile: { kind: 'pile', geo: () => stonePileGeo('#7a7570', '#8c5734'), scale: [1, 1.2], hr: 0.7, h: 0.5, respawn: 900, give: ['metal_ore', 35] },
  sulfurpile: { kind: 'pile', geo: () => stonePileGeo('#88826f', '#d1b53a'), scale: [1, 1.2], hr: 0.7, h: 0.5, respawn: 900, give: ['sulfur_ore', 35] },
  barrel: { kind: 'barrel', geo: barrelGeo, hp: [30, 30], scale: [1, 1], r: 0.4, hr: 0.55, h: 1.1, respawn: 900, shadow: true },
  crate: { kind: 'crate', geo: crateGeo, scale: [1, 1], r: 0.5, hr: 0.7, h: 0.65, respawn: 1200, shadow: true },
  woodpile: { kind: 'pile', geo: woodPileGeo, scale: [1, 1.2], hr: 0.75, h: 0.5, respawn: 700, give: ['wood', 50] },
};

export class World {
  constructor(scene, cfg) {
    this.scene = scene;
    this.cfg = cfg;
    this.seed = cfg.seed >>> 0;
    this.size = cfg.size;
    this.ext = Math.round(cfg.size * 1.45);
    this.n1 = new Noise2D(this.seed);
    this.n2 = new Noise2D(this.seed + 101);
    this.n3 = new Noise2D(this.seed + 202);
    this.res = [];
    this.grid = new Map();
    this.chunks = [];
    this.dirty = new Set(); this.dead = new Set();
    this.falling = [];
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    // Grafik ayrıntısı: { hd: gerçekçi ağaç/kaya/zemin, dense: yoğun yaprak }
    this.gfx = cfg.gfx || { hd: false, dense: false };
    this._m = new THREE.Matrix4(); this._q = new THREE.Quaternion(); this._s = new THREE.Vector3(); this._p = new THREE.Vector3();
    this._e = new THREE.Euler();
    this.respawnCheck = 0;
  }

  rawHeight(x, z) {
    const s = this.size, nx = x / s, nz = z / s;
    const d = Math.hypot(nx, nz) * 2;
    const coast = d + this.n1.fbm(nx * 3 + 10, nz * 3 + 10, 3) * 0.38;
    const mask = 1 - smooth(0.62, 1.0, coast);
    let h = 3 + (this.n1.fbm(nx * 5, nz * 5, 5) * 0.5 + 0.5) * 16;
    const m = this.n2.fbm(nx * 2.6, nz * 2.6, 4);
    if (m > 0.05) h += (m - 0.05) * (m - 0.05) * 260;
    h += this.n3.fbm(nx * 22, nz * 22, 2) * 1.2;
    return -12 + (h + 12) * mask;
  }

  buildTerrain() {
    const N = this.N = Math.min(340, Math.round(this.ext / 2.4));
    const E = this.ext, d = this.d = E / N, N1 = N + 1;
    const H = this.H = new Float32Array(N1 * N1);
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) H[j * N1 + i] = this.rawHeight(-E / 2 + i * d, -E / 2 + j * d);

    const pos = new Float32Array(N1 * N1 * 3), col = new Float32Array(N1 * N1 * 3);
    const c = new THREE.Color();
    const sand = new THREE.Color('#c2b083'), wetSand = new THREE.Color('#8c7d5a'), grass = new THREE.Color('#5b6b2c'),
      grass2 = new THREE.Color('#6f7432'), dry = new THREE.Color('#8a7f4a'), dirt = new THREE.Color('#5e4b33'),
      rock = new THREE.Color('#6f6a62'), snow = new THREE.Color('#e8ecef'), forest = new THREE.Color('#44562a'), desertSand = new THREE.Color('#d4b97c');
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const k = j * N1 + i, x = -E / 2 + i * d, z = -E / 2 + j * d, h = H[k];
      pos[k * 3] = x; pos[k * 3 + 1] = h; pos[k * 3 + 2] = z;
      const hx = H[j * N1 + Math.min(N, i + 1)] - H[j * N1 + Math.max(0, i - 1)];
      const hz = H[Math.min(N, j + 1) * N1 + i] - H[Math.max(0, j - 1) * N1 + i];
      const slope = Math.hypot(hx, hz) / (2 * d);
      const nv = this.n3.fbm(x * 0.03, z * 0.03, 3), fv = this.n3.fbm(x * 0.012, z * 0.012, 3);
      if (h < 0.2) c.copy(wetSand);
      else if (h < 1.8 + nv * 1.5) c.copy(sand);
      else {
        c.copy(grass).lerp(grass2, nv * 0.5 + 0.5);
        if (fv > 0.05) c.lerp(forest, Math.min(1, (fv - 0.05) * 5));
        if (nv > 0.25) c.lerp(dry, Math.min(1, (nv - 0.25) * 3));
        if (nv < -0.3) c.lerp(dirt, Math.min(1, (-0.3 - nv) * 3));
      }
      if (h >= 0.2) {
        const bm = this.biome(x, z);
        if (bm.snow > 0) c.lerp(snow, bm.snow * (h < 1.8 ? 0.6 : 0.88));
        if (bm.desert > 0) c.lerp(desertSand, bm.desert * 0.85);
      }
      if (slope > 0.55) c.lerp(rock, Math.min(1, (slope - 0.55) * 2.5));
      if (h > 42 + nv * 6) c.lerp(snow, Math.min(1, (h - 42 - nv * 6) * 0.3));
      const v = 1 + (Math.sin(i * 12.9898 + j * 78.233) * 43758.5453 % 1) * 0.06;
      col[k * 3] = c.r * v; col[k * 3 + 1] = c.g * v; col[k * 3 + 2] = c.b * v;
    }
    const idx = new Uint32Array(N * N * 6);
    let p = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = j * N1 + i, b = a + 1, cc = a + N1, e = cc + 1;
      idx[p++] = a; idx[p++] = cc; idx[p++] = b; idx[p++] = b; idx[p++] = cc; idx[p++] = e;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    geo.computeVertexNormals();
    let tmat;
    if (this.gfx.hd) {
      // HD: dünya koordinatından dokuyu döşe, yumuşak gölgelendirme
      const uv = new Float32Array(N1 * N1 * 2);
      for (let k = 0; k < N1 * N1; k++) { uv[k * 2] = pos[k * 3] / 3.2; uv[k * 2 + 1] = pos[k * 3 + 2] / 3.2; col[k * 3] *= 1.14; col[k * 3 + 1] *= 1.14; col[k * 3 + 2] *= 1.14; }
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      const det = groundDetailTexture();
      tmat = new THREE.MeshLambertMaterial({ vertexColors: true, map: det, bumpMap: det, bumpScale: 1.2 });
    } else tmat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    this.terrain = new THREE.Mesh(geo, tmat);
    this.terrain.receiveShadow = true;
    this.scene.add(this.terrain);

    // Deniz tabanı (adanın dışı)
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(E * 6, E * 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2a4a4f' }));
    floor.position.y = -12.5;
    this.scene.add(floor);
    // Su
    this.waterMat = new THREE.MeshPhongMaterial({ color: '#2f6f7e', transparent: true, opacity: 0.78, shininess: 90, specular: '#88aabb', depthWrite: false });
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(E * 6, E * 6, 1, 1).rotateX(-Math.PI / 2), this.waterMat);
    this.water.renderOrder = 2;
    this.scene.add(this.water);
  }

  heightAt(x, z) {
    const N = this.N, h = this.ext / 2;
    const fx = (x + h) / this.d, fz = (z + h) / this.d;
    if (fx < 0 || fz < 0 || fx >= N || fz >= N) return -12;
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, N1 = N + 1, H = this.H;
    const a = H[j * N1 + i], b = H[j * N1 + i + 1], c = H[(j + 1) * N1 + i], e = H[(j + 1) * N1 + i + 1];
    if (u + v <= 1) return a + (b - a) * u + (c - a) * v;
    return e + (c - e) * (1 - u) + (b - e) * (1 - v);
  }

  slopeAt(x, z) {
    const e = 1.5;
    return Math.hypot(this.heightAt(x + e, z) - this.heightAt(x - e, z), this.heightAt(x, z + e) - this.heightAt(x, z - e)) / (2 * e);
  }

  normalAt(x, z, out) {
    const e = 0.5;
    out.set(this.heightAt(x - e, z) - this.heightAt(x + e, z), 2 * e, this.heightAt(x, z - e) - this.heightAt(x, z + e)).normalize();
    return out;
  }

  // ---- Kaynaklar ----
  // Biyomlar: kuzey karlı, güney çöl (yumuşak geçişli)
  biome(x, z) {
    const E = this.ext, w = this.n3.fbm(x * 0.006 + 31, z * 0.006 - 17, 2) * E * 0.08;
    const zz = z + w;
    const sm = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    return { snow: sm(-E * 0.12, -E * 0.24, zz), desert: sm(E * 0.14, E * 0.26, zz) };
  }

  genResources(extra) {
    const rng = mulberry32((this.seed ^ 0x9e3779b9) >>> 0);
    const A = this.size * this.size, dens = this.cfg.density || 1;
    const forest = (x, z) => this.n3.fbm(x * 0.012, z * 0.012, 3);
    const place = (type, count, test) => {
      for (let k = 0; k < count; k++) {
        const x = (rng() - 0.5) * this.size * 1.1, z = (rng() - 0.5) * this.size * 1.1;
        const y = this.heightAt(x, z), sl = this.slopeAt(x, z);
        const ok = test(x, z, y, sl);
        const roll = rng();
        if (ok && roll < ok) this.addRes(type, x, y, z, rng);
      }
    };
    place('pine', (A / 24) * dens, (x, z, y, sl) => (y > 2.5 && y < 50 && sl < 0.65 ? (forest(x, z) > 0.04 ? 0.75 : 0.1) * (y > 16 ? 1.3 : 0.7) : 0));
    place('oak', (A / 70) * dens, (x, z, y, sl) => (y > 2.2 && y < 22 && sl < 0.45 ? (forest(x, z) > -0.05 ? 0.6 : 0.15) : 0));
    place('stone', (A / 1100) * dens, (x, z, y, sl) => (y > 1 && sl < 1.4 ? 1 : 0));
    place('metal', (A / 1800) * dens, (x, z, y, sl) => (y > 1 && sl < 1.4 ? (y > 12 ? 1 : 0.5) : 0));
    place('sulfur', (A / 2300) * dens, (x, z, y, sl) => (y > 1 && sl < 1.4 ? (y > 12 ? 1 : 0.45) : 0));
    place('hemp', (A / 900) * dens, (x, z, y, sl) => (y > 1.8 && y < 28 && sl < 0.5 ? 1 : 0));
    place('mushroom', (A / 800) * dens, (x, z, y, sl) => (y > 2 && y < 30 && sl < 0.6 && forest(x, z) > 0 ? 1 : 0));
    place('stonepile', (A / 3000) * dens, (x, z, y, sl) => (y > 0.8 && sl < 0.8 ? 1 : 0));
    place('woodpile', (A / 3200) * dens, (x, z, y, sl) => (y > 1.5 && sl < 0.6 ? 1 : 0));
    place('metalpile', (A / 6000) * dens, (x, z, y, sl) => (y > 1 && sl < 0.8 ? 1 : 0));
    place('sulfurpile', (A / 7000) * dens, (x, z, y, sl) => (y > 1 && sl < 0.8 ? 1 : 0));
    place('barrel', (A / 2200) * dens, (x, z, y, sl) => (y > 1 && y < 30 && sl < 0.4 ? 1 : 0));
    place('crate', (A / 5500) * dens, (x, z, y, sl) => (y > 1 && y < 30 && sl < 0.3 ? 1 : 0));
    if (extra) extra(this);
    this.buildInstances();
  }

  addRes(type, x, y, z, rng) {
    const T = RT[type];
    const s = T.scale[0] + rng() * (T.scale[1] - T.scale[0]);
    const max = T.hp ? Math.round(T.hp[0] + rng() * (T.hp[1] - T.hp[0])) : 1;
    const r = {
      id: this.res.length, type, kind: T.kind, x, y: y - (T.kind === 'node' ? 0.15 : 0.05), z, s, rot: rng() * Math.PI * 2,
      amt: max, max, alive: true, respawn: 0, cr: (T.r || 0) * s, hr: T.hr * s, h: T.h * s, tint: 0.85 + rng() * 0.3,
    };
    this.res.push(r);
    const k = `${Math.floor(x / GRID)},${Math.floor(z / GRID)}`;
    if (!this.grid.has(k)) this.grid.set(k, []);
    this.grid.get(k).push(r);
  }

  composeMatrix(r, tilt = 0, tiltDir = 0) {
    this._p.set(r.x, r.y, r.z);
    this._e.set(0, r.rot, 0);
    this._q.setFromEuler(this._e);
    if (tilt) {
      const q2 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(Math.cos(tiltDir), 0, -Math.sin(tiltDir)), tilt);
      this._q.premultiply(q2);
    }
    this._s.set(r.s, r.s, r.s);
    return this._m.compose(this._p, this._q, this._s);
  }

  buildInstances() {
    const byType = {};
    for (const r of this.res) {
      // karlı bölgedeki ağaçlar ayrı (karlı) malzemeyle çizilir
      const sn = RT[r.type].kind === 'tree' && this.biome(r.x, r.z).snow > 0.45;
      if (RT[r.type].kind === 'tree') r.desert = this.biome(r.x, r.z).desert;
      const ck = `${Math.floor(r.x / CHUNK)},${Math.floor(r.z / CHUNK)}${sn ? ',s' : ''}`;
      (byType[r.type] = byType[r.type] || {});
      (byType[r.type][ck] = byType[r.type][ck] || []).push(r);
    }
    const col = new THREE.Color();
    const hd = this.gfx.hd;
    let treeM = null, rockM = null;
    if (hd) {
      treeM = treeMaterials();
      const rt = rockDetailTexture();
      rockM = new THREE.MeshLambertMaterial({ vertexColors: true, map: rt, bumpMap: rt, bumpScale: 2.2 });
    }
    const HDGEO = {
      pine: () => pineGeoHD(this.gfx.dense), oak: () => oakGeoHD(this.gfx.dense),
      stone: () => rockGeoHD(3, '#8a8580', '#6d6964', 0.25), metal: () => rockGeoHD(4, '#7a7570', '#8c5734', 0.35), sulfur: () => rockGeoHD(5, '#88826f', '#d1b53a', 0.35),
    };
    for (const type in byType) {
      const T = RT[type];
      const useHD = hd && HDGEO[type];
      const geo = useHD ? HDGEO[type]() : T.geo();
      const mat0 = useHD ? (T.kind === 'tree' ? treeM.mat : rockM) : this.mat;
      for (const ck in byType[type]) {
        const list = byType[type][ck];
        const mat = ck.endsWith(',s') ? snowyMaterial(mat0) : mat0;
        const mesh = new THREE.InstancedMesh(geo, mat, list.length);
        if (useHD && T.kind === 'tree') mesh.customDepthMaterial = treeM.depth;
        list.forEach((r, i) => {
          r.im = mesh; r.ii = i;
          mesh.setMatrixAt(i, this.composeMatrix(r));
          mesh.setColorAt(i, col.setScalar(r.tint));
          // çöldeki ağaçlar kurumuş, sarımsı
          if (r.desert > 0.2) col.setRGB(r.tint * (1 + r.desert * 0.15), r.tint * (1 - r.desert * 0.1), r.tint * (1 - r.desert * 0.45)), mesh.setColorAt(i, col);
        });
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        mesh.computeBoundingSphere();
        mesh.castShadow = !!T.shadow;
        mesh.receiveShadow = false;
        const [cx, cz] = ck.split(',').slice(0, 2).map(Number);
        this.chunks.push({ mesh, cx: (cx + 0.5) * CHUNK, cz: (cz + 0.5) * CHUNK, kind: T.kind });
        this.scene.add(mesh);
      }
    }
  }

  setShadows(on) {
    for (const c of this.chunks) c.mesh.castShadow = on && (c.kind === 'tree' || c.kind === 'node');
    this.terrain.receiveShadow = on;
  }

  updateVisibility(x, z, dist) {
    for (const c of this.chunks) {
      const lim = c.kind === 'tree' || c.kind === 'node' ? dist + CHUNK * 0.75 : Math.min(dist, 90) + CHUNK * 0.5;
      c.mesh.visible = Math.hypot(c.cx - x, c.cz - z) < lim;
    }
  }

  nearby(x, z, rad, cb) {
    const x0 = Math.floor((x - rad) / GRID), x1 = Math.floor((x + rad) / GRID);
    const z0 = Math.floor((z - rad) / GRID), z1 = Math.floor((z + rad) / GRID);
    for (let i = x0; i <= x1; i++) for (let j = z0; j <= z1; j++) {
      const l = this.grid.get(`${i},${j}`);
      if (l) for (const r of l) if (r.alive) cb(r);
    }
  }

  deplete(r, gameTime, fallDir) {
    this.dirty.add(r); r.fd = r.kind === 'tree' ? fallDir : undefined;
    r.alive = false;
    r.amt = 0;
    r.respawn = gameTime + RT[r.type].respawn * (0.8 + Math.random() * 0.4);
    this.dead.add(r);
    if (r.kind === 'tree' && fallDir !== undefined) {
      this.falling.push({ r, t: 0, dir: fallDir });
    } else {
      r.im.setMatrixAt(r.ii, ZERO); r.im.instanceMatrix.needsUpdate = true;
    }
  }

  revive(r) {
    this.dirty.add(r); r.fd = undefined; r.cont = null;
    r.alive = true; r.amt = r.max;
    this.dead.delete(r);
    r.im.setMatrixAt(r.ii, this.composeMatrix(r)); r.im.instanceMatrix.needsUpdate = true;
  }

  update(dt, gameTime, far) {
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const f = this.falling[i];
      f.t += dt;
      const a = Math.min(Math.PI / 2, f.t * f.t * 1.6);
      if (f.t > 1.9) {
        f.r.im.setMatrixAt(f.r.ii, ZERO);
        this.falling.splice(i, 1);
      } else {
        f.r.im.setMatrixAt(f.r.ii, this.composeMatrix(f.r, a, f.dir));
      }
      f.r.im.instanceMatrix.needsUpdate = true;
    }
    this.respawnCheck -= dt;
    if (this.respawnCheck <= 0 && far) {
      this.respawnCheck = 3;
      for (const r of this.dead) {
        if (gameTime >= r.respawn && !this.falling.some((f) => f.r === r) && far(r.x, r.z) > 25) this.revive(r);
      }
    }
    this.water.position.y = Math.sin(gameTime * 0.6) * 0.04;
  }

  // ---- Işın testleri ----
  rayRes(o, d, maxD) {
    let best = null, bt = maxD;
    this.nearby(o.x, o.z, maxD + 2, (r) => {
      let t = -1;
      if (r.kind === 'tree') {
        const dd = d.x * d.x + d.z * d.z;
        if (dd < 1e-4) return;
        let tt = ((r.x - o.x) * d.x + (r.z - o.z) * d.z) / dd;
        if (tt < 0) return;
        const px = o.x + d.x * tt - r.x, pz = o.z + d.z * tt - r.z, py = o.y + d.y * tt;
        const dist2 = px * px + pz * pz;
        if (dist2 > r.hr * r.hr || py < r.y - 0.3 || py > r.y + r.h) return;
        tt -= Math.sqrt(Math.max(0, r.hr * r.hr - dist2)) / Math.sqrt(dd);
        t = Math.max(0, tt);
      } else {
        const cy = r.y + (r.kind === 'node' ? 0.55 * r.s : r.h * 0.5);
        const lx = r.x - o.x, ly = cy - o.y, lz = r.z - o.z;
        const tca = lx * d.x + ly * d.y + lz * d.z;
        const d2 = lx * lx + ly * ly + lz * lz - tca * tca;
        const R = r.hr;
        if (d2 > R * R) return;
        const thc = Math.sqrt(R * R - d2);
        t = tca - thc; if (t < 0) t = tca + thc;
        if (t < 0) return;
      }
      if (t < bt) { bt = t; best = r; }
    });
    return best ? { res: best, t: bt } : null;
  }

  rayTerrain(o, d, maxD) {
    let prev = 0;
    const step = 0.25;
    for (let t = step; t <= maxD; t += step) {
      const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
      if (y <= this.heightAt(x, z) && !(this.holes && this.holes.some((h) => x > h.x0 && x < h.x1 && z > h.z0 && z < h.z1))) {
        let a = prev, b = t;
        for (let k = 0; k < 8; k++) {
          const m = (a + b) / 2;
          if (o.y + d.y * m <= this.heightAt(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m;
        }
        return { t: b };
      }
      prev = t;
    }
    return null;
  }

  // ---- Kayıt ----
  serialize() {
    const out = [];
    for (const r of this.res) if (!r.gone && (!r.alive || r.amt < r.max)) out.push([r.id, r.amt, Math.round(r.respawn)]);
    return out;
  }

  load(arr) {
    for (const [id, amt, resp] of arr || []) {
      const r = this.res[id];
      if (!r || r.gone) continue;
      r.amt = amt; r.respawn = resp;
      if (amt <= 0) { r.alive = false; this.dead.add(r); r.im.setMatrixAt(r.ii, ZERO); r.im.instanceMatrix.needsUpdate = true; }
    }
  }

  findBeachSpawn() {
    for (let k = 0; k < 4000; k++) {
      const a = Math.random() * Math.PI * 2, rr = this.size * (0.3 + Math.random() * 0.25);
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      const h = this.heightAt(x, z);
      if (h > 0.6 && h < 3 && this.slopeAt(x, z) < 0.4) return { x, y: h, z };
    }
    for (let k = 0; k < 4000; k++) {
      const x = (Math.random() - 0.5) * this.size, z = (Math.random() - 0.5) * this.size, h = this.heightAt(x, z);
      if (h > 0.6) return { x, y: h, z };
    }
    return { x: 0, y: this.heightAt(0, 0), z: 0 };
  }

  dispose() {
    this.scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
    });
  }
}
