// Birinci şahıs el ve tutulan alet modeli
import * as THREE from 'three';
import { planTexture } from './textures.js';
import { skinModel, SKINS } from './skins.js';

export class ViewModel {
  constructor() {
    this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(60, 1, 0.01, 10);
    this.amb = new THREE.AmbientLight('#ffffff', 0.6);
    this.dir = new THREE.DirectionalLight('#ffffff', 1.0);
    this.dir.position.set(0.5, 1, 0.6);
    this.scene.add(this.amb, this.dir);
    this.root = new THREE.Group();
    this.root.position.set(0.34, -0.36, -0.62);
    this.scene.add(this.root);
    this.hand = new THREE.Group();
    this.root.add(this.hand);
    const skin = new THREE.MeshLambertMaterial({ color: '#c79a78', flatShading: true });
    const sleeve = new THREE.MeshLambertMaterial({ color: '#4b4036', flatShading: true });
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.5), sleeve);
    arm.position.set(0.04, -0.06, 0.28);
    const fist = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.12), skin);
    fist.position.set(0, 0, 0);
    this.hand.add(arm, fist);
    this.holder = new THREE.Group();
    this.hand.add(this.holder);
    this.cache = {};
    this.cur = null;
    this.swingT = -1;
    this.swingDur = 0.6;
    this.bob = 0;
    this.flame = null;
    this.mats = {
      handle: new THREE.MeshLambertMaterial({ color: '#6b4a2c', flatShading: true }),
      stone: new THREE.MeshLambertMaterial({ color: '#8b8680', flatShading: true }),
      metal: new THREE.MeshLambertMaterial({ color: '#5d5a57', flatShading: true }),
      cloth: new THREE.MeshLambertMaterial({ color: '#3a2d22', flatShading: true }),
      fire: new THREE.MeshBasicMaterial({ color: '#ffa23a' }),
      fire2: new THREE.MeshBasicMaterial({ color: '#ffe48a' }),
      plan: new THREE.MeshBasicMaterial({ map: planTexture(), side: THREE.DoubleSide }),
      rope: new THREE.MeshLambertMaterial({ color: '#b59b6a' }),
    };
  }

  model(id) {
    if (this.cache[id] !== undefined) return this.cache[id];
    const ALIAS = { double_barrel: ['shotgun', 0.85, '#3a3a3a'], semi_rifle: ['ak', 1, '#2c2e30'], thompson: ['smg', 1.05, '#6b4a2b'], python: ['revolver', 1.15, '#8a8c90'], lmg: ['ak', 1.2, '#1f2022'], syringe: ['bandage', 0.7, '#9ad0e0'], blueprint: ['bandage', 1, '#3a6ad0'], molotov: ['grenade', 1, '#6a8a3a'], rocket_hv: ['rocket', 1, '#8a8c90'], rocket_inc: ['rocket', 1, '#a8432c'], repair_bench: ['box', 1, '#6a7076'], door_metal: ['door', 1, '#8a8c90'], door_armored: ['door', 1, '#3a4046'] };
    if (ALIAS[id]) {
      const [base, sc, col] = ALIAS[id];
      const b = this.model(base);
      if (!b) { this.cache[id] = null; return null; }
      const c = b.clone(true);
      c.scale.multiplyScalar(sc);
      const tint = new THREE.MeshLambertMaterial({ color: col, flatShading: true });
      let k = 0; c.traverse((o) => { if (o.isMesh && (k++ % 2 === 0)) o.material = tint; });
      this.cache[id] = c; return c;
    }
    const M = this.mats;
    const g = new THREE.Group();
    const handle = (len) => { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, len, 6), M.handle); h.position.y = len / 2 - 0.08; return h; };
    switch (id) {
      case 'rock': {
        const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.085, 0), M.stone); r.position.set(0, 0.05, -0.02); g.add(r); break;
      }
      case 'torch': {
        g.add(handle(0.48));
        const c = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.1, 6), M.cloth); c.position.y = 0.38; g.add(c);
        const f = new THREE.Group();
        const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 6).translate(0, 0.08, 0), M.fire);
        const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.1, 6).translate(0, 0.05, 0), M.fire2);
        f.position.y = 0.42; f.add(f1, f2); g.add(f); g.userData.flame = f;
        break;
      }
      case 'hatchet': {
        g.add(handle(0.5));
        const h = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.16), M.stone); h.position.set(0, 0.36, -0.07); g.add(h);
        const r = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.06, 6), M.rope); r.position.y = 0.36; g.add(r);
        break;
      }
      case 'pickaxe': {
        g.add(handle(0.52));
        const h = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.34), M.stone); h.position.set(0, 0.38, 0); g.add(h);
        const p1 = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 4).rotateX(-Math.PI / 2), M.stone); p1.position.set(0, 0.38, -0.2); g.add(p1);
        break;
      }
      case 'hammer': {
        g.add(handle(0.36));
        const h = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.14), M.metal); h.position.set(0, 0.25, -0.02); g.add(h);
        break;
      }
      case 'plan': {
        const p = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.19), M.plan); p.rotation.x = -1.0; p.position.set(-0.08, 0.06, -0.05); g.add(p);
        break;
      }
      case 'fishing_rod': {
        const r = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.016, 0.75, 5), M.handle); r.position.set(0.04, 0.3, 0); r.rotation.z = -0.35; r.rotation.x = -0.2; g.add(r);
        const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 8), M.metal || M.handle); reel.rotation.z = Math.PI / 2; reel.position.set(0.03, 0.05, 0); g.add(reel);
        break;
      }
      case 'spear': {
        const h = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 1.5, 6), M.handle); h.position.y = 0.45; g.add(h);
        const t = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.18, 5), M.handle); t.position.y = 1.29; g.add(t);
        const r = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.08, 6), M.rope); r.position.y = 1.12; g.add(r);
        g.rotation.x = -1.35; g.position.set(-0.02, 0.05, 0.25);
        this.cache[id] = g; return g;
      }
      case 'bow': {
        const R = 0.28, A = 0.85;
        const arc = new THREE.Mesh(new THREE.TorusGeometry(R, 0.014, 5, 14, A * 2).rotateZ(-A).rotateY(Math.PI / 2), M.handle);
        arc.position.z = R * Math.cos(A);
        const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.1, 6), M.rope); grip.position.z = arc.position.z - R;
        const L = R * Math.sin(A);
        const sm = new THREE.MeshBasicMaterial({ color: '#e8e0c8' });
        const s1 = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 1, 3), sm);
        const s2 = s1.clone();
        const arrow = new THREE.Group();
        const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.62, 5).rotateX(Math.PI / 2), M.handle);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.05, 4).rotateX(-Math.PI / 2), M.stone); tip.position.z = -0.33;
        arrow.add(sh, tip);
        g.add(arc, grip, s1, s2, arrow);
        g.userData.bow = { s1, s2, arrow, L, gripZ: grip.position.z };
        g.rotation.set(0, 0, 0.25); g.position.set(-0.1, 0.12, 0);
        this.cache[id] = g; return g;
      }
      case 'hatchet_metal': case 'pickaxe_metal': {
        const base = this.model(id === 'hatchet_metal' ? 'hatchet' : 'pickaxe').clone();
        base.traverse((o) => { if (o.material === M.stone) o.material = M.metal; });
        this.cache[id] = base; return base;
      }
      case 'machete': {
        g.add(handle(0.16));
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.5, 0.07), M.metal); b.position.set(0, 0.33, -0.02); g.add(b);
        const gd = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.1), M.handle); gd.position.y = 0.08; g.add(gd);
        break;
      }
      case 'pistol': case 'shotgun': case 'rifle': {
        const L = id === 'pistol' ? 0.22 : 0.75;
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, L), M.metal); bar.position.set(0, 0.1, -L / 2 + 0.05);
        const grip = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.12, 0.05), M.handle); grip.position.set(0, 0.02, 0.06); grip.rotation.x = 0.25;
        g.add(bar, grip);
        if (id !== 'pistol') {
          const stock = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.08, 0.3), M.handle); stock.position.set(0, 0.07, 0.2); g.add(stock);
          const fore = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.25), M.handle); fore.position.set(0, 0.065, -0.3); g.add(fore);
        }
        if (id === 'shotgun') { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 6).rotateX(Math.PI / 2), M.metal); t.position.set(0, 0.07, -0.3); g.add(t); }
        if (id === 'rifle') { const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 6).rotateX(Math.PI / 2), M.metal); sc.position.set(0, 0.15, -0.1); g.add(sc); }
        g.rotation.set(0, 0, 0); g.position.set(-0.12, 0.02, 0);
        this.cache[id] = g; return g;
      }
      case 'revolver': case 'smg': case 'ak': case 'sniper': case 'crossbow': case 'rocket_launcher': {
        const dk = M.metal, wd = M.handle;
        const B = (w, h, l, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), m); b.position.set(x, y, z); g.add(b); return b; };
        if (id === 'revolver') {
          B(0.035, 0.04, 0.22, dk, 0, 0.11, -0.08); const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.07, 8).rotateX(Math.PI / 2), dk); cyl.position.set(0, 0.095, 0.02); g.add(cyl);
          const gr = B(0.035, 0.12, 0.05, wd, 0, 0.02, 0.07); gr.rotation.x = 0.3;
        } else if (id === 'smg') {
          B(0.045, 0.07, 0.45, dk, 0, 0.1, -0.15); B(0.03, 0.15, 0.05, dk, 0, -0.01, -0.12); const gr = B(0.035, 0.11, 0.05, dk, 0, 0.02, 0.05); gr.rotation.x = 0.25; B(0.035, 0.05, 0.18, dk, 0, 0.09, 0.15);
        } else if (id === 'ak') {
          B(0.045, 0.06, 0.6, dk, 0, 0.1, -0.2); B(0.05, 0.05, 0.22, wd, 0, 0.08, -0.32); B(0.045, 0.09, 0.28, wd, 0, 0.07, 0.2);
          const mg = B(0.035, 0.16, 0.06, dk, 0, -0.02, -0.08); mg.rotation.x = -0.35; const gr = B(0.035, 0.1, 0.05, wd, 0, 0.02, 0.04); gr.rotation.x = 0.3;
        } else if (id === 'sniper') {
          B(0.04, 0.05, 0.85, dk, 0, 0.1, -0.3); B(0.05, 0.08, 0.35, M.handle, 0, 0.08, 0.15); const gr = B(0.035, 0.1, 0.05, wd, 0, 0.02, 0.04); gr.rotation.x = 0.3;
          const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.3, 8).rotateX(Math.PI / 2), dk); sc.position.set(0, 0.16, -0.08); g.add(sc);
        } else if (id === 'crossbow') {
          B(0.05, 0.05, 0.5, wd, 0, 0.1, -0.12); const bw = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.012, 4, 12, Math.PI), dk); bw.rotation.x = Math.PI / 2; bw.position.set(0, 0.11, -0.3); g.add(bw);
          const gr = B(0.035, 0.1, 0.05, wd, 0, 0.03, 0.06); gr.rotation.x = 0.3;
        } else {
          const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 10).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#4a5a3a', flatShading: true })); tube.position.set(0, 0.14, -0.15); g.add(tube);
          B(0.035, 0.12, 0.05, dk, 0, 0.03, -0.05); B(0.035, 0.1, 0.05, dk, 0, 0.03, 0.12);
        }
        g.rotation.set(0, 0, 0); g.position.set(-0.12, 0.02, 0);
        this.cache[id] = g; return g;
      }
      case 'smoke_grenade': case 'flashbang': {
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.13, 10), new THREE.MeshLambertMaterial({ color: id === 'flashbang' ? '#c8ccd0' : '#5a6a4a' })); m.position.y = 0.07; g.add(m);
        const r = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.022, 10), new THREE.MeshLambertMaterial({ color: id === 'flashbang' ? '#2a2c30' : '#e8e0c8' })); r.position.y = 0.09; g.add(r);
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.05, 0.018), M.metal); p.position.set(0, 0.16, 0); g.add(p); break;
      }
      case 'binoculars': {
        for (const s of [-1, 1]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.17, 10).rotateX(Math.PI / 2), M.metal); t.position.set(s * 0.04 - 0.02, 0.1, -0.06); g.add(t); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.01, 10).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#4a7a9a' })); l.position.set(s * 0.04 - 0.02, 0.1, -0.148); g.add(l); }
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.08), M.metal); b.position.set(-0.02, 0.1, -0.04); g.add(b); break;
      }
      case 'grenade': case 'rocket': {
        const m = id === 'grenade' ? new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshLambertMaterial({ color: '#4a6a3a', flatShading: true })) : new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 8).rotateX(Math.PI / 2), M.metal);
        m.position.set(0, 0.06, 0); g.add(m); break;
      }
      case 'raw_meat': case 'cooked_meat': {
        const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.07, 0), new THREE.MeshLambertMaterial({ color: id === 'raw_meat' ? '#b8403a' : '#7a4524', flatShading: true }));
        m.scale.set(1.3, 0.8, 1); m.position.set(0, 0.06, 0); g.add(m); break;
      }
      case 'mushroom': case 'bandage': case 'campfire': case 'box': case 'door': case 'sleepbag': {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.1), id === 'mushroom' ? new THREE.MeshLambertMaterial({ color: '#a8432c' }) : id === 'bandage' ? new THREE.MeshLambertMaterial({ color: '#eee' }) : M.handle);
        m.position.set(0, 0.06, 0); g.add(m); break;
      }
      default: this.cache[id] = null; return null;
    }
    g.rotation.x = -0.35;
    this.cache[id] = g;
    return g;
  }

  kick() { this.kickT = 1; }

  // sk: kaplama
  skinned(id, sk) {
    const m = this.model(id); if (!m || !sk || !SKINS[sk]) return m;
    const k = `${id}|${sk}`;
    return this.cache[k] || (this.cache[k] = skinModel(m, sk, new Set([this.mats.rope, this.mats.fire, this.mats.fire2, this.mats.plan])));
  }

  setItem(id, sk = null) {
    const key = id ? `${id}|${sk || ''}` : null;
    if (this.cur === key) return;
    this.cur = key;
    while (this.holder.children.length) this.holder.remove(this.holder.children[0]);
    const m = id ? this.skinned(id, sk) : null;
    this.flame = m ? m.userData.flame || null : null;
    this.bow = m ? m.userData.bow || null : null;
    if (m) this.holder.add(m);
    this.swingT = -1;
    this.equipT = 0;
  }

  swing(dur) { this.swingT = 0; this.swingDur = Math.max(0.35, dur); }

  update(dt, moving, sprint, light, t) {
    this.amb.intensity = 0.25 + light * 0.45;
    this.dir.intensity = 0.25 + light * 0.8;
    if (moving) this.bob += dt * (sprint ? 12 : 8);
    const bobA = moving ? 1 : 0;
    const bx = Math.sin(this.bob) * 0.012 * bobA, by = Math.abs(Math.cos(this.bob)) * 0.014 * bobA;
    this.equipT = Math.min(1, (this.equipT || 0) + dt * 4);
    const eq = 1 - this.equipT;
    let rx = 0, ry = 0, pz = 0, py = 0;
    if (this.swingT >= 0) {
      this.swingT += dt / this.swingDur;
      const s = this.swingT;
      if (s < 0.3) { const k = s / 0.3; rx = 0.6 * k; py = 0.05 * k; }
      else if (s < 0.55) { const k = (s - 0.3) / 0.25; rx = 0.6 - 1.9 * k; pz = -0.12 * k; py = 0.05 - 0.1 * k; }
      else { const k = Math.min(1, (s - 0.55) / 0.45); rx = -1.3 * (1 - k); pz = -0.12 * (1 - k); py = -0.05 * (1 - k); }
      ry = Math.sin(s * Math.PI) * 0.2;
      if (this.swingT >= 1) this.swingT = -1;
    }
    this.kickT = Math.max(0, (this.kickT || 0) - dt * 8);
    rx += this.kickT * 0.25; pz += this.kickT * 0.06;
    this.hand.rotation.set(rx, ry, 0);
    this.hand.position.set(bx, by + py - eq * 0.3, pz);
    if (this.bow) {
      const k = this.drawK || 0;
      const B = this.bow, pull = 0.06 + k * 0.22;
      this.root.position.set(0.34 - k * 0.2, -0.36 + k * 0.1, -0.62 + k * 0.05);
      const len = Math.hypot(B.L, pull);
      B.s1.scale.y = B.s2.scale.y = len;
      B.s1.position.set(0, B.L / 2, pull / 2); B.s1.rotation.x = Math.atan2(-pull, B.L);
      B.s2.position.set(0, -B.L / 2, pull / 2); B.s2.rotation.x = Math.atan2(pull, B.L);
      B.arrow.visible = k > 0;
      B.arrow.position.z = pull - 0.31;
    } else this.root.position.set(0.34, -0.36, -0.62);
    if (this.flame) {
      const s = 0.85 + Math.sin(t * 23) * 0.12 + Math.sin(t * 37) * 0.06;
      this.flame.scale.set(s, 0.8 + Math.sin(t * 19) * 0.2, s);
    }
  }
}
