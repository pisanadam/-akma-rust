// Kargo gemisi: adanın açıklarından düz bir rotada geçer, ortada bir süre demirler.
// Güvertede askerî sandıklar ve bilim adamları vardır; yanlarındaki merdivenlerle çıkılır.
import * as THREE from 'three';
import { rollLoot } from './loot.js';

const LEN = 28, WID = 6, DECK = 6;
// yerel kutular: [u0, v0, u1, v1, y0, y1]
const PARTS = [
  [-LEN, -WID, LEN, WID, -4, DECK, 'hull'],
  [-26, -5, -17, 5, DECK, DECK + 9, 'bridge'],
  [-10, 2, -4, 4.4, DECK, DECK + 2.6, 'c1'], [-10, 2, -4, 4.4, DECK + 2.6, DECK + 5.2, 'c2'],
  [-2, -4.4, 4, -2, DECK, DECK + 2.6, 'c3'], [6, 2, 12, 4.4, DECK, DECK + 2.6, 'c4'],
  [14, -4.4, 20, -2, DECK, DECK + 2.6, 'c2'], [14, -4.4, 20, -2, DECK + 2.6, DECK + 5.2, 'c1'],
  [-10, -4.4, -4, -2, DECK, DECK + 2.6, 'c4'], [6, -4.4, 12, -2, DECK, DECK + 2.6, 'c1'],
];
const CRATES = [[-7, 0, 'oilcrate'], [9, 0, 'oilcrate'], [17, 3.2, 'oilcrate'], [1, 3.2, 'lockedcrate']];
const SCI = [[-12, 0], [0, 0], [10, -0.5], [22, 0], [-14, 4.8]];

export class CargoShip {
  constructor(game) {
    this.g = game;
    this.next = game.time.total + 1500 + Math.random() * 1200;
    this.ship = null;
  }

  // yerelden dünyaya
  w(u, v) { const s = this.ship; return { x: s.cx + u * s.cos + v * s.sin, z: s.cz - u * s.sin + v * s.cos }; }
  boxOf(p) {
    const a = this.w(p[0], p[1]), b = this.w(p[2], p[3]);
    return [Math.min(a.x, b.x), p[4], Math.min(a.z, b.z), Math.max(a.x, b.x), p[5], Math.max(a.z, b.z)];
  }

  pickLane() {
    const W = this.g.world, E = W.ext;
    const opts = [];
    for (const th of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      for (let D = E * 0.28; D < E * 0.47; D += 6) {
        // hareket +u yönünde; çapraz konum v = D
        const cos = Math.cos(th), sin = Math.sin(th);
        let ok = true;
        for (let u = -E / 2 + 30; u < E / 2 - 30 && ok; u += 12) for (const v of [-10, 0, 10]) {
          const x = u * cos + (D + v) * sin, z = -u * sin + (D + v) * cos;
          if (W.heightAt(x, z) > -5) { ok = false; break; }
        }
        if (ok) { opts.push({ th, D }); break; }
      }
    }
    return opts.length ? opts[Math.floor(Math.random() * opts.length)] : null;
  }

  // kayıt: gemi yoldaysa konumu, sandıkları ve kalan bilim adamı sayısı
  serialize() {
    const s = this.ship; if (!s) return null;
    const g = this.g;
    return { th: s.th, D: s.D, u: s.u, anchorT: s.anchorT, anchored: s.anchored,
      crates: s.ents.map((e) => (g.ents.list.includes(e) && e.inv ? e.inv.toJSON() : null)),
      sci: g.animals.list.filter((a) => a.home === s.home && !a.dead).length };
  }

