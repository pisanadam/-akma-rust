// Sunucu tarafı: dünya bu cihazda çalışır; istemcilerin isteklerini denetler, değişiklikleri herkese yayar.
import * as THREE from 'three';
import { NetBase, TICK, enc } from './netbase.js';
import { cleanState, cleanInfo } from './netplayer.js';
import { WorldSync, VEH, keyOf, makeObj, recOf, isPiece, fillInv } from './netsync.js';
import { PROTO, safeParse, isObj, isNum, num, int, hasItem, cleanItem, cleanItems, itemSig, sameKind, cleanSelf, sha256, safeStr } from './netutil.js';
import { cleanName, playerName } from './profile.js';
import { ITEMS, Inventory } from './items.js';
import { ENT } from './entities.js';
import { GRADES, DOORLIKE, PIECES, maxHp } from './building.js';
import { entMaxHp } from './explosives.js';
import { setSignText } from './ents2.js';
import { rollLoot } from './loot.js';
import { upsertMeta } from './saves.js';

const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const DEPLOY = new Set(Object.values(ITEMS).map((d) => d.deploy).filter(Boolean));
const LOOSE = { drop: 1, arrow: 1, bag: 1 };
const SWITCH = { campfire: 1, furnace: 1, large_furnace: 1, bbq: 1, lantern: 1, refinery: 1, torch_holder: 1, generator: 1, electric_furnace: 1, water_purifier: 1, quarry: 1, pumpjack: 1, recycler: 1, elamp: 1, searchlight: 1, heater: 1, elec_switch: 1 };
const GATES = { gate_high_wood: 1, gate_high_stone: 1 };
const V3 = (a) => new THREE.Vector3(num(a[0], -5000, 5000), num(a[1], -300, 500), num(a[2], -5000, 5000));
const okArr = (a) => Array.isArray(a) && a.length >= 3 && a.every(isNum);

export class Host extends NetBase {
  // opts: { name, mode: 'ask'|'open'|'pass', pass, max, pvp, port, addr }  link: { send(txt), close(), buffered() }
  constructor(g, opts, link) {
    super(opts);
    this.isHost = true; this.opts = opts; this.mode = opts.mode || 'ask'; this.link = link; this.cl = new Map(); // bağlantı no → istemci
    this.fxq = []; this.chatq = []; this.ex = -1; this.origin = new Map(); this.nid = 1; this.evSig = ''; this.wSig = ''; this.listT = 0; this.reqN = 0;
    this.nonce = Array.from(crypto.getRandomValues(new Uint8Array(12)), (x) => (x % 36).toString(36)).join('');
    g.mpData = Object.assign({ next: 1, players: {}, ban: {} }, isObj(g.mpData) ? g.mpData : {});
    this.data = g.mpData; for (const k of ['players', 'ban']) if (!isObj(this.data[k])) this.data[k] = {};
    this.bind(g, 0);
    this.names.set(0, { name: opts.host || playerName(), ping: null });
    for (const h of Object.values(this.data.players)) if (isObj(h) && h.pid) this.past = Math.max(this.past || 0, h.pid);
    this.data.next = Math.max(int(this.data.next, 1, 1e6, 1), (this.past || 0) + 1);
    this.sync.reset(); g.world.dirty.clear();
    this.info();
  }
  nameOf(id) { const n = this.names.get(id); if (n) return n.name; for (const h of Object.values(this.data.players)) if (h.pid === id) return h.name; return 'Eski oyuncu'; }
  count() { let n = 1; for (const c of this.cl.values()) if (c.st === 'load' || c.st === 'play') n++; return n; }
  info() {
    const j = { yaban: 1, v: PROTO, name: safeStr(this.title, 24), host: safeStr(this.names.get(0).name, 16), n: this.count(), max: this.max, mode: this.mode, pvp: this.pvp ? 1 : 0, cr: this.g.creative ? 1 : 0, port: this.opts.port || 0, id: safeStr(this.g.meta.id, 40) };
    this.link.send('I\n' + JSON.stringify(j));
  }

  // ---------- Aktarıcıdan gelen ----------
  onFrame(t) {
    const i = t.indexOf('\n'), h = i < 0 ? t : t.slice(0, i), id = Number(h.slice(1));
    if (h[0] === 'C') { this.cl.set(id, { id, ip: safeStr(t.slice(i + 1), 45), st: 'new', last: Date.now(), t0: Date.now(), dm: [], an: new Map(), tmp: new Map(), ack: 0, bad: 0 }); this.send(id, { t: 'hi', v: PROTO, name: this.title, id: this.g.meta.mpid || this.g.meta.id, mode: this.mode, nonce: this.nonce }); return; }
    const c = this.cl.get(id); if (!c) return;
    if (h[0] === 'D') { this.leave(c); return; }
    if (h[0] !== 'M') return;
    c.last = Date.now();
    const m = safeParse(t.slice(i + 1)); if (!isObj(m)) { if (++c.bad > 20) this.kick(c, 'bozuk veri'); return; }
    try { this.onMsg(c, m); } catch (e) { console.error('ağ iletisi', m && m.t, e); if (++c.bad > 60) this.kick(c, 'hata'); }
  }
  send(id, m) { this.link.send(`S${id}\n${JSON.stringify(m)}`); }
  refuse(c, r, x) { this.send(c.id, { t: 'no', r, x }); c.st = 'gone'; setTimeout(() => this.link.send('K' + c.id), 400); }
  kick(c, r) { if (c.st === 'gone') return; this.refuse(c, 'kick', r); this.leave(c, true); }

