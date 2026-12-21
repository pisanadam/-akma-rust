// Oyuncu ekipmanı: mermi türü seçimi, gece görüşü, dürbün, onarım, kaplama.
// Ayrıca tek/çok oyunculu ortak yardımcılar (en yakın oyuncu, uzaktan ses, duyuru). Game sınıfına eklenir.
import * as THREE from 'three';
import { ITEMS, RECIPES, ammoKinds, ammoOf } from './items.js';
import { GRADES, DOORLIKE, maxHp } from './building.js';
import { entMaxHp } from './explosives.js';
import { SKINS, skinOpen, unlockSkin, skinnable } from './skins.js';
import { sfx } from './audio.js';

const FRAG = { gears: 1, blade: 1, pipe: 1, spring: 1, sewing: 1, rope: 1, tarp: 1 }; // onarımda istenmeyen bileşenler

export const GearMixin = {
  // ---------- Oyuncular ----------
  plist() { return this.net ? this.net.plist() : [this]; },
  // en yakın oyuncu; alive=true ise yalnız yaşayanlar (yoksa null)
  nearP(x, z, alive = false) {
    let b = null, bd = 1e12;
    for (const p of this.plist()) {
      if (p.dead && (alive || b)) continue;
      const d = (p.pos.x - x) ** 2 + (p.pos.z - z) ** 2;
      if (d < bd || (b && b.dead)) { bd = d; b = p; }
    }
    return b || (alive ? null : this);
  },
  minPD(x, z) { let m = 1e9; for (const p of this.plist()) m = Math.min(m, Math.hypot(p.pos.x - x, p.pos.z - z)); return m; },
  playerById(id) { return this.net ? this.net.byId(id) : null; },
  notify(t, cls) { this.hud.notify(t, cls); },
  credit(kind, type, src) { if (this.prog) this.prog.on(kind, type, src); },
  creditAll(kind, n) { for (const p of this.plist()) p.credit(kind, n); },
  // herkese duyuru
  announce(t, cls = '') { if (this.hud) this.hud.notify(t, cls); if (this.net && !this.isClient) this.net.fx(['n', t, cls]); },
  // konumdan gelen ses: uzaklık ve yön
  sfxAt(name, x, y, z, vol = 1, range = 70) {
    const c = this.camera.position, dx = x - c.x, dy = y - c.y, dz = z - c.z, d = Math.hypot(dx, dy, dz);
    if (d > range) return;
    const k = 1 - d / range;
    const pan = d < 1 ? 0 : (dx * Math.cos(this.yaw) - dz * Math.sin(this.yaw)) / d;
    sfx(name, vol * k * k, pan * Math.min(1, d / 6));
  },
  // sunucuda: diğer oyunculara da duyur
  sfxAll(name, x, y, z, vol = 1, range = 70) {
    this.sfxAt(name, x, y, z, vol, range);
    if (this.net && !this.isClient) this.net.fx(['s', name, +x.toFixed(1), +y.toFixed(1), +z.toFixed(1), vol, range], x, z, range);
  },
  // by: saldıran uzak oyuncu (null = bu cihazdaki oyuncu)
  canHurt(by, p) { return !this.net || (by || this) === p || this.net.pvp; },
  canHurtBase(by, o) { return !this.net || this.net.canRaid(by || this, o); },

  // Kırılan eşyanın içindekiler yere çanta olarak düşer
  spillEnt(e) {
    if (!e.inv || e.inv.isEmpty()) return;
    const b = this.ents.add({ type: 'bag', x: e.x, y: e.y, z: e.z, rot: 0, expire: this.time.total + 1800 });
    b.inv.load(e.inv.s.filter(Boolean).slice(0, 30));
    e.inv.load([]);
  },
  igniteAnimal(a, t, dps, by = null) {
    if (this.isClient) { this.net.ignite(a, t, dps); return; }
    if (!a.burn || a.burn.t < t) a.burn = { t, dps, by, k: 0 };
  },

  // ---------- Mermi türleri ----------
  ammoBase(it) { const d = it && ITEMS[it.id]; return !d ? null : d.gun ? d.gun.ammo : d.bow ? 'arrow' : null; },
  ammoSel(it) { const b = this.ammoBase(it); return b ? ammoOf(it, b) : null; },
  ammoChoices(it) { const b = this.ammoBase(it); return b ? ammoKinds(b).filter((k) => k === b || this.creative || this.inv.count(k) > 0 || ammoOf(it, b) === k) : []; },
  setAmmoType(it, id) {
    const b = this.ammoBase(it); if (!b || ammoOf(it, b) === id || !ammoKinds(b).includes(id)) return;
    const cur = ammoOf(it, b), G = ITEMS[it.id].gun;
    if (id === b) delete it.at; else it.at = id;
    if (G && it.ammo > 0) { const n = it.ammo; it.ammo = 0; if (!this.creative) { const left = this.inv.add(cur, n); if (left > 0) this.spawnDrop({ id: cur, n: left }); } }
    this.reloading = false; this.drawing = false;
    sfx('reload');
    this.hud.notify(`${ITEMS[id].i} Mühimmat: <b>${id === b ? 'Standart' : ITEMS[id].av.t}</b>`);
    if (G && it === this.held() && (this.creative || this.inv.count(id) > 0)) this.startReload(it, G);
    this.updateAmmo();
  },
  cycleAmmo() {
    const it = this.held(), L = this.ammoChoices(it);
    if (L.length < 2) { if (L.length) this.hud.notify('Bu silah için başka mühimmat türün yok (Üretim → Silahlar)'); return; }
    const i = L.indexOf(this.ammoSel(it));
    this.setAmmoType(it, L[(i + 1) % L.length]);
  },

  // ---------- Gece görüşü ----------
  nvItem() { const h = this.wear.s[0]; return h && ITEMS[h.id].wear.nv ? h : null; },
  nvActive() { return !!this.nvOn; },
  toggleNv() {
    const h = this.nvItem(); if (!h) return;
    if (!this.nvOn && h.dur <= 0) { this.hud.notify('🔋 Gözlüğün pili bitmiş — Tamir Tezgâhında yenile', 'warn'); sfx('empty'); return; }
    this.nvOn = !this.nvOn; sfx(this.nvOn ? 'nvon' : 'ui');
  },
  updateNv(dt) {
    const h = this.nvItem();
    if (this.nvOn && (!h || this.dead)) this.nvOn = false;
    if (this.nvOn && !this.creative) { h.dur = Math.max(0, h.dur - dt); if (h.dur <= 0) { this.nvOn = false; this.hud.notify('🔋 Gece görüş gözlüğünün pili bitti', 'warn'); sfx('empty'); } }
    this.hud.setNv(!!h, this.nvOn);
    if (this.blind > 0) this.blind = Math.max(0, this.blind - dt);
    this.hud.setBlind(this.blind || 0);
  },

  // ---------- Dürbün ----------
  updateBino(dt) {
    const it = this.held(), on = !!this.bino && !!it && !!ITEMS[it.id].bino && !this.dead && !this.hud.isOpen();
    if (!on) this.bino = false;
    this.hud.setBino(on);
    if (!on) return;
    this.binoT = (this.binoT || 0) - dt;
    if (this.binoT <= 0) { this.binoT = 0.2; const h = this.aim(Math.min(900, this.s.viewDist + 60)); this.binoHit = h && h.point; this.hud.setBinoDist(h ? `${Math.round(h.t)} m` : '— m'); }
  },
  binoMark() {
    if (!this.bino || !this.binoHit) { this.hud.notify('Önce dürbünle bir yere bak', 'warn'); return; }
    const p = this.binoHit;
    this.markers = this.markers.filter((m) => Math.hypot(m.x - p.x, m.z - p.z) > 6);
    if (this.markers.length >= 8) this.markers.shift();
    this.markers.push({ x: Math.round(p.x), z: Math.round(p.z) });
    this.syncMarkers(); sfx('ui'); this.hud.notify('📍 Baktığın yer haritada işaretlendi');
  },

  // ---------- Onarım ----------
  // Her onarım azami dayanıklılığı biraz düşürür
  maxDur(it) { const d = ITEMS[it.id].dur || 0; return Math.round(d * Math.max(0.5, 1 - (it.rp || 0) * 0.07)); },
  recipeCost(id, k) {
    const r = RECIPES.find((x) => x.id === id), out = {};
    if (!r) return { scrap: Math.max(2, Math.ceil(40 * k)) };
    for (const c in r.cost) if (!FRAG[c] && !ITEMS[c].dur) { const n = Math.ceil(r.cost[c] / (r.out || 1) * k); if (n > 0) out[c] = n; }
    if (!Object.keys(out).length) out.scrap = Math.max(2, Math.ceil(20 * k));
    return out;
  },
  repairCost(it) { const m = this.maxDur(it); return this.recipeCost(it.id, 0.45 * Math.max(0.05, 1 - it.dur / (m || 1))); },
  canRepair(it) { return !!it && !!ITEMS[it.id].dur && it.dur != null && it.dur < Math.min(this.maxDur(it), Math.round(ITEMS[it.id].dur * Math.max(0.5, 1 - ((it.rp || 0) + 1) * 0.07))) - 0.5; },
  repairItem(it) {
    if (!this.canRepair(it)) { this.hud.notify('Bu eşya zaten sağlam'); return false; }
    const cost = this.repairCost(it);
    if (!this.creative) {
      if (!this.inv.has(cost)) { this.hud.notify('Onarım için malzeme yetersiz', 'warn'); sfx('hurt'); return false; }
      this.inv.take(cost);
    }
    it.rp = (it.rp || 0) + 1; it.dur = this.maxDur(it);
    sfx('build'); this.credit('repair', 1);
    this.hud.notify(`🔧 ${ITEMS[it.id].n} onarıldı`);
    this.onInvChanged();
    return true;
  },
  // Çekiçle: yapı parçası ya da yerleştirilmiş eşya
  hpOf(o, piece) { return piece ? [o.hp, maxHp(o)] : [o.hp == null ? entMaxHp(o.type) : o.hp, entMaxHp(o.type)]; },
  fixCost(o, piece) {
    const [h, m] = this.hpOf(o, piece), k = Math.max(0, 1 - h / m);
    if (!piece) return this.recipeCost(o.type, k * 0.5);
    if (DOORLIKE[o.t]) return this.recipeCost(this.doorItem(o), k * 0.5);
    const out = {}, c = GRADES[o.g].cost; for (const q in c) { const n = Math.ceil(c[q] * k * 0.5); if (n > 0) out[q] = n; }
    return out;
  },
  doorItem(p) { return p.t === 'door' ? { metal: 'door_metal', armored: 'door_armored' }[p.g] || 'door' : { garage: 'garage_door', shutter: 'shutter', bars: 'window_bars', double: p.g === 'metal' ? 'double_door_metal' : 'double_door' }[p.t]; },
  fixObj(o, piece) {
    const [h, m] = this.hpOf(o, piece); if (!m || h >= m) return;
    const cost = this.fixCost(o, piece);
    if (!this.creative) {
      if (!this.inv.has(cost)) { this.hud.notify('Onarım için malzeme yetersiz', 'warn'); sfx('hurt'); return; }
      this.inv.take(cost);
    }
    o.hp = m; sfx('build'); this.credit('repair', 1);
    this.particles.burst(new THREE.Vector3(o.x, o.y + 1, o.z), '#c8b088', 8);
    this.hud.notify('🔧 Onarıldı'); this.onInvChanged();
  },
  // Yakındaki hasarlı her şeyi onar (malzeme yettiği kadar)
  fixAround(R = 20) {
    const list = this.building.pieces.map((p) => [p, true]).concat(this.ents.list.filter((e) => e.hp != null && entMaxHp(e.type) && !e.mon).map((e) => [e, false]))
      .filter(([o, pc]) => { const [h, m] = this.hpOf(o, pc); return h < m - 0.5 && Math.hypot(o.x - this.pos.x, o.z - this.pos.z) < R && this.canHurtBase(null, o); });
    let n = 0;
    for (const [o, pc] of list) { const c = this.fixCost(o, pc); if (!this.creative) { if (!this.inv.has(c)) continue; this.inv.take(c); } o.hp = this.hpOf(o, pc)[1]; n++; }
    if (n) { sfx('build'); this.credit('repair', n); this.hud.notify(`🔧 ${n} parça onarıldı${n < list.length ? ` · ${list.length - n} parçaya malzeme yetmedi` : ''}`); this.onInvChanged(); }
    else this.hud.notify(list.length ? 'Onarım için malzeme yetersiz' : 'Yakında hasarlı bir şey yok', list.length ? 'warn' : '');
  },

  // ---------- Kaplama ----------
  applySkin(it, id) {
    if (!it || !skinnable(ITEMS[it.id])) return;
    if (id && !skinOpen(id)) {
      const s = SKINS[id]; if (!s || !s.cost) return;
      if (!this.creative) { if (this.inv.count('scrap') < s.cost) { this.hud.notify(`Yetersiz hurda (${s.cost} gerekli)`, 'warn'); sfx('hurt'); return; } this.inv.remove('scrap', s.cost); }
      unlockSkin(id); this.hud.notify(`🎨 <b>${s.n}</b> kaplaması kalıcı olarak açıldı!`, 'big');
    }
    if (id) it.sk = id; else delete it.sk;
    sfx('build'); this.onInvChanged();
  },
};
