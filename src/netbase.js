// Çok oyunculu ortak katman: oyuncu listesi, isabet sınamaları, izinler, taşıtların akıcı görünmesi, oyuncu menüsü.
import * as THREE from 'three';
import { RemotePlayer, packSelf, packInfo, colOf } from './netplayer.js';
import { WorldSync, VEH, keyOf } from './netsync.js';
import { SEATS } from './game.js';
import { ITEMS } from './items.js';
import { segHuman } from './animals.js';
import { ENT } from './entities.js';
import { DOORLIKE } from './building.js';
import { esc } from './hud2.js';
import { sfx } from './audio.js';
import { safeStr } from './netutil.js';

export const TICK = 0.08; // sn: gönderim aralığı
// Sürücünün durduğu yer: [yana, yukarı, arkaya]
const DRIVER = { minicopter: [0, 0.45, -0.3], scrap_heli: [0, 0.9, -2.2], balloon: [0, 0.9, 0], submarine: [0, 0.5, 0.5], workcart: [0, 1, 0.6], car: [0, 0.85, -0.3], horse: [0, 1.55, 0.35], rhib: [0, 0.05, -0.9], boat: [0, 0.05, 0.1] };
const TC_R = 30;
export const enc = (t) => String(t == null ? '' : t).replace(/<(\/?)b>/g, '[$1b]').replace(/<br>/g, ' ');
export const dec = (t) => safeStr(t, 400).replace(/\[(\/?)b\]/g, '<$1b>');
const V3 = (a) => new THREE.Vector3(a[0], a[1], a[2]);

export class NetBase {
  constructor(opts) {
    this.pl = new Map();       // pid → uzak oyuncu
    this.names = new Map();    // pid → { name, ping }
    this.pvp = !!opts.pvp; this.max = opts.max || 8; this.title = opts.name || '';
    this.t = 0; this.tk = 0; this.sw = 1; this.infoSig = ''; this.closed = false; this._pl = null;
  }
  // Oyun kurulunca bağlanır
  bind(g, pid) {
    this.g = g; g.net = this; g.pid = pid;
    this.sync = new WorldSync(g);
    g.hud.setMp(true);
    const sw = g.vm.swing.bind(g.vm); g.vm.swing = (d) => { if (d < 1.2) this.sw++; sw(d); };
    this._pl = null;
  }
  unbind() {
    for (const p of this.pl.values()) p.dispose();
    this.pl.clear(); this._pl = null;
    if (this.g) { delete this.g.vm.swing; this.g.hud.setMp(false); }
  }

  // ---------- Oyuncular ----------
  plist() { return this._pl || (this._pl = [this.g, ...[...this.pl.values()].filter((p) => p.ready !== false && p.seen)]); }
  others() { return this.plist().slice(1); }
  byId(id) { return id === this.g.pid ? this.g : this.pl.get(id) || null; }
  nameOf(id) { const n = this.names.get(id); return n ? n.name : 'Eski oyuncu'; }
  addPlayer(pid, name) {
    let p = this.pl.get(pid); if (p) return p;
    p = new RemotePlayer(this, pid, name); this.pl.set(pid, p); this._pl = null;
    return p;
  }
  dropPlayer(pid) {
    const p = this.pl.get(pid); if (!p) return;
    p.dispose(); this.pl.delete(pid); this._pl = null;
    for (const e of this.g.ents.list) if (e.drv === pid) e.drv = null;
  }
  mapPlayers() { return this.pvp ? [] : this.others().filter((p) => !p.dead).map((p) => ({ pos: p.pos, name: p.name, col: p.col })); }

  // ---------- Yetki ----------
  dolaplar(x, z) { return this.g.ents.list.filter((e) => e.type === 'cupboard' && Math.hypot(e.x - x, e.z - z) <= TC_R); }
  authOf(e) { return e.auth || [e.own || 0]; }
  canBuild(pid, x, z) { return this.dolaplar(x, z).every((e) => this.authOf(e).includes(pid)); }
  canTouch(pid, o) {
    if (o.mon) return false;
    const tc = this.dolaplar(o.x, o.z);
    if (tc.length) return tc.every((e) => this.authOf(e).includes(pid));
    return (o.own || 0) === pid;
  }
  mayBuild(x, z) { return this.canBuild(this.g.pid, x, z); }
  mayTouch(o) { return this.canTouch(this.g.pid, o); }
  canRaid(by, o) { return this.pvp || this.canTouch(by ? by.pid || 0 : 0, o); }
  friendly(e, p) { return (e.own || 0) === (p.pid || 0) || this.dolaplar(e.x, e.z).some((t) => this.authOf(t).includes(p.pid || 0)); }
  knows(p, pid) { return !p.lock || (p.la || [0]).includes(pid); }

