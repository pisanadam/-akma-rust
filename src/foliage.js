// Yüksek/Ultra grafik: gerçekçi ağaçlar (kabuk dokusu + yaprak kartları), ayrıntılı kayalar, zemin dokusu ve rüzgârda sallanan çimen
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32 } from './noise.js';
import { TEXQ } from './textures.js';

const texSize = () => (TEXQ.level === 'uhd' ? 1024 : 512);

// ---------------- Doku atlası (4 bölge) ----------------
// Sol üst: çam kabuğu, sağ üst: meşe kabuğu, sol alt: çam iğnesi dalı, sağ alt: meşe yaprak kümesi
export const ATLAS = {
  pineBark: [0.01, 0.51, 0.48, 0.98],
  oakBark: [0.52, 0.51, 0.99, 0.98],
  needles: [0.01, 0.01, 0.49, 0.49],
  leaves: [0.51, 0.01, 0.99, 0.49],
};

function barkInto(g, x0, y0, w, h, base, dark, light, seed, fissure) {
  const r = mulberry32(seed);
  g.fillStyle = base; g.fillRect(x0, y0, w, h);
  // dikey lifler
  for (let i = 0; i < w * 1.2; i++) {
    const x = x0 + r() * w;
    g.strokeStyle = r() < 0.5 ? dark : light;
    g.globalAlpha = 0.15 + r() * 0.3;
    g.lineWidth = 0.5 + r() * (w / 90);
    g.beginPath(); let yy = y0; g.moveTo(x, yy);
    let xx = x;
    while (yy < y0 + h) { yy += h / 12; xx += (r() - 0.5) * w / 40; g.lineTo(xx, yy); }
    g.stroke();
  }
  // derin yarıklar / plakalar
  g.globalAlpha = 0.85;
  for (let i = 0; i < fissure; i++) {
    const x = x0 + r() * w, y = y0 + r() * h, l = h * (0.08 + r() * 0.25);
    g.strokeStyle = dark; g.lineWidth = w / 70 + r() * w / 60;
    g.beginPath(); g.moveTo(x, y);
    g.bezierCurveTo(x + (r() - 0.5) * w * 0.05, y + l * 0.3, x + (r() - 0.5) * w * 0.05, y + l * 0.7, x + (r() - 0.5) * w * 0.04, y + l);
    g.stroke();
    g.strokeStyle = light; g.lineWidth = w / 200; g.globalAlpha = 0.35;
    g.beginPath(); g.moveTo(x + w / 80, y); g.lineTo(x + w / 80, y + l); g.stroke();
    g.globalAlpha = 0.85;
  }
  // yosun lekeleri
  g.globalAlpha = 0.18;
  for (let i = 0; i < 30; i++) { g.fillStyle = r() < 0.5 ? '#4a6a2a' : '#6a7a3a'; g.beginPath(); g.arc(x0 + r() * w, y0 + h * (0.6 + r() * 0.4), w * (0.01 + r() * 0.03), 0, 7); g.fill(); }
  g.globalAlpha = 1;
}

function needlesInto(g, x0, y0, w, h, seed) {
  const r = mulberry32(seed);
  // Dal kartı: dal soldan sağa uzanır (kartın uzunluğu boyunca), iğneler iki yana
  const cy = y0 + h * 0.5;
  const twig = (sx, sy, ex, ey, len, dens, wid) => {
    g.strokeStyle = '#4a3420'; g.lineWidth = wid; g.globalAlpha = 1;
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke();
    const n = Math.floor(dens);
    for (let i = 0; i < n; i++) {
      const t = i / n, px = sx + (ex - sx) * t, py = sy + (ey - sy) * t;
      const ang = Math.atan2(ey - sy, ex - sx);
      for (const side of [-1, 1]) {
        const a = ang + side * (0.6 + r() * 0.5);
        const L = len * (0.55 + r() * 0.45) * (1 - t * 0.45);
        const v = Math.floor(30 + r() * 40);
        g.strokeStyle = `rgb(${v * 0.55 | 0},${v + 50},${v * 0.6 | 0})`;
        g.lineWidth = Math.max(1, w / 260);
        g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * L, py + Math.sin(a) * L); g.stroke();
      }
    }
  };
  twig(x0 + w * 0.02, cy, x0 + w * 0.97, cy + h * 0.03, h * 0.2, w / 2.6, w / 70);
  for (let k = 0; k < 7; k++) {
    const t = 0.18 + k * 0.11, sx = x0 + w * t, sy = cy + h * 0.015 * t;
    const side = k % 2 ? 1 : -1, L = w * (0.32 - t * 0.2);
    twig(sx, sy, sx + L * 0.85, sy + side * L * 0.55, h * 0.13, L / 5, w / 160);
  }
}

