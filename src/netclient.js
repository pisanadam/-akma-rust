// İstemci tarafı: başka bir cihazdaki dünyaya bağlanma ve o dünyayı burada yaşatma.
// Kendi yaptıkların hemen görünür; sunucu onaylar ya da düzeltir.
import * as THREE from 'three';
import { NetBase, TICK } from './netbase.js';
import { cleanState, cleanInfo } from './netplayer.js';
import { VEH, keyOf, recOf, makeObj, applyEnt, applyPiece, snapOf, isPiece, isPos, fillInv, WorldSync } from './netsync.js';
import { PROTO, safeParse, safeStr, isObj, isNum, num, int, hasItem, cleanItem, cleanItems, cleanSelf, itemSig, sha256 } from './netutil.js';
import { cleanName, playerName, playerSecret } from './profile.js';
import { ITEMS, Inventory } from './items.js';
import { ANIMALS, buildModel } from './animals.js';
import { GRADES, DOORLIKE } from './building.js';
import { RT } from './world.js';
import { ENT } from './entities.js';
import { glide } from './events.js';
import { sfx } from './audio.js';

const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const f2 = (v) => Math.round(v * 100) / 100;

export const REASONS = {
  ver: 'Oyun sürümleri farklı. İki cihazda da son sürüm olmalı.', bad: 'Kimlik doğrulanamadı.', ban: 'Bu sunucuda yasaklısın.', full: 'Sunucu dolu.', pass: 'Şifre yanlış.',
  deny: 'Sunucu sahibi isteğini reddetti.', late: 'Sunucu sahibi isteğe yanıt vermedi.', kick: 'Sunucudan çıkarıldın', end: 'Sunucu kapatıldı.',
  net: 'Sunucuya ulaşılamadı. Adresi, portu ve sunucunun açık olduğunu kontrol et.', lost: 'Bağlantı koptu.', slow: 'Sunucu yanıt vermiyor.', noworld: 'Adreste sunucu var ama açık bir dünya yok.', other: 'Bu adreste bir YABAN sunucusu yok.',
};

// ---------- Bağlanma ----------
// cb: { state(ad, bilgi), world(ileti), fail(neden, ek) }
export class Joiner {
  constructor(addr, pass, cb) {
    this.addr = addr; this.pass = pass; this.cb = cb; this.q = []; this.done = false; this.client = null; this.opened = false;
    let ws; try { ws = new WebSocket(`ws://${addr.ip}:${addr.port}/`); } catch (e) { setTimeout(() => this.fail('net'), 0); return; }
    this.ws = ws; this.to = setTimeout(() => this.fail(this.opened ? 'slow' : 'net'), 9000);
    ws.onopen = () => { this.opened = true; };
    ws.onmessage = (e) => { if (typeof e.data === 'string') this.on(e.data); };
    ws.onclose = (e) => this.closed(e.code);
    ws.onerror = () => {};
    cb.state('connect');
  }
  send(m) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); }
  on(t) {
    if (this.client) { this.client.onText(t); return; }
    if (this.done) { this.q.push(t); return; }
    const m = safeParse(t, 6e7); if (!isObj(m)) return;
    if (m.t === 'hi') {
      this.title = safeStr(m.name, 24); this.mode = m.mode;
      if (m.v !== PROTO) { this.fail('ver'); return; }
      if (m.mode === 'pass' && !this.pass) { clearTimeout(this.to); this.nonce = m; this.cb.state('pass', this.title); return; }
      this.hello(m);
    } else if (m.t === 'wait') { clearTimeout(this.to); this.to = setTimeout(() => this.fail('late'), 100000); this.cb.state('wait', this.title); } else if (m.t === 'no') this.fail(own(REASONS, m.r) ? m.r : 'lost', safeStr(m.x || '', 60)); else if (m.t === 'world') { clearTimeout(this.to); this.done = true; this.cb.state('load', this.title); this.cb.world(m, this); }
  }
  withPass(p) { this.pass = p; if (this.nonce) this.hello(this.nonce); }
  hello(m) {
    this.cb.state('hello', this.title); clearTimeout(this.to); this.to = setTimeout(() => this.fail('slow'), 60000);
    this.send({ t: 'hello', v: PROTO, name: playerName(), key: sha256(playerSecret() + '|' + safeStr(m.id, 40)), ph: this.pass ? sha256(String(this.pass) + m.nonce) : '' });
  }
  closed(code) {
    if (this.dead) return;
    const r = code === 4004 ? 'noworld' : code === 4001 ? 'end' : code === 4003 ? 'kick' : this.opened ? 'lost' : 'net';
    if (this.client) { this.dead = true; this.client.lost(r); } else this.fail(r);
  }
  fail(r, x) { if (this.dead) return; this.dead = true; clearTimeout(this.to); try { if (this.ws) { this.ws.onclose = null; this.ws.close(); } } catch (e) { /* */ } this.cb.fail(r, x || ''); }
  cancel() { this.dead = true; clearTimeout(this.to); try { if (this.ws) { this.ws.onclose = null; this.ws.close(); } } catch (e) { /* */ } }
}