  onMsg(c, m) {
    if (c.st === 'gone') return;
    switch (m.t) {
      case 'hello': if (c.st === 'new') this.hello(c, m); break;
      case 'ping': this.send(c.id, { t: 'pong', x: m.x }); if (isNum(m.p)) { const n = this.names.get(c.pid); if (n) n.ping = Math.min(9999, m.p); } break;
      case 'rdy': if (c.st === 'load') this.ready(c); break;
      case 's': if (c.st === 'play') this.state(c, m); break;
      case 'o': if (c.st === 'play' && Array.isArray(m.o)) this.ops(c, m); break;
      case 'self': this.self(c, m.d); break;
      case 'chat': if (c.st === 'play') { const now = Date.now(); if (now - (c.chatT || 0) < 400) break; c.chatT = now; const x = safeStr(m.x, 120).trim(); if (x) this.say(c.pid, x); } break;
      case 'bye': this.leave(c, true); break;
      default: break;
    }
  }

  // ---------- Katılma ----------
  hello(c, m) {
    const D = this.data;
    if (m.v !== PROTO) { this.refuse(c, 'ver', PROTO); return; }
    const key = typeof m.key === 'string' && /^[0-9a-f]{64}$/.test(m.key) ? m.key : null;
    if (!key) { this.refuse(c, 'bad'); return; }
    if (D.ban[key]) { this.refuse(c, 'ban'); return; }
    c.key = key; c.name = cleanName(safeStr(m.name, 40));
    const used = new Set([this.names.get(0).name.toLowerCase()]); for (const x of this.cl.values()) if (x !== c && x.key !== key && x.name) used.add(x.name.toLowerCase());
    for (const k in D.players) if (k !== key && D.players[k].name) used.add(String(D.players[k].name).toLowerCase());
    if (used.has(c.name.toLowerCase())) { const b = c.name.slice(0, 13); let n = 2; while (used.has(`${b}${n}`.toLowerCase())) n++; c.name = `${b}${n}`; }
    // aynı oyuncu yeniden bağlandı: eski bağlantıyı kapat
    for (const x of [...this.cl.values()]) if (x !== c && x.key === key && x.st !== 'gone') this.kick(x, 'başka bir yerden bağlandın');
    if (this.count() >= this.max) { this.refuse(c, 'full'); return; }
    if (this.mode === 'pass' && m.ph !== sha256(String(this.opts.pass || '') + this.nonce)) { this.refuse(c, 'pass'); return; }
    const old = D.players[key];
    if (this.mode === 'ask' && !(old && old.ok)) {
      c.st = 'ask'; c.askT = Date.now(); this.send(c.id, { t: 'wait' });
      this.g.hud.joinReq(c.id, c.name, c.ip, (r) => { if (c.st !== 'ask') return; if (r === 'no') { this.refuse(c, 'deny'); return; } c.always = r === 'always'; if (this.count() >= this.max) this.refuse(c, 'full'); else this.admit(c); });
      return;
    }
    this.admit(c);
  }
  admit(c) {
    const D = this.data, g = this.g;
    let h = D.players[c.key]; if (!h) h = D.players[c.key] = { pid: D.next++, name: c.name };
    h.name = c.name; h.last = Date.now(); if (c.always) h.ok = 1;
    c.pid = h.pid; c.rec = h; c.st = 'load'; c.loadT = Date.now(); c.seen = 0;
    const p = this.addPlayer(c.pid, c.name); p.ready = false; p.c = c; c.p = p; this._pl = null;
    this.names.set(c.pid, { name: c.name, ping: null });
    this.flush(); // herkes aynı ana gelsin; sonra anlık görüntü
    const M = g.meta, blob = h.blob ? cleanSelf(h.blob) : null, near = this.pvp ? null : [Math.round(g.pos.x), Math.round(g.pos.z)];
    const data = Object.assign({ v: 1, time: { total: g.time.total, day: g.time.day }, mons: g.monuments.saveList(), metro: g.metro.save() || null, rail: g.rail.path ? g.rail.path.map((q) => [Math.round(q.x * 1000) / 1000, Math.round(q.z * 1000) / 1000, Math.round(q.t * 1000) / 1000, Math.round(q.y * 1000) / 1000]) : 0, weather: g.weather.state, res: g.world.serialize(), pieces: [], ents: [] }, blob || { fresh: 1, near });
    this.send(c.id, {
      t: 'world', pid: c.pid, name: this.title, max: this.max, pvp: this.pvp ? 1 : 0, me: c.name, windA: g.weather.windA,
      meta: { id: 'net', name: this.title, seed: M.seed, size: M.size, density: M.density, difficulty: M.difficulty, mode: M.mode, research: !!M.research },
      data, objs: this.sync.all(), ev: this.bosses(), conts: 0, L: this.roster(), P: this.states(), Q: this.infos(),
    });
    this.info();
  }
  ready(c) {
    c.st = 'play'; c.p.ready = true; this._pl = null; c.last = Date.now();
    this.system(`${c.name} katıldı`, 'join'); this.chatq.push([-1, 'join', `${c.name} katıldı`]);
    this.listT = 0; this.info();
  }
  leave(c, silent) {
    if (!this.cl.has(c.id)) return;
    this.cl.delete(c.id); this.g.hud.joinReqDone(c.id);
    if (c.rec) {
      c.rec.last = Date.now(); this.stamp(c);
      const was = c.st === 'play' || c.st === 'gone';
      if (this.pl.get(c.pid) === c.p) { this.dropPlayer(c.pid); this.names.delete(c.pid); if (was) { this.system(`${c.name} ayrıldı`, 'leave'); this.chatq.push([-1, 'leave', `${c.name} ayrıldı`]); } }
      this.listT = 0; this.info(); this.g.saveT = Math.min(this.g.saveT, 2);
    }
    if (!silent) c.st = 'gone';
  }
  // son konumu kayda işle
  stamp(c) { const b = c.rec && c.rec.blob, s = c.p && c.p.st; if (b && b.player && s && c.p.seen) { b.player.x = s[0]; b.player.y = s[1]; b.player.z = s[2]; } }
  self(c, d) { if (!c.rec || (c.st !== 'play' && c.st !== 'load')) return; const b = cleanSelf(d); if (b) { c.rec.blob = b; c.rec.last = Date.now(); } }
  storeAll() { for (const c of this.cl.values()) this.stamp(c); }