function leafShape(g, x, y, s, a, col, vein) {
  g.save(); g.translate(x, y); g.rotate(a);
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(0, -s);
  g.bezierCurveTo(s * 0.55, -s * 0.7, s * 0.65, s * 0.1, s * 0.12, s * 0.75);
  g.lineTo(0, s * 0.95);
  g.lineTo(-s * 0.12, s * 0.75);
  g.bezierCurveTo(-s * 0.65, s * 0.1, -s * 0.55, -s * 0.7, 0, -s);
  g.fill();
  // ışık tarafı
  g.globalAlpha = 0.25; g.fillStyle = '#ffffff';
  g.beginPath(); g.moveTo(0, -s); g.bezierCurveTo(s * 0.5, -s * 0.6, s * 0.55, s * 0.1, 0, s * 0.8); g.fill();
  g.globalAlpha = 1;
  g.strokeStyle = vein; g.lineWidth = Math.max(0.6, s / 18);
  g.beginPath(); g.moveTo(0, -s * 0.9); g.lineTo(0, s * 0.9); g.stroke();
  for (let i = -2; i <= 2; i++) { const yy = i * s * 0.28; g.beginPath(); g.moveTo(0, yy); g.lineTo(s * 0.38, yy - s * 0.22); g.moveTo(0, yy); g.lineTo(-s * 0.38, yy - s * 0.22); g.stroke(); }
  g.restore();
}

function leavesInto(g, x0, y0, w, h, seed) {
  const r = mulberry32(seed);
  const cx = x0 + w / 2, cy = y0 + h / 2, R = w * 0.47;
  // ince dallar
  g.strokeStyle = '#4a3420'; g.lineWidth = w / 120;
  for (let i = 0; i < 6; i++) {
    const a = r() * 6.28; g.beginPath(); g.moveTo(cx, cy); g.quadraticCurveTo(cx + Math.cos(a + 0.4) * R * 0.5, cy + Math.sin(a + 0.4) * R * 0.5, cx + Math.cos(a) * R * 0.85, cy + Math.sin(a) * R * 0.85); g.stroke();
  }
  const N = 95;
  for (let i = 0; i < N; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * R * 0.88;
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
    const s = w * (0.045 + r() * 0.035) * (1 - d / R * 0.3);
    const t = r();
    const col = t < 0.33 ? `hsl(${88 + r() * 18},${42 + r() * 15}%,${22 + r() * 10}%)` : t < 0.8 ? `hsl(${80 + r() * 20},${45 + r() * 15}%,${30 + r() * 10}%)` : `hsl(${62 + r() * 15},${45 + r() * 15}%,${36 + r() * 10}%)`;
    leafShape(g, x, y, s, a + Math.PI / 2 + (r() - 0.5) * 1.2, col, 'rgba(20,40,10,0.45)');
  }
}

let atlasCache = null;
export function treeAtlas() {
  if (atlasCache && atlasCache.size === texSize()) return atlasCache.tex;
  const S = texSize(), q = S / 2;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  g.clearRect(0, 0, S, S);
  // Mipmap kenar taşmasını azaltmak için alfa bölgelerinin altına koyu yeşil zemin (alfa 0) kalır; kabuk bölgeleri tamamen opak
  barkInto(g, 0, 0, q, q, '#4a3424', '#2a1c12', '#7a5a3e', 7, 26);
  barkInto(g, q, 0, q, q, '#5a4c3e', '#2e261e', '#8a7a68', 9, 40);
  needlesInto(g, 0, q, q, q, 11);
  leavesInto(g, q, q, q, q, 13);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = TEXQ.aniso;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  atlasCache = { size: S, tex: t };
  return t;
}