// Sunucudan gelen dünya bilgisini oyunun beklediği hâle getir
export function worldArgs(w) {
  const M = isObj(w.meta) ? w.meta : {}, d = isObj(w.data) ? w.data : {}, T = isObj(d.time) ? d.time : {};
  const meta = { id: 'net', name: safeStr(M.name, 24), seed: int(M.seed, -4294967296, 4294967296, 1), size: int(M.size, 100, 3000, 480), density: M.density, difficulty: ['easy', 'normal', 'hard'].includes(M.difficulty) ? M.difficulty : M.difficulty, mode: M.mode === 'creative' ? 'creative' : 'survival', research: !!M.research, net: true };
  const data = { v: 1, time: { total: num(T.total, 0, 1e9), day: num(T.day, 0, 1, 0.3) }, mons: Array.isArray(d.mons) ? d.mons.filter(isObj) : undefined, metro: d.metro || undefined, rail: Array.isArray(d.rail) ? d.rail : 0, weather: d.weather, res: Array.isArray(d.res) ? d.res : [], pieces: [], ents: [] };
  if (d.fresh) { data.fresh = 1; data.near = Array.isArray(d.near) && d.near.every(isNum) ? d.near : null; } else Object.assign(data, cleanSelf(d));
  return { meta, data };
}

export class Client extends NetBase {
  constructor(g, j, w) {
    super({ pvp: w.pvp, max: w.max, name: w.name });
    this.j = j; this.addr = j.addr; g.isClient = true;
    this.pend = new Map(); this.seq = 0; this.ops = []; this.gone = new Set(); this.known = new Map(); this.selfSig = ''; this.selfT = 1.5; this.selfAll = 20; this.lastMsg = performance.now(); this.pingT = 0; this.ping = null; this.last = null;
    this.bind(g, int(w.pid, 1, 1e7, 1));
    this.load(w);
    j.client = this;
    this.send({ t: 'rdy' });
    for (const t of j.q.splice(0)) this.onText(t);
    if (w.me && w.me !== playerName()) this.system(`Bu sunucuda adın: ${w.me}`);
    this.sendSelf(true);
  }
  send(m) { this.j.send(m); }
  buffered() { return this.j.ws ? this.j.ws.bufferedAmount : 0; }

  load(w) {
    const g = this.g, S = this.sync; S.index();
    const keep = new Set();
    for (const rec of Array.isArray(w.objs) ? w.objs : []) {
      if (!isObj(rec) || !isObj(rec.f)) continue;
      try {
        const o = S.map.get(rec.k);
        if (o) { keep.add(o); this.setState(o, rec, true); } else { const n = makeObj(g, rec); if (n) keep.add(n); }
      } catch (e) { console.error('eşya kurulamadı', rec && rec.t, e); }
    }
    for (const e of g.ents.list.slice()) if (!keep.has(e)) g.ents.remove(e);
    g.ents.nextId = g.building.nextId = 1e9;
    for (const r of g.world.res) this.known.set(r.id, r.alive ? r.amt : 0);
    g.world.dirty.clear();
    if (Array.isArray(w.ev)) this.bosses(w.ev);
    if (isNum(w.windA)) g.weather.windA = w.windA;
    this.wst = g.weather.state; this.day = g.time.day; this.dayT = g.time.total;
    this.roster(w.L); this.players(w.P); this.infos(w.Q);
    S.reset(); for (const o of S.objs()) if (o.inv) this.shade(keyOf(o), o.inv);
  }
  // Tam kaydı var olan nesneye uygula
  setState(o, rec, snap) {
    const d = WorldSync.diff(snapOf(o), rec.f); if (d) { if (isPiece(o)) applyPiece(this.g, o, d); else applyEnt(this.g, o, d); }
    if (snap && o._n) { Object.assign(o, { x: o._n.x, y: o._n.y, z: o._n.z, rot: o._n.rot }); o._n = null; o.mesh.position.set(o.x, o.y, o.z); }
    if (o.inv) fillInv(o.inv, rec.i);
  }