  // ---------- Oyuncu durumu ----------
  state(c, m) {
    const p = c.p, a = cleanState(m.s); if (a) { const first = !p.seen; p.push(a); if (first) this._pl = null; }
    if (m.i) { const i = cleanInfo(m.i); if (i) { if (c.tmp.has(i.b)) i.b = c.tmp.get(i.b); p.setInfo(i); c.info = i; this.newInfo = this.newInfo || {}; this.newInfo[c.pid] = i; } }
    const v = m.v;
    if (Array.isArray(v) && v.length >= 8) {
      const e = this.obj(c, v[0]); if (!e || !VEH[e.type] || e.drv !== c.pid || !v.slice(1).every(isNum)) return;
      if (Math.hypot(v[1] - e.x, v[3] - e.z) > 90) return;
      e._n = { x: num(v[1], -4000, 4000), y: num(v[2], -60, 300), z: num(v[3], -4000, 4000), rot: num(v[4], -1e6, 1e6), pit: num(v[5], -2, 2) };
      if (e.type === 'workcart' && this.g.rail.path) e.s = num(v[6], 0, this.g.rail.len);
      if (e.type === 'balloon') e.burning = !!v[7];
    }
  }
  states() { const L = [[0, ...this.myState()]]; for (const p of this.pl.values()) if (p.st && p.ready) L.push([p.pid, ...p.st]); return L; }
  infos() { const q = { 0: this.myInfo(true) }; for (const c of this.cl.values()) if (c.info && c.p) q[c.pid] = c.info; return q; }
  roster() { return [...this.names].map(([pid, q]) => [pid, q.name, q.ping == null ? null : Math.round(q.ping)]); }

  // ---------- Yayın ----------
  update(dt) {
    this.view(dt); this.t += dt; if (this.t < TICK) return; this.t = Math.min(TICK, this.t - TICK); this.tk++;
    const now = Date.now();
    for (const c of [...this.cl.values()]) {
      const idle = now - c.last;
      if (c.st === 'ask') { if (now - c.askT > 90000) { this.g.hud.joinReqDone(c.id); this.refuse(c, 'late'); this.leave(c, true); } } else if (idle > (c.st === 'load' ? 180000 : c.st === 'play' ? 45000 : 20000)) this.kick(c, 'yanıt yok');
    }
    this.flush();
  }
  bosses() { const g = this.g; return [g.attackHeli.snap(), g.hack.snap(), g.tank.snap(), g.sea.snap()]; }
  flush() {
    const g = this.g, to = [...this.cl.values()].filter((c) => c.st === 'play' || c.st === 'load' && c.seen !== undefined && c.p);
    if (g.hud.container && g.hud.container.res) this.sync.conts.add(g.hud.container.res);
    if (this.link.buffered() > 12e6) return; // ağ yetişemiyor: değişiklikler birikir
    const pl = this.plist(), near = (x, z) => { for (const p of pl) if (Math.abs(p.pos.x - x) < 9 && Math.abs(p.pos.z - z) < 9) return true; return false; };
    const d = this.sync.collect(near, this.origin), fx = this.fxq, chat = this.chatq; this.fxq = []; this.chatq = [];
    for (const [pid, tmp] of this.origin.values()) { const q = this.pl.get(pid); if (q) this.toPlayer(q, ['xd', tmp]); } this.origin.clear();
    const ni = this.newInfo; this.newInfo = null;
    if (!to.length) return;
    const b = { t: 'b' };
    for (const k in d) if (d[k] && d[k].length) b[k] = d[k];
    if (fx.length) b.fx = fx; if (chat.length) b.c = chat;
    b.P = this.states();
    const mi = this.myInfo(this.tk % 60 === 0); if (mi || ni) { b.Q = ni || {}; if (mi) b.Q[0] = mi; }
    if (this.tk % 12 === 0) { b.T = Math.round(g.time.total * 100) / 100; b.D = Math.round(g.time.day * 1e5) / 1e5; }
    const ev = this.bosses(), es = JSON.stringify(ev); if (es !== this.evSig) { this.evSig = es; b.ev = ev; }
    const ws = g.weather.state; if (ws !== this.wSig || this.tk % 150 === 0) { this.wSig = ws; b.w = [ws, Math.round(g.weather.windA * 100) / 100]; }
    this.listT -= TICK; if (this.listT <= 0) { this.listT = 3; b.L = this.roster(); }
    const ak = {}; for (const c of to) if (c.ack) ak[c.pid] = c.ack; b.ak = ak;
    this.link.send(`A${to.map((c) => c.id).join(',')}\n${JSON.stringify(b)}`);
    for (const c of to) if (c.st === 'play') this.direct(c);
  }
  direct(c) {
    const m = { t: 'm' }, P = c.p.pos, seen = new Set(); let any = false;
    const A = [], R = (v) => Math.round(v * 100) / 100;
    for (const a of this.g.animals.list) {
      if (!a.nid) a.nid = this.nid++;
      if (Math.abs(a.x - P.x) > 150 || Math.abs(a.z - P.z) > 150) continue;
      seen.add(a.nid);
      const fl = (a.dead ? 1 : 0) | (a.see || a.state === 'chase' ? 2 : 0) | (a.burn && a.burn.t > 0 ? 4 : 0), r = [a.nid, R(a.x), R(a.y), R(a.z), R(a.yaw), R(a.speed), fl, Math.ceil(a.hp)], s = r.join('|'), o = c.an.get(a.nid);
      if (o === s) continue; c.an.set(a.nid, s); if (o === undefined) r.push(a.type); A.push(r);
    }
    const da = []; for (const k of c.an.keys()) if (!seen.has(k)) da.push(k); for (const k of da) c.an.delete(k);
    if (A.length) { m.a = A; any = true; } if (da.length) { m.da = da; any = true; }
    if (c.dm.length) { m.m = c.dm; c.dm = []; any = true; }
    if (any) this.send(c.id, m);
  }