export function treeMaterials() {
  const map = treeAtlas();
  const mat = new THREE.MeshLambertMaterial({ map, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide });
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.42, side: THREE.DoubleSide });
  return { mat, depth };
}

// ---------------- Geometri yardımcıları ----------------
// Tüm parçalar: index'siz, position+normal+uv+color
function prep(geo, color, region, uvScaleV = 1) {
  if (geo.index) geo = geo.toNonIndexed();
  const n = geo.attributes.position.count;
  const uv = geo.attributes.uv;
  const [u0, v0, u1, v1] = region;
  for (let i = 0; i < n; i++) {
    const u = uv.getX(i), v = (uv.getY(i) * uvScaleV) % 1.0001;
    uv.setXY(i, u0 + (u1 - u0) * u, v0 + (v1 - v0) * Math.min(1, v));
  }
  const c = new THREE.Color(color), col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

// Kart (dikdörtgen yaprak düzlemi): merkez p, uzunluk yönü dirL, genişlik yönü dirW
function card(p, dirL, dirW, L, W, region, color, nrm, startAtP = false) {
  const geo = new THREE.BufferGeometry();
  const a = startAtP ? p.clone() : p.clone().addScaledVector(dirL, -L / 2);
  const b = a.clone().addScaledVector(dirL, L);
  const hw = dirW.clone().multiplyScalar(W / 2);
  const v = [a.clone().sub(hw), b.clone().sub(hw), b.clone().add(hw), a.clone().add(hw)];
  const [u0, v0, u1, v1] = region;
  const pos = [], uv = [], col = [], nor = [];
  const quad = [[0, u0, v0], [1, u1, v0], [2, u1, v1], [0, u0, v0], [2, u1, v1], [3, u0, v1]];
  const c = new THREE.Color(color);
  for (const [k, uu, vv] of quad) {
    pos.push(v[k].x, v[k].y, v[k].z); uv.push(uu, vv); col.push(c.r, c.g, c.b);
    const N = nrm(v[k]); nor.push(N.x, N.y, N.z);
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return geo;
}

const vary = (r, base, amt) => { const c = new THREE.Color(base); c.offsetHSL((r() - 0.5) * 0.03, (r() - 0.5) * 0.1, (r() - 0.5) * amt); return c; };

export function pineGeoHD(dense) {
  const r = mulberry32(77);
  const parts = [];
  const trunk = prep(new THREE.CylinderGeometry(0.11, 0.26, 6.2, 9, 1).translate(0, 3.1, 0), '#ffffff', ATLAS.pineBark, 1);
  parts.push(trunk);
  // iç dolgu koni (koyu, opak) — içi boş görünmesin
  for (const [rad, h, y] of [[1.25, 2.2, 2.6], [0.95, 2.0, 3.7], [0.6, 1.6, 4.8]]) {
    parts.push(prep(new THREE.ConeGeometry(rad, h, 8, 1, true).translate(0, y, 0), '#4a7a3a', ATLAS.pineBark));
  }
  const layers = dense ? 9 : 7;
  const center = new THREE.Vector3(0, 3.6, 0);
  for (let l = 0; l < layers; l++) {
    const t = l / (layers - 1);
    const y = 1.7 + t * 4.3, rad = 2.0 * (1 - t) + 0.35;
    const n = Math.max(5, Math.round((dense ? 11 : 8) * (1 - t * 0.55)));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + l * 0.7 + r() * 0.3;
      const out = new THREE.Vector3(Math.cos(a), -0.32 - r() * 0.2, Math.sin(a)).normalize();
      const side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
      const tilt = (r() - 0.5) * 0.5;
      const wdir = side.clone().multiplyScalar(Math.cos(tilt)).add(new THREE.Vector3(0, Math.sin(tilt), 0)).normalize();
      const L = rad * (0.95 + r() * 0.3), W = L * 0.62;
      const start = new THREE.Vector3(Math.cos(a) * 0.08, y, Math.sin(a) * 0.08);
      const col = vary(r, '#ffffff', 0.12);
      parts.push(card(start, out, wdir, L, W, ATLAS.needles, col, (v) => v.clone().sub(center).setY((v.y - center.y) * 0.5 + 0.6).normalize(), true));
    }
  }
  // tepe
  for (let k = 0; k < 3; k++) {
    const a = k * 2.1;
    parts.push(card(new THREE.Vector3(0, 6.3, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), 1.4, 0.8, ATLAS.needles, '#ffffff', (v) => new THREE.Vector3(v.x, 1, v.z).normalize()));
  }
  return mergeGeometries(parts);
}

export function oakGeoHD(dense) {
  const r = mulberry32(91);
  const parts = [];
  parts.push(prep(new THREE.CylinderGeometry(0.2, 0.36, 3.3, 10, 1).translate(0, 1.65, 0), '#ffffff', ATLAS.oakBark));
  const branches = [[-0.8, 0.55, 2.7, 1.6], [0.9, -0.4, 2.9, 1.5], [0.1, 0.9, 3.1, 1.3], [-0.2, -0.9, 3.0, 1.4], [0, 0, 3.4, 1.4]];
  for (const [bx, bz, by, L] of branches) {
    const g = new THREE.CylinderGeometry(0.05, 0.12, L, 6, 1).translate(0, L / 2, 0);
    const dir = new THREE.Vector3(bx, 1.1, bz).normalize();
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir));
    g.translate(0, by - 0.6, 0);
    parts.push(prep(g, '#ffffff', ATLAS.oakBark));
  }
  const crowns = [[0, 4.4, 0, 1.9], [1.25, 3.8, 0.45, 1.35], [-1.1, 3.95, -0.55, 1.4], [0.25, 3.6, 1.15, 1.2], [-0.4, 3.7, -1.2, 1.15], [0.6, 4.9, -0.4, 1.2]];
  for (const [cx, cy, cz, R] of crowns) {
    const C = new THREE.Vector3(cx, cy, cz);
    // koyu iç dolgu
    parts.push(prep(new THREE.IcosahedronGeometry(R * 0.62, 1).translate(cx, cy, cz), '#4a6a30', ATLAS.oakBark));
    const n = Math.round((dense ? 26 : 16) * R / 1.5);
    for (let i = 0; i < n; i++) {
      const u = r() * 2 - 1, th = r() * 6.28, sr = Math.sqrt(1 - u * u);
      const dir = new THREE.Vector3(sr * Math.cos(th), u * 0.85 + 0.15, sr * Math.sin(th)).normalize();
      const p = C.clone().addScaledVector(dir, R * (0.45 + r() * 0.35));
      // kart düzlemi: rastgele yönelim, yaklaşık yüzeye teğet
      const t1 = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(r() - 0.5, 1, r() - 0.5)).normalize();
      const t2 = new THREE.Vector3().crossVectors(dir, t1).normalize();
      const rot = r() * 6.28;
      const dL = t1.clone().multiplyScalar(Math.cos(rot)).addScaledVector(t2, Math.sin(rot));
      const dW = new THREE.Vector3().crossVectors(dir, dL).normalize().lerp(dir, 0.35).normalize();
      const s = R * (0.95 + r() * 0.45);
      const col = vary(r, '#ffffff', 0.14);
      parts.push(card(p, dL, dW, s, s, ATLAS.leaves, col, (v) => v.clone().sub(C).normalize().lerp(new THREE.Vector3(0, 1, 0), 0.25).normalize()));
    }
  }
  return mergeGeometries(parts);
}