  // ---------- Yerel değişiklikleri gönder ----------
  op(...o) { this.ops.push(o); }
  hold(k, f) { this.pend.set(k + '|' + f, this.seq + 1); }
  held(k, f) { return this.pend.has(k + '|' + f); }
  flush() {
    const g = this.g, S = this.sync, seen = S.index();
    // yeni ve değişen
    for (const [k, o] of seen) {
      const h = S.sh.get(k);
      if (!h) { this.op('a', recOf(o)); S.remember(o); if (o.inv) this.shade(k, o.inv); continue; }
      const s = h.s; let d = null;
      const cmp = (f, v) => { if ((v || 0) !== (s[f] || 0)) { (d || (d = {}))[f] = v || 0; if (v) s[f] = v; else delete s[f]; this.hold(k, f); } };
      if (isPiece(o)) {
        cmp('g', o.g); cmp('open', o.open ? 1 : 0); if (Math.abs((o.hp || 0) - (s.hp || 0)) > 0.06) cmp('hp', Math.round(o.hp * 10) / 10);
        const lk = o.lock ? 1 : 0; if (lk !== (s.lk || 0)) { (d || (d = {})).lock = o.lock || 0; if (lk) s.lk = 1; else delete s.lk; this.hold(k, 'lk'); this.hold(k, 'la'); }
      } else {
        cmp('on', o.on ? 1 : 0); cmp('open', o.open ? 1 : 0); cmp('text', o.text); if (o.hp != null && Math.abs(o.hp - (s.hp || 0)) > 0.06) cmp('hp', Math.round(o.hp * 10) / 10);
        if (o.type === 'planter') { const was = s.crop; cmp('crop', o.crop); if ((was || 0) !== (s.crop || 0)) { d.q = o.q || 0; s.q = o.q || 0; for (const f of ['q', 'fu', 'gr']) this.hold(k, f); } }
        if (VEH[o.type]) cmp('drv', o.drv != null ? o.drv + 1 : 0);
      }
      if (d) this.op('e', k, d);
    }
    // sandıklar: açık olan, az önce kapanan, bindiğin araç
    const c = g.hud.container && g.hud.container.inv ? g.hud.container : null;
    for (const o of new Set([c, this.last, g.boat])) if (o && o.inv) {
      const k = o.res ? 'r' + o.res.id : keyOf(o), h = S.sh.get(k); if (!h || !h.i || (o.res && o.res.cont !== o)) continue;
      let L = null; o.inv.s.forEach((x, n) => { const q = itemSig(x); if (q !== h.i[n]) { (L || (L = [])).push([n, h.v ? h.v[n] : 0, x ? Object.assign({}, x) : 0]); h.i[n] = q; h.v[n] = x ? Object.assign({}, x) : 0; this.hold(k, '#' + n); } });
      if (L) this.op('i', k, L);
    }
    this.last = c;
    // silinen
    for (const k of S.sh.keys()) if (!seen.has(k) && !(typeof k === 'string' && k[0] === 'r')) { S.sh.delete(k); this.gone.add(k); this.op('d', k); }
    // kaynaklar
    for (const r of g.world.dirty) { const a = r.alive ? r.amt : 0, was = this.known.get(r.id) || 0; if (a < was) { this.op('r', r.id, f2(was - a), r.fd != null ? f2(r.fd) : null, r.alive ? 0 : 1); this.known.set(r.id, a); if (!r.alive) S.sh.delete('r' + r.id); } }
    g.world.dirty.clear();
    if (g.creative) {
      if (g.weather.state !== this.wst) { this.wst = g.weather.state; this.op('env', 'w', this.wst); }
      let dd = Math.abs(g.time.day - this.day); dd = Math.min(dd, 1 - dd); if (dd > 0.02) this.op('env', 'day', f2(g.time.day)); this.day = g.time.day;
    }
    if (this.ops.length) { this.send({ t: 'o', s: ++this.seq, o: this.ops }); this.ops = []; }
  }
  // Envanter gölgesi: eşya kopyaları da tutulur ("önceki hâl" sunucuya bildirilir)
  shade(k, inv) { let h = this.sync.sh.get(k); if (!h) this.sync.sh.set(k, h = { s: {}, i: null }); h.i = inv.s.map(itemSig); h.v = inv.s.map((x) => (x ? Object.assign({}, x) : 0)); }