  // ---------- Oyundan gelen ----------
  fx(m) { if (this.cl.size) this.fxq.push([this.ex, ...m.map((x) => (typeof x === 'string' ? enc(x) : x))]); if (this.fxq.length > 400) this.fxq.splice(0, 200); }
  toPlayer(p, m) { if (p.c && p.c.dm.length < 2000) { if (m[0] === 'n') m[1] = enc(m[1]); p.c.dm.push(m); } }
  fxShot(o, v, q) { this.relay(0, ['sh', 0, [+o.x.toFixed(2), +o.y.toFixed(2), +o.z.toFixed(2)], v ? [+v.x.toFixed(1), +v.y.toFixed(1), +v.z.toFixed(1)] : 0, q]); }
  relay(ex, m) { if (this.cl.size) this.fxq.push([ex, ...m]); }
  fxThrow(from, vel, id, by) { const pid = by ? by.pid : 0; this.relay(pid, ['th', pid, [+from.x.toFixed(2), +from.y.toFixed(2), +from.z.toFixed(2)], [+vel.x.toFixed(2), +vel.y.toFixed(2), +vel.z.toFixed(2)], id]); }
  sendThrow() {} sendBoom() {} sendFire() {} hitAnimal() {} harvest() {} ignite() {} hurtBoss() {} sendSelf() {}
  say(pid, x) { this.chatq.push([pid, this.nameOf(pid), x]); this.g.hud.chatAdd(this.nameOf(pid), x); if (pid) this.g.sfxAt('msg', this.g.pos.x, this.g.pos.y, this.g.pos.z, 0.5, 9); }
  chat(x) { x = safeStr(x, 120).trim(); if (x) this.say(0, x); }
  revive(p, med) { this.toPlayer(p, ['rv', this.nameOf(0), med]); }
  authorize(e) { const a = this.authOf(e); if (!a.includes(0)) e.auth = a.concat(0); }
  tryCode(p, code, go) { const ok = p.lock === code; if (ok) p.la = (p.la || [0]).concat(0); this.codeResult(ok, go); }
  useHere() { return false; }
  animate() {}
  hitPlayer(p, dmg, kind, o = {}) {
    if (!this.pvp || !p || p === this.g || p.inSafe || this.g.inSafe) return;
    p.damage(dmg, true, true, kind, { head: o.head, pierce: o.pierce, fire: o.fire, by: this.g });
  }
  hitStruct(o, x, by = null) {
    const g = this.g; if (!this.canRaid(by || g, o)) return;
    if (isPiece(o)) { o.hp -= x; if (o.hp <= 0) { g.building.remove(o); g.building.collapseUnsupported(); g.sfxAll('break', o.x, o.y, o.z, 1, 60); } return; }
    const mx = entMaxHp(o.type); if (!mx) return; if (o.hp == null) o.hp = mx; o.hp -= x;
    if (o.hp <= 0) { g.spillEnt(o); g.ents.remove(o); g.sfxAll('break', o.x, o.y, o.z, 1, 60); }
  }
  // Ölüm duyurusu + öldürene puan
  onDeath(player, h) {
    const me = this.nameOf(0), k = h && h.by && typeof h.by !== 'string' ? h.by : null;
    if (k && k !== this.g) k.credit('player', null, { dist: Math.hypot(k.pos.x - this.g.pos.x, k.pos.z - this.g.pos.z) });
    this.obit(me, k && k !== this.g ? this.nameOf(k.pid) : h && typeof h.by === 'string' ? h.by : '', !!(h && h.head));
  }
  obit(who, by, head) { const t = by ? `💀 ${who}, ${by} tarafından ${head ? 'kafadan ' : ''}öldürüldü` : `💀 ${who} öldü`; this.system(t); this.chatq.push([-1, 'sys', t]); }