  // ---------- İsabet ----------
  rayPlayer(o, d, maxD) {
    let best = null; const b = o.clone().addScaledVector(d, maxD);
    for (const p of this.others()) {
      if (p.dead || (this.g.boat && p.boat === this.g.boat)) continue;
      if (Math.abs(p.pos.x - o.x) > maxD + 2 || Math.abs(p.pos.z - o.z) > maxD + 2) continue;
      const h = segHuman(o, b, p.pos.x, p.pos.y, p.pos.z, p.height(), 0.03);
      if (h && (!best || h.t * maxD < best.t)) best = { p, t: h.t * maxD, head: h.head };
    }
    return best;
  }
  // a: uçan mermi. Dostluk açıkken mermiler oyuncuların içinden geçer.
  segHit(p0, p1, a) {
    if (!this.pvp) return null;
    let best = null; const src = (a.bullet || a.ar || {}).own;
    const list = a.ghost ? this.plist() : this.others();
    for (const p of list) {
      if (p.dead || p.pid === src || (this.g.boat && p.boat === this.g.boat && !a.ghost)) continue;
      const P = p.pos; if (Math.abs(P.x - p1.x) > 14 || Math.abs(P.z - p1.z) > 14) continue;
      const H = p.height ? p.height() : p.crouch ? 1.2 : 1.8, h = segHuman(p0, p1, P.x, P.y, P.z, H);
      if (h && (!best || h.t < best.t)) best = { p, t: h.t, head: h.head };
    }
    return best;
  }
  // Roketin çarptığı oyuncu (görüntü roketleri içinden geçer, sonucu sunucu bildirir)
  nearBody(pt, by, ghost) {
    if (!this.pvp || ghost) return null;
    const src = by ? by.pid : this.g.pid;
    return this.plist().find((p) => !p.dead && p.pid !== src && Math.hypot(p.pos.x - pt.x, p.pos.z - pt.z) < 0.65 && pt.y > p.pos.y - 0.1 && pt.y < p.pos.y + 1.9) || null;
  }

