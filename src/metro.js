// Metro: iki istasyonu yer altından bağlayan tünel. Merdivenle inilir; karanlık, ganimet ve tünel sakinleri var.
import * as THREE from 'three';
import { mulberry32 } from './noise.js';

const W = 7, H = 4.4;              // tünel genişliği / yüksekliği
const HL = 18, HW = 13, HH = 5.4;  // istasyon salonu
const SW = 1.7;                    // merdiven yarı genişliği
const HOLE = 7;                    // üstü açık merdiven bölümü
const RUN = 0.5;                   // basamak derinliği
const PAD = 3;

export class Metro {
  constructor(game, data) {
    this.g = game; this.ok = false; this.homes = []; this.lamps = []; this.rects = []; this.holes = [];
    const W0 = game.world;
    let p = data && data.metro !== undefined ? data.metro : this.pick(W0, (data && data.pieces) || [], (data && data.ents) || []);
    if (!p || !isFinite(p.cx)) p = null;
    this.p = p;
    W0.holes = this.holes;
    if (!p) return;
    this.ok = true;
    this.y = p.y;
    // bacaklar: yer üstündeki ağızdan köşeye doğru iner
    this.legs = [
      { ox: p.cx - p.sx * p.la, oz: p.cz, dx: p.sx, dz: 0, L: p.la, ys: p.ya },
      { ox: p.cx, oz: p.cz + p.sz * p.lb, dx: 0, dz: -p.sz, L: p.lb, ys: p.yb },
    ];
    for (const l of this.legs) {
      const dep = l.ys - p.y; l.n = Math.ceil(dep / 0.34); l.rise = dep / l.n; l.run = l.n * RUN;
      this.holes.push(this.aabb(l, -0.02, HOLE + 0.12, -SW - 0.3, SW + 0.3));
      this.rects.push(Object.assign(this.aabb(l, l.run - 0.05, l.run + HL, -HW / 2, HW / 2), { y1: p.y + HH }));
      const a = this.at(l, HOLE / 2, 0);
      game.monuments.list.push({ type: 'metro', x: a.x, z: a.z, y: l.ys, n: 'Metro İstasyonu', R: 11, crates: [], barrels: [], npcSpots: [], spots: [], recycler: null });
    }
    const [A, B] = this.legs;
    this.open = p.sz * p.sx; // A bacağında, B'nin bağlandığı taraf (w işareti)
    this.rects.push(Object.assign(this.aabb(A, A.run + HL, A.L + W / 2, -W / 2, W / 2), { y1: p.y + H }));
    this.rects.push(Object.assign(this.aabb(B, B.run + HL, B.L, -W / 2, W / 2), { y1: p.y + H }));
    // yan odalar
    const ra = A.run + HL + (A.L - A.run - HL) * 0.5, rb = B.run + HL + (B.L - B.run - HL) * 0.45;
    this.rooms = [{ l: A, s: ra, w: -this.open }, { l: B, s: rb, w: 1 }];
    for (const r of this.rooms) this.rects.push(Object.assign(this.aabb(r.l, r.s - 3.5, r.s + 3.5, r.w * (W / 2), r.w * (W / 2 + 6.4)), { y1: p.y + 3.4 }));
    this.top = Math.max(p.ya, p.yb) + 3;
  }

  // yerel (s: ilerleme, w: yana) → dünya
  at(l, s, w) { return { x: l.ox + l.dx * s - l.dz * w, z: l.oz + l.dz * s + l.dx * w }; }
  aabb(l, s0, s1, w0, w1) {
    const a = this.at(l, s0, w0), b = this.at(l, s1, w1);
    return { x0: Math.min(a.x, b.x), z0: Math.min(a.z, b.z), x1: Math.max(a.x, b.x), z1: Math.max(a.z, b.z) };
  }
  save() { return this.p; }