  // ---------- İstemci işlemleri ----------
  obj(c, k) { if (c.tmp.has(k)) k = c.tmp.get(k); return typeof k === 'number' || typeof k === 'string' ? this.sync.byKey(k) : null; }
  near(p, o, r = 9) { const s = p.st; return !!s && (Math.hypot(s[0] - o.x, s[2] - o.z) < r || Math.hypot(p.pos.x - o.x, p.pos.z - o.z) < r); }
  ops(c, m) {
    for (const o of m.o.slice(0, 4000)) { if (!Array.isArray(o)) continue; try { const f = OPS[o[0]]; if (f) { this.ex = o[0] === 'e' ? c.pid : -1; f.call(this, c, c.p, o); } } catch (e) { console.error('işlem', o[0], e); } }
    this.ex = -1;
    c.ack = int(m.s, 0, 1e12, c.ack);
  }
  give(p, it) { this.toPlayer(p, ['gv', it]); }
  redo(c, k) { const o = this.sync.byKey(k); if (o) this.toPlayer(c.p, ['re', recOf(o)]); }

  // Sandık değişikliği: karşı tarafın gördüğü hâl değiştiyse miktar farkı uygulanır, fazlası geri verilir
  mergeInv(c, k, inv, L) {
    const give = [], take = [], drop = (it, n) => { // it türünden n adet eksilt
      for (let i = 0; i < inv.s.length && n > 0; i++) { const x = inv.s[i]; if (x && (sameKind(x, it) || (x.id === it.id && (ITEMS[it.id].s || 1) === 1))) { const t = Math.min(n, x.n); x.n -= t; n -= t; if (x.n <= 0) inv.s[i] = null; } }
      if (n > 0) take.push([it.id, n]);
    };
    const adds = [];
    for (const q of L.slice(0, 80)) {
      if (!Array.isArray(q)) continue; const n = int(q[0], -1, inv.s.length, -1); if (n < 0 || n >= inv.s.length) continue;
      const a = q[1] ? cleanItem(q[1]) : null, b = q[2] ? cleanItem(q[2]) : null, h = inv.s[n];
      this.sync.mark(k, '#' + n);
      if (itemSig(h) === itemSig(a)) { inv.s[n] = b; continue; }
      if (a && b && (sameKind(a, b) || a.id === b.id)) { const d = b.n - a.n; if (d < 0) drop(a, -d); else if (d > 0) adds.push(Object.assign({}, b, { n: d })); continue; }
      if (a) drop(a, a.n);
      if (b) adds.push(b);
    }
    for (const it of adds) { const left = inv.addItem(it); if (left > 0) give.push(Object.assign({}, it, { n: left })); }
    if (inv.s.some(Boolean)) inv.s.forEach((x, i) => { if (take.length || adds.length) this.sync.mark(k, '#' + i); });
    if (give.length || take.length) this.toPlayer(c.p, ['fix', take, give]);
  }

  // ---------- Menü ----------
  menuExtra() {
    const o = this.opts;
    return `<div class="muted">${o.addr && o.addr.length ? `Yerel ağ adresi: ${o.addr.map((a) => `<span class="codeb">${a}:${o.port}</span>`).join(' ')}` : ''}${this.mode === 'pass' ? ` · Şifre: <span class="codeb">${safeStr(o.pass, 24)}</span>` : ''}</div>
    <div class="ibtns"><button data-p="m">${this.mode === 'ask' ? '🔔 Katılım: sorarak' : this.mode === 'pass' ? '🔑 Katılım: şifreyle' : '🔓 Katılım: herkese açık'}</button><button data-p="v">${this.pvp ? '⚔️ Savaş açık' : '🤝 Dostluk'}</button>${Object.keys(this.data.ban).length ? `<button data-p="u">Yasakları kaldır (${Object.keys(this.data.ban).length})</button>` : ''}</div>`;
  }
  menuAct(a) {
    const id = Number(a.slice(1)), c = [...this.cl.values()].find((x) => x.pid === id && x.p);
    if (a === 'm') { const L = this.opts.pass ? ['ask', 'pass', 'open'] : ['ask', 'open']; this.mode = this.opts.mode = L[(L.indexOf(this.mode) + 1) % L.length]; this.keep(); } else if (a === 'v') { this.pvp = !this.pvp; this.opts.pvp = this.pvp; this.g.announce(this.pvp ? '⚔️ Oyuncular artık birbirine zarar verebilir!' : '🤝 Dostluk açıldı: oyuncular birbirine zarar veremez.', 'big'); this.chatq.push([-2, 'pvp', this.pvp ? '1' : '0']); this.keep(); } else if (a === 'u') { this.data.ban = {}; } else if (c && a[0] === 'k') this.kick(c, 'sunucu sahibi çıkardı'); else if (c && a[0] === 'b') { this.data.ban[c.key] = { name: c.name, t: Date.now() }; if (c.rec) c.rec.ok = 0; this.kick(c, 'yasaklandın'); }
    return true;
  }
  keep() { const m = this.g.meta; m.mp = Object.assign({}, m.mp, { mode: this.mode, pvp: this.pvp }); upsertMeta(m); this.info(); }

  close() {
    if (this.closed) return; this.closed = true; this.storeAll();
    for (const c of this.cl.values()) this.send(c.id, { t: 'no', r: 'end' });
    this.unbind(); this.link.close();
  }
}