// ---------------- Kayalar ----------------
let rockTexCache = null;
export function rockDetailTexture() {
  if (rockTexCache && rockTexCache.size === texSize()) return rockTexCache.tex;
  const S = texSize();
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  const r = mulberry32(5);
  g.fillStyle = 'rgb(222,222,222)'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 220; i++) { const v = 170 + r() * 85 | 0; g.fillStyle = `rgba(${v},${v},${v},0.35)`; g.beginPath(); g.arc(r() * S, r() * S, S * (0.01 + r() * 0.06), 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(70,70,70,0.55)';
  for (let i = 0; i < 26; i++) {
    g.lineWidth = 0.6 + r() * S / 300; let x = r() * S, y = r() * S; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 6; k++) { x += (r() - 0.5) * S * 0.12; y += (r() - 0.5) * S * 0.12; g.lineTo(x, y); } g.stroke();
  }
  const img = g.getImageData(0, 0, S, S), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * 40; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = TEXQ.aniso;
  rockTexCache = { size: S, tex: t };
  return t;
}

export function rockGeoHD(seed, base, spot, chance) {
  const r = mulberry32(seed);
  let g = new THREE.IcosahedronGeometry(1, 3);
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  g = mergeVertices(g);
  const p = g.attributes.position;
  const ph = [r() * 9, r() * 9, r() * 9];
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i));
    const n = Math.sin(v.x * 3.1 + ph[0]) * Math.cos(v.y * 2.7 + ph[1]) * 0.16 + Math.sin(v.z * 5.3 + ph[2] + v.x * 2) * 0.07 + (r() - 0.5) * 0.04;
    v.multiplyScalar(1 + n);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.scale(1.35, 0.85, 1.1).translate(0, 0.35, 0);
  g.computeVertexNormals();
  const uv = new Float32Array(p.count * 2), col = new Float32Array(p.count * 3);
  const N = g.attributes.normal, cb = new THREE.Color(base), cs = new THREE.Color(spot), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i));
    if (ay > 0.6) { uv[i * 2] = x * 0.6; uv[i * 2 + 1] = z * 0.6; } else if (ax > 0.6) { uv[i * 2] = z * 0.6; uv[i * 2 + 1] = y * 0.6; } else { uv[i * 2] = x * 0.6; uv[i * 2 + 1] = y * 0.6; }
    const s = Math.sin(x * 6.1 + seed) * Math.sin(y * 7.3) * Math.sin(z * 5.7 + seed * 2);
    c.copy(cb); if (s > 1 - chance * 2.2) c.lerp(cs, 0.85);
    c.multiplyScalar(1.12 + (r() - 0.5) * 0.12);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// ---------------- Zemin ayrıntı dokusu ----------------