  // Yer seçimi: tohumdan; anıtlara ve oyuncunun yapılarına çakışmayan L biçimli güzergâh
  pick(world, pieces, ents) {
    const rng = mulberry32((world.seed ^ 0x3e770d) >>> 0), mons = this.g.monuments.list, S = world.size;
    const near = pieces.concat(ents.filter((e) => e && !e.mon && e.type !== 'drop' && e.type !== 'arrow'));
    let best = null, bs = -1e9;
    const pad = (l) => { let mn = 1e9, mx = -1e9; for (let s = -PAD; s <= 0.5; s += 0.7) for (let w = -2.2; w <= 2.2; w += 1.1) { const q = this.at(l, s, w), h = world.heightAt(q.x, q.z); mn = Math.min(mn, h); mx = Math.max(mx, h); } return [mn, mx]; };
    for (let k = 0; k < 9000 && !(best && k > 5000); k++) {
      const cx = (rng() - 0.5) * S * 0.7, cz = (rng() - 0.5) * S * 0.7, sx = rng() < 0.5 ? -1 : 1, sz = rng() < 0.5 ? -1 : 1;
      const k1 = S < 420 ? 58 : 72, la = k1 + rng() * Math.min(70, S * 0.14), lb = k1 + rng() * Math.min(70, S * 0.14);
      if (world.heightAt(cx, cz) < 2) continue;
      const A = { ox: cx - sx * la, oz: cz, dx: sx, dz: 0 }, B = { ox: cx, oz: cz + sz * lb, dx: 0, dz: -sz };
      const pa = pad(A), pb = pad(B);
      if (pa[0] < 2 || pb[0] < 2 || pa[1] - pa[0] > 0.9 || pb[1] - pb[0] > 0.9 || pa[1] > 34 || pb[1] > 34) continue;
      const ya = pa[1] + 0.05, yb = pb[1] + 0.05;
      if (mons.some((m) => [A, B].some((l) => Math.hypot(m.x - l.ox, m.z - l.oz) < m.R + 20))) continue;
      // güzergâhtaki en alçak arazi, derinliği belirler
      let mn = 1e9;
      for (const [l, L] of [[A, la], [B, lb]]) for (let s = 34; s <= L + 4; s += 4) for (const w of [-10, -4, 0, 4, 10]) { const q = this.at(l, s, w); mn = Math.min(mn, world.heightAt(q.x, q.z)); }
      if (mn < 1.5) continue;
      const y = Math.floor((Math.min(mn - 7.2, Math.min(ya, yb) - 9)) * 10) / 10;
      const da = ya - y, db = yb - y;
      if (y < -10.5 || da > 19 || db > 19) continue;
      // merdiven tavanı araziden dışarı taşmasın, salonun üstü kapalı kalsın
      let ok = true;
      for (const [l, ys, dep] of [[A, ya, da], [B, yb, db]]) {
        const run = Math.ceil(dep / 0.34) * RUN;
        if (run + HL + 14 > (l === A ? la : lb)) { ok = false; break; }
        for (let s = HOLE - 0.5; s <= run + HL + 1 && ok; s += 1.5) for (const w of [-7, -2, 2, 7]) {
          if (s < run && Math.abs(w) > 3) continue;
          const q = this.at(l, s, w), st = s < run ? ys - Math.max(HOLE, Math.floor((s - HOLE) / 4) * 4 + HOLE) * 0.68 + 3.8 : y + HH + 0.8;
          if (world.heightAt(q.x, q.z) < st) { ok = false; break; }
        }
      }
      if (!ok) continue;
      if (near.some((q) => [A, B].some((l) => Math.hypot(q.x - l.ox, q.z - l.oz) < 18))) continue;
      const sc = -Math.abs(da + db - 22) - (pa[1] - pa[0] + pb[1] - pb[0]) * 3 + (la + lb) * 0.04;
      if (sc > bs) { bs = sc; const r = (v) => Math.round(v * 100) / 100; best = { cx: r(cx), cz: r(cz), sx, sz, la: r(la), lb: r(lb), ya: r(ya), yb: r(yb), y }; }
    }
    return best;
  }

  stepY(l, s) { return l.ys - l.rise * (Math.min(l.n - 1, Math.max(0, Math.floor(s / RUN))) + 1); }
  // dünya → bacak yerel
  loc(l, x, z) { const ex = x - l.ox, ez = z - l.oz; return [ex * l.dx + ez * l.dz, -ex * l.dz + ez * l.dx]; }