// Her işlem: (c: bağlantı, p: oyuncu, o: [ad, …])
const OPS = {
  // yeni eşya ya da yapı parçası
  a(c, p, [, r]) {
    if (!isObj(r) || !isNum(r.k) && typeof r.k !== 'string') return; const g = this.g, f = isObj(r.f) ? r.f : {}, no = () => this.toPlayer(p, ['xe', r.k]);
    if (Array.isArray(r.p)) {
      const [x, y, z, yb, d] = r.p;
      if (!own(PIECES, r.t) && !own(DOORLIKE, r.t) || ![x, y, z].every(isNum) || !this.near(p, { x, z }, 16) || !this.canBuild(p.pid, x, z) || g.building.pieces.length > 20000) { no(); return; }
      if (g.building.pieces.some((q) => q.t === r.t && q.o === d && Math.abs(q.x - x) + Math.abs(q.y - y) + Math.abs(q.z - z) < 0.05)) { no(); return; }
      const gr = DOORLIKE[r.t] ? (['wood', 'metal', 'armored'].includes(f.g) ? f.g : undefined) : g.creative && own(GRADES, f.g) ? f.g : 'twig';
      const q = g.building.add(Object.assign({ t: r.t, x, y, z, o: int(d, 0, 3), g: gr, own: p.pid }, isNum(yb) ? { yb } : {})), k = keyOf(q);
      c.tmp.set(r.k, k); this.origin.set(k, [p.pid, r.k]); return;
    }
    const t = r.t, y = num(f.y, -200, 300), x = num(f.x, -4000, 4000), z = num(f.z, -4000, 4000);
    if (!own(ENT, t) || !(LOOSE[t] || DEPLOY.has(t)) || g.ents.list.length > 6000) { no(); return; }
    if (!LOOSE[t] && (!this.near(p, { x, z }, 16) || !this.canBuild(p.pid, x, z))) { no(); return; }
    if (LOOSE[t] && t !== 'arrow' && !this.near(p, { x, z }, 40)) { no(); return; }
    const e = g.ents.add({ type: t, x, y, z, rot: num(f.rot, -10, 10), pit: t === 'arrow' ? num(f.pit, -2, 2) : undefined, own: LOOSE[t] ? undefined : p.pid, auth: t === 'cupboard' ? [p.pid] : undefined, expire: LOOSE[t] ? g.time.total + (t === 'arrow' ? 600 : t === 'bag' ? 3600 : 1800) : undefined, corpse: t === 'bag' && f.corpse ? p.name : undefined });
    if (t === 'bag' && f.corpse) e.own = p.pid;
    if (e.inv && r.i) fillInv(e.inv, r.i);
    const k = keyOf(e); c.tmp.set(r.k, k); this.origin.set(k, [p.pid, r.k]);
  },
  // kaldırma (çekiçle söküp alma)
  d(c, p, [, k]) {
    const g = this.g, o = this.obj(c, k); if (!o) return; const K = keyOf(o);
    if (isPiece(o)) { if (!this.canTouch(p.pid, o) || !this.near(p, o, 30)) { this.redo(c, K); return; } g.building.remove(o); g.building.collapseUnsupported(); return; }
    if (o.mon || !(LOOSE[o.type] || DEPLOY.has(o.type)) || (!LOOSE[o.type] && !this.canTouch(p.pid, o)) || !this.near(p, o, 12)) { this.redo(c, K); return; }
    if (o.drv != null && o.drv !== p.pid) { this.redo(c, K); return; }
    g.spillEnt(o); g.ents.remove(o);
  },
  // alan değişikliği
  e(c, p, [, k, f]) {
    const g = this.g, o = this.obj(c, k); if (!o || !isObj(f)) return; const K = keyOf(o); if (K[0] === 'r') return;
    for (const q in f) if (/^[a-z]{1,8}$/.test(q)) this.sync.mark(K, q === 'lock' ? 'lk' : q);
    if (!this.near(p, o, 14)) return;
    if (isPiece(o)) {
      if (own(f, 'open') && !!f.open !== !!o.open && ['door', 'garage', 'double', 'shutter'].includes(o.t) && this.knows(o, p.pid)) { g.building.toggleDoor(o); g.sfxAll('door', o.x, o.y, o.z, 1, 30); }
      if (own(f, 'lock')) {
        this.sync.mark(K, 'la');
        if (f.lock) { if (!o.lock && /^\d{4}$/.test(String(f.lock)) && this.canBuild(p.pid, o.x, o.z)) { o.lock = String(f.lock); o.la = [p.pid]; g.building.makeMesh(o); } } else if (o.lock && this.canTouch(p.pid, o)) { o.lock = null; o.la = undefined; g.building.makeMesh(o); }
      }
      if (!this.canTouch(p.pid, o)) return;
      if (f.g && own(GRADES, f.g) && !DOORLIKE[o.t]) { g.building.setGrade(o, f.g); g.sfxAll('build', o.x, o.y, o.z, 1, 40); }
      if (isNum(f.hp) && f.hp > o.hp) o.hp = Math.min(maxHp(o), f.hp);
      return;
    }
    if (own(f, 'on') && SWITCH[o.type]) { o.on = !!f.on; o.burn = o.burn || 0; if (g.power) g.power.t = 1; }
    if (own(f, 'open') && GATES[o.type]) { o.open = !!f.open; g.sfxAll('door', o.x, o.y, o.z, 1, 40); }
    if (own(f, 'text') && o.type === 'sign') setSignText(o, safeStr(f.text || '', 60));
    if (isNum(f.hp) && entMaxHp(o.type) && this.canTouch(p.pid, o) && f.hp > (o.hp || 0)) o.hp = Math.min(entMaxHp(o.type), f.hp);
    if (own(f, 'crop') && o.type === 'planter') {
      const s = f.crop && hasItem(f.crop) && ITEMS[f.crop].seed ? f.crop : null;
      if (s && !o.crop) { o.crop = s; o.grow = 0; o.fu = 0; o.q = int(f.q, 0, 5); } else if (!s) { o.crop = null; o.grow = 0; o.q = 0; o.fu = 0; }
      for (const q of ['q', 'fu', 'gr']) this.sync.mark(K, q);
    }
    if (own(f, 'drv') && VEH[o.type]) { if (f.drv === p.pid + 1) { if (o.drv == null && !(g.boat === o && !g.seat)) o.drv = p.pid; } else if (o.drv === p.pid) o.drv = null; }
  },
  i(c, p, [, k, L]) {
    const o = this.obj(c, k); if (!o || !o.inv || !Array.isArray(L)) return;
    const K = o.res ? 'r' + o.res.id : keyOf(o);
    if (!this.near(p, o, 14) || o.locked) { for (const q of L) if (Array.isArray(q)) { this.sync.mark(K, '#' + q[0]); const a = q[1] && cleanItem(q[1]), b = q[2] && cleanItem(q[2]); const d = (b ? b.n : 0) - (a && b && a.id !== b.id ? 0 : a ? a.n : 0); if (b && d > 0) this.give(p, Object.assign({}, b, { n: d })); } return; }
    this.mergeInv(c, K, o.inv, L); this.g.onContainerChanged(o);
  },
  pk(c, p, [, k]) {
    const o = this.obj(c, k), g = this.g; if (!o || !(o.type === 'drop' || o.type === 'arrow') || !this.near(p, o, 8)) return;
    const it = o.inv.s[0]; g.ents.remove(o); if (it) this.give(p, it);
  },
  oc(c, p, [, id]) {
    const g = this.g, r = g.world.res[id]; if (!r || !r.alive || r.kind !== 'crate' || !this.near(p, r, 8)) return;
    if (!r.cont) { r.cont = { type: 'crate', inv: new Inventory(8), x: r.x, y: r.y, z: r.z, ephemeral: true, res: r }; for (const [a, n] of rollLoot(r.elite || Math.random() < 0.08 ? 'elite' : 'crate')) r.cont.inv.add(a, n); }
    this.sync.conts.add(r); this.toPlayer(p, ['oc', id, r.cont.inv.s.map((x) => x || 0)]);
  },
  r(c, p, [, id, take, fd, done]) {
    const W = this.g.world, r = W.res[id]; if (!r) return; W.dirty.add(r); if (!r.alive || !this.near(p, r, 12)) return;
    r.amt -= num(take, 0, 1e5); if (done) r.amt = 0;
    if (r.amt <= 0) { if (r.kind === 'barrel' && !done) { this.g.breakBarrel(r); return; } W.deplete(r, this.g.time.total, isNum(fd) ? fd : undefined); r.cont = null; }
  },
  fu(c, p, [, k]) { const e = this.obj(c, k); if (e && e.type === 'fusebox' && !e.on && this.near(p, e)) { e.on = true; if (e.led) e.led.material = this.g.ents.mats.greenGlow; } else this.give(p, { id: 'fuse', n: 1 }); },
  rd(c, p, [, k]) {
    const e = this.obj(c, k), d = e && e.type === 'cardreader' ? e.door : null, g = this.g;
    if (!d || d.open || !e.fuse || !e.fuse.on || !this.near(p, e)) { this.give(p, { id: 'keycard', n: 1 }); return; }
    d.open = true; d.openUntil = g.time.total + 600; if (e.led) e.led.material = g.ents.mats.greenGlow; g.sfxAll('door', e.x, e.y, e.z, 1, 50); p.notify('🪪 Kart kabul edildi — güvenlik kapısı 10 dakika açık!', 'big');
  },
  ca(c, p, [, k]) {
    const e = this.obj(c, k), g = this.g;
    if (!e || e.type !== 'lockedcrate' || !e.locked || e.refill > g.time.total || !this.near(p, e)) { this.give(p, { id: 'keycard', n: 1 }); return; }
    e.locked = false; e.refill = 0; e.inv.s.fill(null); for (const [id, n] of rollLoot('elite').concat(rollLoot('elite'))) e.inv.add(id, n);
    if (e.led) e.led.material = g.ents.mats.greenGlow; p.notify('🪪 Kart kabul edildi — sandık açıldı!'); this.toPlayer(p, ['op', keyOf(e)]);
  },
  hk(c, p, [, k]) { const e = this.obj(c, k); if (e && e.type === 'hackcrate' && e.locked && !e.hackUntil && this.near(p, e)) { e.hackBy = p.pid; this.g.hack.hack(e); } },
  sd(c, p, [, nid]) {
    const g = this.g, a = g.animals.list.find((x) => x.nid === nid);
    if (!a || a.dead || a.type !== 'horse' || !this.near(p, a, 10)) { this.give(p, { id: 'saddle', n: 1 }); return; }
    g.animals.remove(a); const e = g.ents.add({ type: 'horse', x: a.x, y: a.y, z: a.z, rot: a.yaw + Math.PI, hp: a.hp, own: p.pid }); e.v = 0;
    p.notify('🐴 At eyerlendi! Artık senin. Etkileşim ile bin; eğilip etkileşimle heybesine yem koy.', 'big');
  },
  fe(c, p, [, k, s]) { const e = this.obj(c, k); if (e && e.type === 'planter' && e.crop && this.near(p, e)) { e.fert = Math.min(6000, (e.fert || 0) + (s === 600 ? 600 : 300)); this.sync.mark(keyOf(e), 'fert'); } },
  au(c, p, [, k]) { const e = this.obj(c, k); if (e && e.type === 'cupboard' && this.near(p, e, 6)) { const a = this.authOf(e); if (!a.includes(p.pid)) e.auth = a.concat(p.pid).slice(-40); } },
  code(c, p, [, k, code]) {
    const o = this.obj(c, k), now = Date.now(); if (!o || !isPiece(o) || !o.lock || !this.near(p, o, 8)) return;
    if (c.lockT > now) { this.toPlayer(p, ['cd', keyOf(o), 0]); return; }
    const ok = o.lock === String(code); if (ok) { c.codeN = 0; const a = o.la || [0]; if (!a.includes(p.pid)) o.la = a.concat(p.pid).slice(-60); } else if ((c.codeN = (c.codeN || 0) + 1) >= 5) { c.codeN = 0; c.lockT = now + 30000; }
    this.toPlayer(p, ['cd', keyOf(o), ok ? 1 : 0]);
  },
  // canlılar ve düşmanlar
  ah(c, p, [, nid, amt, q]) { const a = this.g.animals.list.find((x) => x.nid === nid); if (!a || a.dead || !this.near(p, a, 260)) return; q = isObj(q) ? q : {}; this.g.animals.damage(a, num(amt, 0, 600), this.g, { head: !!q.h, dist: num(q.d, 0, 1000), fire: !!q.f, by: p }); },
  ac(c, p, [, nid, mult]) { const a = this.g.animals.list.find((x) => x.nid === nid); if (a && a.dead && this.near(p, a, 10)) this.g.animals.cut(a, num(mult, 0.1, 6, 1), this.g, p); },
  ai(c, p, [, nid, t, dps]) { const a = this.g.animals.list.find((x) => x.nid === nid); if (a && !a.dead) this.g.igniteAnimal(a, num(t, 0, 8), num(dps, 0, 12), p); },
  bh(c, p, [, w, n]) { const b = w === 'heli' ? this.g.attackHeli : w === 'tank' ? this.g.tank : null; if (b) b.damage(num(n, 0, 400), p); },
  // oyuncular
  hp(c, p, [, id, dmg, kind, q]) {
    const g = this.g; if (!this.pvp || id === p.pid || p.inSafe) return; const T = this.byId(id); if (!T || T.dead || T.inSafe || !this.near(p, T === g ? g.pos : T.pos, 420)) return;
    q = isObj(q) ? q : {}; T.damage(num(dmg, 0, 500), true, true, kind === 'melee' ? 'melee' : 'bullet', { head: !!q.h, pierce: !!q.p, fire: q.f ? 4 : 0, by: p });
  },
  rv(c, p, [, id, med]) { const T = this.byId(id); if (!T || !this.near(p, T === this.g ? this.g.pos : T.pos, 6)) return; if (T === this.g) this.helped(p.name, med); else this.toPlayer(T, ['rv', p.name, med ? 1 : 0]); },
  dd(c, p, [, by, nm, head]) {
    const K = isNum(by) ? this.byId(by) : null;
    if (K && K !== p) K.credit('player', null, { dist: Math.hypot(K.pos.x - p.pos.x, K.pos.z - p.pos.z) });
    this.obit(p.name, K && K !== p ? this.nameOf(K.pid) : safeStr(nm, 30), !!head);
  },
  sh(c, p, [, o, v, q]) {
    if (!okArr(o) || !this.near(p, { x: o[0], z: o[2] }, 12)) return; q = isObj(q) ? q : {};
    const Q = { n: int(q.n, 1, 16, 1), sp: num(q.sp, 0, 0.5), k: 'pfea'.includes(q.k) ? q.k : '', s: ['shotgun', 'bow'].includes(q.s) ? q.s : 'gun', v: num(q.v, 0, 1, 1) }, vv = okArr(v) ? v.slice(0, 3) : 0;
    this.relay(p.pid, ['sh', p.pid, o.slice(0, 3), vv, Q]); this.ghostShot(p.pid, o, vv || null, Q); if (Q.v > 0.3) p.noise = 60;
  },
  th(c, p, [, id, from, vel]) {
    if (!hasItem(id) || !(ITEMS[id].throw || ITEMS[id].proj) || !okArr(from) || !okArr(vel) || !this.near(p, { x: from[0], z: from[2] }, 14)) return;
    const now = Date.now(); if (now - (c.thT || 0) < 200) return; c.thT = now;
    this.g.explosives.throw(V3(from), V3(vel).clampLength(0, 120), id, 'player', p);
  },
  bx(c, p, [, x, y, z]) { if ([x, y, z].every(isNum) && this.near(p, { x, z }, 420)) this.g.explosives.blast(V3([x, y, z]), ITEMS.ammo_rifle_exp.av.exp, 'player', p); },
  ff(c, p, [, x, y, z, r, t, dps]) { if ([x, y, z].every(isNum) && this.near(p, { x, z }, 420)) this.g.explosives.fireAt(V3([x, y, z]), num(r, 0.2, 3), num(t, 0.5, 20), num(dps, 0, 12), p); },
  ms(c, p, [, k, x]) { const o = this.obj(c, k); if (o && !o.mon && !o.res && this.near(p, o, 8)) this.hitStruct(o, num(x, 0, 120), p); },
  env(c, p, [, k, v]) { const g = this.g; if (!g.creative) return; if (k === 'day' && isNum(v)) g.time.day = num(v, 0, 0.999); else if (k === 'w' && ['clear', 'cloudy', 'rain', 'storm', 'fog'].includes(v)) { g.weather.set(v); g.weather.t = 600; } },
};
