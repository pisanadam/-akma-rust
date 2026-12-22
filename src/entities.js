// Yerleştirilebilir eşyalar ve yerdeki çantalar: kamp ateşi, sandık, uyku tulumu, ölüm çantası, düşen eşya
import * as THREE from 'three';
import { Inventory, ITEMS, SMELT } from './items.js';
import { boxTexture, hdMaterial } from './textures.js';
import { arrowMesh, buildModel } from './animals.js';
import { RECYCLE } from './loot.js';
import { ENT2, RECT2, S2, buildExtra, updateExtra } from './ents2.js';

export const ENT = {
  campfire: { n: 'Kamp Ateşi', slots: 6, r: 0.75 },
  box: { n: 'Küçük Sandık', slots: 12, r: 0.6 },
  sleepbag: { n: 'Uyku Tulumu', slots: 0, r: 0.9 },
  bag: { n: 'Çanta', slots: 30, r: 0.5 },
  drop: { n: 'Eşya', slots: 1, r: 0.45 },
  arrow: { n: 'Ok', slots: 1, r: 0.4 },
  furnace: { n: 'Fırın', slots: 9, r: 0.8 },
  workbench: { n: 'Çalışma Tezgâhı', slots: 0, r: 1.0 },
  box_large: { n: 'Büyük Sandık', slots: 30, r: 0.8 },
  crate: { n: 'Erzak Sandığı', slots: 8, r: 0.7 },
  recycler: { n: 'Geri Dönüştürücü', slots: 12, r: 1.1 },
  airdrop: { n: 'Yardım Kargosu', slots: 12, r: 0.9 },
  planter: { n: 'Saksı Kutusu', slots: 0, r: 0.9 },
  boat: { n: 'Kayık', slots: 6, r: 1.3 },
  watercatch: { n: 'Yağmur Toplayıcı', slots: 3, r: 0.9 },
  cupboard: { n: 'Alet Dolabı', slots: 12, r: 0.7 },
  workbench2: { n: 'Tezgâh Seviye 2', slots: 0, r: 1.0 },
  workbench3: { n: 'Tezgâh Seviye 3', slots: 0, r: 1.0 },
  beartrap: { n: 'Ayı Kapanı', slots: 0, r: 0.5 },
  landmine: { n: 'Kara Mayını', slots: 0, r: 0.4 },
  barricade: { n: 'Dikenli Barikat', slots: 0, r: 1.1 },
  wall_high_wood: { n: 'Yüksek Ahşap Dış Duvar', slots: 0, r: 2.0, tall: 5.5 },
  wall_high_stone: { n: 'Yüksek Taş Dış Duvar', slots: 0, r: 2.0, tall: 5.5 },
  ladder: { n: 'Merdiven', slots: 0, r: 0.6, tall: 4.5 },
  autoturret: { n: 'Otomatik Taret', slots: 6, r: 0.6 },
  minicopter: { n: 'Mini Helikopter', slots: 3, r: 1.5 },
  vending: { n: 'Satıcı Makinesi', slots: 0, r: 0.8, tall: 2 },
  large_furnace: { n: 'Büyük Fırın', slots: 18, r: 1.3, tall: 3 },
  bbq: { n: 'Mangal', slots: 9, r: 0.7 },
  lantern: { n: 'Fener', slots: 1, r: 0.35 },
  bed: { n: 'Yatak', slots: 0, r: 1.0 },
  table: { n: 'Masa', slots: 0, r: 0.9 },
  chair: { n: 'Sandalye', slots: 0, r: 0.45 },
  rug: { n: 'Halı', slots: 0, r: 1.0 },
  locker: { n: 'Dolap', slots: 18, r: 0.6, tall: 2 },
  fridge: { n: 'Buzdolabı', slots: 12, r: 0.55, tall: 1.8 },
  shotgun_trap: { n: 'Pompalı Tuzak', slots: 3, r: 0.5 },
  sam_site: { n: 'Hava Savunma Sistemi', slots: 6, r: 1.0 },
  lockedcrate: { n: 'Kilitli Askerî Sandık', slots: 12, r: 0.8 },
  solar_panel: { n: 'Güneş Paneli', slots: 0, r: 0.9 },
  wind_turbine: { n: 'Rüzgâr Türbini', slots: 0, r: 0.6, tall: 6 },
  generator: { n: 'Jeneratör', slots: 6, r: 0.7 },
  battery: { n: 'Büyük Akü', slots: 0, r: 0.6 },
  battery_small: { n: 'Küçük Akü', slots: 0, r: 0.4 },
  elamp: { n: 'Elektrik Lambası', slots: 0, r: 0.35, tall: 1.9 },
  heater: { n: 'Elektrikli Isıtıcı', slots: 0, r: 0.5 },
  electric_furnace: { n: 'Elektrikli Fırın', slots: 9, r: 0.6 },
  water_purifier: { n: 'Su Arıtıcı', slots: 6, r: 0.6 },
  searchlight: { n: 'Projektör', slots: 0, r: 0.5, tall: 1.5 },
  elec_switch: { n: 'Elektrik Anahtarı', slots: 0, r: 0.35 },
  refinery: { n: 'Küçük Rafineri', slots: 9, r: 0.8, tall: 2.4 },
  flame_turret: { n: 'Alev Tareti', slots: 3, r: 0.5 },
  research_table: { n: 'Araştırma Masası', slots: 0, r: 0.9 },
  horse: { n: 'At', slots: 4, r: 1.0, tall: 2 },
  car: { n: 'Araba', slots: 6, r: 1.6 },
  workcart: { n: 'Maden Treni', slots: 3, r: 2.0, tall: 3 },
  oilcrate: { n: 'Askerî Sandık', slots: 12, r: 0.8 },
  fish_trap: { n: 'Balık Kapanı', slots: 6, r: 0.6 },
};
Object.assign(ENT, ENT2);
export const WB_TIER = { workbench: 1, workbench2: 2, workbench3: 3 };
// Dikdörtgen çarpışma (yarı genişlik, yarı derinlik, yükseklik) — 90° adımlarla döner
const RECT = { wall_high_wood: [2, 0.25, 5.5], wall_high_stone: [2, 0.3, 5.5], barricade: [1.0, 0.3, 1.1], ...RECT2 };
export function rectOf(e) {
  const r = RECT[e.type]; if (!r || (e.open && RECT2[e.type])) return null;
  const q = Math.round((e.rot || 0) / (Math.PI / 2)) & 1;
  return q ? [r[1], r[0], r[2]] : r;
}

