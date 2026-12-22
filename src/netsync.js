// Dünya eşitleme: eşya, yapı ve kaynakların ağ üzerinden aynı kalması.
// Yöntem: iki taraf da "son bilinen durum"un bir gölgesini tutar; yalnızca değişen alanlar gönderilir.
import { ENT } from './entities.js';
import { ITEMS } from './items.js';
import { ELEC } from './power.js';
import { setSignText } from './ents2.js';
import { itemSig, cleanItems } from './netutil.js';

export const VEH = { boat: 1, minicopter: 1, rhib: 1, submarine: 1, scrap_heli: 1, balloon: 1, workcart: 1, horse: 1, car: 1 };
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
export const isPiece = (o) => o.type === undefined;
export const keyOf = (o) => { if (!isPiece(o)) return o.nk || o.id; if (o._ki !== o.id) { o._ki = o.id; o._k = 'p' + o.id; } return o._k; };

// ---------- Durum özeti ----------
// Yalnız dolu alanlar yazılır; eksik alan = 0/boş demektir.
export function snapEnt(e) {
  const s = {}, n = e._n || e, t = e.type;
  if (e._u != null) s.u = `${r2(e._u)},${r2(e._v)}`; else { s.x = r2(n.x); s.z = r2(n.z); }
  s.y = r2(e.falling ? e.ground || 0 : n.y);
  if (n.rot) s.rot = r3(n.rot);
  if (VEH[t]) { const p = e._n ? e._n.pit || 0 : e.mesh ? e.mesh.rotation.x : 0; if (Math.abs(p) > 0.004) s.pit = r2(p); if (t === 'workcart') s.cs = r2(e.s || 0); if (e.burning) s.burning = 1; if (e.drv != null) s.drv = e.drv + 1; }
  else if (e.pit) s.pit = r2(e.pit);
  if (e.on) s.on = 1;
  if (e.open) { s.open = 1; if (e.openUntil) s.ou = Math.round(e.openUntil); }
  if (e.hp != null) s.hp = r1(e.hp);
  if (e.text) s.text = String(e.text);
  if (e.own) s.own = e.own;
  if (e.auth) s.auth = e.auth.join(',') || '-';
  if (e.corpse) s.corpse = String(e.corpse);
  if (e.kind) s.kind = e.kind;
  if (e.locked) s.locked = 1;
  if (e.refill) s.refill = Math.round(e.refill);
  if (e.hackUntil) s.hack = r1(e.hackUntil);
  if (e.falling) s.falling = 1;
  if (t === 'planter' && e.crop) { const S = ITEMS[e.crop] && ITEMS[e.crop].seed; s.crop = e.crop; if (e.q) s.q = e.q; if (e.fu) s.fu = 1; if (e.fert > 0) s.fert = Math.ceil(e.fert / 30) * 30; if (S) s.gr = Math.min(20, Math.floor((e.grow || 0) / S.t * 20)) || 0; }
  if (e.powered) s.powered = 1;
  if (e.charge > 0 && ELEC[t]) s.ch = Math.max(1, Math.round(e.charge / (ELEC[t].cap || 1) * 100));
  if (e.sprung > 0) s.sprung = 1;
  if (e.ay) s.ay = r2(e.ay);
  if (e.fl) s.fl = 1;
  if (e.unpaid) s.unpaid = 1;
  return s;
}
export function snapPiece(p) {
  const s = { g: p.g, hp: r1(p.hp) };
  if (p.open) s.open = 1;
  if (p.lock) { s.lk = 1; s.la = (p.la || [0]).join(',') || '-'; }
  if (p.own) s.own = p.own;
  return s;
}
export const snapOf = (o) => (isPiece(o) ? snapPiece(o) : snapEnt(o));
const pids = (v) => String(v || '').split(',').filter((x) => /^\d{1,6}$/.test(x)).map(Number);

// Tam kayıt (yeni eşya ya da katılan oyuncu için)
export function recOf(o) {
  if (isPiece(o)) return { k: keyOf(o), t: o.t, p: [r3(o.x), r3(o.y), r3(o.z), o.yb == null ? null : r3(o.yb), o.o || 0], f: snapPiece(o) };
  const r = { k: keyOf(o), t: o.type, f: snapEnt(o) };
  if (o.mon) r.m = 1;
  if (o.falling) r.y0 = r1(o.y);
  if (o.inv && !o.inv.isEmpty()) r.i = o.inv.s.map((x) => x || 0);
  return r;
}

