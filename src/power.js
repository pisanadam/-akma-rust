// Elektrik: üreticiler (güneş paneli, rüzgâr türbini, jeneratör), aküler ve tüketiciler.
// Kablolar otomatik: 16 m içindeki elektrikli eşyalar aynı şebekeye bağlanır.
import * as THREE from 'three';

// prod: azami üretim, cap: akü kapasitesi, use: tüketim
export const ELEC = {
  solar_panel: { prod: 20 },
  wind_turbine: { prod: 35 },
  generator: { prod: 40, fuel: 1 },
  battery: { cap: 6000, out: 60 },
  battery_small: { cap: 1500, out: 20 },
  elamp: { use: 2 },
  heater: { use: 6 },
  electric_furnace: { use: 12 },
  water_purifier: { use: 4 },
  searchlight: { use: 4 },
  autoturret: { use: 8, opt: 1 },
  flame_turret: { use: 0, opt: 1 },
  elec_switch: { use: 0 },
};
const LINK = 16;

export class Power {
  constructor(game) {
    this.g = game;
    this.t = 0; this.key = '';
    this.grids = [];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 2 * 400), 3));
    geo.setDrawRange(0, 0);
    this.lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: '#202020' }));
    this.lines.frustumCulled = false;
    game.scene.add(this.lines);
  }

  nodes() { return this.g.ents.list.filter((e) => ELEC[e.type] && !(ELEC[e.type].opt && e.type === 'flame_turret')); }

  // Şebekeleri ve kabloları yeniden kur (Prim ile en kısa bağlantılar)
  rebuild(nodes) {
    const left = new Set(nodes), grids = [], segs = [];
    while (left.size) {
      const first = left.values().next().value; left.delete(first);
      const grid = [first], inG = [first];
      let grew = true;
      while (grew) {
        grew = false;
        let best = null, bd = LINK, from = null;
        for (const a of inG) for (const b of left) {
          const d = Math.hypot(a.x - b.x, a.z - b.z, (a.y - b.y) * 0.5);
          if (d < bd) { bd = d; best = b; from = a; }
        }
        if (best) { left.delete(best); inG.push(best); grid.push(best); segs.push([from, best]); grew = true; }
      }
      grids.push(grid);
    }
    this.grids = grids;
    const pos = this.lines.geometry.attributes.position;
    let n = 0;
    for (const [a, b] of segs.slice(0, 400)) {
      const ya = a.y + this.anchor(a), yb = b.y + this.anchor(b);
      pos.setXYZ(n++, a.x, ya, a.z); pos.setXYZ(n++, b.x, yb, b.z);
    }
    pos.needsUpdate = true;
    this.lines.geometry.setDrawRange(0, n);
    this.lines.geometry.computeBoundingSphere();
  }

  anchor(e) { return { solar_panel: 0.4, wind_turbine: 0.6, elamp: 0.05, searchlight: 1.0, autoturret: 0.4, battery: 0.6, battery_small: 0.4, generator: 0.6 }[e.type] ?? 0.5; }

  sunK() {
    const day = this.g.time.day, hh = day * 24;
    const s = Math.max(0, Math.sin(((hh - 6) / 12) * Math.PI));
    return s * (1 - (this.g.weather ? this.g.weather.k * 0.6 : 0));
  }
  windK(e) {
    const w = this.g.weather ? this.g.weather.k : 0;
    return Math.min(1, 0.25 + Math.max(0, e.y) / 60 + w * 0.5 + Math.sin(this.g.time.total * 0.05 + e.id) * 0.1);
  }

  prodOf(e) {
    const D = ELEC[e.type];
    if (e.type === 'solar_panel') return D.prod * this.sunK();
    if (e.type === 'wind_turbine') return D.prod * this.windK(e);
    if (e.type === 'generator') return e.on && (e.inv.count('lowgrade') > 0 || this.g.creative) ? D.prod : 0;
    return 0;
  }

  // Tüketici açık ve bu şebekeye bağlı mı
  wants(e) {
    const D = ELEC[e.type];
    if (!D.use) return 0;
    if (e.type === 'autoturret') return D.use;
    return e.on ? D.use : 0;
  }

  update(dt) {
    const g = this.g;
    const nodes = this.nodes();
    const key = nodes.map((e) => e.id + ':' + Math.round(e.x * 10) + ':' + Math.round(e.z * 10)).join(',');
    if (key !== this.key) { this.key = key; this.rebuild(nodes); }
    this.t += dt;
    if (this.t < 0.5) return;
    const T = this.t; this.t = 0; const cl = g.isClient; // istemcide şarj ve yakıt sunucudan gelir
    for (const grid of this.grids) {
      let prod = 0, need = 0, store = 0, cap = 0, outMax = 0;
      const bats = [];
      // anahtar kapalıysa şebeke tüketicilere enerji vermez
      const sw = grid.filter((e) => e.type === 'elec_switch');
      const cut = sw.length > 0 && sw.every((e) => !e.on);
      for (const e of grid) {
        const D = ELEC[e.type];
        prod += this.prodOf(e);
        if (D.cap) { bats.push(e); if (!cl) e.charge = Math.min(D.cap, e.charge || 0); store += e.charge; cap += D.cap; outMax += D.out; }
        need += cut ? 0 : this.wants(e);
      }
      if (g.creative) prod = Math.max(prod, need);
      let ok;
      if (cl) ok = prod >= need || (store > 1 && outMax >= need - prod);
      else if (prod >= need) {
        ok = true;
        // fazlası akülere
        let extra = (prod - need) * T;
        for (const b of bats) { if (extra <= 0) break; const room = ELEC[b.type].cap - b.charge; const t = Math.min(room, extra, ELEC[b.type].out * T); b.charge += t; extra -= t; }
      } else {
        const lack = need - prod;
        ok = store >= lack * T && outMax >= lack;
        if (ok) { let take = lack * T; for (const b of bats) { const t = Math.min(b.charge, take); b.charge -= t; take -= t; } }
      }
      const gen = { prod, need, store, cap, ok };
      for (const e of grid) {
        e.grid = gen;
        const D = ELEC[e.type]; if (cl) continue;
        e.powered = !cut && ok && (D.use ? (e.type === 'autoturret' || e.on) : false);
      }
    }
    // şebekeye bağlı olmayan taretler: ateş eder ama elektrik yok
    for (const e of g.ents.list) if (ELEC[e.type] && !this.grids.some((gr) => gr.includes(e))) { e.grid = null; e.powered = false; }
    // jeneratör yakıtı
    for (const e of g.ents.list) if (e.type === 'generator' && e.on && !g.creative) {
      e.fuelT = (e.fuelT || 0) + T;
      if (e.fuelT >= 20) { e.fuelT = 0; if (!e.inv.remove('lowgrade', 1)) e.on = false; if (g.hud.container === e) g.onContainerChanged(e); }
    }
  }

  // Bağlam ipucu metni
  info(e) {
    const D = ELEC[e.type], gr = e.grid;
    if (!D) return '';
    let s = '';
    if (D.prod) s = `⚡ Üretim ${Math.round(this.prodOf(e))}/${D.prod}`;
    else if (D.cap) s = `🔋 ${Math.round(((e.charge || 0) / D.cap) * 100)}% dolu`;
    else if (e.type === 'elec_switch') s = e.on ? 'Açık' : 'Kapalı';
    else s = e.powered ? '⚡ Elektrik var' : gr ? (e.on ? '⚠️ Yetersiz elektrik' : 'Kapalı') : '⚠️ Şebekeye bağlı değil (16 m içinde üretici yok)';
    if (gr) s += ` · şebeke ${Math.round(gr.prod)}⚡ üretim / ${Math.round(gr.need)}⚡ tüketim${gr.cap ? ` · akü ${Math.round((gr.store / gr.cap) * 100)}%` : ''}`;
    return s;
  }
}
