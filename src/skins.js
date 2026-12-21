// Silah, alet ve giysi kaplamaları. Açılan kaplama bütün dünyalarda kalıcıdır.
import * as THREE from 'three';
import { profile, saveProfile } from './profile.js';

// cost: tamir tezgâhında hurdayla açılır · ach: başarımla açılır · ikisi de yoksa baştan açık
export const SKINS = {
  pas: { n: 'Paslı', c: ['#8a5a3a', '#5a3420', '#b07a4a', '#3a2418'], pat: 'blot' },
  serit: { n: 'Kırmızı Şerit', c: ['#4a4e54', '#c02a20'], pat: 'band' },
  orman: { n: 'Orman Kamuflajı', c: ['#4a5a34', '#2f3a22', '#6f6e46', '#1f2618'], pat: 'camo', cost: 120 },
  col: { n: 'Çöl Kamuflajı', c: ['#c8a870', '#a08050', '#e0c898', '#80623c'], pat: 'camo', cost: 120 },
  kar: { n: 'Kar Kamuflajı', c: ['#e8ecf0', '#b4c0c8', '#ffffff', '#8a98a4'], pat: 'camo', cost: 150 },
  kan: { n: 'Kan Sıçraması', c: ['#cfcac0', '#8a1410', '#b02018'], pat: 'splat', cost: 200 },
  kaplan: { n: 'Kaplan', c: ['#e08a2a', '#1a1410'], pat: 'stripe', cost: 250 },
  karbon: { n: 'Karbon Fiber', c: ['#1e2126', '#363b42'], pat: 'weave', cost: 250 },
  ahsap: { n: 'Oyma Ahşap', c: ['#8a5a30', '#5a3818', '#b07c46'], pat: 'grain', cost: 180 },
  neon: { n: 'Neon Devre', c: ['#121626', '#30e0ff', '#ff3ac8'], pat: 'circuit', glow: 0.45, ach: 'hack1' },
  gece: { n: 'Gece Gökyüzü', c: ['#101634', '#2a2058', '#ffffff'], pat: 'stars', glow: 0.2, ach: 'night' },
  zehir: { n: 'Radyoaktif', c: ['#20301a', '#7aff3a', '#c8ff5a'], pat: 'splat', glow: 0.35, ach: 'scientist25' },
  buz: { n: 'Buz Kristali', c: ['#9ad8f0', '#e8fbff', '#4a9ac0'], pat: 'shard', glow: 0.12, ach: 'metro' },
  lav: { n: 'Lav', c: ['#2a1410', '#ff5a1a', '#ffc83a'], pat: 'crack', glow: 0.4, ach: 'heli1' },
  altin: { n: 'Altın', c: ['#e0ac30', '#fff0a8', '#a87814'], pat: 'gold', glow: 0.1, ach: 'tank1' },
  kral: { n: 'Kraliyet', c: ['#4a1a6a', '#e8b83a'], pat: 'royal', glow: 0.08, ach: 'days30' },
};

export function skinOpen(id) { const s = SKINS[id]; return !!s && ((!s.cost && !s.ach) || profile().skins.includes(id)); }
export function unlockSkin(id) { const p = profile(); if (SKINS[id] && !p.skins.includes(id)) { p.skins.push(id); saveProfile(); return true; } return false; }
export function skinnable(d) { return !!d && !!(d.gun || d.tool || d.bow || d.wear); }

