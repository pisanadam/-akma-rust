// Yerleştirilebilir eşyalar ve yerdeki çantalar: kamp ateşi, sandık, uyku tulumu, ölüm çantası, düşen eşya
import * as THREE from 'three';
import { Inventory, ITEMS } from './items.js';
import { boxTexture } from './textures.js';
import { arrowMesh } from './animals.js';
import { RECYCLE } from './loot.js';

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
};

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
      box: new THREE.MeshLambertMaterial({ map: boxTexture() }),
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
      const R = ENT[e.type].r;
      const cy = e.y + 0.25;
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
    const S = { cupboard: [0.45, 1.6], watercatch: [0.45, 1.1], planter: [0.8, 0.45], airdrop: [0.6, 1.0], recycler: [0.8, 1.7], box: [0.5, 0.6], box_large: [0.75, 0.85], furnace: [0.5, 1.5], workbench: [0.75, 0.9] };
    for (const e of this.list) {
      const s = S[e.type];
      if (!s) continue;
      if (Math.abs(e.x - x) > 3 || Math.abs(e.z - z) > 3) continue;
      cb([e.x - s[0], e.y, e.z - s[0], e.x + s[0], e.y + s[1], e.z + s[0]]);
    }
  }

  update(dt, t, game) {
    for (const e of this.list.slice()) {
      if (e.type === 'planter') {
        if (e.crop) {
          const S = ITEMS[e.crop].seed;
          e.grow = Math.min(S.t, (e.grow || 0) + dt * (game && game.weather ? 1 + game.weather.k : 1));
        }
        const k = e.crop ? Math.min(1, (e.grow || 0) / ITEMS[e.crop].seed.t) : 0;
        const key = e.crop ? e.crop + Math.floor(k * 10) : '';
        if (key !== e.plantKey) { e.plantKey = key; this.buildPlant(e, k); }
        continue;
      }
      if (e.type === 'watercatch') {
        const rain = game && game.weather ? game.weather.k : 0;
        e.acc = (e.acc || 0) + dt * (1 + rain * 5);
        if (e.acc >= 120) { e.acc = 0; if (e.inv.add('water_bottle', 1) === 0 && game) game.onContainerChanged(e); }
        e.wMesh.position.y = 0.12 + Math.min(1, e.inv.count('water_bottle') / 10 + e.acc / 1200) * 0.75;
        continue;
      }
      if (e.type === 'recycler') {
        if (e.on) {
          e.burn = (e.burn || 0) + dt;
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
      if (e.type === 'furnace') {
        if (e.on) {
          e.burn = (e.burn || 0) + dt;
          if (e.burn >= 3) {
            e.burn = 0;
            if (e.inv.remove('wood', 1)) {
              e.coal = (e.coal || 0) + 1;
              if (e.coal >= 3) { e.coal = 0; e.inv.add('charcoal', 1); }
              let n = 2;
              for (const [from, to] of [['metal_ore', 'metal_frag'], ['sulfur_ore', 'sulfur']]) {
                const c = Math.min(n, e.inv.count(from));
                if (c > 0 && e.inv.add(to, c) === 0) { e.inv.remove(from, c); n -= c; }
              }
            } else e.on = false;
            if (game) game.onContainerChanged(e);
          }
          e.fire.material = Math.sin(t * 9) > 0 ? this.mats.fire : this.mats.fire2;
        }
        e.fire.visible = !!e.on;
        continue;
      }
      if (e.type === 'campfire') {
        if (e.on) {
          e.burn = (e.burn || 0) + dt;
          if (e.burn >= 4) {
            e.burn = 0;
            if (e.inv.remove('wood', 1)) {
              e.coal = (e.coal || 0) + 1;
              if (e.coal >= 3) { e.coal = 0; e.inv.add('charcoal', 1); }
              if (game) game.onContainerChanged(e);
            } else { e.on = false; if (game) game.onContainerChanged(e); }
          }
          e.cookT = (e.cookT || 0) + dt;
          if (e.cookT >= 7) {
            e.cookT = 0;
            const i = e.inv.s.findIndex((x) => x && ITEMS[x.id].cook);
            if (i >= 0) {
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
      } else if ((e.type === 'bag' || e.type === 'drop' || e.type === 'arrow') && e.inv && e.inv.isEmpty()) {
        this.remove(e);
      } else if ((e.type === 'bag' || e.type === 'drop' || e.type === 'arrow' || e.type === 'airdrop') && e.expire && game && game.time.total > e.expire) {
        this.remove(e);
      }
    }
  }

  serialize() {
    return this.list.filter((e) => !e.mon).map((e) => ({
      id: e.id, type: e.type, x: e.x, y: e.y, z: e.z, rot: e.rot, pit: e.pit, on: e.on, falling: e.falling, ground: e.ground, crop: e.crop, grow: e.grow, acc: e.acc, expire: e.expire, items: e.inv ? e.inv.toJSON() : undefined,
    }));
  }

  load(arr) { for (const e of arr || []) this.add(Object.assign({}, e)); }

  label(e) {
    if ((e.type === 'drop' || e.type === 'arrow') && e.inv && e.inv.s[0]) { const it = e.inv.s[0]; return `${ITEMS[it.id].n} x${it.n}`; }
    return ENT[e.type].n;
  }
}