  start(saved) {
    const g = this.g, lane = saved || this.pickLane();
    if (!lane) return false;
    const L = g.world.ext / 2 - 25;
    const s = this.ship = { th: lane.th, cos: Math.cos(lane.th), sin: Math.sin(lane.th), D: lane.D, u: saved ? saved.u : -L, L, anchorT: saved ? saved.anchorT : 240, anchored: saved ? !!saved.anchored : false, cx: 0, cz: 0 };
    this.place();
    // görsel
    const grp = new THREE.Group();
    const M = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
    const mats = { hull: M('#7a2a22'), bridge: M('#e8e4d8'), c1: M('#3a6aa0'), c2: M('#b84a2a'), c3: M('#5d7a4a'), c4: M('#c8a23a') };
    for (const p of PARTS) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(p[2] - p[0], p[5] - p[4], p[3] - p[1]), mats[p[6]]);
      m.position.set((p[0] + p[2]) / 2, (p[4] + p[5]) / 2, (p[1] + p[3]) / 2); m.castShadow = true; m.receiveShadow = true;
      grp.add(m);
    }
    const deck = new THREE.Mesh(new THREE.BoxGeometry(LEN * 2 - 0.4, 0.1, WID * 2 - 0.4), M('#4a4c50')); deck.position.y = DECK + 0.03; grp.add(deck);
    const bow = new THREE.Mesh(new THREE.BoxGeometry(WID * 1.414, DECK + 4, WID * 1.414), mats.hull); bow.rotation.y = Math.PI / 4; bow.position.set(LEN, (DECK - 4) / 2, 0); grp.add(bow);
    const win = M('#2a3a4a');
    for (let i = 0; i < 4; i++) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1, 1.6), win); w.position.set(-16.95, DECK + 7, -3.3 + i * 2.2); grp.add(w); }
    const fun = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.2, 4, 10), M('#2a2a2a')); fun.position.set(-23, DECK + 11, 0); grp.add(fun);
    const lmat = M('#9a9c9e');
    for (const sgn of [-1, 1]) {
      const lg = new THREE.Group();
      for (const s2 of [-0.25, 0.25]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, DECK + 2.2, 0.06), lmat); r.position.set(s2, (DECK + 2.2) / 2, 0); lg.add(r); }
      for (let y = 0.3; y < DECK + 2.2; y += 0.4) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.04), lmat); r.position.y = y; lg.add(r); }
      lg.position.set(0, -2, sgn * (WID + 0.35)); grp.add(lg);
    }
    grp.rotation.y = s.th;
    g.scene.add(grp);
    s.mesh = grp;
    s.boxes = PARTS.map((p) => { const b = this.boxOf(p); g.monuments.boxes.push(b); return b; });
    // sandıklar
    s.ents = [];
    CRATES.forEach(([u, v, type], i) => {
      const sv = saved && saved.crates ? saved.crates[i] : undefined;
      if (sv === null) return; // yağmalanıp yok olmuş
      const p = this.w(u, v);
      const e = g.ents.add({ type, x: p.x, y: DECK, z: p.z, rot: s.th, mon: true, locked: type === 'lockedcrate' });
      if (sv && e.inv) e.inv.load(sv);
      else if (type === 'oilcrate') for (const [id, n] of rollLoot('elite')) e.inv.add(id, n);
      e._u = u; e._v = v;
      s.ents.push(e);
    });
    // bilim adamları
    const home = s.home = { type: 'cargo', x: s.cx, z: s.cz, R: 14, moving: true, carry: [], ship: s,
      deck: (x, z) => this.onDeck(x, z, 0.6), deckY: () => DECK };
    s.sci = SCI.slice(0, saved ? saved.sci ?? SCI.length : SCI.length).map(([u, v]) => { const p = this.w(u, v); return g.animals.spawnScientist(p.x, DECK, p.z, home); });
    s.mesh.position.set(s.cx, 0, s.cz);
    if (!saved) g.announce('🚢 Kargo gemisi adanın açıklarından geçiyor! Güvertede askerî sandıklar ve bilim adamları var — yanlarındaki merdivenlerle çık.', 'big');
    return true;
  }

  place() {
    const s = this.ship;
    // merkez: u boyunca ilerleyen nokta, v = D çizgisinde
    s.cx = s.u * s.cos + s.D * s.sin; s.cz = -s.u * s.sin + s.D * s.cos;
  }

  // dünya noktası güvertede mi
  onDeck(x, z, shrink = 0) {
    const s = this.ship; if (!s) return false;
    const dx = x - s.cx, dz = z - s.cz;
    const u = dx * s.cos - dz * s.sin, v = dx * s.sin + dz * s.cos;
    return Math.abs(u) < LEN - shrink && Math.abs(v) < WID - shrink;
  }

  ladders() {
    const s = this.ship; if (!s) return [];
    return [-1, 1].map((sg) => { const p = this.w(0, sg * (WID + 0.35)); return { x: p.x, z: p.z, y0: -2, y1: DECK + 0.2 }; });
  }

  end() {
    const g = this.g, s = this.ship;
    g.scene.remove(s.mesh);
    g.monuments.boxes = g.monuments.boxes.filter((b) => !s.boxes.includes(b));
    for (const e of s.ents.concat(s.home.carry)) if (g.ents.list.includes(e)) g.ents.remove(e);
    for (const a of g.animals.list.slice()) if (a.home === s.home) g.animals.remove(a);
    if (g.hud.container && s.ents.includes(g.hud.container)) g.hud.close();
    this.ship = null;
    this.next = g.time.total + 2400 + Math.random() * 1800;
  }

  // Ağ: gemi durumu (sunucu → istemci)
  snap() { const s = this.ship; return s ? [+s.th.toFixed(4), +s.D.toFixed(2), +s.u.toFixed(2), s.anchored && s.anchorT > 0 ? 1 : 0] : 0; }
  mirror(a) {
    if (!a) { if (this.ship) this.end(); return; }
    if (!this.ship) this.start({ th: a[0], D: a[1], u: a[2], anchorT: 0, anchored: true, crates: CRATES.map(() => null), sci: 0 });
    this.ship.nu = a[2]; this.ship.stop = !!a[3];
  }
  // güverteye bağlı eşya (gemiyle birlikte gider)
  attach(e) { const s = this.ship; if (!s) return; const dx = e.x - s.cx, dz = e.z - s.cz; e._u = dx * s.cos - dz * s.sin; e._v = dx * s.sin + dz * s.cos; }
  update(dt) {
    const g = this.g;
    if (!this.ship && g.isClient) return;
    if (!this.ship) {
      if (g.time.total >= this.next) { if (!this.start()) this.next = g.time.total + 1800; }
      return;
    }
    const s = this.ship;
    const mid = Math.abs(s.u) < 4;
    let sp = 3.5;
    if (g.isClient) {
      if (s.stop) sp = 0;
      if (s.nu != null) { s.nu += sp * dt; const d = s.nu - s.u; if (Math.abs(d) > 12) s.u = s.nu; else sp += d * 0.8; }
    } else if (mid && s.anchorT > 0) {
      sp = 0; s.anchorT -= dt;
      if (!s.anchored) { s.anchored = true; g.announce('⚓ Kargo gemisi demir attı — 4 dakika sonra yola çıkacak.'); }
      if (s.anchorT <= 0) g.announce('🚢 Kargo gemisi yeniden yola çıktı!');
    }
    const ox = s.cx, oz = s.cz;
    s.u += sp * dt;
    this.place();
    const dx = s.cx - ox, dz = s.cz - oz;
    if (dx || dz) {
      // oyuncu güvertedeyse ya da merdivendeyse birlikte taşı
      const P = g.pos;
      if (!g.boat && P.y > -2.5 && P.y < DECK + 20 && (this.onDeck(P.x, P.z, -1.2))) { P.x += dx; P.z += dz; }
      for (const b of s.boxes) { b[0] += dx; b[3] += dx; b[2] += dz; b[5] += dz; }
      s.mesh.position.set(s.cx, 0, s.cz);
      for (const e of g.ents.list) if (e._u != null) { const p = this.w(e._u, e._v); e.x = p.x; e.z = p.z; if (e.mesh) e.mesh.position.set(e.x, e.y, e.z); }
      for (const a of g.animals.list) if (a.home === s.home) { a.x += dx; a.z += dz; a.tx += dx; a.tz += dz; a.g.position.set(a.x, a.y, a.z); }
      s.home.x = s.cx; s.home.z = s.cz;
    } else s.mesh.position.set(s.cx, 0, s.cz);
    s.mesh.position.y = Math.sin(g.time.total * 0.6) * 0.05;
    if (s.u > s.L && !g.isClient) this.end();
  }
}