  // ---------- Etkileşim ----------
  playerCtx(p) {
    if (p.wounded && !p.dead) return { type: 'revive', p, label: 'Kaldır', icon: '🩹', hint: `${p.name} yaralı · ayağa kaldır` };
    return { type: 'info', label: null, hint: this.pvp ? p.name : `${p.name} · ❤️ ${p.hpv}` };
  }
  rideCtx(e) {
    const s = SEATS[e.type]; if (!s) return null;
    for (let n = 1; n <= s.length; n++) if (!this.others().some((p) => p.boat === e && p.seat === n)) return { type: 'ride', e, seat: n, label: 'Yolcu Ol', icon: '🪑', hint: `${ENT[e.type].n} · sürücü: ${this.nameOf(e.drv)}` };
    return null;
  }
  // true: işlem burada tamamlandı
  use(c) {
    const g = this.g;
    if (c.type === 'ride') {
      if (!g.ents.list.includes(c.e)) return true;
      g.boat = c.e; g.seat = c.seat; g.boatV = 0; g.vel.set(0, 0, 0); g.crouch = false; g.hud.setCrouch(false); g.flying = false; g.yaw = c.e.rot || 0;
      sfx('door'); g.hud.notify(`🪑 Yolcu koltuğundasın · sürücü: ${esc(this.nameOf(c.e.drv))}. İnmek için Etkileşim.`);
      return true;
    }
    if (c.type === 'revive') {
      const med = ['bandage', 'syringe', 'medkit'].find((k) => g.inv.count(k) > 0);
      if (this.reviveT && g.time.total - this.reviveT < 3) return true; this.reviveT = g.time.total;
      if (med && !g.creative) { g.inv.remove(med, 1); g.onInvChanged(); }
      this.revive(c.p, med ? 1 : 0); g.vm.swing(0.6); sfx('build'); g.hud.notify(`🩹 <b>${esc(c.p.name)}</b> ayağa kaldırılıyor${med ? '' : ' (bandajla daha sağlıklı kalkar)'}`);
      return true;
    }
    if (c.type === 'open' && c.e.type === 'cupboard' && !this.authOf(c.e).includes(g.pid)) { this.authorize(c.e); g.hud.notify('🗄️ Alet dolabında yetki aldın — artık bu bölgede inşa edebilirsin', 'big'); return false; }
    if (c.type === 'board' && c.e.drv != null && c.e.drv !== g.pid && !g.crouch) return true;
    return this.useHere(c);
  }
  // Yaralı oyuncuyu ayağa kaldıran yardım ulaştı
  helped(name, med) {
    const g = this.g; if (!g.wounded || g.dead) return;
    g.wounded = null; g.hp = med ? 35 : 15; g.crouch = false; g.hud.setCrouch(false); if (g.hud.popupOpen()) g.hud.hidePopup();
    sfx('level'); g.hud.notify(`🩹 <b>${esc(name)}</b> seni ayağa kaldırdı!`, 'big');
  }
  // Kilitli kapı: şifreyi bilmiyorsa sor
  mayOpen(p, go) {
    if (this.knows(p, this.g.pid)) return true;
    const g = this.g;
    if (this.codeWait && g.time.total < this.codeWait) { g.hud.notify('🔒 Çok fazla yanlış deneme — biraz bekle', 'warn'); return false; }
    g.controls.exitLock();
    g.hud.keypad('Kapının şifresi', (code) => this.tryCode(p, code, go));
    return false;
  }
  codeResult(ok, go) {
    const g = this.g;
    if (ok) { sfx('build'); g.hud.notify('🔓 Şifre doğru'); if (go) go(); return; }
    this.badCode = (this.badCode || 0) + 1; if (this.badCode >= 5) { this.badCode = 0; this.codeWait = g.time.total + 30; }
    sfx('empty'); g.hud.notify('🔒 Yanlış şifre', 'warn');
  }
  // Aletle yapıya vurma (yalnızca savaş açıkken ve başkasının alanında)
  meleeStruct(h, tool) {
    if (!this.pvp || h.kind === 'mon') return;
    const o = h.kind === 'piece' ? h.piece : h.ent; if (!o || o.mon || this.mayTouch(o)) return;
    const d = tool.dmg || 4; let x = 0;
    if (h.kind === 'piece') x = d * ({ twig: 0.6, wood: 0.12 }[o.g] || (DOORLIKE[o.t] && o.g !== 'armored' ? 0.02 : 0)); else x = VEH[o.type] ? 0 : d * 0.25;
    if (x > 0) this.hitStruct(o, x);
  }