  // ---------- Gelen ----------
  onText(t) {
    this.lastMsg = performance.now(); if (this.closed) return;
    const m = safeParse(t, 6e7); if (!isObj(m)) return;
    try {
      if (m.t === 'b') this.onB(m); else if (m.t === 'm') this.onM(m); else if (m.t === 'pong') this.ping = Math.max(0, performance.now() - num(m.x, 0, 1e12)); else if (m.t === 'no') this.lost(own(REASONS, m.r) ? m.r : 'lost', safeStr(m.x || '', 60));
    } catch (e) { console.error('ağ iletisi', m.t, e); }
  }
  onB(m) {
    const g = this.g, S = this.sync, A = (x) => (Array.isArray(x) ? x : []);
    this.flush();
    const ak = isObj(m.ak) ? m.ak[g.pid] : 0; if (ak) for (const [k, s] of this.pend) if (s <= ak) this.pend.delete(k);
    if (isNum(m.T)) { const d = m.T - g.time.total; g.time.total += Math.abs(d) > 1.5 ? d : d * 0.3; }
    if (isNum(m.D)) { g.time.day = m.D; this.day = m.D; }
    for (const k of A(m.de)) this.drop(k);
    for (const r of A(m.ne)) if (isObj(r) && isObj(r.f)) this.fresh(r);
    for (const q of A(m.e)) if (Array.isArray(q) && isObj(q[1])) this.fields(q[0], q[1]);
    for (const q of A(m.i)) if (Array.isArray(q)) this.slots(q[0], A(q[1]));
    for (const q of A(m.r)) if (Array.isArray(q)) this.resource(q);
    if (m.P) this.players(m.P);
    if (m.L) this.roster(m.L);
    if (m.Q) this.infos(m.Q);
    if (Array.isArray(m.ev)) this.bosses(m.ev);
    if (Array.isArray(m.w)) { if (m.w[0] !== g.weather.state && ['clear', 'cloudy', 'rain', 'storm', 'fog'].includes(m.w[0])) g.weather.set(m.w[0]); this.wst = g.weather.state; if (isNum(m.w[1])) g.weather.windA = m.w[1]; }
    for (const q of A(m.fx)) if (Array.isArray(q) && q[0] !== g.pid) { try { this.playFx(q.slice(1)); } catch (e) { console.error('efekt', q[1], e); } }
    for (const q of A(m.c)) if (Array.isArray(q)) { if (q[0] === -2) { this.pvp = q[2] === '1'; continue; } g.hud.chatAdd(q[0] < 0 ? null : q[1], q[2], q[0] < 0 ? String(q[1]).replace(/[^a-z]/g, '') : ''); if (q[0] >= 0 && q[0] !== g.pid) sfx('msg', 0.4); }
  }
  drop(k) {
    const S = this.sync, o = S.byKey(k); S.sh.delete(k); S.map.delete(k); this.gone.delete(k); if (!o) return;
    if (isPiece(o)) this.g.building.remove(o); else this.g.ents.remove(o);
  }
  fresh(r) {
    const g = this.g, S = this.sync, c = Array.isArray(r.c) && r.c[0] === g.pid ? r.c[1] : null;
    if (c != null) {
      // kendi koyduğum: geçici numarayı gerçeğiyle değiştir
      const o = S.byKey(c), h = S.sh.get(c); S.sh.delete(c); S.map.delete(c); this.gone.delete(c);
      if (!o) { this.gone.add(r.k); return; }
      o.id = typeof r.k === 'string' ? Number(r.k.slice(1)) : r.k; S.map.set(r.k, o); if (h) S.sh.set(r.k, h);
      for (const [k, s] of [...this.pend]) if (k.startsWith(c + '|')) { this.pend.delete(k); this.pend.set(r.k + k.slice(String(c).length), s); }
      const d = WorldSync.diff(snapOf(o), r.f); if (d) this.fields(r.k, d);
      if (o.inv) { const L = []; for (let n = 0; n < o.inv.s.length; n++) L.push([n, r.i ? r.i[n] || 0 : 0]); this.slots(r.k, L); }
      return;
    }
    if (S.byKey(r.k)) return;
    const o = makeObj(g, r); if (!o) return; S.map.set(r.k, o); S.remember(o); if (o.inv) this.shade(r.k, o.inv);
  }
  fields(k, f) {
    const g = this.g, S = this.sync, o = S.byKey(k), h = S.sh.get(k); if (!o || !h || (typeof k === 'string' && k[0] === 'r')) return;
    const mine = o === g.boat && !g.seat, d = {};
    for (const q in f) {
      if (this.held(k, q)) continue;
      if (mine && (isPos(q) || q === 'burning')) continue;
      if (q === 'drv' && mine && f[q] !== g.pid + 1) { g.boat = null; g.boatV = 0; g.pos.y += 0.3; g.hud.notify('Bu aracı başkası kullanıyor', 'warn'); }
      d[q] = f[q]; if (f[q]) h.s[q] = f[q]; else delete h.s[q];
    }
    if (isPiece(o)) applyPiece(g, o, d); else { applyEnt(g, o, d); if (own(d, 'kind') || own(d, 'locked') || own(d, 'crop')) g.ctxT = 0; }
  }
  slots(k, L) {
    const g = this.g, o = this.sync.byKey(k); if (!o || !o.inv) return;
    let h = this.sync.sh.get(k); if (!h || !h.v) { this.shade(k, o.inv); h = this.sync.sh.get(k); }
    let ch = false;
    for (const q of L) {
      const n = Array.isArray(q) ? int(q[0], -1, 200, -1) : -1; if (n < 0 || n >= o.inv.s.length || this.held(k, '#' + n)) continue;
      const it = q[1] ? cleanItem(q[1]) : null, s = itemSig(it); if (itemSig(o.inv.s[n]) !== s) { o.inv.s[n] = it; ch = true; }
      h.i[n] = s; h.v[n] = it ? Object.assign({}, it) : 0;
    }
    if (ch) g.onContainerChanged(o);
  }
  resource([id, amt, fd]) {
    const g = this.g, W = g.world, r = W.res[id]; if (!r || !isNum(amt)) return;
    this.known.set(id, amt);
    if (amt > 0) { if (!r.alive) W.revive(r); r.amt = amt; } else if (r.alive) {
      if (r.cont) { const c = r.cont; r.cont = null; this.sync.sh.delete('r' + id); if (g.hud.container === c) { c.res = null; g.hud.close(); } }
      W.deplete(r, g.time.total, isNum(fd) ? fd : undefined);
      if (r.kind === 'barrel') g.particles.burst(new THREE.Vector3(r.x, r.y + 0.5, r.z), '#2f5a7a', 10);
    }
    W.dirty.delete(r);
  }
  roster(L) {
    if (!Array.isArray(L)) return; const seen = new Set();
    for (const q of L) if (Array.isArray(q) && isNum(q[0])) { seen.add(q[0]); this.names.set(q[0], { name: cleanName(q[1]), ping: isNum(q[2]) ? q[2] : null }); const p = this.pl.get(q[0]); if (p) p.name = this.names.get(q[0]).name; }
    for (const k of [...this.names.keys()]) if (!seen.has(k)) { this.names.delete(k); this.dropPlayer(k); }
  }
  players(P) {
    if (!Array.isArray(P)) return;
    for (const q of P) {
      if (!Array.isArray(q) || q[0] === this.g.pid || !isNum(q[0])) continue; const a = cleanState(q.slice(1)); if (!a) continue;
      let p = this.pl.get(q[0]); if (!p) { if (!this.names.has(q[0])) continue; p = this.addPlayer(q[0], this.names.get(q[0]).name); if (this.lateInfo && this.lateInfo[q[0]]) p.setInfo(this.lateInfo[q[0]]); }
      const first = !p.seen; p.push(a); if (first) this._pl = null;
    }
  }
  infos(Q) { if (!isObj(Q)) return; this.lateInfo = this.lateInfo || {}; for (const k in Q) { const i = cleanInfo(Q[k]); if (!i) continue; this.lateInfo[k] = i; const p = this.pl.get(Number(k)); if (p) p.setInfo(i); } }
  bosses(ev) {
    const g = this.g, ok = (a, n) => (Array.isArray(a) && a.length >= n && a.every(isNum) ? a : 0);
    g.attackHeli.mirror(ok(ev[0], 5)); g.hack.mirror(ok(ev[1], 4)); g.tank.mirror(ok(ev[2], 6)); g.sea.mirror(ok(ev[3], 4));
  }

