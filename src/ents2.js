// v0.16 varlıkları: yüksek kapılar, zula, tabela, raf, meşale tutucu, araçlar, makineler, tarım ve dünya nesneleri
import * as THREE from 'three';
import { ITEMS } from './items.js';
import { buildModel } from './animals.js';
import { rollLoot } from './loot.js';

export const ENT2 = {
  gate_high_wood: { n: 'Yüksek Ahşap Kapı', slots: 0, r: 2.0, tall: 5.5 },
  gate_high_stone: { n: 'Yüksek Taş Kapı', slots: 0, r: 2.0, tall: 5.5 },
  stash: { n: 'Zula', slots: 6, r: 0.4 },
  sign: { n: 'Tabela', slots: 0, r: 0.6, tall: 2 },
  shelf: { n: 'Raf', slots: 24, r: 0.8, tall: 2 },
  torch_holder: { n: 'Meşale Tutucu', slots: 0, r: 0.35, tall: 1.5 },
  rhib: { n: 'Motorlu Bot', slots: 12, r: 1.8 },
  submarine: { n: 'Denizaltı', slots: 6, r: 1.8 },
  uwcrate: { n: 'Batık Sandık', slots: 8, r: 0.7 },
  wreck: { n: 'Batık Gemi Enkazı', slots: 0, r: 1.5 },
  trader: { n: 'Tüccar', slots: 0, r: 0.6, tall: 2 },
  fusebox: { n: 'Sigorta Kutusu', slots: 0, r: 0.5, tall: 1.8 },
  cardreader: { n: 'Kart Okuyucu', slots: 0, r: 0.4, tall: 1.6 },
  mondoor: { n: 'Güvenlik Kapısı', slots: 0, r: 0.9, tall: 2.4 },
  hackcrate: { n: 'Kilitli Hack Sandığı', slots: 18, r: 0.9 },
  quarry: { n: 'Taş Ocağı Makinesi', slots: 9, r: 1.3, tall: 3 },
  pumpjack: { n: 'Petrol Pompası', slots: 6, r: 1.2, tall: 3 },
  scrap_heli: { n: 'Nakliye Helikopteri', slots: 12, r: 2.2, tall: 3 },
  balloon: { n: 'Sıcak Hava Balonu', slots: 3, r: 1.2, tall: 2 },
  composter: { n: 'Kompost Kutusu', slots: 9, r: 0.6 },
  mixing_table: { n: 'Karışım Masası', slots: 0, r: 0.8 },
  repair_bench: { n: 'Tamir Tezgâhı', slots: 0, r: 0.8 },
};
// Dikdörtgen çarpışma (yarı genişlik, yarı derinlik, yükseklik) — kapalıyken
export const RECT2 = { gate_high_wood: [2, 0.25, 5.5], gate_high_stone: [2, 0.3, 5.5], mondoor: [0.85, 0.2, 2.6] };
export const S2 = { shelf: [0.45, 2.0], quarry: [1.1, 2.6], pumpjack: [1.0, 2.4], composter: [0.5, 1.0], mixing_table: [0.7, 0.9], repair_bench: [0.75, 0.95], fusebox: [0.3, 1.8], trader: [0.3, 1.8], hackcrate: [0.7, 0.9], uwcrate: [0.5, 0.6] };
// Kompostlanabilir: eşya → gübre
export const COMPOST = { horse_dung: 2, raw_meat: 1, cooked_meat: 1, fish_raw: 1, fish_cooked: 1, corn: 1, pumpkin: 2, berry: 1, mushroom: 1, seed_hemp: 1 };
// Konfor kaynakları
export const COMFORT = { chair: 0.2, rug: 0.15, table: 0.1, bed: 0.2, sign: 0.05, torch_holder: 0.1, shelf: 0.05 };

const mats = {};
const m = (c, o = {}) => mats[c + JSON.stringify(o)] || (mats[c + JSON.stringify(o)] = new THREE.MeshLambertMaterial(Object.assign({ color: c, flatShading: true }, o)));
const B = (g, w, h, d, mat, x, y, z) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
const C = (g, rt, rb, h, mat, x, y, z, seg = 8) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };

// Tabela yazısı
export function signTexture(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 150;
  const x = c.getContext('2d');
  x.fillStyle = '#9a6a3a'; x.fillRect(0, 0, 256, 150);
  x.strokeStyle = '#6a4220'; x.lineWidth = 3; for (let y = 30; y < 150; y += 30) { x.beginPath(); x.moveTo(0, y); x.lineTo(256, y); x.stroke(); }
  x.strokeStyle = '#4a2a10'; x.lineWidth = 8; x.strokeRect(4, 4, 248, 142);
  x.fillStyle = '#20140a'; x.font = 'bold 26px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  const words = String(text || '').split(/\s+/), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > 228 && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur);
  const L = lines.slice(0, 4);
  L.forEach((l, i) => x.fillText(l, 128, 75 + (i - (L.length - 1) / 2) * 30));
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function setSignText(e, text) {
  e.text = String(text || '').slice(0, 60);
  if (!e.board) return;
  const old = e.board.material.map;
  e.board.material.map = signTexture(e.text);
  e.board.material.needsUpdate = true;
  if (old) old.dispose();
}

// true dönerse işlendi
export function buildExtra(ents, e, g) {
  const M = ents.mats;
  const t = e.type;
  if (t === 'gate_high_wood' || t === 'gate_high_stone') {
    const wood = t === 'gate_high_wood';
    const post = wood ? M.log : M.stonew;
    for (const s of [-1, 1]) {
      if (wood) C(g, 0.24, 0.26, 5.9, post, s * 1.9, 2.95, 0, 7);
      else B(g, 0.4, 6, 0.7, post, s * 1.9, 3, 0);
    }
    B(g, 4.2, 0.35, wood ? 0.35 : 0.7, post, 0, 5.75, 0);
    const leaves = [];
    for (const s of [-1, 1]) {
      const piv = new THREE.Group(); piv.position.set(s * 1.7, 0, 0);
      if (wood) {
        for (let i = 0; i < 4; i++) C(piv, 0.2, 0.21, 5.0, M.log, -s * (0.21 + i * 0.42), 2.55, 0, 6);
        B(piv, 1.7, 0.2, 0.12, M.dark, -s * 0.85, 1.2, -0.22); B(piv, 1.7, 0.2, 0.12, M.dark, -s * 0.85, 3.8, -0.22);
      } else {
        B(piv, 1.7, 5.0, 0.25, M.metal, -s * 0.85, 2.55, 0);
        for (const y of [1, 2.5, 4]) B(piv, 1.6, 0.12, 0.3, M.dark, -s * 0.85, y, 0);
      }
      g.add(piv); leaves.push({ piv, s });
    }
    e.leaves = leaves; e.k = e.open ? 1 : 0;
    for (const l of leaves) l.piv.rotation.y = l.s * e.k * 1.45;
    return true;
  }
  if (t === 'stash') {
    B(g, 0.6, 0.12, 0.42, m('#4a3a22'), 0, 0.05, 0);
    B(g, 0.5, 0.03, 0.32, m('#5a6a3a'), 0, 0.12, 0);
    return true;
  }
  if (t === 'sign') {
    B(g, 0.1, 1.9, 0.1, M.log, 0, 0.95, 0);
    const mat = new THREE.MeshLambertMaterial({ map: signTexture(e.text || '') });
    const bd = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.76, 0.06), mat); bd.position.set(0, 1.55, 0.06); bd.castShadow = true; g.add(bd);
    e.board = bd;
    return true;
  }
  if (t === 'shelf') {
    for (const s of [-1, 1]) B(g, 0.06, 2.0, 0.5, M.log, s * 0.8, 1.0, 0);
    for (const y of [0.1, 0.6, 1.1, 1.6, 1.98]) B(g, 1.6, 0.05, 0.5, M.log, 0, y, 0);
    B(g, 0.35, 0.3, 0.3, M.box, -0.4, 0.27, 0); B(g, 0.3, 0.25, 0.3, M.drop, 0.35, 0.75, 0); B(g, 0.5, 0.35, 0.35, M.box, 0.1, 1.3, 0); B(g, 0.2, 0.3, 0.2, M.red, -0.5, 1.78, 0);
    return true;
  }
  if (t === 'torch_holder') {
    B(g, 0.2, 0.06, 0.2, M.dark, 0, 0.03, 0);
    C(g, 0.03, 0.03, 1.2, M.dark, 0, 0.6, 0, 5);
    const tor = C(g, 0.035, 0.03, 0.4, M.log, 0, 1.3, 0, 5); tor.rotation.z = 0.15;
    const f = new THREE.Group();
    const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.28, 6).translate(0, 0.14, 0), M.fire);
    const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 6).translate(0, 0.09, 0), M.fire2);
    f.add(f1, f2); f.position.set(-0.03, 1.5, 0); f.visible = !!e.on; g.add(f); e.fire = f;
    return true;
  }
  if (t === 'rhib') {
    for (const s of [-1, 1]) { const tube = C(g, 0.32, 0.32, 5.0, m('#2a2c30'), s * 0.85, 0.25, 0, 10); tube.rotation.x = Math.PI / 2; }
    const bow = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), m('#2a2c30')); bow.rotation.x = -Math.PI / 2; bow.scale.set(1.15, 1.2, 0.4); bow.position.set(0, 0.25, -2.5); g.add(bow);
    B(g, 1.5, 0.12, 4.8, m('#3a3c40'), 0, 0.05, 0);
    B(g, 0.7, 0.7, 0.5, m('#c8c4b8'), 0, 0.5, -0.4);
    B(g, 0.6, 0.25, 0.04, M.glass, 0, 0.95, -0.6);
    B(g, 1.1, 0.3, 0.5, M.box, 0, 0.3, 0.9);
    const mot = B(g, 0.45, 0.8, 0.45, m('#1a1a1a'), 0, 0.5, 2.6); e.motor = mot;
    return true;
  }
  if (t === 'submarine') {
    const hull = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 10), m('#e0b020', { flatShading: false })); hull.scale.set(1, 0.95, 2.4); hull.position.y = 0.6; hull.castShadow = true; g.add(hull);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.75, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.glass); dome.position.set(0, 1.25, -0.9); dome.rotation.x = -0.3; g.add(dome);
    B(g, 0.08, 0.8, 0.6, m('#c09010'), 0, 1.5, 2.2);
    B(g, 1.6, 0.08, 0.5, m('#c09010'), 0, 0.6, 2.3);
    const prop = new THREE.Group(); prop.position.set(0, 0.6, 2.75);
    for (const a of [0, Math.PI / 2]) { const bl = B(prop, 0.08, 0.9, 0.05, M.dark, 0, 0, 0); bl.rotation.z = a; }
    g.add(prop); e.prop = prop;
    const lamp = B(g, 0.2, 0.15, 0.05, M.lamp, 0, 0.5, -2.6); e.fire = lamp;
    return true;
  }
  if (t === 'uwcrate') {
    B(g, 1.1, 0.6, 0.7, m('#3a4a3a'), 0, 0.3, 0);
    B(g, 1.14, 0.08, 0.74, m('#5a4a2a'), 0, 0.62, 0);
    B(g, 0.2, 0.15, 0.04, m('#8a6a2a'), 0, 0.42, 0.37);
    return true;
  }
  if (t === 'wreck') {
    const w = m('#4a3a2a'), d = m('#2e2a26');
    const hull = B(g, 3.2, 2.2, 9, w, 0, 0.8, 0); hull.rotation.z = 0.35; hull.rotation.x = 0.06;
    const deck = B(g, 3.0, 0.2, 6, d, 0.4, 2.0, 0.8); deck.rotation.z = 0.35;
    const mast = C(g, 0.12, 0.15, 6, w, 0.6, 3.5, -1.2, 6); mast.rotation.z = 0.9;
    const bow = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.6, 4), w); bow.rotation.x = -Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.position.set(0, 0.8, -5.6); bow.scale.set(1, 1, 0.7); g.add(bow);
    B(g, 1.4, 1.0, 1.4, d, -1.6, 0.4, 3.4);
    return true;
  }
  if (t === 'trader') {
    const md = buildModel('trader'); md.g.rotation.y = Math.PI; g.add(md.g);
    B(g, 1.4, 0.9, 0.6, M.log, 0, 0.45, -0.9);
    B(g, 1.5, 0.06, 0.7, M.box, 0, 0.92, -0.9);
    return true;
  }
  if (t === 'fusebox') {
    B(g, 0.1, 1.0, 0.1, M.dark, 0, 0.5, 0);
    B(g, 0.6, 0.8, 0.25, M.metal, 0, 1.3, 0);
    B(g, 0.5, 0.05, 0.02, M.dark, 0, 1.5, 0.13);
    const led = B(g, 0.08, 0.08, 0.03, e.on ? M.greenGlow : M.redGlow, 0.18, 1.05, 0.13); e.led = led;
    return true;
  }
  if (t === 'cardreader') {
    B(g, 0.08, 1.2, 0.08, M.dark, 0, 0.6, 0);
    B(g, 0.28, 0.38, 0.14, M.dark, 0, 1.35, 0);
    B(g, 0.16, 0.03, 0.02, M.pale, 0, 1.25, 0.08);
    const led = B(g, 0.06, 0.06, 0.03, M.redGlow, 0, 1.47, 0.08); e.led = led;
    return true;
  }
  if (t === 'mondoor') {
    B(g, 0.2, 2.8, 0.5, M.dark, -0.95, 1.4, 0); B(g, 0.2, 2.8, 0.5, M.dark, 0.95, 1.4, 0); B(g, 2.1, 0.25, 0.5, M.dark, 0, 2.75, 0);
    const leaf = new THREE.Group();
    B(leaf, 1.7, 2.6, 0.18, m('#8a8c7a'), 0, 1.3, 0);
    B(leaf, 1.2, 0.12, 0.22, m('#c8a020'), 0, 1.9, 0); B(leaf, 1.2, 0.12, 0.22, m('#c8a020'), 0, 0.7, 0);
    g.add(leaf); e.leaf = leaf; e.k = e.open ? 1 : 0;
    return true;
  }
  if (t === 'hackcrate') {
    B(g, 1.5, 0.9, 1.0, m('#3a4a30'), 0, 0.45, 0);
    B(g, 1.54, 0.1, 1.04, M.dark, 0, 0.92, 0);
    B(g, 0.5, 0.04, 0.35, M.dark, 0.3, 0.99, 0);
    const scr = B(g, 0.48, 0.32, 0.03, M.blueGlow, 0.3, 1.15, -0.17); scr.rotation.x = -0.3; e.led = scr;
    B(g, 0.2, 0.2, 0.04, M.red, -0.4, 0.55, 0.51);
    return true;
  }
  if (t === 'quarry') {
    B(g, 2.4, 0.3, 2.4, M.dark, 0, 0.15, 0);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B(g, 0.15, 2.6, 0.15, m('#c8a020'), x, 1.45, z);
    B(g, 2.2, 0.2, 2.2, m('#c8a020'), 0, 2.75, 0);
    B(g, 1.0, 0.8, 1.0, M.red, 0.5, 0.7, 0.4);
    const drill = new THREE.Group(); drill.position.set(-0.4, 1.6, -0.4);
    C(drill, 0.12, 0.12, 2.2, M.metal, 0, 0, 0, 6);
    const bit = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.5, 6), M.metal); bit.rotation.x = Math.PI; bit.position.y = -1.3; drill.add(bit);
    for (let k = 0; k < 4; k++) { const f = B(drill, 0.5, 0.06, 0.08, M.dark, 0, -0.6 + k * 0.35, 0); f.rotation.y = k; }
    g.add(drill); e.rotor = drill;
    const lamp = B(g, 0.15, 0.15, 0.05, M.redGlow, 0.5, 1.15, 0.91); e.led = lamp;
    return true;
  }
  if (t === 'pumpjack') {
    B(g, 2.6, 0.25, 1.2, M.dark, 0, 0.12, 0);
    for (const s of [-1, 1]) { const l = B(g, 0.12, 2.4, 0.12, M.red, 0, 1.3, s * 0.35); l.rotation.x = s * -0.15; }
    const beam = new THREE.Group(); beam.position.set(0, 2.45, 0);
    B(beam, 3.2, 0.22, 0.22, m('#4a4c50'), 0, 0, 0);
    const head = B(beam, 0.35, 0.9, 0.3, m('#4a4c50'), -1.7, -0.3, 0);
    B(beam, 0.6, 0.6, 0.35, M.red, 1.3, -0.4, 0);
    g.add(beam); e.rotor = beam; e.head = head;
    C(g, 0.03, 0.03, 2.0, M.dark, -1.75, 1.05, 0, 4);
    C(g, 0.18, 0.2, 0.4, M.metal, -1.75, 0.2, 0, 8);
    B(g, 0.8, 0.6, 0.6, M.metal, 1.0, 0.55, 0);
    const lamp = B(g, 0.1, 0.1, 0.04, M.redGlow, 1.0, 0.7, 0.31); e.led = lamp;
    return true;
  }
  if (t === 'scrap_heli') {
    const P = m('#4a5a3a');
    const body = B(g, 2.2, 2.0, 6.5, P, 0, 1.3, 0);
    const cock = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.glass); cock.rotation.x = -Math.PI / 2; cock.position.set(0, 1.4, -3.25); cock.scale.set(1, 1, 0.8); g.add(cock);
    B(g, 1.4, 1.2, 1.2, P, 0, 2.5, 2.6);
    for (const x of [-1.0, 1.0]) { B(g, 0.12, 0.12, 6, M.dark, x, 0.06, 0); for (const z of [-1.8, 1.8]) B(g, 0.08, 0.35, 0.08, M.dark, x * 0.95, 0.25, z); }
    B(g, 0.06, 1.4, 1.9, M.dark, 1.12, 1.3, 0.5);
    const bm = new THREE.MeshLambertMaterial({ color: '#1a1a1a', transparent: true, opacity: 0.9 });
    const mk = (z, y) => { const r = new THREE.Group(); r.position.set(0, y, z); for (const a of [0, Math.PI / 3, Math.PI * 2 / 3]) { const bl = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.04, 0.22), bm); bl.rotation.y = a; r.add(bl); } r.userData.mat = bm; g.add(r); return r; };
    C(g, 0.08, 0.08, 0.5, M.dark, 0, 2.5, -2.2, 6); C(g, 0.08, 0.08, 0.6, M.dark, 0, 3.3, 2.6, 6);
    e.rotor = mk(-2.2, 2.75); e.rotor2 = mk(2.6, 3.6);
    return true;
  }
  if (t === 'balloon') {
    B(g, 1.6, 0.9, 1.6, M.log, 0, 0.45, 0);
    B(g, 1.5, 0.05, 1.5, M.box, 0, 0.88, 0);
    const env = new THREE.Group(); env.position.y = 7.4;
    const cols = ['#c83a2a', '#e8c040', '#c83a2a', '#3a6aa0', '#e8c040', '#3a6aa0'];
    cols.forEach((c, i) => { const s = new THREE.Mesh(new THREE.SphereGeometry(4, 6, 10, (i / 6) * Math.PI * 2, Math.PI * 2 / 6), m(c, { side: THREE.DoubleSide })); s.scale.set(1, 1.2, 1); s.castShadow = true; env.add(s); });
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 0.9, 1.6, 10, 1, true), m('#c83a2a', { side: THREE.DoubleSide })); skirt.position.y = -4.7; env.add(skirt);
    g.add(env); e.env = env;
    for (const [x, z] of [[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]]) {
      const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, 0.9, z), new THREE.Vector3(x * 1.4, 2.7, z * 1.4)]);
      g.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: '#3a2a1a' })));
    }
    B(g, 0.5, 0.25, 0.5, M.dark, 0, 2.4, 0);
    const fl = new THREE.Group();
    fl.add(new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.0, 7).translate(0, 0.5, 0), M.fire), new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.6, 7).translate(0, 0.3, 0), M.fire2));
    fl.position.y = 2.55; fl.visible = false; g.add(fl); e.fire = fl;
    return true;
  }
  if (t === 'composter') {
    for (let k = 0; k < 5; k++) B(g, 1.0, 0.16, 1.0, M.log, 0, 0.1 + k * 0.2, 0).scale.set(1, 1, 1);
    B(g, 0.9, 0.05, 0.9, M.soil, 0, 0.95, 0);
    return true;
  }
  if (t === 'mixing_table') {
    B(g, 1.5, 0.08, 0.8, M.log, 0, 0.85, 0);
    for (const [x, z] of [[-0.65, -0.32], [0.65, -0.32], [-0.65, 0.32], [0.65, 0.32]]) B(g, 0.07, 0.85, 0.07, M.log, x, 0.42, z);
    C(g, 0.1, 0.12, 0.3, M.glass, -0.4, 1.04, 0, 8);
    C(g, 0.06, 0.14, 0.26, m('#6ab04a', { transparent: true, opacity: 0.7 }), 0, 1.02, 0.1, 8);
    C(g, 0.13, 0.13, 0.18, M.metal, 0.45, 0.98, -0.1, 10);
    B(g, 0.5, 0.02, 0.3, M.bpaper, 0.1, 0.9, -0.2);
    return true;
  }
  if (t === 'repair_bench') {
    B(g, 1.7, 0.09, 0.8, M.metal, 0, 0.88, 0);
    for (const [x, z] of [[-0.76, -0.32], [0.76, -0.32], [-0.76, 0.32], [0.76, 0.32]]) B(g, 0.09, 0.88, 0.09, M.dark, x, 0.44, z);
    B(g, 1.6, 0.05, 0.7, M.log, 0, 0.3, 0); B(g, 0.45, 0.3, 0.4, M.red, -0.45, 0.48, 0);
    // takım panosu
    B(g, 1.6, 0.7, 0.04, M.log, 0, 1.35, 0.38);
    for (let k = 0; k < 5; k++) B(g, 0.05, 0.3 + (k % 2) * 0.12, 0.03, k % 2 ? M.metal : M.red, -0.6 + k * 0.28, 1.35, 0.35);
    // mengene ve zımpara taşı
    B(g, 0.16, 0.14, 0.26, m('#3a5a7a'), 0.55, 0.99, -0.2); B(g, 0.2, 0.08, 0.05, M.metal, 0.55, 1.06, -0.36);
    const w = C(g, 0.13, 0.13, 0.06, M.stonew || M.metal, -0.5, 1.08, -0.05, 12); w.rotation.z = Math.PI / 2; e.wheel = w;
    B(g, 0.22, 0.1, 0.16, M.dark, -0.42, 0.97, -0.05);
    return true;
  }
  return false;
}