export class Entities {
  constructor(scene) {
    this.scene = scene;
    this.list = [];
    this.nextId = 1;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.mats = {
      stone: new THREE.MeshLambertMaterial({ color: '#77726c', flatShading: true }),
      log: new THREE.MeshLambertMaterial({ color: '#5a3e26', flatShading: true }),
      ash: new THREE.MeshLambertMaterial({ color: '#2a2622' }),
      fire: new THREE.MeshBasicMaterial({ color: '#ffa23a', transparent: true, opacity: 0.9 }),
      fire2: new THREE.MeshBasicMaterial({ color: '#ffe07a', transparent: true, opacity: 0.85 }),
      box: hdMaterial({ map: boxTexture() }, 1.5),
      bag: new THREE.MeshLambertMaterial({ color: '#4e6b3a', flatShading: true }),
      pillow: new THREE.MeshLambertMaterial({ color: '#c9c2a8' }),
      sack: new THREE.MeshLambertMaterial({ color: '#5b4632', flatShading: true }),
      drop: new THREE.MeshLambertMaterial({ color: '#a08050' }),
      metal: new THREE.MeshLambertMaterial({ color: '#6d6a66', flatShading: true }),
      recy: new THREE.MeshLambertMaterial({ color: '#5f7a3a', flatShading: true }),
      drop2: new THREE.MeshLambertMaterial({ color: '#3d5a8a' }),
      cross: new THREE.MeshBasicMaterial({ color: '#e8e8e8' }),
      soil: new THREE.MeshLambertMaterial({ color: '#3a2a1a' }),
      plant: { seed_hemp: new THREE.MeshLambertMaterial({ color: '#5f8f3a', flatShading: true }), seed_corn: new THREE.MeshLambertMaterial({ color: '#8fae3a', flatShading: true }), seed_pumpkin: new THREE.MeshLambertMaterial({ color: '#4f7a2e', flatShading: true }) },
      fruit: { seed_hemp: new THREE.MeshLambertMaterial({ color: '#9fcf5a' }), seed_corn: new THREE.MeshLambertMaterial({ color: '#e8c840' }), seed_pumpkin: new THREE.MeshLambertMaterial({ color: '#e07a20', flatShading: true }) },
      tarp: new THREE.MeshLambertMaterial({ color: '#4a6a8a', side: THREE.DoubleSide }),
      water: new THREE.MeshLambertMaterial({ color: '#3a7ab0', transparent: true, opacity: 0.8 }),
      dark: new THREE.MeshLambertMaterial({ color: '#3a3c40', flatShading: true }),
      blue: new THREE.MeshLambertMaterial({ color: '#3a6aa0', flatShading: true }),
      red: new THREE.MeshLambertMaterial({ color: '#b84a2a', flatShading: true }),
      lamp: new THREE.MeshBasicMaterial({ color: '#ffe08a' }),
      olive: new THREE.MeshLambertMaterial({ color: '#56603e', flatShading: true }),
      pale: new THREE.MeshLambertMaterial({ color: '#c8bca0', flatShading: true }),
      stonew: hdMaterial({ color: '#8a867e', flatShading: true }),
      redGlow: new THREE.MeshBasicMaterial({ color: '#ff3a2a' }),
      greenGlow: new THREE.MeshBasicMaterial({ color: '#3aff5a' }),
      heli: new THREE.MeshLambertMaterial({ color: '#c8a23a', flatShading: true }),
      glass: new THREE.MeshLambertMaterial({ color: '#7ab0d0', transparent: true, opacity: 0.55 }),
      solar: new THREE.MeshLambertMaterial({ color: '#1c2c5a' }),
      blueGlow: new THREE.MeshBasicMaterial({ color: '#4ab0ff' }),
      bpaper: new THREE.MeshLambertMaterial({ color: '#3a6ad0' }),
      cage: new THREE.MeshLambertMaterial({ color: '#6a5a40', wireframe: true }),
      carPaint: new THREE.MeshLambertMaterial({ color: '#2a5a8a', flatShading: true }),
    };
  }