  onM(m) {
    const g = this.g, X = g.animals;
    this.flush();
    for (const q of Array.isArray(m.a) ? m.a : []) {
      if (!Array.isArray(q) || !q.slice(0, 8).every(isNum)) continue;
      let a = this.an(q[0]);
      if (!a) { if (!own(ANIMALS, q[8])) continue; a = Object.assign({ nid: q[0], type: q[8], D: ANIMALS[q[8]], x: q[1], y: q[2], z: q[3], yaw: q[4], hp: q[7], state: 'wander', t: 0, tx: 0, tz: 0, speed: 0, phase: 0, atk: 1, hurt: 0, aggro: 0, dead: false, deadT: 0 }, buildModel(q[8])); a.g.position.set(a.x, a.y, a.z); g.scene.add(a.g); X.list.push(a); if (q[6] & 1) a.deadT = 1; }
      a.n = { x: q[1], y: q[2], z: q[3], yaw: q[4] }; a.speed = Math.max(0, Math.min(30, q[5])); a.hp = q[7]; a.dead = !!(q[6] & 1); a.see = !!(q[6] & 2); a.hot = !!(q[6] & 4); if (a.dead) a.speed = 0;
    }
    for (const id of Array.isArray(m.da) ? m.da : []) { const a = this.an(id); if (a) X.remove(a); }
    for (const q of Array.isArray(m.m) ? m.m : []) if (Array.isArray(q)) { try { this.direct(q); } catch (e) { console.error('ileti', q[0], e); } }
  }
  an(id) { return this.g.animals.list.find((a) => a.nid === id); }
  direct(q) {
    const g = this.g, S = this.sync;
    switch (q[0]) {
      case 'dm': { const s = isObj(q[5]) ? q[5] : null, by = !s || s.by == null ? undefined : s.n ? safeStr(s.by, 30) : s.by === g.pid ? g : this.byId(s.by) || { pid: s.by }; g.damage(num(q[1], 0, 2000), !!q[2], !!q[3], String(q[4] || ''), s ? { head: !!s.h, pierce: !!s.p, fire: num(s.f, 0, 10), by } : null); break; }
      case 'n': this.playFx(q); break;
      case 'gv': this.gain(q[1]); break;
      case 'cr': g.credit(String(q[1]), q[2], q[3]); break;
      case 'oc': {
        const r = g.world.res[q[1]]; if (!r || !r.alive || Math.hypot(r.x - g.pos.x, r.z - g.pos.z) > 5 || g.dead) break;
        if (!r.cont) r.cont = { type: 'crate', inv: new Inventory(8), x: r.x, y: r.y, z: r.z, ephemeral: true, res: r };
        fillInv(r.cont.inv, q[2]); this.shade('r' + r.id, r.cont.inv); g.controls.exitLock(); g.hud.open('cont', r.cont); sfx('door'); break;
      }
      case 'op': { const e = S.byKey(q[1]); if (e && e.inv && !g.dead && Math.hypot(e.x - g.pos.x, e.z - g.pos.z) < 5) { g.controls.exitLock(); g.hud.open('cont', e); sfx('door'); } break; }
      case 'fix': for (const [id, n] of Array.isArray(q[1]) ? q[1] : []) if (hasItem(id)) g.inv.remove(id, int(n, 0, 1e6)); for (const it of Array.isArray(q[2]) ? q[2] : []) this.gain(it); g.onInvChanged(); break;
      case 'cd': { const w = this.codeGo; this.codeGo = null; if (w && w.k === q[1]) { if (q[2]) { w.p.la = (w.p.la || [0]).concat(g.pid); } this.codeResult(!!q[2], w.go); } break; }
      case 'rv': this.helped(safeStr(q[1], 16), !!q[2]); break;
      case 're': { const r = q[1]; if (isObj(r) && isObj(r.f) && !S.byKey(r.k)) { this.gone.delete(r.k); this.fresh(r); g.hud.notify('🔒 Sunucu bu işlemi kabul etmedi', 'warn'); } break; }
      case 'xe': case 'xd': {
        const o = S.byKey(q[1]); S.sh.delete(q[1]); S.map.delete(q[1]); if (!o) break;
        if (isPiece(o)) { g.building.remove(o); if (q[0] === 'xe' && !g.creative) { if (DOORLIKE[o.t]) g.give(g.doorItem(o), 1); else g.give('wood', GRADES.twig.cost.wood); } } else { g.ents.remove(o); if (q[0] === 'xe') { if (o.inv) for (const it of o.inv.s) if (it) this.gain(it); if (hasItem(o.type) && !g.creative) g.give(o.type, 1); } }
        if (q[0] === 'xe') g.hud.notify('Buraya konamadı', 'warn'); break;
      }
      default: break;
    }
  }
  gain(it) { if (!isObj(it) || !hasItem(it.id)) return; const n = int(it.n, 0, 1e5), c = cleanItem(Object.assign({}, it, { n: 1 })); if (n > 0 && c) { this.g.give(it.id, n, c); sfx('pick'); } }