const rnd = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
function draw(sk) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), C = sk.c, r = rnd(77 + sk.n.length * 131);
  x.fillStyle = C[0]; x.fillRect(0, 0, 128, 128);
  const blob = (cx, cy, R, col) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i <= 10; i++) { const a = i / 10 * 6.283, d = R * (0.65 + ((Math.sin(a * 3 + cx) + 1) * 0.25)); const px = cx + Math.cos(a) * d * 1.4, py = cy + Math.sin(a) * d; if (i) x.lineTo(px, py); else x.moveTo(px, py); } x.fill(); };
  switch (sk.pat) {
    case 'camo': for (let i = 0; i < 34; i++) blob(r() * 128, r() * 128, 8 + r() * 13, C[1 + (i % (C.length - 1))]); break;
    case 'blot': for (let i = 0; i < 60; i++) blob(r() * 128, r() * 128, 3 + r() * 8, C[1 + (i % (C.length - 1))]); break;
    case 'splat': for (let i = 0; i < 12; i++) { const a = r() * 128, b = r() * 128, R = 5 + r() * 9; const col = C[1 + (i % (C.length - 1))]; blob(a, b, R, col); for (let k = 0; k < 7; k++) { const t = r() * 6.28, d = R * (1.2 + r() * 1.6); x.beginPath(); x.arc(a + Math.cos(t) * d, b + Math.sin(t) * d, 1 + r() * 2.4, 0, 7); x.fill(); } } break;
    case 'stripe': x.strokeStyle = C[1]; for (let i = -1; i < 12; i++) { x.lineWidth = 3 + r() * 6; x.beginPath(); x.moveTo(-4, i * 12 + r() * 8); x.quadraticCurveTo(40 + r() * 30, i * 12 + 16, 132, i * 12 - 6 + r() * 14); x.stroke(); } break;
    case 'weave': for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = (i + j) % 2 ? C[1] : C[0]; x.fillRect(i * 8, j * 8, 8, 8); x.fillStyle = 'rgba(255,255,255,.07)'; if ((i + j) % 2) x.fillRect(i * 8, j * 8 + 1, 8, 2); else x.fillRect(i * 8 + 1, j * 8, 2, 8); } break;
    case 'grain': for (let i = 0; i < 26; i++) { x.strokeStyle = C[1 + (i % 2)]; x.lineWidth = 1 + r() * 2.4; const y = i * 5; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(40, y + r() * 12 - 6, 84, y + r() * 12 - 6, 128, y); x.stroke(); } break;
    case 'circuit': for (let i = 0; i < 26; i++) { x.strokeStyle = C[1 + (i % 4 === 0 ? 1 : 0)]; x.lineWidth = 2; let a = Math.round(r() * 16) * 8, b = Math.round(r() * 16) * 8; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 3; k++) { if (k % 2) a += (r() < 0.5 ? -1 : 1) * 16; else b += (r() < 0.5 ? -1 : 1) * 16; x.lineTo(a, b); } x.stroke(); x.fillStyle = x.strokeStyle; x.beginPath(); x.arc(a, b, 3, 0, 7); x.fill(); } break;
    case 'stars': { const g = x.createLinearGradient(0, 0, 128, 128); g.addColorStop(0, C[0]); g.addColorStop(0.5, C[1]); g.addColorStop(1, C[0]); x.fillStyle = g; x.fillRect(0, 0, 128, 128); x.fillStyle = C[2]; for (let i = 0; i < 90; i++) { x.globalAlpha = 0.4 + r() * 0.6; x.fillRect(r() * 128, r() * 128, 1 + r() * 2, 1 + r() * 2); } x.globalAlpha = 1; break; }
    case 'shard': for (let i = 0; i < 40; i++) { x.fillStyle = C[1 + (i % 2)]; x.globalAlpha = 0.35 + r() * 0.5; const a = r() * 128, b = r() * 128; x.beginPath(); x.moveTo(a, b); x.lineTo(a + r() * 34 - 17, b + r() * 34 - 17); x.lineTo(a + r() * 34 - 17, b + r() * 34 - 17); x.fill(); } x.globalAlpha = 1; break;
    case 'crack': for (let i = 0; i < 15; i++) { let a = r() * 128, b = r() * 128; x.strokeStyle = C[1]; x.lineWidth = 4; const pts = [[a, b]]; for (let k = 0; k < 5; k++) { a += r() * 34 - 17; b += r() * 34 - 17; pts.push([a, b]); } for (const [w, col] of [[5, C[1]], [2, C[2]]]) { x.lineWidth = w; x.strokeStyle = col; x.beginPath(); pts.forEach((p, k) => (k ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.stroke(); } } break;
    case 'gold': { const g = x.createLinearGradient(0, 0, 128, 90); g.addColorStop(0, C[2]); g.addColorStop(0.3, C[0]); g.addColorStop(0.48, C[1]); g.addColorStop(0.62, C[0]); g.addColorStop(1, C[2]); x.fillStyle = g; x.fillRect(0, 0, 128, 128); x.strokeStyle = 'rgba(120,70,0,.35)'; x.lineWidth = 1.5; for (let i = 0; i < 8; i++) { x.beginPath(); x.arc(16 + (i % 4) * 32, 32 + Math.floor(i / 4) * 64, 12, 0, 7); x.stroke(); } break; }
    case 'royal': x.fillStyle = C[1]; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const a = i * 32 + (j % 2) * 16 + 8, b = j * 32 + 8; x.beginPath(); x.moveTo(a, b + 12); x.lineTo(a - 1, b + 2); x.lineTo(a + 4, b + 7); x.lineTo(a + 8, b); x.lineTo(a + 12, b + 7); x.lineTo(a + 17, b + 2); x.lineTo(a + 16, b + 12); x.fill(); } break;
    case 'band': x.fillStyle = C[1]; for (let i = -2; i < 6; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32 + 12, 0); x.lineTo(i * 32 + 44, 128); x.lineTo(i * 32 + 32, 128); x.fill(); } break;
    default: break;
  }
  return c;
}

const cache = {};
export function skinCanvas(id) { return (cache[id] = cache[id] || {}).cv || (cache[id].cv = draw(SKINS[id])); }
// Üç boyutlu modele uygulanacak malzeme
export function skinMaterial(id) {
  const k = cache[id] = cache[id] || {};
  if (k.mat) return k.mat;
  const t = new THREE.CanvasTexture(skinCanvas(id)); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const s = SKINS[id];
  k.mat = new THREE.MeshLambertMaterial({ map: t, emissive: s.glow ? '#ffffff' : '#000000', emissiveMap: s.glow ? t : null, emissiveIntensity: s.glow || 0 });
  return k.mat;
}
// Küçük önizleme (arayüz)
export function skinSwatch(id) {
  const k = cache[id] = cache[id] || {};
  if (!k.url) { try { k.url = skinCanvas(id).toDataURL('image/png'); } catch (e) { k.url = ''; } }
  return `background:${SKINS[id].c[0]} url(${k.url}) center/cover`;
}
// Modelin kaplamalı kopyası. keep: değişmeyecek malzemeler (alev, ip…)
export function skinModel(src, id, keep = new Set()) {
  const ud = [];
  src.traverse((o) => { ud.push([o, o.userData]); o.userData = {}; });
  let c;
  try { c = src.clone(true); } finally { for (const [o, u] of ud) o.userData = u; }
  const A = [], B = [];
  src.traverse((o) => A.push(o)); c.traverse((o) => B.push(o));
  const map = (v) => (v && v.isObject3D ? B[A.indexOf(v)] : v);
  A.forEach((o, i) => {
    const u = o.userData; if (!u) return;
    for (const k in u) { const v = u[k]; B[i].userData[k] = v && v.isObject3D ? map(v) : v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, map(b)])) : v; }
  });
  const m = skinMaterial(id);
  c.traverse((o) => { if (o.isMesh && !keep.has(o.material) && !o.material.isMeshBasicMaterial) o.material = m; });
  return c;
}