  // nokta metro hacminde mi (merdiven dâhil)?
  inside(x, y, z) {
    if (!this.ok || y > this.top || y < this.y - 2) return false;
    for (const r of this.rects) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1 && y < r.y1) return true;
    for (const l of this.legs) {
      const [s, w] = this.loc(l, x, z);
      if (s < 0 || s > l.run || Math.abs(w) > SW + 0.05) continue;
      return y < (s < HOLE ? l.ys + 1.6 : l.ys - (HOLE + Math.floor((s - HOLE) / 4) * 4) * (l.rise / RUN) + 3.6);
    }
    return false;
  }
  floorAt(x, z) {
    for (const l of this.legs) { const [s, w] = this.loc(l, x, z); if (s >= 0 && s < l.run && Math.abs(w) <= SW + 0.05) return this.stepY(l, s); }
    return this.y;
  }
  hole(x, z) { for (const r of this.holes) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return true; return false; }
  // ağız çevresi ve merdiven üstü yapıya kapalı
  blocks(x, z) { return this.ok && this.legs.some((l) => { const [s, w] = this.loc(l, x, z); return s > -5 && s < HOLE + 4 && Math.abs(w) < 5; }); }
  // yüzeyden uzaklık (0: ağızda, 1: iyice yer altında)
  depth(x, y, z) {
    if (!this.inside(x, y, z)) return 0;
    const g = this.g.world.heightAt(x, z);
    return Math.max(0, Math.min(1, (g - y - 1) / 6));
  }

  // ---------- Görsel ----------
  build() {
    if (!this.ok) return;
    const M = this.g.monuments, y = this.y, G = this.group = new THREE.Group();
    this.g.scene.add(G);
    this.patchTerrain();
    const mat = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o));
    const tile = this.tileTex('#c8c4b4', '#8f8a7c'), con = this.tileTex('#8a867e', '#7a766e', true);
    const mats = this.mats = {
      tile: mat('#ffffff', { map: tile }), con: mat('#ffffff', { map: con }), dark: mat('#3a3a3c'), rail: mat('#6a625a'), wood: mat('#4a3626'), yel: mat('#e0b030'),
      red: mat('#a83a2a'), blue: mat('#3a5a7a'), steel: mat('#9aa0a6'), seat: mat('#b06a2a'), glass: mat('#1a2a34', { transparent: true, opacity: 0.55 }),
      lamp: new THREE.MeshBasicMaterial({ color: '#fff2c8' }), lampOff: mat('#5a584e'), sign: new THREE.MeshBasicMaterial({ map: this.signTex('M  METRO', '#1a4a8a') }),
      signA: new THREE.MeshBasicMaterial({ map: this.signTex('◄ ÇIKIŞ ►', '#1a6a3a') }), roof: mat('#5a6a72'),
    };
    this.geos = {};
    // kutu: bacak yerelinde; çarpışma kutusu anıt listesine girer
    const bx = (l, s0, s1, w0, w1, y0, y1, m, col = true) => {
      const r = this.aabb(l, s0, s1, w0, w1), sx = r.x1 - r.x0, sy = y1 - y0, sz = r.z1 - r.z0;
      const mesh = new THREE.Mesh(this.boxGeo(sx, sy, sz), m);
      mesh.position.set((r.x0 + r.x1) / 2, (y0 + y1) / 2, (r.z0 + r.z1) / 2); mesh.receiveShadow = true;
      G.add(mesh);
      if (col) M.boxes.push([r.x0, y0, r.z0, r.x1, y1, r.z1]);
      return mesh;
    };
    // yan duvar, kapı boşluklu
    const wall = (l, w, s0, s1, h, m, gaps = []) => {
      const t = Math.sign(w) * 0.4; let s = s0;
      for (const [g0, g1, gh] of gaps.concat([[s1, s1, 0]])) {
        if (g0 > s + 0.01) bx(l, s, g0, w, w + t, y - 0.5, y + h, m);
        if (g1 > g0) bx(l, g0, g1, w, w + t, y + gh, y + h, m);
        s = g1;
      }
    };
    const lamp = (l, s, w, ly, on = true, fl = 0) => {
      const m = bx(l, s - 0.9, s + 0.9, w - 0.12, w + 0.12, ly - 0.1, ly, on ? mats.lamp : mats.lampOff, false);
      const q = this.at(l, s, w); if (on) this.lamps.push({ x: q.x, y: ly - 0.5, z: q.z, fl, m });
    };
    this.legs.forEach((l, li) => {
      const ys = l.ys, slope = l.rise / RUN;
      // giriş: sahanlık, korkuluk duvarları, saçak ve tabela
      bx(l, -2.6, 0, -SW - 0.4, SW + 0.4, ys - 2, ys, mats.con);
      bx(l, -3.2, -2.6, -SW - 0.4, SW + 0.4, ys - 2.2, ys - 0.42, mats.con);
      for (const s of [-1, 1]) {
        bx(l, 0, HOLE + 0.3, s * SW, s * (SW + 0.4), y - 0.5 > ys - 14 ? ys - 14 : y - 0.5, ys + 1.1, mats.tile);
        bx(l, 0, HOLE + 0.4, s * SW - (s < 0 ? 0.45 : 0.05), s * SW + (s < 0 ? 0.05 : 0.45), ys + 1.1, ys + 1.2, mats.steel, false);
        for (const ss of [0.2, HOLE]) bx(l, ss - 0.1, ss + 0.1, s * (SW + 0.2) - 0.1, s * (SW + 0.2) + 0.1, ys + 1.1, ys + 3.1, mats.steel);
      }
      bx(l, -0.6, HOLE + 0.7, -SW - 0.7, SW + 0.7, ys + 3.1, ys + 3.3, mats.roof);
      const sg = bx(l, -0.72, -0.6, -1.6, 1.6, ys + 3.3, ys + 4.1, mats.sign, false); sg.material = [mats.sign, mats.sign, mats.dark, mats.dark, mats.sign, mats.sign];
      // direk üstü "M" küpü: uzaktan görünsün
      bx(l, -2.4, -2.25, -SW - 0.5, -SW - 0.35, ys - 0.5, ys + 5, mats.steel);
      const cube = bx(l, -2.8, -1.85, -SW - 0.9, -SW + 0.05, ys + 5, ys + 5.95, mats.sign, false); cube.material = new THREE.MeshBasicMaterial({ map: this.signTex('M', '#1a4a8a', 128) });
      // basamaklar
      for (let i = 0; i < l.n; i++) { const top = ys - l.rise * (i + 1); bx(l, i * RUN, (i + 1) * RUN + 0.02, -SW, SW, top - 0.6, top, mats.con); }
      // merdiven tüneli: 4 m'lik kademeli tavan
      let prev = ys + 1.1;
      for (let s = HOLE; s < l.run + 0.01; s += 4) {
        const e = Math.min(l.run, s + 4), yc = ys - s * slope + 3.6;
        if (e - s < 0.05) break;
        bx(l, s, e + 0.3, -SW - 0.4, SW + 0.4, yc, yc + 0.3, mats.con);
        bx(l, s - 0.05, s + 0.3, -SW - 0.4, SW + 0.4, yc + 0.25, prev + 0.3, mats.tile);
        for (const sd of [-1, 1]) bx(l, s, e + 0.05, sd * SW, sd * (SW + 0.4), Math.max(y - 0.5, yc - 3.6 - 5), yc + 0.3, mats.tile);
        lamp(l, s + 1.4, 0, yc, true, s > HOLE + 5 && li ? 1 : 0);
        prev = yc;
      }
      // salon
      const h0 = l.run, h1 = l.run + HL, hw = HW / 2;
      bx(l, h0, h1, -hw, hw, y - 0.5, y, mats.tile);
      bx(l, h0, h1, -hw - 0.4, hw + 0.4, y + HH, y + HH + 0.4, mats.con);
      for (const sd of [-1, 1]) {
        bx(l, h0 - 0.4, h1 + 0.4, sd * hw, sd * (hw + 0.4), y - 0.5, y + HH, mats.tile);
        bx(l, h0, h1, sd * hw - (sd > 0 ? 0.04 : 0), sd * hw + (sd > 0 ? 0 : 0.04), y + 1.5, y + 1.8, mats.blue, false);
        // merdiven ve tünel ağzı çevresi
        bx(l, h0 - 0.4, h0, sd * SW, sd * hw, y - 0.5, y + HH, mats.tile);
        bx(l, h1, h1 + 0.4, sd * W / 2, sd * hw, y - 0.5, y + HH, mats.tile);
        for (const ss of [5, 12]) bx(l, h0 + ss - 0.35, h0 + ss + 0.35, sd * 3.9 - 0.35, sd * 3.9 + 0.35, y, y + HH, mats.tile);
        // banklar
        bx(l, h0 + 7, h0 + 10, sd * (hw - 0.8) - 0.25, sd * (hw - 0.8) + 0.25, y + 0.4, y + 0.5, mats.wood);
        for (const ss of [7.3, 9.7]) bx(l, h0 + ss - 0.08, h0 + ss + 0.08, sd * (hw - 0.8) - 0.2, sd * (hw - 0.8) + 0.2, y, y + 0.4, mats.dark, false);
      }
      bx(l, h0 - 0.4, h0, -SW, SW, y + 3.4, y + HH, mats.tile);
      bx(l, h1, h1 + 0.4, -W / 2, W / 2, y + H, y + HH, mats.tile);
      const ex = bx(l, h0 + 0.02, h0 + 0.08, -1.2, 1.2, y + 3.6, y + 4.2, mats.signA, false); ex.material = [mats.signA, mats.signA, mats.dark, mats.dark, mats.signA, mats.signA];
      // turnikeler
      for (const w of [-2.4, -0.9, 0.9, 2.4]) bx(l, h0 + 2.6, h0 + 3.6, w - 0.12, w + 0.12, y, y + 1.0, mats.steel);
      for (const s of [4, 9, 14]) lamp(l, h0 + s, 0, y + HH, true, s === 9 ? 1 : 0);
      // tünel gövdesi
      const t0 = h1, t1 = li ? l.L - W / 2 : l.L + W / 2, room = this.rooms[li], g0 = room.s - 0.7, g1 = room.s + 0.7;
      bx(l, t0, li ? l.L - W / 2 : t1, -W / 2, W / 2, y - 0.5, y, mats.con);
      bx(l, t0, t1 + (li ? 0 : 0.4), -W / 2 - 0.4, W / 2 + 0.4, y + H, y + H + 0.4, mats.con);
      if (li === 0) {
        wall(l, this.open * W / 2, t0, l.L - W / 2, H, mats.con);
        wall(l, -this.open * W / 2, t0, t1 + 0.4, H, mats.con, [[g0, g1, 2.4]]);
        bx(l, t1, t1 + 0.4, -W / 2, W / 2, y - 0.5, y + H, mats.con);
      } else { wall(l, W / 2, t0, t1, H, mats.con, [[g0, g1, 2.4]]); wall(l, -W / 2, t0, t1, H, mats.con); }
      // yürüme yolu (oda tarafında), sarı çizgi, borular
      const ws = room.w, wEnd = li ? l.L - W / 2 : l.L - W / 2 + 0.2;
      bx(l, t0, wEnd, ws * (W / 2 - 2.2), ws * (W / 2), y, y + 0.45, mats.con);
      bx(l, t0, wEnd, ws * (W / 2 - 2.2), ws * (W / 2 - 2.0), y + 0.45, y + 0.465, mats.yel, false);
      bx(l, t0, wEnd, -ws * (W / 2 - 0.35), -ws * (W / 2 - 0.15), y + 2.6, y + 2.8, mats.red, false);
      bx(l, t0, wEnd, -ws * (W / 2 - 0.3), -ws * (W / 2 - 0.15), y + 3.0, y + 3.15, mats.steel, false);
      // ray ve traversler
      const rc = -ws * 1.1, rEnd = li ? l.L : l.L - 0.4;
      for (const o of [-0.75, 0.75]) bx(l, t0 - 6, rEnd, rc + o - 0.05, rc + o + 0.05, y + 0.08, y + 0.2, mats.rail, false);
      const n = Math.floor((rEnd - t0 + 6) / 1.2), im = new THREE.InstancedMesh(new THREE.BoxGeometry(l.dx ? 0.28 : 2.2, 0.1, l.dx ? 2.2 : 0.28), mats.wood, Math.max(1, n)), m4 = new THREE.Matrix4();
      for (let i = 0; i < n; i++) { const q = this.at(l, t0 - 5.6 + i * 1.2, rc); im.setMatrixAt(i, m4.makeTranslation(q.x, y + 0.05, q.z)); }
      G.add(im);
      // lambalar ve kemerler
      for (let s = t0 + 6, i = 0; s < l.L - 2; s += 11, i++) {
        lamp(l, s, 0, y + H, (i + li) % 3 !== 2, i % 2);
        for (const sd of [-1, 1]) bx(l, s + 5.3, s + 5.8, sd * W / 2 - (sd > 0 ? 0.22 : 0), sd * W / 2 + (sd > 0 ? 0 : 0.22), y, y + H, mats.con, false);
        bx(l, s + 5.3, s + 5.8, -W / 2, W / 2, y + H - 0.22, y + H, mats.con, false);
      }
      // yan oda
      const r0 = room.s - 3.5, r1 = room.s + 3.5, w0 = ws * (W / 2 + 0.4), w1 = ws * (W / 2 + 6.4);
      bx(l, r0, r1, ws * W / 2, w1, y - 0.5, y + 0.02, mats.tile);
      bx(l, r0 - 0.3, r1 + 0.3, w0, w1 + ws * 0.4, y + 3.4, y + 3.7, mats.con);
      bx(l, r0 - 0.4, r0, w0, w1 + ws * 0.4, y - 0.5, y + 3.4, mats.con); bx(l, r1, r1 + 0.4, w0, w1 + ws * 0.4, y - 0.5, y + 3.4, mats.con);
      bx(l, r0, r1, w1, w1 + ws * 0.4, y - 0.5, y + 3.4, mats.con);
      lamp(l, room.s, ws * (W / 2 + 3.2), y + 3.4, true, li);
      for (const s of [r0 + 0.5, r0 + 1.3]) bx(l, s - 0.35, s + 0.35, w1 - ws * 0.7, w1 - ws * 0.05, y, y + 2.1, mats.blue);
      this.train(l, t0 + 7 + li * 9, rc, bx, mats, li, ws);
      // tünel sakinleri
      const rr = this.aabb(l, h0 + 1, l.L + 2, -W / 2 + 0.6, W / 2 - 0.6), hr = this.aabb(l, h0 + 0.8, h1 - 0.2, -hw + 0.8, hw - 0.8), qr = this.aabb(l, r0 + 0.6, r1 - 0.6, ws * (W / 2 - 1), w1 - ws * 0.8);
      const deck = (x, z) => [rr, hr, qr].some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
      const deckY = (x, z) => { const [s, w] = this.loc(l, x, z); return s > t0 && s < wEnd && w * ws > W / 2 - 2.2 && w * ws < W / 2 ? y + 0.45 : y; };
      const spots = li ? [[t0 + 5, 0], [room.s, ws * (W / 2 + 3)], [l.L - 14, 0]] : [[h0 + 8, 0], [t0 + 26, 0], [room.s + 5, 0], [l.L - 8, 0]];
      const c = this.at(l, (h0 + l.L) / 2, 0);
      this.homes.push({ type: 'metro', x: c.x, z: c.z, y, R: 12, deck, deckY, spots: spots.map(([s, w]) => { const q = this.at(l, s, w); return { x: q.x - c.x, z: q.z - c.z, alive: null, respawnAt: 0 }; }) });
    });
    // köşe zemini
    const [A] = this.legs; bx(A, A.L - W / 2, A.L + W / 2, -W / 2, W / 2, y - 0.52, y - 0.001, mats.con);
    this.light = new THREE.PointLight('#ffe8b8', 0, 20, 1.1); this.light2 = new THREE.PointLight('#ffe8b8', 0, 20, 1.1);
    this.g.scene.add(this.light, this.light2);
  }

  // Terk edilmiş vagon: içinde ganimet
  train(l, s, rc, bx, M, li, ws) {
    const y = this.y, Ln = 13, a = rc - 1.35, b = rc + 1.35, col = li ? M.red : M.blue, f = y + 0.45;
    bx(l, s, s + Ln, a, b, y + 0.3, f, M.dark);
    bx(l, s, s + Ln, a, b, f + 2.5, f + 2.7, M.steel);
    const door = ws > 0 ? b : a, far = ws > 0 ? a : b, dt = ws > 0 ? -0.1 : 0.1;
    const side = (w, t, gaps) => {
      let c = s;
      for (const [g0, g1] of gaps.concat([[s + Ln, s + Ln]])) {
        if (g0 > c) { bx(l, c, g0, w, w + t, f, f + 1.0, col); bx(l, c, g0, w, w + t, f + 2.1, f + 2.5, col); bx(l, c, g0, w + t * 0.3, w + t * 0.6, f + 1.0, f + 2.1, M.glass, false); for (let q = c; q <= g0 - 0.1; q += Math.max(1.4, (g0 - c - 0.12) / 2)) bx(l, q, q + 0.12, w, w + t, f + 1.0, f + 2.1, col, false); }
        c = g1;
      }
    };
    side(door, dt, [[s + 2.4, s + 4], [s + 9, s + 10.6]]); side(far, -dt, []);
    for (const e of [s, s + Ln - 0.1]) { bx(l, e, e + 0.1, a, b, f, f + 1.0, col); bx(l, e, e + 0.1, a, b, f + 2.1, f + 2.5, col); }
    for (const q of [s + 0.6, s + 5, s + 6.6, s + 11.2]) bx(l, q, q + 1.2, far - Math.sign(dt) * 0.15, far - Math.sign(dt) * 0.65, f, f + 0.5, M.seat);
    for (const q of [s + 2, s + Ln - 2]) for (const w of [rc - 0.9, rc + 0.9]) bx(l, q - 0.4, q + 0.4, w - 0.12, w + 0.12, y + 0.1, y + 0.32, M.dark, false);
    bx(l, s + Ln / 2 - 1, s + Ln / 2 + 1, rc - 0.1, rc + 0.1, f + 2.42, f + 2.5, M.lampOff, false);
    (this.cars = this.cars || []).push(this.at(l, s + 7.4, rc));
  }

  // Ganimet (dünya kaynaklarının en sonuna eklenir)
  addLoot(world) {
    if (!this.ok) return;
    const rng = mulberry32((world.seed ^ 0x19c0de) >>> 0), y = this.y;
    const add = (t, l, s, w, yy, elite) => { const q = this.at(l, s, w); world.addRes(t, q.x, yy, q.z, rng); const r = world.res[world.res.length - 1]; r.mon = true; if (elite) r.elite = true; };
    this.legs.forEach((l, li) => {
      const h0 = l.run, t0 = h0 + HL, ws = this.rooms[li].w, rs = this.rooms[li].s, rc = -ws * 1.1;
      add('crate', l, h0 + 15.5, -5, y); add('barrel', l, h0 + 14, 5.4, y); add('barrel', l, h0 + 1.4, -5.2, y); add('barrel', l, h0 + 5.8, 5.5, y);
      add('crate', l, t0 + 7 + li * 9 + 8, rc, y + 0.45, li === 1);
      add('crate', l, rs + 2.4, ws * (W / 2 + 5.2), y, true); add('barrel', l, rs - 2.6, ws * (W / 2 + 1.4), y);
      add('barrel', l, t0 + 24 + li * 6, ws * 2.6, y + 0.45); add('barrel', l, l.L - 6, ws * 2.8, y + 0.45);
      add('crate', l, l.L - 9, ws * 2.7, y + 0.45);
    });
  }
  addEnts() {
    if (!this.ok) return;
    const g = this.g, [A, B] = this.legs, y = this.y, a = this.at(A, A.run + 11, 5.2), b = this.at(B, this.rooms[1].s + 0.4, this.rooms[1].w * (W / 2 + 5.4));
    g.ents.add({ type: 'recycler', x: a.x, y, z: a.z, rot: 0, mon: true });
    const c = this.at(B, B.run + 11, -5.4);
    g.ents.add({ type: 'vending', x: c.x, y, z: c.z, rot: B.dz > 0 ? Math.PI / 2 : -Math.PI / 2, mon: true });
    g.ents.add({ type: 'lockedcrate', x: b.x, y, z: b.z, rot: 0, mon: true, locked: true });
  }

  ctx() { return null; }

  update(dt) {
    if (!this.ok) return;
    const g = this.g, P = g.pos, T = g.time.total;
    if (!g.underG) { this.light.intensity = this.light2.intensity = 0; return; }
    // en yakın iki lamba gerçekten aydınlatır
    let a = null, b = null, da = 1e9, db = 1e9;
    for (const l of this.lamps) { const d = Math.hypot(l.x - P.x, l.z - P.z, (l.y - P.y) * 0.5); if (d < da) { b = a; db = da; a = l; da = d; } else if (d < db) { b = l; db = d; } }
    [[this.light, a, da], [this.light2, b, db]].forEach(([li, l, d]) => {
      if (!l || d > 34) { li.intensity = 0; return; }
      const f = l.fl && Math.sin(T * 3.1 + l.x) + Math.sin(T * 17.3 + l.z) > 1.35 ? 0.15 : 1;
      li.position.set(l.x, l.y, l.z); li.intensity = 7 * f * Math.min(1, (34 - d) / 8);
      l.m.material = f < 1 ? this.mats.lampOff : this.mats.lamp;
    });
  }

  // ---------- Yardımcı ----------
  boxGeo(sx, sy, sz) {
    const k = `${sx.toFixed(2)},${sy.toFixed(2)},${sz.toFixed(2)}`;
    if (this.geos[k]) return this.geos[k];
    const g = new THREE.BoxGeometry(sx, sy, sz), uv = g.attributes.uv, S = 2;
    const dim = [[sz, sy], [sz, sy], [sx, sz], [sx, sz], [sx, sy], [sx, sy]];
    if (Math.max(sx, sy, sz) > 1.2 && !(sx < 0.2 || (sz < 0.2 && sy < 1)) && Math.min(sx, sz) > 0.12) for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const o = f * 4 + i; uv.setXY(o, uv.getX(o) * dim[f][0] / S, uv.getY(o) * dim[f][1] / S); }
    this.geos[k] = g;
    return g;
  }
  tileTex(a, b, rough) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.fillStyle = a; x.fillRect(0, 0, 128, 128);
    const r = mulberry32(rough ? 5 : 9);
    if (rough) { for (let i = 0; i < 500; i++) { x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.05)'; x.fillRect(r() * 128, r() * 128, 2 + r() * 8, 1 + r() * 3); } x.strokeStyle = b; x.lineWidth = 2; x.strokeRect(0, 0, 128, 128); for (let i = 0; i < 3; i++) { x.strokeStyle = 'rgba(40,36,30,.3)'; x.lineWidth = 1; let p = r() * 128, q = r() * 128; x.beginPath(); x.moveTo(p, q); for (let k = 0; k < 6; k++) { p += r() * 24 - 12; q += r() * 24; x.lineTo(p, q); } x.stroke(); } }
    else for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) { const v = r(); x.fillStyle = v < 0.08 ? '#8a8474' : `rgba(${v < 0.5 ? '0,0,0' : '255,255,255'},${(Math.abs(v - 0.5) * 0.16).toFixed(3)})`; x.fillRect(i * 32 + (j % 2) * 16, j * 16, 32, 16); x.strokeStyle = b; x.lineWidth = 1.5; x.strokeRect(i * 32 + (j % 2) * 16, j * 16, 32, 16); if ((j % 2) && i === 3) x.strokeRect(-16, j * 16, 32, 16); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }
  signTex(s, bg, w = 256) {
    const c = document.createElement('canvas'); c.width = w; c.height = w === 128 ? 128 : 64; const x = c.getContext('2d');
    x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = '#fff'; x.lineWidth = 4; x.strokeRect(4, 4, c.width - 8, c.height - 8);
    x.fillStyle = '#fff'; x.font = `bold ${w === 128 ? 84 : 36}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, c.width / 2, c.height / 2 + 3);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  // Merdiven ağzında araziyi, bütün metro boyunca su düzlemini delen gölgelendirici
  patchTerrain() {
    const W0 = this.g.world;
    this.cut(W0.terrain.material, this.holes);
    this.cut(W0.waterMat, this.rects.concat(this.legs.map((l) => this.aabb(l, -0.1, l.run + 0.1, -SW - 0.5, SW + 0.5))));
  }
  cut(m, rects) {
    const h = rects.map((r) => new THREE.Vector4(r.x0, r.z0, r.x1, r.z1)), n = h.length;
    m.onBeforeCompile = (s) => {
      s.uniforms.uHoles = { value: h };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vHoleP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHoleP = position.xz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vHoleP;\nuniform vec4 uHoles[${n}];`)
        .replace('void main() {', `void main() {\n  for (int i = 0; i < ${n}; i++) { if (vHoleP.x > uHoles[i].x && vHoleP.x < uHoles[i].z && vHoleP.y > uHoles[i].y && vHoleP.y < uHoles[i].w) discard; }`);
    };
    m.customProgramCacheKey = () => `yaban-holes${n}`;
    m.needsUpdate = true;
  }
}
