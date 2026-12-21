// Savunma: tuzaklar, taretler, barikat ve zamanla dolan sandıklar. Game sınıfına eklenir; çok oyunculuda yalnızca sunucuda çalışır.
import * as THREE from 'three';
import { rectOf } from './entities.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const DefenseMixin = {
  // Sahibine (yoksa herkese) bildir
  tellOwner(e, t, cls) { const o = this.net && e.own != null ? this.net.byId(e.own) : this; if (o) o.notify(t, cls); },
  // Tuzak bu oyuncuya işler mi?
  trapFoe(e, p) { return !p.dead && !p.creative && !p.flying && (!this.net || this.net.pvp || (e.own || 0) === (p.pid || 0)); },
  // Taretin düşman sayacağı oyuncular (yalnız çok oyunculu + PvP)
  turretFoes(e) { return this.net && this.net.pvp ? this.net.plist().filter((p) => !p.dead && !p.creative && !p.inSafe && !this.net.friendly(e, p)) : []; },
  // İki nokta arası açık mı?
  clearShot(a, b, skip = 0.4) {
    const d = b.clone().sub(a), L = d.length(); if (L < 0.5) return true;
    d.divideScalar(L);
    if (this.explosives.smokeBlocks(a.x, a.y, a.z, b.x, b.y, b.z)) return false;
    const bh = this.building.rayCast(a, d, L - skip); if (bh) return false;
    if (this.monuments.rayCast(a, d, L - skip)) return false;
    for (let t = 2; t < L; t += 2) if (this.world.heightAt(a.x + d.x * t, a.z + d.z * t) > a.y + d.y * t && !this.metro.inside(a.x + d.x * t, a.y + d.y * t, a.z + d.z * t)) return false;
    return true;
  },
  // En yakın görülebilen hedef (hayvan, haydut ya da düşman oyuncu)
  pickTarget(e, R, h, ok) {
    const L = [];
    for (const a of this.animals.list) { if (a.dead || !ok(a)) continue; const d = Math.hypot(a.x - e.x, a.z - e.z); if (d < R && Math.abs(a.y - e.y) < R * 0.6 + 2) L.push({ d, a }); }
    for (const p of this.turretFoes(e)) { const d = Math.hypot(p.pos.x - e.x, p.pos.z - e.z); if (d < R && Math.abs(p.pos.y - e.y) < R * 0.6 + 2) L.push({ d, p }); }
    L.sort((x, y) => x.d - y.d);
    const o = V(e.x, e.y + h, e.z);
    for (const c of L.slice(0, 3)) if (this.clearShot(o, this.tgPos(c))) return c;
    return null;
  },
  tgPos(c) { return c.p ? V(c.p.pos.x, c.p.pos.y + (c.p.crouch ? 0.6 : 1.1), c.p.pos.z) : V(c.a.x, c.a.y + c.a.D.h * 0.6, c.a.z); },
  tgOk(c) { return !!c && (c.p ? !c.p.dead : !c.a.dead); },
  tgHurt(c, e, dmg, kind, name) {
    if (c.p) c.p.damage(dmg, true, true, kind, { by: name });
    else this.animals.damage(c.a, dmg, this, { trap: true, fire: kind === 'fire', by: this.net && e.own ? this.net.byId(e.own) : null });
  },
  // Taret başını hedefe çevir
  aimHead(e, x, z, dt, sp) {
    const want = Math.atan2(-(x - e.x), -(z - e.z)) - (e.rot || 0);
    e.ay = Math.round(want * 50) / 50;
    if (!e.head) return;
    let dy = want - e.head.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); e.head.rotation.y += dy * Math.min(1, dt * sp);
  },
  jaws(e) { if (e.jaws) e.jaws.children.forEach((j) => { j.rotation.z = e.sprung > 0 ? j.userData.s * 1.35 : 0; }); },

  updateDefense(dt) {
    this.defT = (this.defT || 0) + dt;
    const tick = this.defT >= 0.1; if (tick) this.defT = 0;
    const PL = this.plist();
    for (const e of this.ents.list.slice()) {
      const t = e.type;
      if (t === 'beartrap') {
        if (e.sprung) { e.sprung = Math.max(0, e.sprung - dt); this.jaws(e); continue; }
        if (!tick) continue;
        let hit = false;
        for (const p of PL) if (Math.hypot(p.pos.x - e.x, p.pos.z - e.z) < 0.5 && Math.abs(p.pos.y - e.y) < 0.5 && this.trapFoe(e, p)) { p.damage(45, true, true, 'melee', { by: 'Ayı kapanı' }); hit = true; p.notify('🪤 Ayı kapanına bastın!', 'warn'); }
        for (const a of this.animals.list) if (!a.dead && Math.hypot(a.x - e.x, a.z - e.z) < 0.55 + a.D.r * 0.5) { this.animals.damage(a, 110, this, { trap: true }); a.stunT = 3; hit = true; }
        if (hit) { e.sprung = 20; this.jaws(e); this.sfxAll('thud', e.x, e.y, e.z, 1, 40); this.sfxAll('bite', e.x, e.y, e.z, 0.8, 40); }
      } else if (t === 'landmine') {
        if (!tick) continue;
        let hit = PL.some((p) => Math.hypot(p.pos.x - e.x, p.pos.z - e.z) < 0.55 && Math.abs(p.pos.y - e.y) < 0.6 && this.trapFoe(e, p));
        if (!hit) hit = this.animals.list.some((a) => !a.dead && Math.hypot(a.x - e.x, a.z - e.z) < 0.6 + a.D.r * 0.5);
        if (hit) { this.ents.remove(e); this.explosives.blast(V(e.x, e.y + 0.3, e.z), { r: 3.5, dmg: 140, build: 30 }); }
      } else if (t === 'barricade') {
        if (!tick) continue;
        const rc = rectOf(e);
        for (const a of this.animals.list) if (!a.dead && Math.abs(a.x - e.x) < rc[0] + a.D.r && Math.abs(a.z - e.z) < rc[1] + a.D.r) this.animals.damage(a, 4, this, { trap: true });
        for (const p of PL) if (Math.abs(p.pos.x - e.x) < rc[0] + 0.35 && Math.abs(p.pos.z - e.z) < rc[1] + 0.35 && Math.abs(p.pos.y - e.y) < 1.2 && this.trapFoe(e, p)) p.damage(1.5, true, true, '', { by: 'Barikat' });
      } else if (t === 'shotgun_trap') {
        e.cd = (e.cd || 0) - dt;
        if (!tick || e.cd > 0) continue;
        const c = this.pickTarget(e, 7, 0.7, (a) => a.type !== 'chicken' && a.type !== 'horse');
        if (!c) { e.cd = 0.2; continue; }
        const q = this.tgPos(c);
        this.aimHead(e, q.x, q.z, 1, 60);
        if (!this.creative && !e.inv.remove('ammo_shell', 1)) { if (!e.warned) { e.warned = 1; this.tellOwner(e, 'Pompalı tuzağın fişeği bitti!', 'warn'); } e.cd = 1; continue; }
        e.warned = 0; e.cd = 1.4;
        this.tracer(V(e.x, e.y + 0.7, e.z), q);
        this.tgHurt(c, e, 45 * Math.max(0.4, 1 - c.d / 9), 'bullet', 'Pompalı tuzak');
        this.sfxAll('shotgun', e.x, e.y, e.z, 1, 90);
        this.onContainerChanged(e);
      } else if (t === 'sam_site') {
        e.cd = (e.cd || 0) - dt;
        const H = this.attackHeli && this.attackHeli.h;
        if (!H || H.state === 'crash' || Math.hypot(H.x - e.x, H.z - e.z) > 140) continue;
        this.aimHead(e, H.x, H.z, dt, 4);
        if (e.head) e.head.rotation.x = Math.min(1.2, Math.atan2(H.y - e.y, Math.hypot(H.x - e.x, H.z - e.z)));
        if (e.cd > 0) continue;
        if (!e.inv.remove('sam_ammo', 1)) { if (!e.warned) { e.warned = 1; this.tellOwner(e, 'Hava savunma sisteminin füzesi yok!', 'warn'); } continue; }
        e.warned = 0; e.cd = 1.5;
        const from = V(e.x, e.y + 1.3, e.z);
        this.tracer(from, V(H.x, H.y, H.z)); this.particles.burst(from, '#d8d0c0', 4);
        const by = this.net && e.own ? this.net.byId(e.own) : null;
        setTimeout(() => { const h = this.attackHeli.h; if (h && Math.random() < 0.85) { this.attackHeli.damage(65, by); this.particles.burst(V(h.x, h.y, h.z), '#ffb040', 8); } }, 500);
        this.sfxAll('shotgun', e.x, e.y, e.z, 0.7, 120);
        this.onContainerChanged(e);
      } else if (t === 'flame_turret') {
        e.cd = (e.cd || 0) - dt; e.seekT = (e.seekT || 0) - dt;
        if (e.seekT <= 0) { e.seekT = 0.25; e.target = this.pickTarget(e, 5.5, 0.8, (a) => a.type !== 'chicken' && a.type !== 'horse'); }
        const c = this.tgOk(e.target) ? e.target : null, fuel = this.creative || e.inv.count('lowgrade') > 0;
        e.fl = c && fuel ? 1 : 0;
        e.fire.visible = !!e.fl;
        if (!c) continue;
        const q = this.tgPos(c);
        this.aimHead(e, q.x, q.z, dt, 8);
        e.fire.scale.set(0.8 + Math.random() * 0.4, 0.8 + Math.random() * 0.4, 1);
        if (!fuel) { if (!e.warned) { e.warned = 1; this.tellOwner(e, '🔥 Alev taretinin yakıtı bitti!', 'warn'); } continue; }
        e.warned = 0;
        if (e.cd > 0) continue;
        e.cd = 0.5;
        if (!this.creative && Math.random() < 0.5) e.inv.remove('lowgrade', 1);
        this.tgHurt(c, e, 18, 'fire', 'Alev tareti');
        this.particles.burst(q, '#ff8a30', 6);
        this.onContainerChanged(e);
      } else if (t === 'fish_trap') {
        e.acc = (e.acc || 0) + dt;
        if (e.acc < 90) continue;
        e.acc = 0;
        const bait = ['raw_meat', 'mushroom', 'corn', 'berry', 'fish_raw'].find((k) => e.inv.count(k) > 0);
        if (!bait) continue;
        e.inv.remove(bait, 1);
        e.inv.add(Math.random() < 0.2 ? 'fish_big' : 'fish_raw', 1);
        this.onContainerChanged(e);
      } else if (t === 'lockedcrate') {
        if (!e.locked && e.inv.isEmpty() && this.hud.container !== e) {
          e.locked = true; e.refill = this.time.total + 1200;
          if (e.led) e.led.material = this.ents.mats.redGlow;
        }
      } else if (t === 'autoturret') {
        e.cd = (e.cd || 0) - dt; e.seekT = (e.seekT || 0) - dt;
        if (e.seekT <= 0) { e.seekT = 0.3; e.target = this.pickTarget(e, e.powered ? 40 : 30, 0.75, (a) => a.D.behave === 'bandit' || a.type === 'wolf' || a.type === 'bear' || (a.type === 'boar' && a.aggro > 0)); }
        const c = this.tgOk(e.target) ? e.target : null;
        e.fl = c ? 1 : 0;
        if (e.eye) e.eye.material = c ? this.ents.mats.redGlow : this.ents.mats.dark;
        if (!c) { if (e.head) e.head.rotation.y += dt * 0.6; continue; }
        const q = this.tgPos(c);
        this.aimHead(e, q.x, q.z, dt, 10);
        if (e.cd > 0) continue;
        const ammo = ['ammo_rifle', 'ammo_pistol', 'ammo_rifle_hv', 'ammo_pistol_hv'].find((k) => e.inv.count(k) > 0);
        if (!ammo) { if (!e.warned) { e.warned = 1; this.tellOwner(e, '🔫 Otomatik taretin mermisi bitti!', 'warn'); } continue; }
        e.warned = 0;
        e.cd = e.powered ? 0.11 : 0.16;
        e.inv.remove(ammo, 1);
        this.tracer(V(e.x, e.y + 0.75, e.z), q);
        if (Math.random() < (c.p ? 0.6 : 0.85)) this.tgHurt(c, e, (ammo.startsWith('ammo_rifle') ? 22 : 14) * (c.p ? 0.6 : 1), 'bullet', 'Otomatik taret');
        this.sfxAll('gun', e.x, e.y, e.z, 0.8, 90);
        this.onContainerChanged(e);
      }
    }
  },

  // İstemcide yalnızca görüntü: durum sunucudan gelir
  viewDefense(dt) {
    for (const e of this.ents.list) {
      const t = e.type;
      if (t === 'beartrap') this.jaws(e);
      else if (t === 'autoturret' || t === 'flame_turret' || t === 'sam_site' || t === 'shotgun_trap') {
        if (e.eye) e.eye.material = e.fl ? this.ents.mats.redGlow : this.ents.mats.dark;
        if (t === 'flame_turret' && e.fire) { e.fire.visible = !!e.fl; if (e.fl) e.fire.scale.set(0.8 + Math.random() * 0.4, 0.8 + Math.random() * 0.4, 1); }
        if (!e.head) continue;
        if (t === 'autoturret' && !e.fl) e.head.rotation.y += dt * 0.6;
        else if (e.ay != null) { let dy = e.ay - e.head.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); e.head.rotation.y += dy * Math.min(1, dt * 9); }
      }
    }
  },
};