  // ---------- Her kare ----------
  animate(dt) {
    const g = this.g;
    for (const a of g.animals.list) {
      if (a.n) glide(a, a.n, dt, 9);
      if (a.dead) {
        a.deadT += dt; const k = Math.min(1, a.deadT * 3), sh = a.D.behave === 'shark';
        if (sh) a.body.rotation.z = Math.min(Math.PI, a.deadT * 2); else { a.body.rotation.z = k * 1.45; a.body.position.y = -k * a.D.h * 0.25; for (const l of a.legs) l.rotation.z = k * 1.45; }
        a.g.position.set(a.x, a.y, a.z); a.g.rotation.y = a.yaw;
      } else { g.animals.pose(a, dt); if (a.hot && Math.random() < dt * 14) g.particles.burst(new THREE.Vector3(a.x, a.y + 0.6, a.z), '#ff8a30', 2); }
    }
    this.view(dt);
  }
  update(dt) {
    const g = this.g; this.t += dt; if (this.t < TICK) return; const step = this.t; this.t = 0;
    const now = performance.now(); if (now - this.lastMsg > 25000) { this.lost('slow'); return; }
    this.flush();
    const m = { t: 's', s: this.myState() }, i = this.myInfo(++this.tk % 90 === 0), v = this.myVehicle(); if (i) m.i = i; if (v) m.v = v; this.send(m);
    this.pingT -= step; if (this.pingT <= 0) { this.pingT = 3; this.send({ t: 'ping', x: Math.round(now * 10) / 10, p: this.ping == null ? null : Math.round(this.ping) }); }
    this.selfT -= step; this.selfAll -= step;
    if (this.selfT <= 0) { this.selfT = 1.5; const s = g.inv.s.map(itemSig).join(';') + g.wear.s.map(itemSig).join(';'); if (s !== this.selfSig || this.selfAll <= 0) { this.selfSig = s; this.sendSelf(true); } }
  }
  sendSelf() { if (this.closed) return; this.selfAll = 20; this.flush(); this.send({ t: 'self', d: this.g.selfData() }); }

