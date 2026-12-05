// Kanvas ile prosedürel dokular (harici resim gerektirmez)
import * as THREE from 'three';
import { mulberry32 } from './noise.js';

// Doku kalitesi: low (128px), hd (512px), uhd (1024px). Dünya açılırken ayarlanır.
export const TEXQ = { level: 'low', mul: 1, aniso: 2 };
export function setTexQuality(level, maxAniso = 4) {
  TEXQ.level = level;
  TEXQ.mul = level === 'uhd' ? 8 : level === 'hd' ? 4 : 1;
  TEXQ.aniso = level === 'low' ? 2 : Math.min(maxAniso, level === 'uhd' ? 16 : 8);
}
export const isHD = () => TEXQ.level !== 'low';

// Tasarım 128x128 koordinatlarında yapılır, kaliteye göre büyütülür
function canvas(size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size * TEXQ.mul;
  const g = c.getContext('2d');
  if (TEXQ.mul > 1) g.scale(TEXQ.mul, TEXQ.mul);
  return [c, g];
}

// Yüksek çözünürlükte ince ayrıntı (gren) ekle
function grain(c, amt = 18, seed = 1) {
  if (TEXQ.mul === 1) return;
  const g = c.getContext('2d');
  const W = c.width, H = c.height;
  const img = g.getImageData(0, 0, W, H), d = img.data;
  const r = mulberry32(seed);
  for (let y = 0; y < H; y++) {
    let lo = 0;
    for (let x = 0; x < W; x++) {
      lo = lo * 0.6 + (r() - 0.5) * amt;
      const i = (y * W + x) * 4;
      const n = lo + (r() - 0.5) * amt * 0.6;
      d[i] = Math.max(0, Math.min(255, d[i] + n)); d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n)); d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
    }
  }
  g.putImageData(img, 0, 0);
}

function toTex(c, seed = 1, amt = 18) {
  grain(c, amt, seed);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = TEXQ.aniso;
  return t;
}

// HD'de doku kendisini kabartma haritası olarak da kullanır (derinlik hissi)
export function hdMaterial(opts, bump = 1.5) {
  const m = new THREE.MeshLambertMaterial(opts);
  if (isHD() && opts.map) { m.bumpMap = opts.map; m.bumpScale = bump; }
  return m;
}

function speckle(g, size, rng, n, cols) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = cols[Math.floor(rng() * cols.length)];
    g.fillRect(rng() * size, rng() * size, 1 + rng() * 2, 1 + rng() * 2);
  }
}

export function twigTexture() {
  const [c, g] = canvas(); const r = mulberry32(3);
  g.fillStyle = '#3b2c1c'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 70; i++) {
    g.strokeStyle = ['#7a5a36', '#8c6a40', '#5e4428', '#9b7a4c'][i % 4];
    g.lineWidth = 2 + r() * 3;
    const x = r() * 128, y = r() * 128, a = (r() - 0.5) * 1.2 + (i % 2 ? Math.PI / 2 : 0), l = 30 + r() * 60;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  return toTex(c, 3);
}

export function woodTexture() {
  const [c, g] = canvas(); const r = mulberry32(5);
  const tones = ['#7b5532', '#86603a', '#6e4b2b', '#8f6840'];
  for (let i = 0; i < 8; i++) {
    g.fillStyle = tones[i % 4]; g.fillRect(0, i * 16, 128, 16);
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, i * 16, 128, 2);
    for (let k = 0; k < 6; k++) {
      g.strokeStyle = 'rgba(40,25,10,0.35)'; g.lineWidth = 1;
      g.beginPath(); const y = i * 16 + 3 + r() * 12; g.moveTo(0, y);
      for (let x = 0; x <= 128; x += 16) g.lineTo(x, y + (r() - 0.5) * 2);
      g.stroke();
    }
    const nx = r() * 128; g.fillStyle = '#2e1e10';
    g.beginPath(); g.arc(nx, i * 16 + 8, 1.6, 0, 7); g.fill();
    g.fillRect(((i * 37) % 128), i * 16, 2, 16);
  }
  return toTex(c, 5, 14);
}

export function stoneTexture() {
  const [c, g] = canvas(); const r = mulberry32(9);
  g.fillStyle = '#4a4744'; g.fillRect(0, 0, 128, 128);
  const rows = 4, h = 32;
  for (let y = 0; y < rows; y++) {
    const off = (y % 2) * 21;
    for (let x = -42; x < 128; x += 42) {
      const v = 110 + Math.floor(r() * 40);
      g.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
      g.fillRect(x + off + 2, y * h + 2, 38, h - 4);
    }
  }
  speckle(g, 128, r, 900, ['rgba(0,0,0,0.18)', 'rgba(255,255,255,0.08)']);
  return toTex(c, 9, 22);
}

export function metalTexture() {
  const [c, g] = canvas(); const r = mulberry32(13);
  for (let x = 0; x < 128; x += 8) {
    const v = 95 + Math.round(Math.sin(x / 8 * Math.PI) * 25);
    g.fillStyle = `rgb(${v},${v - 2},${v - 6})`; g.fillRect(x, 0, 8, 128);
  }
  speckle(g, 128, r, 700, ['rgba(120,60,20,0.35)', 'rgba(0,0,0,0.2)', 'rgba(255,255,255,0.06)']);
  g.fillStyle = 'rgba(40,40,40,0.8)';
  for (const [x, y] of [[6, 6], [122, 6], [6, 122], [122, 122], [64, 6], [64, 122]]) { g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); }
  return toTex(c, 13, 16);
}

export function planTexture() {
  const [c, g] = canvas(64);
  g.fillStyle = '#2a5d9a'; g.fillRect(0, 0, 64, 64);
  g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 1;
  for (let i = 8; i < 64; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); }
  g.lineWidth = 3; g.strokeRect(14, 14, 36, 30);
  return toTex(c);
}

export function boxTexture() {
  const [c, g] = canvas(64); const r = mulberry32(12);
  g.fillStyle = '#8a6238'; g.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, i * 16, 64, 2); }
  g.strokeStyle = '#4a3420'; g.lineWidth = 4; g.strokeRect(2, 2, 60, 60);
  speckle(g, 64, r, 120, ['rgba(0,0,0,0.2)']);
  return toTex(c);
}