  // ---------- Görünüm ----------
  seatPos(b, seat) {
    const s = seat ? (SEATS[b.type] || SEATS.car)[Math.min((SEATS[b.type] || SEATS.car).length, seat) - 1] : DRIVER[b.type] || DRIVER.car;
    const sn = Math.sin(b.rot || 0), cs = Math.cos(b.rot || 0);
    return [b.x + cs * s[0] + sn * s[2], b.y + s[1], b.z - sn * s[0] + cs * s[2]];
  }
  // Başkasının sürdüğü taşıtlar + oyuncular
  view(dt) {
    const g = this.g;
    for (const e of g.ents.list) {
      if (!VEH[e.type]) continue;
      if (g.boat === e && !g.seat) { e._n = null; continue; }
      const n = e._n;
      if (n) {
        const ox = e.x, oz = e.z, k = Math.min(1, dt * 9), far = Math.hypot(n.x - e.x, n.y - e.y, n.z - e.z) > 30;
        if (far) { e.x = n.x; e.y = n.y; e.z = n.z; e.rot = n.rot; } else {
          e.x += (n.x - e.x) * k; e.y += (n.y - e.y) * k; e.z += (n.z - e.z) * k;
          const d = n.rot - (e.rot || 0); e.rot = (e.rot || 0) + Math.atan2(Math.sin(d), Math.cos(d)) * k;
        }
        const v = far || dt <= 0 ? 0 : Math.hypot(e.x - ox, e.z - oz) / dt; e._sp = (e._sp || 0) + (v - (e._sp || 0)) * Math.min(1, dt * 5);
        if (e.mesh) { const p = e.mesh.rotation.x; e.mesh.position.set(e.x, e.y, e.z); e.mesh.rotation.set(p + ((n.pit || 0) - p) * k, e.rot, 0, 'YXZ'); }
        if (e.drv == null && Math.abs(n.x - e.x) + Math.abs(n.y - e.y) + Math.abs(n.z - e.z) < 0.01) { e.x = n.x; e.y = n.y; e.z = n.z; e.rot = n.rot; e._n = null; e._sp = 0; }
      } else e._sp = 0;
      this.parts(e, dt);
    }
    for (const p of this.pl.values()) p.update(dt);
  }
  parts(e, dt) {
    const run = e.drv != null, v = e._sp || 0, T = this.g.time.total;
    if (e.rotor && (e.type === 'minicopter' || e.type === 'scrap_heli')) {
      const w = e._w = (e._w || 0) + ((run ? 1 : 0) - (e._w || 0)) * Math.min(1, dt * 1.5);
      if (w > 0.01) { e.rotor.rotation.y += dt * 28 * w; if (e.rotor2) e.rotor2.rotation.y -= dt * 28 * w; if (e.trotor) e.trotor.rotation.x += dt * 30 * w; }
      if (e.rotor.userData.mat) e.rotor.userData.mat.opacity = w > 0.6 ? 0.18 : 1;
    } else if (e.type === 'car' || e.type === 'workcart') { if (v > 0.1 && e.wheels) for (const q of e.wheels) q.rotation.x -= v * dt * (e.type === 'car' ? 2.6 : 2.2); }
    else if (e.type === 'horse' && e.legs) { e._ph = (e._ph || 0) + v * dt * 1.6; const a = Math.min(0.8, v * 0.12); e.legs.forEach((l, i) => { l.rotation.x = Math.sin(e._ph + [0, Math.PI, Math.PI, 0][i]) * a; }); }
    else if (e.type === 'boat' && e.oars && v > 0.2) { const ph = Math.sin(T * 4 * Math.min(1, v / 3)) * 0.5; e.oars[0].rotation.y = ph; e.oars[1].rotation.y = -ph; }
    else if (e.type === 'submarine' && e.prop && run) e.prop.rotation.z += dt * (3 + v * 3);
  }

  // Uzaktaki atış: mermi izi, ağız alevi, ses
  ghostShot(pid, o, v, q) {
    const g = this.g, p0 = V3(o), n = Math.max(1, Math.min(16, q.n || 1));
    if (v) {
      const sp = Math.hypot(v[0], v[1], v[2]) || 1, dir = V3(v).divideScalar(sp);
      for (let k = 0; k < n; k++) {
        const d = n > 1 ? dir.clone().add(new THREE.Vector3((Math.random() - 0.5) * (q.sp || 0), (Math.random() - 0.5) * (q.sp || 0), (Math.random() - 0.5) * (q.sp || 0))).normalize() : dir.clone();
        g.arrows.fire(p0, d.multiplyScalar(sp), q.k === 'a' ? { arrow: true, ghost: true, own: pid } : { ghost: true, own: pid, dmg: 0, pierce: q.k === 'p', fire: q.k === 'f' ? 1 : 0, exp: q.k === 'e' ? 1 : 0 });
      }
    }
    const vol = q.v == null ? 1 : q.v; g.sfxAt(q.s === 'bow' ? 'bow' : q.s === 'shotgun' ? 'shotgun' : 'gun', o[0], o[1], o[2], vol, q.s === 'bow' ? 40 : 60 + vol * 160);
  }
  ghostThrow(pid, o, v, id) { const g = this.g; if (ITEMS[id] && (ITEMS[id].throw || ITEMS[id].proj)) { const e = g.explosives.throw(V3(o), V3(v), id, 'player', null, true); if (e) e.own = pid; } }
  // Gerçek patlama geldi: görüntü bombasını kaldır
  dropGhost(x, y, z, r = 6) {
    const X = this.g.explosives; let b = null, bd = r;
    for (const e of X.list) if (e.ghost) { const d = Math.hypot(e.p.x - x, e.p.y - y, e.p.z - z); if (d < bd) { bd = d; b = e; } }
    if (b) { this.g.scene.remove(b.mesh); X.list = X.list.filter((e) => e !== b); }
  }
  // Ağdan gelen görsel/işitsel olay
  playFx(m) {
    const g = this.g, X = g.explosives, N = (i) => Number(m[i]) || 0;
    switch (m[0]) {
      case 'n': g.hud.notify(dec(m[1]), m[2] === 'big' || m[2] === 'warn' ? m[2] : ''); break;
      case 's': g.sfxAt(String(m[1]), N(2), N(3), N(4), Math.min(2, N(5)), Math.min(400, N(6))); break;
      case 't': g.tracer(new THREE.Vector3(N(1), N(2), N(3)), new THREE.Vector3(N(4), N(5), N(6))); break;
      case 'bm': this.dropGhost(N(1), N(2), N(3)); X.boomFx(new THREE.Vector3(N(1), N(2), N(3)), Math.min(12, N(4))); break;
      case 'fi': X.fireAt(new THREE.Vector3(N(1), N(2), N(3)), Math.min(5, N(4)), Math.min(60, N(5)), 0, null, true); break;
      case 'sm': this.dropGhost(N(1), N(2), N(3)); X.smokeAt(new THREE.Vector3(N(1), N(2), N(3)), Math.min(60, N(4)), true); break;
      case 'fb': this.dropGhost(N(1), N(2), N(3)); X.flashAt(new THREE.Vector3(N(1), N(2), N(3)), ITEMS.flashbang.throw, true); break;
      case 'sh': this.ghostShot(m[1], m[2], m[3] || null, m[4] || {}); break;
      case 'th': this.ghostThrow(m[1], m[2], m[3], m[4]); break;
      default: break;
    }
  }