// ---------- Durumu uygula ----------
const POS = { x: 1, y: 1, z: 1, rot: 1, pit: 1, u: 1, cs: 1 };
export const isPos = (k) => POS[k] === 1;

export function applyEnt(g, e, f) {
  const M = g.ents.mats, led = (on) => { if (e.led) e.led.material = on ? M.greenGlow : M.redGlow; };
  let pos = false;
  for (const k in f) {
    const v = f[k];
    if (POS[k]) { pos = true; continue; }
    switch (k) {
      case 'on': e.on = !!v; if (e.type === 'fusebox') led(v); break;
      case 'open': e.open = !!v; if (e.type === 'mondoor' && e.reader && e.reader.led) e.reader.led.material = v ? M.greenGlow : M.redGlow; break;
      case 'ou': e.openUntil = v || 0; break;
      case 'hp': e.hp = v == null ? (e.hp == null ? undefined : 0) : v; break;
      case 'text': setSignText(e, v || ''); break;
      case 'own': e.own = v || undefined; break;
      case 'auth': e.auth = v ? pids(v) : undefined; break;
      case 'corpse': e.corpse = v || undefined; break;
      case 'kind': if (v) e.kind = v; break;
      case 'locked': e.locked = !!v; if (e.type === 'lockedcrate' || (e.type === 'hackcrate' && !v)) led(!v); break;
      case 'refill': e.refill = v || 0; break;
      case 'hack': e.hackUntil = v || 0; break;
      case 'falling': if (v) e.falling = true; break; // iniş bu cihazda canlandırılır
      case 'crop': if (e.crop !== (v || null)) { e.crop = v || null; e.grow = 0; } break;
      case 'q': e.q = v || 0; break;
      case 'fu': e.fu = v || 0; break;
      case 'fert': e.fert = v || 0; break;
      case 'gr': break;
      case 'powered': e.powered = !!v; break;
      case 'ch': e.charge = (v || 0) / 100 * ((ELEC[e.type] && ELEC[e.type].cap) || 0); break;
      case 'sprung': e.sprung = v ? 20 : 0; if (g.jaws) g.jaws(e); break;
      case 'ay': e.ay = v || 0; break;
      case 'fl': e.fl = v || 0; break;
      case 'burning': e.burning = !!v; break;
      case 'unpaid': e.unpaid = !!v; if (e.type === 'cupboard' && e.fire) e.fire.visible = !v; break;
      case 'drv': e.drv = v ? v - 1 : null; break;
      default: break;
    }
  }
  if (own(f, 'gr') && e.crop) { const S = ITEMS[e.crop] && ITEMS[e.crop].seed, G = f.gr || 0; if (S && Math.abs(Math.floor((e.grow || 0) / S.t * 20) - G) > 1) e.grow = (G + 0.2) / 20 * S.t; }
  if (!pos) return;
  const val = (k, cur) => (own(f, k) ? f[k] || 0 : cur || 0);
  if (own(f, 'cs')) e.s = f.cs || 0;
  if (own(f, 'u')) {
    if (f.u) { const [u, v] = String(f.u).split(',').map(Number); e._u = u || 0; e._v = v || 0; if (g.sea && g.sea.ship) { const q = g.sea.w(e._u, e._v); e.x = q.x; e.z = q.z; } } else { delete e._u; delete e._v; }
  }
  if (VEH[e.type]) {
    const c = e._n || { x: e.x, y: e.y, z: e.z, rot: e.rot || 0, pit: e.mesh ? e.mesh.rotation.x : 0 };
    e._n = { x: val('x', c.x), y: val('y', c.y), z: val('z', c.z), rot: val('rot', c.rot), pit: val('pit', c.pit) };
    return;
  }
  if (e._u == null) { e.x = val('x', e.x); e.z = val('z', e.z); }
  if (e.falling) { e.ground = val('y', e.ground); } else e.y = val('y', e.y);
  e.rot = val('rot', e.rot);
  if (e.mesh) { e.mesh.position.set(e.x, e.y, e.z); if (e.type !== 'arrow') e.mesh.rotation.y = e.rot; }
}