  build(e) {
    const g = new THREE.Group();
    const M = this.mats;
    if (e.type === 'campfire') {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.13, 0), M.stone);
        s.position.set(Math.cos(a) * 0.42, 0.07, Math.sin(a) * 0.42);
        g.add(s);
      }
      const ash = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.35, 0.04, 8), M.ash); ash.position.y = 0.02; g.add(ash);
      for (let i = 0; i < 3; i++) {
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.7, 5), M.log);
        l.rotation.z = Math.PI / 2 - 0.5; l.rotation.y = (i / 3) * Math.PI * 2; l.position.y = 0.18;
        const piv = new THREE.Group(); piv.rotation.y = (i / 3) * Math.PI * 2; l.rotation.y = 0;
        l.position.x = 0.12; piv.add(l); g.add(piv);
      }
      const fire = new THREE.Group();
      const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.6, 6).translate(0, 0.3, 0), M.fire);
      const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.4, 6).translate(0, 0.2, 0), M.fire2);
      fire.position.y = 0.06;
      fire.add(f1, f2);
      fire.visible = !!e.on;
      g.add(fire);
      e.fire = fire;
    } else if (e.type === 'box') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.6, 0.6), M.box);
      b.position.y = 0.3; b.castShadow = true;
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.06, 0.64), M.log);
      lid.position.y = 0.58;
      g.add(b, lid);
    } else if (e.type === 'furnace') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 1.2, 8), M.stone); body.position.y = 0.6; body.castShadow = true;
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.4, 8), M.stone); top.position.y = 1.4;
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.2), M.ash); mouth.position.set(0, 0.35, 0.5);
      const glow = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.05), M.fire); glow.position.set(0, 0.35, 0.6);
      g.add(body, top, mouth, glow);
      e.fire = glow;
    } else if (e.type === 'recycler') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.3, 1.1), M.recy); b.position.y = 0.65; b.castShadow = true;
      const hop = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.4, 0.8), M.metal); hop.position.y = 1.5;
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 0.15), M.fire); lamp.position.set(0.6, 1.4, 0.4);
      const belt = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.9), M.ash); belt.position.set(-0.6, 0.5, 0.6);
      g.add(b, hop, lamp, belt);
      e.fire = lamp;
    } else if (e.type === 'workbench2' || e.type === 'workbench3') {
      const top = e.type === 'workbench2' ? M.metal : M.dark;
      const t = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.9), top); t.position.y = 0.9; t.castShadow = true; g.add(t);
      for (const [x, z] of [[-0.8, -0.38], [0.8, -0.38], [-0.8, 0.38], [0.8, 0.38]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), M.dark); l.position.set(x, 0.45, z); g.add(l); }
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.5), e.type === 'workbench2' ? M.blue : M.red); cab.position.set(0.45, 1.24, -0.15); cab.castShadow = true; g.add(cab);
      const vise = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.25), M.dark); vise.position.set(-0.55, 1.06, 0.1); g.add(vise);
      const sh = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.7), M.metal); sh.position.y = 0.3; g.add(sh);
      if (e.type === 'workbench3') { const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.12), M.lamp); lamp.position.set(0.45, 1.56, -0.15); g.add(lamp); }
    } else if (e.type === 'beartrap') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.05, 12), M.metal); base.position.y = 0.025; g.add(base);
      const jaws = new THREE.Group();
      for (const s of [-1, 1]) {
        const j = new THREE.Group();
        const arc = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 4, 10, Math.PI), M.metal); arc.rotation.y = s > 0 ? 0 : Math.PI; j.add(arc);
        for (let k = 0; k < 6; k++) { const a = (k + 0.5) / 6 * Math.PI; const tt = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.08, 4), M.metal); tt.position.set(Math.cos(a) * 0.34 * s, 0.04, Math.sin(a) * 0.34 * (s > 0 ? 1 : -1)); j.add(tt); }
        j.userData.s = s; jaws.add(j);
      }
      jaws.position.y = 0.06; g.add(jaws); e.jaws = jaws;
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 8), M.dark); plate.position.y = 0.07; g.add(plate);
    } else if (e.type === 'landmine') {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.09, 12), M.olive); b.position.y = 0.04; g.add(b);
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 8), M.red); pin.position.y = 0.1; g.add(pin);
    } else if (e.type === 'barricade') {
      for (const x of [-0.8, 0, 0.8]) {
        for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.6, 6), M.log); p.position.set(x, 0.55, 0); p.rotation.x = s * 0.7; p.castShadow = true; g.add(p);
          const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.25, 6), M.pale); tip.position.set(x, 0.55 + Math.cos(0.7) * 0.85, s * -Math.sin(0.7) * 0.85); tip.rotation.x = s * 0.7; g.add(tip); }
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 0.12), M.log); beam.position.y = 0.5; g.add(beam);
    } else if (e.type === 'wall_high_wood') {
      for (let i = 0; i < 9; i++) {
        const x = -1.78 + i * 0.445;
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 5.5, 7), M.log); p.position.set(x, 2.75, 0); p.castShadow = true; p.receiveShadow = true; g.add(p);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.45, 7), M.log); tip.position.set(x, 5.72, 0); g.add(tip);
      }
      for (const y of [1.3, 4.0]) { const b = new THREE.Mesh(new THREE.BoxGeometry(4, 0.22, 0.12), M.dark); b.position.set(0, y, -0.25); g.add(b); }
    } else if (e.type === 'wall_high_stone') {
      const w = new THREE.Mesh(new THREE.BoxGeometry(4, 5.5, 0.6), M.stonew); w.position.y = 2.75; w.castShadow = true; w.receiveShadow = true; g.add(w);
      for (let i = 0; i < 5; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.66), M.stonew); c.position.set(-1.6 + i * 0.8, 5.7, 0); g.add(c); }
    } else if (e.type === 'ladder') {
      for (const x of [-0.25, 0.25]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.07, 4.6, 0.07), M.log); r.position.set(x, 2.3, 0); r.castShadow = true; g.add(r); }
      for (let y = 0.3; y < 4.5; y += 0.4) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 5), M.log); s.rotation.z = Math.PI / 2; s.position.set(0, y, 0); g.add(s); }
    } else if (e.type === 'autoturret') {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.5, 8), M.dark); b.position.y = 0.25; b.castShadow = true; g.add(b);
      const head = new THREE.Group(); head.position.y = 0.75;
      const hb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.55), M.metal); hb.castShadow = true; head.add(hb);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.6, 6).rotateX(Math.PI / 2), M.dark); bar.position.set(0, 0, -0.5); head.add(bar);
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.02), M.redGlow); eye.position.set(0.12, 0.08, -0.28); head.add(eye);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 6), M.dark); neck.position.y = 0.55; g.add(neck);
      g.add(head); e.head = head; e.eye = eye;
    } else if (e.type === 'minicopter') {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.85, 10, 8), M.heli); body.scale.set(1, 0.85, 1.35); body.position.y = 1.0; body.castShadow = true; g.add(body);
      const glass = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.glass); glass.scale.set(1.05, 0.9, 1.2); glass.position.set(0, 1.25, -0.45); glass.rotation.x = -0.5; g.add(glass);
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 2.4, 6).rotateX(Math.PI / 2), M.heli); tail.position.set(0, 1.15, 2.1); g.add(tail);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.6, 0.35), M.heli); fin.position.set(0, 1.4, 3.2); g.add(fin);
      const tr = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.7, 0.08), M.dark); tr.position.set(0.08, 1.4, 3.25); g.add(tr); e.trotor = tr;
      for (const x of [-0.6, 0.6]) {
        const sk = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 2.2), M.dark); sk.position.set(x, 0.04, -0.1); g.add(sk);
        for (const z of [-0.6, 0.5]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.4, 0.05), M.dark); st.position.set(x * 0.85, 0.24, z); g.add(st); }
      }
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.4, 6), M.dark); mast.position.set(0, 1.85, 0.55); g.add(mast);
      const rotor = new THREE.Group(); rotor.position.set(0, 2.05, 0.55);
      const bm = new THREE.MeshLambertMaterial({ color: '#2a2c30', transparent: true, opacity: 1 });
      for (const a of [0, Math.PI / 2]) { const bl = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.03, 0.16), bm); bl.rotation.y = a; rotor.add(bl); }
      rotor.userData.mat = bm;
      g.add(rotor); e.rotor = rotor;
    } else if (e.type === 'large_furnace') {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 2.2, 8), M.stone); b.position.y = 1.1; b.castShadow = true; g.add(b);
      const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.0, 8), M.stone); ch.position.y = 2.7; g.add(ch);
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.2), M.ash); mouth.position.set(0, 0.55, -1.02); g.add(mouth);
      const fire = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.36, 0.12), M.fire); fire.position.set(0, 0.55, -1.08); fire.visible = !!e.on; g.add(fire); e.fire = fire;
    } else if (e.type === 'bbq') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.3, 0.55), M.dark); b.position.y = 0.75; b.castShadow = true; g.add(b);
      for (const [x, z] of [[-0.42, -0.22], [0.42, -0.22], [-0.42, 0.22], [0.42, 0.22]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.62, 0.05), M.dark); l.position.set(x, 0.31, z); g.add(l); }
      for (let k = 0; k < 6; k++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.02, 0.02), M.metal); r.position.set(0, 0.91, -0.22 + k * 0.088); g.add(r); }
      const fire = new THREE.Group(); const f1 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.4), M.fire); f1.position.y = 0.88; fire.add(f1); fire.visible = !!e.on; g.add(fire); e.fire = fire;
    } else if (e.type === 'solar_panel') {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.7, 0.1), M.dark); leg.position.y = 0.35; g.add(leg);
      const pn = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 1.0), M.solar); pn.position.y = 0.75; pn.rotation.x = -0.45; pn.castShadow = true; g.add(pn);
      const fr = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.04, 1.06), M.metal); fr.position.y = 0.72; fr.rotation.x = -0.45; g.add(fr);
    } else if (e.type === 'wind_turbine') {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.14, 5.4, 6), M.pale); mast.position.y = 2.7; mast.castShadow = true; g.add(mast);
      const hub = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.6), M.pale); hub.position.y = 5.5; g.add(hub);
      const rot = new THREE.Group(); rot.position.set(0, 5.5, -0.35);
      for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 0.03), M.pale); b.position.y = 0.8; const p = new THREE.Group(); p.rotation.z = (i / 3) * Math.PI * 2; p.add(b); rot.add(p); }
      g.add(rot); e.rotor = rot;
    } else if (e.type === 'generator') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.7), M.red); b.position.y = 0.4; b.castShadow = true; g.add(b);
      const f = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.8), M.dark); f.position.y = 0.04; g.add(f);
      const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 6), M.dark); ex.position.set(0.4, 0.9, 0.2); g.add(ex);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.02), e.on ? M.greenGlow : M.redGlow); led.position.set(-0.35, 0.6, 0.36); g.add(led); e.led = led;
    } else if (e.type === 'battery' || e.type === 'battery_small') {
      const s = e.type === 'battery' ? 1 : 0.6;
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.8 * s, 1.0 * s, 0.6 * s), M.blue); b.position.y = 0.5 * s; b.castShadow = true; g.add(b);
      for (const x of [-0.2, 0.2]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * s, 0.05 * s, 0.1, 6), x < 0 ? M.red : M.dark); t.position.set(x * s, 1.04 * s, 0); g.add(t); }
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.5 * s, 0.08 * s, 0.02), M.greenGlow); bar.position.set(0, 0.6 * s, 0.31 * s); g.add(bar); e.led = bar;
    } else if (e.type === 'elamp' || e.type === 'searchlight') {
      const sl = e.type === 'searchlight';
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.08, 8), M.dark); base.position.y = 0.04; g.add(base);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, sl ? 1.1 : 1.7, 6), M.dark); pole.position.y = sl ? 0.55 : 0.85; g.add(pole);
      const sh = new THREE.Mesh(sl ? new THREE.CylinderGeometry(0.22, 0.16, 0.35, 10).rotateX(Math.PI / 2) : new THREE.ConeGeometry(0.25, 0.22, 10, 1, true), M.metal); sh.position.y = sl ? 1.2 : 1.78; if (sl) sh.rotation.x = 0.35; g.add(sh);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(sl ? 0.17 : 0.09, 8, 6), M.lamp); bulb.position.set(0, sl ? 1.15 : 1.7, sl ? -0.17 : 0); bulb.visible = false; g.add(bulb); e.fire = bulb;
    } else if (e.type === 'heater') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.25), M.pale); b.position.y = 0.35; b.castShadow = true; g.add(b);
      const gr = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.4, 0.02), M.redGlow); gr.position.set(0, 0.37, 0.13); gr.visible = false; g.add(gr); e.fire = gr;
      for (const x of [-0.28, 0.28]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.4), M.dark); l.position.set(x, 0.03, 0); g.add(l); }
    } else if (e.type === 'electric_furnace') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 0.8), M.metal); b.position.y = 0.55; b.castShadow = true; g.add(b);
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.03), M.dark); d.position.set(0, 0.5, 0.41); g.add(d);
      const gl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.25, 0.02), M.fire); gl.position.set(0, 0.5, 0.43); gl.visible = false; g.add(gl); e.fire = gl;
    } else if (e.type === 'water_purifier') {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.0, 10), M.blue); t.position.y = 0.5; t.castShadow = true; g.add(t);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 6), M.metal); p.position.set(0.45, 0.3, 0); g.add(p);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.4, 0.2, 10), M.metal); top.position.y = 1.1; g.add(top);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.02), M.redGlow); led.position.set(0, 0.8, 0.4); g.add(led); e.led = led;
    } else if (e.type === 'elec_switch') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 0.15), M.dark); b.position.y = 0.2; g.add(b);
      const lv = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.18, 0.06), e.on ? M.greenGlow : M.redGlow); lv.position.set(0, 0.25, 0.1); lv.rotation.x = e.on ? -0.5 : 0.5; g.add(lv); e.led = lv;
    } else if (e.type === 'refinery') {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 1.6, 10), M.metal); t.position.y = 0.8; t.castShadow = true; g.add(t);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.9, 6), M.dark); c.position.set(0.3, 2.0, 0); g.add(c);
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 6), M.dark); p.rotation.z = 1.2; p.position.set(0.7, 1.2, 0); g.add(p);
      const bx = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), M.red); bx.position.set(1.0, 0.2, 0); g.add(bx);
      const gl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.03), M.fire); gl.position.set(0, 0.25, 0.64); gl.visible = !!e.on; g.add(gl); e.fire = gl;
    } else if (e.type === 'flame_turret') {
      const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.7, 8), M.red); tk.position.y = 0.35; tk.castShadow = true; g.add(tk);
      const head = new THREE.Group(); head.position.y = 0.8;
      const n = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.5, 6).rotateX(Math.PI / 2), M.dark); n.position.z = -0.25; head.add(n);
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.4, 2.5, 8).rotateX(-Math.PI / 2), M.fire); fl.position.z = -1.7; fl.visible = false; head.add(fl);
      g.add(head); e.head = head; e.fire = fl;
    } else if (e.type === 'research_table') {
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.9), M.metal); top.position.y = 0.85; top.castShadow = true; g.add(top);
      for (const [x, z] of [[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.35], [0.7, 0.35]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.85, 0.07), M.dark); l.position.set(x, 0.42, z); g.add(l); }
      const scr = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.05), M.dark); scr.position.set(0.3, 1.1, -0.3); g.add(scr);
      const sc = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.28, 0.02), M.blueGlow); sc.position.set(0.3, 1.1, -0.27); g.add(sc);
      const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.35, 8), M.pale); mic.position.set(-0.4, 1.05, 0); g.add(mic);
      const paper = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.01, 0.4), M.bpaper); paper.position.set(-0.1, 0.9, 0.1); g.add(paper);
    } else if (e.type === 'workcart') {
      const Y = M.heli;
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.5, 4.6), M.dark); base.position.y = 0.55; base.castShadow = true; g.add(base);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.9, 1.8), Y); cab.position.set(0, 1.25, 1.2); cab.castShadow = true; g.add(cab);
      for (const [x, z] of [[-0.95, 0.35], [0.95, 0.35], [-0.95, 2.05], [0.95, 2.05]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.4, 0.1), M.dark); p.position.set(x, 2.35, z); g.add(p); }
      const roof = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 2.2), Y); roof.position.set(0, 3.1, 1.2); g.add(roof);
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 2.2), Y); hood.position.set(0, 1.25, -1.1); g.add(hood);
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.9, 8), M.dark); st.position.set(0.4, 2.1, -1.6); g.add(st);
      e.wheels = [];
      for (const z of [-1.5, 1.5]) for (const x of [-0.62, 0.62]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.12, 10).rotateZ(Math.PI / 2), M.metal); w.position.set(x, 0.35, z); g.add(w); e.wheels.push(w); }
    } else if (e.type === 'car') {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 4.0), M.carPaint); body.position.y = 0.75; body.castShadow = true; g.add(body);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.65, 1.9), M.carPaint); cab.position.set(0, 1.42, 0.3); cab.castShadow = true; g.add(cab);
      for (const [x, z, sx, sz] of [[0, -0.66, 1.5, 0.04], [0, 1.26, 1.5, 0.04], [-0.81, 0.3, 0.04, 1.7], [0.81, 0.3, 0.04, 1.7]]) { const w = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.5, sz), M.glass); w.position.set(x, 1.45, z); g.add(w); }
      for (const x of [-0.6, 0.6]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.15, 0.04), M.lamp); l.position.set(x, 0.85, -2.01); g.add(l); const r = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.04), M.redGlow); r.position.set(x, 0.85, 2.01); g.add(r); }
      e.wheels = [];
      for (const z of [-1.3, 1.3]) for (const x of [-0.85, 0.85]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 12).rotateZ(Math.PI / 2), M.dark); w.position.set(x, 0.38, z); g.add(w); e.wheels.push(w); }
    } else if (e.type === 'horse') {
      const m = buildModel('horse');
      m.g.rotation.y = Math.PI; g.add(m.g);
      const sd = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.14, 0.7), M.log); sd.position.set(0, 1.74, 0.05); g.add(sd);
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.3, 0.5), M.red); bl.position.set(0, 1.6, 0.05); g.add(bl);
      e.legs = m.legs; e.body = m.body;
    } else if (e.type === 'fish_trap') {
      const cg = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.5, 8, 1, true), M.cage); cg.rotation.z = Math.PI / 2; cg.position.y = -0.15; g.add(cg);
      const fl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 0.3), M.log); fl.position.y = 0.06; g.add(fl);
    } else if (e.type === 'oilcrate') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.7, 0.8), M.olive); b.position.y = 0.35; b.castShadow = true; g.add(b);
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.08, 0.84), M.dark); lid.position.y = 0.72; g.add(lid);
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.1, 0.02), M.red); st.position.set(0, 0.45, 0.41); g.add(st);
    } else if (e.type === 'lantern') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.06, 8), M.dark); base.position.y = 0.03; g.add(base);
      const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 8), M.glass); gl.position.y = 0.18; g.add(gl);
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.1, 8), M.dark); top.position.y = 0.35; g.add(top);
      const fire = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), M.lamp); fire.position.y = 0.18; fire.visible = !!e.on; g.add(fire); e.fire = fire;
    } else if (e.type === 'bed') {
      const fr = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.35, 2.1), M.log); fr.position.y = 0.2; fr.castShadow = true; g.add(fr);
      const mt = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 1.95), M.pillow); mt.position.y = 0.43; g.add(mt);
      const bl = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.06, 1.2), M.blue); bl.position.set(0, 0.52, 0.35); g.add(bl);
      const pl = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.12, 0.35), M.pillow); pl.position.set(0, 0.56, -0.7); g.add(pl);
      const hb = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 0.08), M.log); hb.position.set(0, 0.55, -1.03); g.add(hb);
    } else if (e.type === 'table') {
      const t = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 0.9), M.log); t.position.y = 0.8; t.castShadow = true; g.add(t);
      for (const [x, z] of [[-0.65, -0.35], [0.65, -0.35], [-0.65, 0.35], [0.65, 0.35]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.78, 0.08), M.log); l.position.set(x, 0.39, z); g.add(l); }
    } else if (e.type === 'chair') {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.5), M.log); s.position.y = 0.48; s.castShadow = true; g.add(s);
      const bk = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.06), M.log); bk.position.set(0, 0.78, 0.22); g.add(bk);
      for (const [x, z] of [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.47, 0.05), M.log); l.position.set(x, 0.235, z); g.add(l); }
    } else if (e.type === 'rug') {
      const r = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.02, 1.4), M.red); r.position.y = 0.012; r.receiveShadow = true; g.add(r);
      const r2 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.022, 1.0), M.pale); r2.position.y = 0.014; g.add(r2);
      const r3 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.024, 0.55), M.blue); r3.position.y = 0.016; g.add(r3);
    } else if (e.type === 'locker') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.95, 0.55), M.metal); b.position.y = 0.975; b.castShadow = true; g.add(b);
      for (const x of [-0.25, 0.25]) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.85, 0.02), M.blue); d.position.set(x, 0.975, -0.28); g.add(d); for (let k = 0; k < 4; k++) { const v = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.01), M.dark); v.position.set(x, 1.7 - k * 0.05, -0.295); g.add(v); } }
    } else if (e.type === 'fridge') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.8, 0.7), M.pale); b.position.y = 0.9; b.castShadow = true; g.add(b);
      const ln = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.02, 0.02), M.dark); ln.position.set(0, 1.2, -0.36); g.add(ln);
      for (const y of [0.7, 1.45]) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.05), M.dark); h.position.set(0.3, y, -0.38); g.add(h); }
    } else if (e.type === 'shotgun_trap') {
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.6, 6), M.log); st.position.y = 0.3; g.add(st);
      const head = new THREE.Group(); head.position.y = 0.66;
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.2, 0.4), M.log); head.add(box);
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 6).rotateX(Math.PI / 2), M.dark); bar.position.set(0, 0.03, -0.4); head.add(bar);
      g.add(head); e.head = head;
    } else if (e.type === 'sam_site') {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.5, 8), M.dark); base.position.y = 0.25; base.castShadow = true; g.add(base);
      const head = new THREE.Group(); head.position.y = 0.95;
      const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.5), M.olive); head.add(yoke);
      for (const [x, y] of [[-0.25, 0.25], [0.25, 0.25], [-0.25, -0.05], [0.25, -0.05]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.2, 8).rotateX(Math.PI / 2), M.olive); t.position.set(x, y + 0.2, -0.3); head.add(t); }
      head.rotation.x = 0; g.add(head); e.head = head;
    } else if (e.type === 'vending') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.0, 0.8), M.blue); b.position.y = 1.0; b.castShadow = true; g.add(b);
      const sc = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.0, 0.05), M.glass); sc.position.set(-0.05, 1.25, -0.42); g.add(sc);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const it = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.1), [M.red, M.olive, M.lamp][(i + j) % 3]); it.position.set(-0.3 + i * 0.25, 0.95 + j * 0.3, -0.36); g.add(it); }
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.05), M.dark); pad.position.set(0.42, 1.2, -0.42); g.add(pad);
      const sign = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.25, 0.82), M.lamp); sign.position.y = 2.12; g.add(sign);
    } else if (e.type === 'lockedcrate') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.75, 0.8), M.olive); b.position.y = 0.375; b.castShadow = true; g.add(b);
      for (const x of [-0.5, 0.5]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.78, 0.84), M.dark); s.position.set(x, 0.39, 0); g.add(s); }
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.04), M.dark); pad.position.set(0, 0.45, -0.42); g.add(pad);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.02), M.redGlow); led.position.set(0, 0.5, -0.45); g.add(led); e.led = led;
    } else if (e.type === 'workbench') {
      const t = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.1, 0.8), M.log); t.position.y = 0.85; t.castShadow = true;
      g.add(t);
      for (const [x, z] of [[-0.7, -0.32], [0.7, -0.32], [-0.7, 0.32], [0.7, 0.32]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.1), M.log); l.position.set(x, 0.42, z); g.add(l); }
      const v = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.18, 0.2), M.metal); v.position.set(0.5, 0.99, 0); g.add(v);
      const sh = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.6), M.log); sh.position.y = 0.3; g.add(sh);
      const saw = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.15), M.metal); saw.position.set(-0.3, 0.91, 0.1); g.add(saw);
    } else if (e.type === 'airdrop') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.0, 1.2), M.drop2); b.position.y = 0.5; b.castShadow = true;
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.12, 1.24), M.metal); s1.position.y = 0.2;
      const s2 = s1.clone(); s2.position.y = 0.8;
      const cr = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 1.25), M.cross); cr.position.y = 0.5;
      const cr2 = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.5, 1.25), M.cross); cr2.position.y = 0.5;
      g.add(b, s1, s2, cr, cr2);
    } else if (e.type === 'boat') {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.35, 3.6), M.log); hull.position.y = 0.05; hull.castShadow = true;
      const bow = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.0, 4), M.log); bow.rotation.x = -Math.PI / 2; bow.rotation.y = Math.PI / 4; bow.scale.set(1, 1, 0.5); bow.position.set(0, 0.05, -2.3);
      const in1 = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 3.4), M.ash); in1.position.y = 0.21;
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.35), M.box); seat.position.set(0, 0.3, 0.6);
      const oarL = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.05, 0.1), M.log); oarL.position.set(-0.9, 0.35, 0.3); oarL.rotation.z = 0.3;
      const oarR = oarL.clone(); oarR.position.x = 0.9; oarR.rotation.z = -0.3;
      g.add(hull, bow, in1, seat, oarL, oarR);
      e.oars = [oarL, oarR];
    } else if (e.type === 'planter') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.4, 1.0), M.log); b.position.y = 0.2; b.castShadow = true;
      const s = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.05, 0.85), M.soil); s.position.y = 0.4;
      g.add(b, s);
      e.plantG = new THREE.Group(); e.plantG.position.y = 0.42; g.add(e.plantG);
      e.plantKey = '';
    } else if (e.type === 'watercatch') {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.9, 10), M.metal); barrel.position.y = 0.45; barrel.castShadow = true;
      const fun = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.5, 4, 1, true), M.tarp); fun.position.y = 1.15; fun.rotation.x = Math.PI; fun.rotation.y = Math.PI / 4;
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.02, 10), M.water); w.position.y = 0.6;
      g.add(barrel, fun, w); e.wMesh = w;
      for (const [x, z] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.4, 0.06), M.log); l.position.set(x, 0.7, z); g.add(l); }
    } else if (e.type === 'cupboard') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 0.5), M.box); b.position.y = 0.8; b.castShadow = true;
      const d1 = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.4, 0.02), M.ash); d1.position.set(0, 0.8, 0.26);
      const h1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.15, 0.05), M.metal); h1.position.set(-0.08, 0.9, 0.27);
      const h2 = h1.clone(); h2.position.x = 0.08;
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.04), M.fire2); lamp.position.set(0.35, 1.5, 0.26);
      g.add(b, d1, h1, h2, lamp); e.fire = lamp;
    } else if (e.type === 'box_large') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.8, 0.8), M.box); b.position.y = 0.4; b.castShadow = true;
      const lid = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.08, 0.84), M.metal); lid.position.y = 0.8;
      g.add(b, lid);
    } else if (e.type === 'sleepbag') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.12, 1.9), M.bag); b.position.y = 0.06;
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.35), M.pillow); p.position.set(0, 0.14, -0.7);
      g.add(b, p);
    } else if (e.type === 'bag') {
      const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35, 0), M.sack); b.scale.set(1, 0.7, 1); b.position.y = 0.22;
      g.add(b);
    } else if (e.type === 'arrow') {
      const a = arrowMesh();
      a.position.z = -0.22;
      const piv = new THREE.Group(); piv.rotation.x = e.pit || 0; piv.add(a);
      g.add(piv);
      g.position.set(e.x, e.y, e.z);
      g.rotation.set(0, e.rot || 0, 0);
      e.mesh = g; this.group.add(g);
      return;
    } else if (buildExtra(this, e, g)) {
      // v0.16 varlıkları (ents2.js)
    } else if (e.type === 'drop') {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.22, 0.35), M.drop); b.position.y = 0.11;
      g.add(b);
    }
    g.position.set(e.x, e.y, e.z);
    g.rotation.y = e.rot || 0;
    e.mesh = g;
    this.group.add(g);
  }

  buildPlant(e, k) {
    const G = e.plantG;
    while (G.children.length) G.remove(G.children[0]);
    if (!e.crop) return;
    const pm = this.mats.plant[e.crop], fm = this.mats.fruit[e.crop];
    const s = 0.15 + k * 0.85;
    for (const [x, z] of [[-0.45, -0.2], [0, 0.2], [0.45, -0.15], [-0.25, 0.25], [0.3, 0.25]]) {
      const h = (e.crop === 'seed_pumpkin' ? 0.4 : e.crop === 'seed_corn' ? 1.4 : 1.1) * s;
      const st = new THREE.Mesh(new THREE.ConeGeometry(0.12 * s + 0.03, h, 5), pm); st.position.set(x, h / 2, z);
      G.add(st);
      if (k >= 1) {
        const f = e.crop === 'seed_pumpkin' ? new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), fm) : new THREE.Mesh(new THREE.BoxGeometry(0.08, e.crop === 'seed_corn' ? 0.25 : 0.12, 0.08), fm);
        f.position.set(x + 0.08, e.crop === 'seed_pumpkin' ? 0.12 : h * 0.6, z); G.add(f);
      }
    }
  }

  add(e) {
    e.id = e.id || this.nextId++;
    this.nextId = Math.max(this.nextId, e.id + 1);
    const slots = ENT[e.type].slots;
    if (slots) {
      const inv = new Inventory(slots);
      if (e.items) inv.load(e.items);
      e.inv = inv;
      delete e.items;
    }
    if (!this.mats.plant.seed_berry) { this.mats.plant.seed_berry = new THREE.MeshLambertMaterial({ color: '#3f6a2a', flatShading: true }); this.mats.fruit.seed_berry = new THREE.MeshLambertMaterial({ color: '#3a2a6a' }); }
    this.build(e);
    this.list.push(e);
    return e;
  }

  remove(e) {
    this.group.remove(e.mesh);
    this.list = this.list.filter((x) => x !== e);
  }

  rayCast(o, d, maxD) {
    let best = null;
    for (const e of this.list) {
      if (e.mesh && !e.mesh.visible) continue;
      const R = ENT[e.type].r, tall = ENT[e.type].tall;
      const cy = tall ? Math.max(e.y + 0.3, Math.min(e.y + tall - 0.3, o.y)) : e.y + 0.25;
      const lx = e.x - o.x, ly = cy - o.y, lz = e.z - o.z;
      const tca = lx * d.x + ly * d.y + lz * d.z;
      const d2 = lx * lx + ly * ly + lz * lz - tca * tca;
      if (d2 > R * R || tca < 0) continue;
      const t = Math.max(0, tca - Math.sqrt(R * R - d2));
      if (t <= maxD && (!best || t < best.t)) best = { ent: e, t };
    }
    return best;
  }

  // Basit çarpışma kutuları (sandık)
  boxesNear(x, z, cb) {
    const S = { workcart: [1.1, 3.0], car: [1.0, 1.6], generator: [0.55, 0.8], battery: [0.4, 1.0], electric_furnace: [0.45, 1.1], water_purifier: [0.4, 1.2], refinery: [0.6, 1.6], research_table: [0.8, 0.9], heater: [0.35, 0.6], cupboard: [0.45, 1.6], watercatch: [0.45, 1.1], planter: [0.8, 0.45], airdrop: [0.6, 1.0], recycler: [0.8, 1.7], box: [0.5, 0.6], box_large: [0.75, 0.85], furnace: [0.5, 1.5], workbench: [0.75, 0.9], workbench2: [0.85, 1.0], workbench3: [0.85, 1.0], autoturret: [0.38, 1.0], lockedcrate: [0.7, 0.75], vending: [0.55, 2.0], large_furnace: [1.0, 3.0], bbq: [0.45, 0.9], bed: [0.6, 0.55], table: [0.6, 0.85], locker: [0.45, 1.95], fridge: [0.4, 1.8], sam_site: [0.9, 1.3], ...S2 };
    for (const e of this.list) {
      const rc = rectOf(e);
      if (rc) {
        if (Math.abs(e.x - x) > 5 || Math.abs(e.z - z) > 5) continue;
        cb([e.x - rc[0], e.y, e.z - rc[1], e.x + rc[0], e.y + rc[2], e.z + rc[1]]);
        continue;
      }
      const s = S[e.type];
      if (!s) continue;
      if (Math.abs(e.x - x) > 3 || Math.abs(e.z - z) > 3) continue;
      cb([e.x - s[0], e.y, e.z - s[0], e.x + s[0], e.y + s[1], e.z + s[0]]);
    }
  }

  update(dt, t, game) {
    const cl = !!(game && game.isClient), sdt = cl ? 0 : dt; // istemcide üretim sunucudan gelir
    for (const e of this.list.slice()) {
      if (updateExtra(this, e, dt, t, game)) continue;
      if (e.type === 'planter') {
        if (e.crop) {
          const S = ITEMS[e.crop].seed;
          e.grow = Math.min(S.t, (e.grow || 0) + dt * (game && game.weather ? 1 + game.weather.k : 1) * (e.fert > 0 ? 2 : 1) * (1 + (e.q || 0) * 0.1));
          if (e.fert > 0) { e.fert -= dt; if (e.grow < S.t) e.fu = 1; }
        }
        const k = e.crop ? Math.min(1, (e.grow || 0) / ITEMS[e.crop].seed.t) : 0;
        const key = e.crop ? e.crop + Math.floor(k * 10) : '';
        if (key !== e.plantKey) { e.plantKey = key; this.buildPlant(e, k); }
        continue;
      }
      if (e.type === 'watercatch') {
        const rain = game && game.weather ? game.weather.k : 0;
        e.acc = (e.acc || 0) + sdt * (1 + rain * 5);
        if (e.acc >= 120) { e.acc = 0; if (e.inv.add('water_bottle', 1) === 0 && game) game.onContainerChanged(e); }
        e.wMesh.position.y = 0.12 + Math.min(1, e.inv.count('water_bottle') / 10 + e.acc / 1200) * 0.75;
        continue;
      }
      if (e.type === 'recycler') {
        if (e.on) {
          e.burn = (e.burn || 0) + sdt;
          if (e.burn >= 2) {
            e.burn = 0;
            const i = e.inv.s.findIndex((x) => x && RECYCLE[x.id]);
            if (i < 0) e.on = false;
            else {
              const it = e.inv.s[i];
              it.n -= 1; if (it.n <= 0) e.inv.s[i] = null;
              for (const k in RECYCLE[it.id]) e.inv.add(k, RECYCLE[it.id][k]);
            }
            if (game) game.onContainerChanged(e);
          }
        }
        e.fire.visible = !!e.on;
        continue;
      }
      if (e.type === 'furnace' || e.type === 'large_furnace') {
        if (e.on) {
          e.burn = (e.burn || 0) + sdt;
          if (e.burn >= 3) {
            e.burn = 0;
            if (e.inv.remove('wood', 1)) {
              e.coal = (e.coal || 0) + 1;
              if (e.coal >= 3) { e.coal = 0; e.inv.add('charcoal', 1); }
              let n = e.type === 'large_furnace' ? 8 : 2;
              for (const [from, to] of SMELT) {
                const c = Math.min(n, e.inv.count(from));
                if (c > 0 && e.inv.add(to, c) === 0) { e.inv.remove(from, c); n -= c; }
              }
            } else e.on = false;
            if (game) game.onContainerChanged(e);
          }
          if (e.fire.material) e.fire.material = Math.sin(t * 9) > 0 ? this.mats.fire : this.mats.fire2;
        }
        e.fire.visible = !!e.on;
        continue;
      }
      if (e.type === 'horse') {
        e.acc = (e.acc || 0) + sdt;
        if (e.acc >= 60) {
          e.acc = 0;
          const food = ['corn', 'berry', 'pumpkin', 'mushroom', 'seed_hemp'].find((k) => e.inv.count(k) > 0);
          if (food && (e.hp ?? 150) < 150) { e.inv.remove(food, 1); e.hp = Math.min(150, (e.hp ?? 150) + 30); }
          e.dungT = (e.dungT || 0) + 1;
          if (e.dungT >= 5) { e.dungT = 0; e.inv.add('horse_dung', 1); }
          if (game) game.onContainerChanged(e);
        }
        continue;
      }
      if (e.type === 'wind_turbine') { e.rotor.rotation.z += dt * (game && game.power ? 1 + game.power.windK(e) * 5 : 1); continue; }
      if (e.type === 'elamp' || e.type === 'searchlight' || e.type === 'heater') { e.fire.visible = !!e.powered; continue; }
      if (e.type === 'generator') { if (e.led) e.led.material = e.on ? this.mats.greenGlow : this.mats.redGlow; continue; }
      if (e.type === 'elec_switch') { e.led.material = e.on ? this.mats.greenGlow : this.mats.redGlow; e.led.rotation.x = e.on ? -0.5 : 0.5; continue; }
      if (e.type === 'battery' || e.type === 'battery_small') { const k = Math.max(0.02, (e.charge || 0) / (e.type === 'battery' ? 6000 : 1500)); e.led.scale.x = k; continue; }
      if (e.type === 'electric_furnace') {
        e.fire.visible = !!(e.powered && e.on);
        if (e.powered && e.on) {
          e.burn = (e.burn || 0) + sdt;
          if (e.burn >= 3) {
            e.burn = 0; let n = 3;
            for (const [from, to] of SMELT) { const c = Math.min(n, e.inv.count(from)); if (c > 0 && e.inv.add(to, c) === 0) { e.inv.remove(from, c); n -= c; } }
            if (game) game.onContainerChanged(e);
          }
        }
        continue;
      }
      if (e.type === 'water_purifier') {
        if (e.led) e.led.material = e.powered && e.on ? this.mats.greenGlow : this.mats.redGlow;
        if (e.powered && e.on) { e.acc = (e.acc || 0) + sdt; if (e.acc >= 45) { e.acc = 0; if (e.inv.add('water_bottle', 1) === 0 && game) game.onContainerChanged(e); } }
        continue;
      }
      if (e.type === 'refinery') {
        if (e.on) {
          e.burn = (e.burn || 0) + sdt;
          if (e.burn >= 4) {
            e.burn = 0;
            if (e.inv.remove('wood', 1)) {
              const c = Math.min(2, e.inv.count('crude_oil'));
              if (c > 0 && e.inv.add('lowgrade', c * 3) === 0) e.inv.remove('crude_oil', c);
            } else e.on = false;
            if (game) game.onContainerChanged(e);
          }
        }
        e.fire.visible = !!e.on;
        continue;
      }
      if (e.type === 'lantern') {
        if (e.on) { e.burn = (e.burn || 0) + sdt; if (e.burn >= 90) { e.burn = 0; if (!e.inv.remove('lowgrade', 1)) e.on = false; if (game) game.onContainerChanged(e); } }
        e.fire.visible = !!e.on;
        continue;
      }
      if (e.type === 'campfire' || e.type === 'bbq') {
        if (e.on) {
          e.burn = (e.burn || 0) + sdt;
          if (e.burn >= 4) {
            e.burn = 0;
            if (e.inv.remove('wood', 1)) {
              e.coal = (e.coal || 0) + 1;
              if (e.coal >= 3) { e.coal = 0; e.inv.add('charcoal', 1); }
              if (game) game.onContainerChanged(e);
            } else { e.on = false; if (game) game.onContainerChanged(e); }
          }
          e.cookT = (e.cookT || 0) + sdt;
          if (e.cookT >= 7) {
            e.cookT = 0;
            for (let rep = e.type === 'bbq' ? 3 : 1; rep > 0; rep--) {
              const i = e.inv.s.findIndex((x) => x && ITEMS[x.id].cook);
              if (i < 0) break;
              const it = e.inv.s[i], to = ITEMS[it.id].cook;
              it.n -= 1; if (it.n <= 0) e.inv.s[i] = null;
              if (e.inv.add(to, 1) > 0) { e.inv.add(it.id, 1); }
              if (game) game.onContainerChanged(e);
            }
          }
          const s = 0.9 + Math.sin(t * 17 + e.id) * 0.08 + Math.sin(t * 29) * 0.05;
          e.fire.scale.set(s, 0.85 + Math.sin(t * 13 + e.id * 3) * 0.15, s);
        }
        e.fire.visible = !!e.on;
      } else if (cl) {
        // istemci: boş çantayı sunucu kaldırır
      } else if ((e.type === 'bag' || e.type === 'drop' || e.type === 'arrow') && e.inv && e.inv.isEmpty()) {
        this.remove(e);
      } else if ((e.type === 'bag' || e.type === 'drop' || e.type === 'arrow' || e.type === 'airdrop') && e.expire && game && !cl && game.time.total > e.expire) {
        this.remove(e);
      }
    }
  }

  serialize() {
    return this.list.filter((e) => !e.mon).map((e) => ({
      id: e.id, type: e.type, x: e.x, y: e.y, z: e.z, rot: e.rot, pit: e.pit, on: e.on, falling: e.falling, ground: e.ground, crop: e.crop, grow: e.grow, acc: e.acc, charge: e.charge, hpH: e.hpH, fert: e.fert, expire: e.expire, hp: e.hp, text: e.text, own: e.own, auth: e.auth, corpse: e.corpse, refill: e.type === 'lockedcrate' ? e.refill : undefined, q: e.q, fu: e.fu, open: e.open, items: e.inv ? e.inv.toJSON() : undefined,
    }));
  }

  load(arr) { for (const e of arr || []) this.add(Object.assign({}, e)); }

  label(e) {
    if ((e.type === 'drop' || e.type === 'arrow') && e.inv && e.inv.s[0]) { const it = e.inv.s[0]; return `${ITEMS[it.id].n} x${it.n}`; }
    return ENT[e.type].n;
  }
}