  // ---------- Yerel oyuncunun durumu ----------
  myState() { return packSelf(this.g, this.sw); }
  // değişmediyse null
  myInfo(force) { const i = packInfo(this.g, keyOf), s = JSON.stringify(i); if (!force && s === this.infoSig) return null; this.infoSig = s; return i; }
  myVehicle() {
    const g = this.g, b = g.boat; if (!b || g.seat) return null;
    const r = (v) => Math.round((v || 0) * 100) / 100;
    return [keyOf(b), r(b.x), r(b.y), r(b.z), Math.round((b.rot || 0) * 1000) / 1000, r(b.mesh ? b.mesh.rotation.x : 0), r(b.s), b.burning ? 1 : 0];
  }
  system(t, cls = 'sys') { this.g.hud.chatAdd(null, t, cls); }

  // ---------- Oyuncular menüsü ----------
  playersMenu() {
    const g = this.g, hud = g.hud, me = g.pid;
    const bars = (p) => (p == null ? '' : `<span class="pbar">${[60, 120, 220, 400].map((x, i) => `<i class="${p < [400, 220, 120, 60][i] ? 'f' : ''}" style="height:${(i + 1) * 25}%"></i>`).join('')}</span> <small class="muted">${Math.round(p)} ms</small>`);
    const rows = [...this.names].map(([pid, q]) => { const p = this.pl.get(pid); return `<tr><td><b style="color:${colOf(pid)}">${esc(q.name)}</b>${pid === 0 ? ' 👑' : ''}${pid === me ? ' <small class="muted">(sen)</small>' : ''}</td><td class="muted">${p && p.dead ? '💀' : p && !this.pvp ? `❤️ ${p.hpv}` : ''}</td><td>${pid === me && me === 0 ? '' : bars(q.ping)}</td>${me === 0 ? `<td>${pid ? `<button data-p="k${pid}">Çıkar</button> <button data-p="b${pid}">Yasakla</button>` : ''}</td>` : ''}</tr>`; }).join('');
    hud.showPopup(`<div class="ptitle">👥 ${esc(this.title)} <span class="muted">· ${this.names.size}/${this.max} · ${this.pvp ? '⚔️ Savaş açık' : '🤝 Dostluk'}</span> <button class="x" data-p="x">✖</button></div><table class="ptab">${rows}</table>${this.menuExtra()}`, (a) => {
      if (a === 'x') { hud.hidePopup(); return; }
      if (this.menuAct(a) !== false) this.playersMenu();
    });
  }
  menuExtra() { return ''; }
  menuAct() { return false; }
}