export function groundDetailTexture() {
  const S = texSize();
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  const r = mulberry32(17);
  g.fillStyle = 'rgb(215,215,215)'; g.fillRect(0, 0, S, S);
  // toprak lekeleri
  for (let i = 0; i < 160; i++) { const v = 160 + r() * 80 | 0; g.fillStyle = `rgba(${v},${v - 6},${v - 14},0.25)`; g.beginPath(); g.ellipse(r() * S, r() * S, S * (0.01 + r() * 0.05), S * (0.01 + r() * 0.04), r() * 3, 0, 7); g.fill(); }
  // ince çimen çizgileri
  for (let i = 0; i < S * 6; i++) {
    const x = r() * S, y = r() * S, l = S * (0.006 + r() * 0.016), a = -Math.PI / 2 + (r() - 0.5) * 1.2;
    const v = r() < 0.5 ? 255 : 120 + r() * 60 | 0;
    g.strokeStyle = `rgba(${v},${v},${v},${0.12 + r() * 0.18})`; g.lineWidth = Math.max(0.6, S / 700);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  // çakıl
  for (let i = 0; i < S / 2; i++) { const v = 120 + r() * 120 | 0; g.fillStyle = `rgba(${v},${v},${v},0.5)`; g.beginPath(); g.arc(r() * S, r() * S, Math.max(0.6, S / 900 + r() * S / 500), 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = TEXQ.aniso;
  return t;
}

// ---------------- Çimen ----------------
function grassTexture() {
  const S = TEXQ.level === 'uhd' ? 512 : 256;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d');
  const r = mulberry32(23);
  for (let i = 0; i < 46; i++) {
    const x = S * (0.08 + r() * 0.84), h = S * (0.45 + r() * 0.52), bend = (r() - 0.5) * S * 0.25, w = S * (0.012 + r() * 0.018);
    const lv = 34 + r() * 22;
    const grd = g.createLinearGradient(0, S, 0, S - h);
    grd.addColorStop(0, `hsl(${70 + r() * 20},45%,${lv * 0.8}%)`);
    grd.addColorStop(1, `hsl(${62 + r() * 22},48%,${lv + 14}%)`);
    g.fillStyle = grd;
    g.beginPath(); g.moveTo(x - w, S); g.quadraticCurveTo(x + bend * 0.3, S - h * 0.5, x + bend, S - h); g.quadraticCurveTo(x + bend * 0.3 + w * 0.3, S - h * 0.5, x + w, S); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export class Grass {
  constructor(scene, world, level) {
    this.scene = scene; this.world = world;
    this.R = level >= 2 ? 52 : 34;
    this.count = level >= 2 ? 7000 : 3200;
    const tex = grassTexture();
    const parts = [];
    for (let k = 0; k < 3; k++) {
      const p = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
      p.rotateY(k * Math.PI / 3);
      parts.push(p);
    }
    const geo = mergeGeometries(parts);
    // normalleri yukarı (yumuşak, düzgün aydınlatma)
    const n = geo.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
    this.uniforms = { uTime: { value: 0 } };
    const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.4, side: THREE.DoubleSide });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uTime = this.uniforms.uTime;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec2 wp = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
        #else
          vec2 wp = vec2(0.0);
        #endif
        float sway = sin(uTime * 1.7 + wp.x * 0.35 + wp.y * 0.27) * 0.5 + sin(uTime * 2.9 + wp.x * 0.9) * 0.18;
        transformed.x += sway * 0.16 * uv.y * uv.y;
        transformed.z += sway * 0.08 * uv.y * uv.y;`);
    };
    this.mesh = new THREE.InstancedMesh(geo, mat, this.count);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.count * 3), 3);
    scene.add(this.mesh);
    this.cx = 1e9; this.cz = 1e9;
    // sabit rastgele dağılım (oyuncunun etrafında kaydırılır)
    const r = mulberry32(99);
    this.pts = [];
    for (let i = 0; i < this.count; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * this.R; this.pts.push([Math.cos(a) * d, Math.sin(a) * d, 0.55 + r() * 0.6, r() * 6.28, r()]); }
  }
  rebuild(px, pz) {
    const W = this.world, m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler(), c = new THREE.Color();
    const cols = W.terrain.geometry.attributes.color;
    let k = 0;
    // 4m ızgaraya sabitle ki çimenler oyuncuyla kaymasın
    const gx = Math.round(px / 4) * 4, gz = Math.round(pz / 4) * 4;
    for (const [ox, oz, sc, rot, v] of this.pts) {
      const x = gx + ox, z = gz + oz;
      const h = W.heightAt(x, z);
      if (h < 2.2 || W.slopeAt(x, z) > 0.5) continue;
      // zemin rengi yeşilse çimen
      const N1 = W.N + 1, i = Math.round((x + W.ext / 2) / W.d), j = Math.round((z + W.ext / 2) / W.d);
      const ci = Math.max(0, Math.min(N1 * N1 - 1, j * N1 + i));
      const cr = cols.getX(ci), cg = cols.getY(ci), cb = cols.getZ(ci);
      if (cg < cr * 1.02 || cg < cb * 1.25) continue;
      if (W.isBlockedForGrass && W.isBlockedForGrass(x, z)) continue;
      p.set(x, h - 0.05, z); e.set(0, rot, 0); q.setFromEuler(e); s.set(sc * 0.9, sc, sc * 0.9);
      this.mesh.setMatrixAt(k, m.compose(p, q, s));
      c.setRGB(cr * 1.9, cg * 1.8, cb * 1.6).multiplyScalar(0.85 + v * 0.3);
      this.mesh.setColorAt(k, c);
      k++;
    }
    this.mesh.count = k;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor.needsUpdate = true;
  }
  update(dt, px, pz) {
    this.uniforms.uTime.value += dt;
    if (Math.abs(px - this.cx) > 6 || Math.abs(pz - this.cz) > 6) { this.cx = px; this.cz = pz; this.rebuild(px, pz); }
  }
  dispose() { this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