// true dönerse işlendi
export function updateExtra(ents, e, dt, t, game) {
  const ty = e.type, sdt = game && game.isClient ? 0 : dt;
  if (ty === 'gate_high_wood' || ty === 'gate_high_stone') {
    const tg = e.open ? 1 : 0;
    if (Math.abs(e.k - tg) > 0.001) { e.k += (tg - e.k) * Math.min(1, dt * 3); for (const l of e.leaves) l.piv.rotation.y = l.s * e.k * 1.45; }
    return true;
  }
  if (ty === 'mondoor') {
    if (e.open && game && !game.isClient && game.time.total > (e.openUntil || 0)) { e.open = false; if (e.fuse) { e.fuse.on = false; if (e.fuse.led) e.fuse.led.material = ents.mats.redGlow; } if (e.reader && e.reader.led) e.reader.led.material = ents.mats.redGlow; if (game && Math.hypot(e.x - game.pos.x, e.z - game.pos.z) < 40) game.hud.notify('🚪 Sığınağın güvenlik kapısı kapandı · sigorta yandı', 'warn'); }
    const tg = e.open ? 1 : 0;
    if (Math.abs(e.k - tg) > 0.001) { e.k += (tg - e.k) * Math.min(1, dt * 2); e.leaf.position.x = e.k * 1.75; }
    return true;
  }
  if (ty === 'stash') { if (game) e.mesh.visible = Math.hypot(e.x - game.pos.x, e.z - game.pos.z) < (game.crouch ? 6 : 4.5); return true; }
  if (ty === 'torch_holder') {
    e.fire.visible = !!e.on;
    if (e.on) { const s = 0.9 + Math.sin(t * 17 + e.id) * 0.1; e.fire.scale.set(s, 0.85 + Math.sin(t * 13 + e.id * 3) * 0.15, s); }
    return true;
  }
  if (ty === 'quarry' || ty === 'pumpjack') {
    if (e.on) {
      e.burn = (e.burn || 0) + sdt;
      if (e.burn >= 12) {
        e.burn = 0;
        if (e.inv.remove('lowgrade', 1) || (game && game.creative)) {
          if (ty === 'pumpjack') e.inv.add('crude_oil', 6);
          else { e.inv.add('stone', 40); if (Math.random() < 0.18) e.inv.add('hq_ore', 1); if (Math.random() < 0.6) e.inv.add('metal_ore', 10); else e.inv.add('sulfur_ore', 8); }
        } else e.on = false;
        if (game) game.onContainerChanged(e);
      }
      if (ty === 'quarry') e.rotor.rotation.y += dt * 6;
      else { e.ph = (e.ph || 0) + dt * 1.8; e.rotor.rotation.z = Math.sin(e.ph) * 0.28; }
    }
    if (e.led) e.led.material = e.on ? ents.mats.greenGlow : ents.mats.redGlow;
    return true;
  }
  if (ty === 'composter') {
    e.acc = (e.acc || 0) + sdt;
    if (e.acc >= 30) {
      e.acc = 0;
      const i = e.inv.s.findIndex((x) => x && COMPOST[x.id]);
      if (i >= 0) {
        const it = e.inv.s[i], n = COMPOST[it.id];
        it.n -= 1; if (it.n <= 0) e.inv.s[i] = null;
        if (e.inv.add('fertilizer', n) > 0) e.inv.add(it.id, 1);
        if (game) game.onContainerChanged(e);
      }
    }
    return true;
  }
  if (ty === 'uwcrate') {
    if (e.inv.isEmpty() && game && !game.isClient) {
      if (!e.refill) e.refill = game.time.total + 1200;
      else if (game.time.total > e.refill) { e.refill = 0; fillUw(e); }
    }
    return true;
  }
  if (ty === 'balloon') {
    e.fire.visible = !!e.burning;
    if (game && game.boat !== e && e.drv == null && !game.isClient) {
      e.burning = false;
      const gh = Math.max(game.world.heightAt(e.x, e.z), 0);
      if (e.y > gh + 0.01) { e.y = Math.max(gh, e.y - dt * 1.5); e.mesh.position.y = e.y; }
    }
    return true;
  }
  if (ty === 'submarine') {
    if (game && game.boat !== e && e.drv == null && !game.isClient && e.y < -0.05) { e.y = Math.min(-0.05, e.y + dt * 0.6); e.mesh.position.y = e.y; }
    if (e.fire) e.fire.visible = !!game && (game.boat === e || e.drv != null);
    return true;
  }
  if (ty === 'hackcrate') return true;
  return false;
}

export function fillUw(e) {
  e.inv.s.fill(null);
  for (const [id, n] of rollLoot('uw')) e.inv.add(id, n);
}

export function itemQ(it) { return it && it.q ? '★'.repeat(it.q) : ''; }
export { ITEMS };