export function applyPiece(g, p, f) {
  const B = g.building; let re = false;
  if (own(f, 'g') && f.g && f.g !== p.g) { p.g = f.g; re = true; }
  if (own(f, 'hp')) p.hp = f.hp || 0;
  if (own(f, 'own')) p.own = f.own || undefined;
  if (own(f, 'lk')) { p.lock = f.lk ? p.lock || '****' : null; re = true; }
  if (own(f, 'la')) p.la = pids(f.la);
  if (own(f, 'open') && !!f.open !== !!p.open) { B.toggleDoor(p); re = false; }
  if (re) B.makeMesh(p);
}

export function fillInv(inv, items) { inv.load(cleanItems(items || [], inv.size)); }

export function makeObj(g, rec) {
  const f = rec.f || {};
  if (rec.p) {
    const [x, y, z, yb, o] = rec.p, q = { t: rec.t, x, y, z, o: o || 0, g: f.g, hp: f.hp, open: !!f.open, lock: f.lk ? '****' : null, la: f.la ? pids(f.la) : undefined, own: f.own || undefined };
    if (yb != null) q.yb = yb;
    if (rec.k) q.id = Number(String(rec.k).slice(1));
    return g.building.add(q);
  }
  if (!own(ENT, rec.t)) return null;
  const o = { type: rec.t, x: f.x || 0, y: f.y || 0, z: f.z || 0, rot: f.rot || 0 };
  if (typeof rec.k === 'number') o.id = rec.k;
  if (rec.m) o.mon = true;
  for (const k of ['kind', 'text', 'corpse', 'own', 'hp']) if (f[k]) o[k] = f[k];
  for (const k of ['on', 'open', 'locked', 'falling']) if (f[k]) o[k] = true;
  if (f.pit && !VEH[rec.t]) o.pit = f.pit;
  if (f.auth) o.auth = pids(f.auth);
  if (o.falling) { o.ground = o.y; o.y = rec.y0 || o.y; }
  if (f.cs) o.s = f.cs;
  if (f.u) { const [u, v] = String(f.u).split(',').map(Number); if (g.sea && g.sea.ship) { const q = g.sea.w(u, v); o.x = q.x; o.z = q.z; } }
  const e = g.ents.add(o);
  applyEnt(g, e, f);
  if (e._n) { Object.assign(e, { x: e._n.x, y: e._n.y, z: e._n.z, rot: e._n.rot }); if (e.mesh) { e.mesh.position.set(e.x, e.y, e.z); e.mesh.rotation.set(e._n.pit || 0, e.rot, 0, 'YXZ'); } }
  if (e.inv && rec.i) fillInv(e.inv, rec.i);
  return e;
}

// ---------- Gölge ----------
export class WorldSync {
  constructor(g) {
    this.g = g;
    this.sh = new Map();     // anahtar → { s: durum, i: [yuva imzaları] | null }
    this.map = new Map();    // anahtar → nesne
    this.force = new Map();  // anahtar → Set(alan ya da '#yuva'): değişmese de gönder
    this.conts = new Set();  // açılmış kaynak sandıkları
    this.tick = 0;
  }
  *objs() { for (const e of this.g.ents.list) yield e; for (const p of this.g.building.pieces) yield p; }
  index() { const m = this.map; m.clear(); for (const o of this.objs()) m.set(keyOf(o), o); return m; }
  byKey(k) {
    let o = this.map.get(k); if (o && keyOf(o) === k) return o;
    if (typeof k === 'string' && k[0] === 'r') { const r = this.g.world.res[Number(k.slice(1))]; return r && r.cont ? r.cont : null; }
    o = typeof k === 'string' && k[0] === 'p' ? this.g.building.pieces.find((p) => keyOf(p) === k) : this.g.ents.list.find((e) => keyOf(e) === k);
    if (o) this.map.set(k, o);
    return o || null;
  }
  mark(k, f) { let s = this.force.get(k); if (!s) this.force.set(k, s = new Set()); s.add(f); }
  sigs(inv) { return inv.s.map(itemSig); }
  // Şu anki durumu gölge olarak kabul et
  remember(o) { this.sh.set(keyOf(o), { s: snapOf(o), i: o.inv ? this.sigs(o.inv) : null }); }
  reset() { this.sh.clear(); this.index(); for (const o of this.objs()) this.remember(o); }
  all() { const L = []; for (const o of this.objs()) L.push(recOf(o)); return L; }