  // ---------- Oyundan gelen ----------
  fx() {} fxThrow() {} storeAll() {} relay() {}
  fxShot(o, v, q) { this.op('sh', [f2(o.x), f2(o.y), f2(o.z)], v ? [f2(v.x), f2(v.y), f2(v.z)] : 0, q); }
  sendThrow(from, vel, id) { this.op('th', id, [f2(from.x), f2(from.y), f2(from.z)], [f2(vel.x), f2(vel.y), f2(vel.z)]); }
  sendBoom(p) { this.op('bx', f2(p.x), f2(p.y), f2(p.z)); }
  sendFire(p, r, t, dps) { this.op('ff', f2(p.x), f2(p.y), f2(p.z), r, t, dps); }
  hitAnimal(a, amt, src) { this.op('ah', a.nid, f2(amt), src ? { h: src.head ? 1 : 0, d: f2(src.dist || 0), f: src.fire ? 1 : 0 } : 0); }
  harvest(a, mult) { this.op('ac', a.nid, mult); }
  ignite(a, t, dps) { this.op('ai', a.nid, t, dps); }
  hurtBoss(w, n) { this.op('bh', w, f2(n)); }
  hitPlayer(p, dmg, kind, o = {}) { if (this.pvp && !p.inSafe && !this.g.inSafe) this.op('hp', p.pid, f2(dmg), kind, { h: o.head ? 1 : 0, p: o.pierce ? 1 : 0, f: o.fire ? 1 : 0 }); }
  hitStruct(o, x) { this.op('ms', keyOf(o), f2(x)); }
  revive(p, med) { this.op('rv', p.pid, med); }
  authorize(e) { e.auth = this.authOf(e).concat(this.g.pid); this.op('au', keyOf(e)); }
  tryCode(p, code, go) { this.codeGo = { k: keyOf(p), p, go }; this.op('code', keyOf(p), code); }
  chat(x) { x = safeStr(x, 120).trim(); if (x) this.send({ t: 'chat', x }); }
  onDeath(player, h) { const k = h && h.by; this.op('dd', k && typeof k !== 'string' && k !== this.g ? k.pid : null, typeof k === 'string' ? k : '', h && h.head ? 1 : 0); }
  useHere(c) {
    const g = this.g, took = (id) => { if (!g.inv.remove(id, 1)) return false; g.onInvChanged(); return true; };
    switch (c.type) {
      case 'pick': { const k = keyOf(c.e); if (this.pickK === k && g.time.total - this.pickT < 1) return true; this.pickK = k; this.pickT = g.time.total; this.flush(); this.op('pk', k); return true; }
      case 'crate': this.op('oc', c.r.id); return true;
      case 'fuse': if (took('fuse')) { this.op('fu', keyOf(c.e)); sfx('build'); g.hud.notify('⚡ Sigorta takıldı — kart okuyucuda güç var!'); } return true;
      case 'reader': if (took('keycard')) this.op('rd', keyOf(c.e)); return true;
      case 'card': if (took('keycard')) this.op('ca', keyOf(c.e)); return true;
      case 'hack': this.op('hk', keyOf(c.e)); return true;
      case 'saddle': if (!c.a.dead && took('saddle')) this.op('sd', c.a.nid); return true;
      case 'fert': { const hd = g.held(), id = hd && hd.id === 'fertilizer' ? 'fertilizer' : 'horse_dung'; if (took(id)) { this.op('fe', keyOf(c.e), id === 'fertilizer' ? 600 : 300); sfx('pick'); g.hud.notify('💩 Gübre verildi · 2 kat hızlı büyüme, daha kaliteli tohum'); } return true; }
      default: return false;
    }
  }
  menuExtra() { return `<div class="muted">Sunucu: <span class="codeb">${this.addr.ip}:${this.addr.port}</span>${this.ping != null ? ` · Gecikmen: ${Math.round(this.ping)} ms` : ''}</div>`; }

  // Bağlantı bitti
  lost(r, x) { if (this.closed) return; const app = this.g.app; this.close(true); app.netLost(this.addr, r, x); }
  close(quiet) {
    if (this.closed) return; if (!quiet) { try { this.sendSelf(true); this.send({ t: 'bye' }); } catch (e) { /* */ } }
    this.closed = true; this.unbind(); const j = this.j; j.dead = true; setTimeout(() => { try { j.ws.close(); } catch (e) { /* */ } }, quiet ? 0 : 150);
  }
}