  // İki durum arasındaki fark (yalnız `only` alanları); yoksa null. Silinen alan null olur.
  static diff(a, b, only) {
    let d = null;
    const put = (k, v) => { (d || (d = {}))[k] = v; };
    for (const k in b) if ((!only || only[k]) && a[k] !== b[k] && (a[k] || b[k])) put(k, b[k]);
    for (const k in a) if ((!only || only[k]) && !own(b, k) && a[k]) put(k, null);
    return d;
  }

  // Sunucu: gölgeye göre bütün değişiklikler. near(x,z): yakında oyuncu var mı (sandık içleri daha sık bakılır)
  collect(near, origin) {
    const g = this.g, out = { e: [], ne: [], de: [], i: [] }, seen = this.index(); this.tick++;
    for (const [k, o] of seen) {
      const h = this.sh.get(k);
      if (!h) { const rec = recOf(o), c = origin && origin.get(k); if (c) { rec.c = c; origin.delete(k); } out.ne.push(rec); this.remember(o); this.force.delete(k); continue; }
      const fo = this.force.get(k), P = isPiece(o);
      // Büyük üsler telefonu yormasın: parça yalnız ham alanları değiştiyse, uzaktaki eşya 5 adımda bir özetlenir
      if (P) { if (!fo && h.g === o.g && h.hp === o.hp && h.op === o.open && h.lk === o.lock && h.la === o.la && h.ln === (o.la ? o.la.length : 0) && h.own === o.own) continue; h.g = o.g; h.hp = o.hp; h.op = o.open; h.lk = o.lock; h.la = o.la; h.ln = o.la ? o.la.length : 0; h.own = o.own; }
      const nr = !P && near(o.x, o.z);
      if (!P && !fo && !nr && o.drv == null && !o.falling && (this.tick + (o.id || 0)) % 5) continue;
      const s = snapOf(o);
      let d = WorldSync.diff(h.s, s);
      if (fo) for (const f of fo) if (f[0] !== '#') { d = d || {}; d[f] = own(s, f) ? s[f] : null; }
      if (d) { out.e.push([k, d]); h.s = s; }
      if (o.inv && (fo || o.on || (this.tick + (o.id || 0)) % 15 === 0 || nr)) this.invDiff(k, o.inv, h, fo, out.i);
      if (fo) this.force.delete(k);
    }
    for (const k of this.sh.keys()) if (!seen.has(k) && !(typeof k === 'string' && k[0] === 'r')) { out.de.push(k); }
    for (const k of out.de) { this.sh.delete(k); this.force.delete(k); }
    // kaynak sandıkları
    for (const r of this.conts) {
      const k = 'r' + r.id;
      if (!r.cont || !r.alive) { this.conts.delete(r); this.sh.delete(k); this.force.delete(k); continue; }
      let h = this.sh.get(k); if (!h) { h = { s: {}, i: this.sigs(r.cont.inv) }; this.sh.set(k, h); }
      this.invDiff(k, r.cont.inv, h, this.force.get(k), out.i); this.force.delete(k);
    }
    // kaynaklar (ağaç, kaya, varil…)
    if (g.world.dirty.size) { out.r = []; for (const r of g.world.dirty) out.r.push(r.fd != null && !r.alive ? [r.id, 0, r2(r.fd)] : [r.id, r.alive ? r2(r.amt) : 0]); g.world.dirty.clear(); }
    return out;
  }
  invDiff(k, inv, h, fo, out) {
    let ch = null; if (!h.i) h.i = inv.s.map(() => '');
    for (let n = 0; n < inv.s.length; n++) { const q = itemSig(inv.s[n]); if (q !== h.i[n] || (fo && fo.has('#' + n))) { h.i[n] = q; (ch || (ch = [])).push([n, inv.s[n] || 0]); } }
    if (ch) out.push([k, ch]);
  }
}
