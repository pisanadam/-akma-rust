// Patlayıcılar (atılabilir) ve haydut baskınları
import * as THREE from 'three';
import { ITEMS } from './items.js';
import { GRADES } from './building.js';
import { sfx } from './audio.js';

const GMULT = { twig: 4, wood: 1.6, stone: 1, metal: 0.6, armored: 0.4 };
const DOOR_MULT = { wood: 1.6, metal: 0.7, armored: 0.4 };

export const ENT_HP = { wall_high_wood: 500, wall_high_stone: 1500, barricade: 250, autoturret: 400, ladder: 150, beartrap: 150, gate_high_wood: 500, gate_high_stone: 1500, sign: 100, torch_holder: 80, stash: 60 };
// Yalnızca oyuncuların patlayıcısı kırar (baskıncı haydutlar eşyalara zarar vermez)
export const ENT_HP_P = { cupboard: 250, box: 150, box_large: 300, locker: 300, shelf: 200, furnace: 400, large_furnace: 700, workbench: 400, workbench2: 600, workbench3: 800, repair_bench: 300, shotgun_trap: 200, flame_turret: 300, sam_site: 600, landmine: 50, generator: 300, solar_panel: 150, wind_turbine: 400, battery: 250, battery_small: 150, elamp: 60, searchlight: 80, sleepbag: 100, bed: 200, vending: 0 };
export function entMaxHp(type) { return ENT_HP[type] || ENT_HP_P[type] || 0; }
export class Explosives {
  constructor(game) {
    this.g = game;
    this.list = [];
    this.mats = {
      can: new THREE.MeshLambertMaterial({ color: '#8a8478' }),
      bag: new THREE.MeshLambertMaterial({ color: '#6b5a3a', flatShading: true }),
      c4: new THREE.MeshLambertMaterial({ color: '#c8c0a0' }),
      led: new THREE.MeshBasicMaterial({ color: '#ff3020' }),
      flash: new THREE.MeshBasicMaterial({ color: '#ffd070', transparent: true, opacity: 0.9, depthWrite: false }),
    };
    this.flashes = [];
    this.smokes = []; this.fires = [];
    this.mats.smoke = new THREE.MeshLambertMaterial({ color: '#c8ccd0', transparent: true, opacity: 0.55, depthWrite: false });
    this.mats.fire = new THREE.MeshBasicMaterial({ color: '#ff8a2a', transparent: true, opacity: 0.85, depthWrite: false });
    this.mats.fire2 = new THREE.MeshBasicMaterial({ color: '#ffd86a', transparent: true, opacity: 0.8, depthWrite: false });
    this.puffGeo = new THREE.IcosahedronGeometry(1, 1);
    this.coneGeo = new THREE.ConeGeometry(0.28, 1, 6).translate(0, 0.5, 0);
  }
  mesh(id) {
    const g = new THREE.Group();
    let m;
    if (id === 'bomb_can') m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 8), this.mats.can);
    else if (id === 'satchel') m = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.14), this.mats.bag);
    else if (id === 'rocket' || id === 'rocket_hv' || id === 'rocket_inc') m = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 8).rotateX(Math.PI / 2), this.mats.can);
    else if (id === 'grenade') m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), this.mats.bag);
    else if (id === 'smoke_grenade' || id === 'flashbang') m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 8), id === 'flashbang' ? this.mats.c4 : this.mats.can);
    else if (id === '_blast') m = new THREE.Object3D();
    else m = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.2), this.mats.c4);
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.04), this.mats.led); led.position.y = 0.11;
    g.add(m, led); g.led = led;
    this.g.scene.add(g);
    return g;
  }
  // Atış
  // by: atan uzak oyuncu (çok oyunculu). ghost: yalnızca görüntü, patlamayı sunucu hesaplar
  throw(from, vel, id, owner = 'player', by = null, ghost = false) {
    const T = ITEMS[id] ? ITEMS[id].throw || ITEMS[id].proj : null;
    if (!T) return null;
    const g = this.g;
    if (g.isClient && !ghost) { g.net.sendThrow(from, vel, id); ghost = true; }
    else if (g.net && !ghost) g.net.fxThrow(from, vel, id, by);
    const e = { id, T, p: from.clone(), v: vel.clone(), fuse: T.fuse * (0.85 + Math.random() * 0.3), stuck: false, owner, by, ghost, mesh: this.mesh(id) };
    e.mesh.position.copy(e.p);
    this.list.push(e);
    g.sfxAt('swing', from.x, from.y, from.z, 1, 25);
    return e;
  }
  // Anında patlama (mayın vb.)
  blast(pt, T, owner = 'trap', by = null) {
    const e = { id: '_blast', T, p: pt.clone(), v: new THREE.Vector3(), fuse: 0, stuck: true, owner, by, mesh: this.mesh('_blast') };
    e.mesh.led = e.mesh.led || new THREE.Object3D();
    this.explode(e);
  }
  // Mermi/ok ucundaki küçük patlama (istemcide sunucuya bildirilir)
  boom(pt, T, by = null) {
    if (this.g.isClient) { this.g.net.sendBoom(pt); return; }
    this.blast(pt, T, 'player', by);
  }
  // Yerde yanan ateş
  fireAt(pt, r, t, dps, by = null, ghost = false) {
    const g = this.g;
    if (g.isClient && !ghost) { g.net.sendFire(pt, r, t, dps); return; }
    if (pt.y < -0.1 && g.world.heightAt(pt.x, pt.z) < 0) return;
    if (!ghost && g.net) g.net.fx(['fi', +pt.x.toFixed(2), +pt.y.toFixed(2), +pt.z.toFixed(2), r, t]);
    const G = new THREE.Group(), n = Math.max(3, Math.round(r * r * 2.2));
    for (let k = 0; k < n; k++) {
      const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * r, x = Math.cos(a) * d, z = Math.sin(a) * d;
      const m = new THREE.Mesh(this.coneGeo, k % 3 ? this.mats.fire : this.mats.fire2);
      const gy = Math.max(g.groundY(pt.x + x, pt.y + 0.3, pt.z + z), pt.y - 0.6);
      m.position.set(x, Math.min(gy, pt.y + 0.8) - pt.y, z); m.userData.s = 0.5 + Math.random() * 0.8; m.userData.f = Math.random() * 9; G.add(m);
    }
    G.position.copy(pt); g.scene.add(G);
    this.fires.push({ x: pt.x, y: pt.y, z: pt.z, r, t, dps, k: 0, G, by, ghost });
    if (this.fires.length > 14) { const o = this.fires.shift(); g.scene.remove(o.G); }
  }
  updateFires(dt) {
    const g = this.g;
    for (const f of this.fires.slice()) {
      f.t -= dt * (g.weather && g.weather.kind() === 'rain' ? 1 + g.weather.k * 1.5 : 1); f.k += dt;
      const T = g.time.total, e = Math.min(1, f.t / 1.5);
      for (const m of f.G.children) { const s = m.userData.s * e; m.scale.set(s, s * (0.8 + Math.sin(T * 14 + m.userData.f) * 0.3), s); }
      if (!f.ghost && f.k >= 0.5) {
        f.k = 0;
        const n = f.dps * 0.5;
        for (const p of g.plist()) if (!p.dead && Math.hypot(p.pos.x - f.x, p.pos.z - f.z) < f.r + 0.3 && Math.abs(p.pos.y - f.y) < 1.4 && g.canHurt(f.by, p)) p.damage(n, true, false, 'fire', { by: 'Ateş' });
        for (const a of g.animals.list) if (!a.dead && Math.hypot(a.x - f.x, a.z - f.z) < f.r + a.D.r && Math.abs(a.y - f.y) < 1.6) g.animals.damage(a, n * 1.4, g, { fire: true, by: f.by });
        for (const p of g.building.pieces.slice()) if ((p.g === 'twig' || p.g === 'wood') && Math.abs(p.x - f.x) < f.r + 1.6 && Math.abs(p.z - f.z) < f.r + 1.6 && Math.abs(p.y - f.y) < 3 && g.canHurtBase(f.by, p)) { p.hp -= p.g === 'twig' ? 3 : 1.5; if (p.hp <= 0) { g.building.remove(p); g.building.collapseUnsupported(); } }
      }
      if (f.t <= 0) { g.scene.remove(f.G); this.fires = this.fires.filter((x) => x !== f); }
    }
  }
  // Sis bulutu
  smokeAt(pt, t, ghost = false) {
    const g = this.g;
    if (!ghost && g.net) g.net.fx(['sm', +pt.x.toFixed(2), +pt.y.toFixed(2), +pt.z.toFixed(2), t]);
    const G = new THREE.Group(), mat = this.mats.smoke.clone();
    for (let k = 0; k < 16; k++) { const a = Math.random() * 6.28, d = Math.random() * 3.2, m = new THREE.Mesh(this.puffGeo, mat); m.position.set(Math.cos(a) * d, 0.6 + Math.random() * 2.4, Math.sin(a) * d); m.userData.s = 1.4 + Math.random() * 1.3; m.userData.f = Math.random() * 6; G.add(m); }
    G.position.copy(pt); g.scene.add(G);
    this.smokes.push({ x: pt.x, y: pt.y + 1.4, z: pt.z, r: 4.2, t, max: t, G, mat });
    g.sfxAt('hiss', pt.x, pt.y, pt.z, 1, 40);
  }
  smokeBlocks(ax, ay, az, bx, by, bz) {
    for (const s of this.smokes) {
      if (s.max - s.t < 1 || s.t < 2) continue;
      const dx = bx - ax, dy = by - ay, dz = bz - az, L = dx * dx + dy * dy + dz * dz || 1;
      const k = Math.max(0, Math.min(1, ((s.x - ax) * dx + (s.y - ay) * dy + (s.z - az) * dz) / L));
      if (Math.hypot(ax + dx * k - s.x, ay + dy * k - s.y, az + dz * k - s.z) < s.r * 0.85) return true;
    }
    return false;
  }
  // Flaş: bu cihazdaki oyuncuyu kör et; yapay zekâyı sersemlet
  flashAt(pt, T, ghost = false) {
    const g = this.g;
    if (!ghost && g.net) g.net.fx(['fb', +pt.x.toFixed(2), +pt.y.toFixed(2), +pt.z.toFixed(2)]);
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 1, depthWrite: false }));
    m.position.copy(pt); g.scene.add(m); this.flashes.push({ m, t: 0.3, r: 2.5 });
    const c = g.camera.position, to = new THREE.Vector3(pt.x - c.x, pt.y - c.y, pt.z - c.z), d = to.length();
    g.sfxAt('bang', pt.x, pt.y, pt.z, 1.3, 90);
    if (d < T.r && !g.dead) {
      to.divideScalar(d || 1);
      const blocked = d > 0.6 && (g.building.rayCast(c, to, d - 0.4) || g.monuments.rayCast(c, to, d - 0.4));
      if (!blocked) { const look = Math.max(0.25, g.lookDir.dot(to)); g.blind = Math.max(g.blind || 0, T.flash * (1 - d / (T.r * 1.4)) * look); }
    }
    if (!ghost) for (const a of g.animals.list) if (!a.dead && Math.hypot(a.x - pt.x, a.z - pt.z) < T.r * 0.7) { a.stunT = Math.max(a.stunT || 0, a.D.behave === 'bandit' ? 5 : 2.5); a.see = false; }
  }
  // Yapıya yapıştır (haydutlar kullanır)
  plant(pt, id) {
    const e = this.throw(pt, new THREE.Vector3(), id, 'raider');
    e.stuck = true;
    return e;
  }
  update(dt) {
    const g = this.g;
    for (const e of this.list.slice()) {
      e.fuse -= dt;
      e.mesh.led.visible = Math.sin(e.fuse * (e.fuse < 1.5 ? 30 : 10)) > 0;
      if (!e.stuck) {
        e.v.y -= 14 * dt * (e.T.grav != null ? e.T.grav : 1);
        if (e.T.impact) {
          if (Math.random() < 0.6) g.particles.burst(e.p.clone(), '#c8c0b0', 1);
          // hayvana çarpma
          const an = g.animals.list.find((a) => !a.dead && Math.hypot(a.x - e.p.x, a.z - e.p.z) < a.D.r + 0.3 && e.p.y > a.y && e.p.y < a.y + a.D.h + 0.2);
          if (an) { this.explode(e); continue; }
          const rp = g.net && g.net.nearBody(e.p, e.by, e.ghost);
          if (rp) { this.explode(e); continue; }
        }
        const step = e.v.clone().multiplyScalar(dt), L = step.length();
        if (L > 0) {
          const d = step.clone().divideScalar(L);
          const hb = g.building.rayCast(e.p, d, L) || g.monuments.rayCast(e.p, d, L);
          if (hb && e.T.impact) { e.p.copy(hb.point).addScaledVector(hb.n, 0.1); this.explode(e); continue; }
          if (hb) {
            e.p.copy(hb.point).addScaledVector(hb.n, 0.08);
            if (e.T.stick) { e.stuck = true; e.v.set(0, 0, 0); sfx('thud', 0.4); }
            else { const n = hb.n; const dot = e.v.dot(n); e.v.addScaledVector(n, -2 * dot).multiplyScalar(0.35); }
          } else e.p.add(step);
          const h = g.groundY(e.p.x, e.p.y + 0.5, e.p.z);
          if (e.T.impact && (e.p.y < h + 0.08 || (e.p.y < -0.2 && h < -0.2 && !g.metro.inside(e.p.x, e.p.y + 0.5, e.p.z)))) { e.p.y = Math.max(e.p.y, h + 0.1); this.explode(e); continue; }
          if (e.p.y < h + 0.08) { e.p.y = h + 0.08; e.v.y = Math.abs(e.v.y) * 0.25; e.v.x *= 0.6; e.v.z *= 0.6; if (e.T.stick || e.v.length() < 0.5) { e.stuck = true; } }
        }
        e.mesh.position.copy(e.p);
        if (e.T.impact) e.mesh.lookAt(e.p.x + e.v.x, e.p.y + e.v.y, e.p.z + e.v.z);
        else e.mesh.rotation.x += dt * 6;
      }
      if (e.fuse <= 0) {
        if (!e.ghost && e.T.dud && Math.random() < e.T.dud) { e.fuse = 2 + Math.random() * 2; e.T = Object.assign({}, e.T, { dud: 0 }); if (e.owner === 'player' && !e.by) g.hud.notify('💨 Fitil söndü… yeniden tutuşuyor!', 'warn'); continue; }
        this.explode(e);
      }
    }
    this.updateFires(dt);
    for (const s of this.smokes.slice()) {
      s.t -= dt;
      const k = Math.min(1, (s.max - s.t) / 2), o = Math.min(1, s.t / 4);
      s.mat.opacity = 0.62 * o;
      s.G.children.forEach((m) => { const q = m.userData.s * k * (1 + Math.sin(g.time.total * 0.6 + m.userData.f) * 0.08); m.scale.setScalar(Math.max(0.01, q)); });
      if (s.t <= 0) { g.scene.remove(s.G); s.mat.dispose(); this.smokes = this.smokes.filter((x) => x !== s); }
    }
    for (const f of this.flashes.slice()) {
      f.t -= dt; f.m.scale.setScalar(f.r * (1.4 - f.t * 2)); f.m.material.opacity = Math.max(0, f.t * 3);
      if (f.t <= 0) { g.scene.remove(f.m); this.flashes = this.flashes.filter((x) => x !== f); }
    }
  }
  // Patlamanın görüntüsü ve sesi (hasarsız)
  boomFx(P, r) {
    const g = this.g;
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), this.mats.flash.clone());
    m.position.copy(P); g.scene.add(m);
    this.flashes.push({ m, t: 0.4, r });
    g.particles.burst(P, '#5a4a3a', r > 2 ? 18 : 6); g.particles.burst(P, '#ffb040', r > 2 ? 10 : 4);
    const dp = Math.hypot(g.pos.x - P.x, g.pos.y + 1 - P.y, g.pos.z - P.z), big = r > 2 ? 1 : 0.4;
    sfx('explosion', Math.max(0.06, (1.6 - dp / 90) * big));
    g.flashT = Math.max(g.flashT || 0, dp < 20 ? 0.12 : 0);
    g.shake = Math.max(g.shake || 0, Math.max(0, 1 - dp / 25) * 0.4 * big);
  }
  explode(e) {
    const g = this.g, T = e.T, P = e.p;
    this.count = (this.count || 0) + 1; this.byOwner = this.byOwner || {}; this.byOwner[e.owner] = (this.byOwner[e.owner] || 0) + 1;
    g.scene.remove(e.mesh);
    this.list = this.list.filter((x) => x !== e);
    if (e.ghost) return; // sonucu sunucu gönderir
    if (T.smoke) { this.smokeAt(P, T.smoke); return; }
    if (T.flash) { this.flashAt(P, T); return; }
    this.boomFx(P, T.r);
    if (g.net) g.net.fx(['bm', +P.x.toFixed(2), +P.y.toFixed(2), +P.z.toFixed(2), T.r]);
    if (T.fire) this.fireAt(P, T.fire[0], T.fire[1], T.fire[2], e.by);
    const isPl = e.owner === 'player';
    // yapılar
    const broken = [];
    for (const p of g.building.pieces) {
      const cy = p.y + 1.5;
      const d = Math.hypot(p.x - P.x, (cy - P.y) * 0.7, p.z - P.z);
      if (d > T.r + 1.6) continue;
      if (isPl && !g.canHurtBase(e.by, p)) continue;
      const k = Math.max(0.25, 1 - Math.max(0, d - 1.6) / T.r);
      const mult = p.t === 'door' || p.t === 'shutter' || p.t === 'double' ? DOOR_MULT[p.g] || 1.6 : p.t === 'garage' || p.t === 'bars' ? 0.8 : GMULT[p.g] || 1;
      p.hp -= T.build * k * mult;
      if (p.hp <= 0) broken.push(p);
    }
    if (broken.length) {
      for (const p of broken) g.building.remove(p);
      const extra = g.building.collapseUnsupported();
      sfx('break');
      g.particles.burst(P, '#a08458', 16);
      if (e.owner === 'raider') g.announce(`💥 Baskıncılar ${broken.length + extra.length} yapı parçanı yıktı!`, 'warn');
    }
    // savunma yapıları (yüksek duvar, barikat, taret)
    for (const en of g.ents.list.slice()) {
      const mx = ENT_HP[en.type] || (isPl && ENT_HP_P[en.type]); if (!mx || en.mon) continue;
      const d = Math.hypot(en.x - P.x, en.z - P.z);
      if (d > T.r + 2 || Math.abs(en.y - P.y) > T.r + 5) continue;
      if (isPl && !g.canHurtBase(e.by, en)) continue;
      if (en.hp == null) en.hp = mx;
      en.hp -= T.build * Math.max(0.25, 1 - Math.max(0, d - 2) / T.r);
      if (en.hp <= 0) { g.spillEnt(en); g.ents.remove(en); g.particles.burst(new THREE.Vector3(en.x, en.y + 1, en.z), '#8a7a60', 16); sfx('break'); }
    }
    // canlılar
    for (const a of g.animals.list) {
      if (a.dead) continue;
      const d = Math.hypot(a.x - P.x, a.y + 0.8 - P.y, a.z - P.z);
      if (d < T.r) g.animals.damage(a, T.dmg * (1 - d / T.r), g, { by: e.by, trap: !isPl, boom: true });
    }
    for (const p of g.plist()) {
      const dp = Math.hypot(p.pos.x - P.x, p.pos.y + 1 - P.y, p.pos.z - P.z);
      if (dp < T.r && !p.dead && (!isPl || g.canHurt(e.by, p))) p.damage(T.dmg * (1 - dp / T.r), true, true, 'explosion', { by: isPl ? (e.by || g) : 'Patlama' });
    }
    if (g.tank && g.tank.t && e.owner !== 'tank') { const t = g.tank.t; const dh = Math.hypot(t.x - P.x, t.y + 1.2 - P.y, t.z - P.z); if (dh < T.r + 3) g.tank.damage(T.build * 0.6 * (1 - dh / (T.r + 3)) + 30, e.by); }
    if (g.attackHeli && g.attackHeli.h && e.owner !== 'heli') { const h = g.attackHeli.h; const dh = Math.hypot(h.x - P.x, h.y - P.y, h.z - P.z); if (dh < T.r + 3) g.attackHeli.damage(T.build * 1.2 * (1 - dh / (T.r + 3)) + 60, e.by); }
    // varil/kaynak
    g.world.nearby(P.x, P.z, T.r, (r) => { if (r.alive && r.kind === 'barrel' && Math.hypot(r.x - P.x, r.z - P.z) < T.r) { r.amt = 0; g.breakBarrel && g.breakBarrel(r); } });
  }
  clear() { for (const e of this.list) this.g.scene.remove(e.mesh); this.list = []; }
}

// Gece baskınları: üssün varsa haydutlar gelip duvarları patlatabilir
export class Raids {
  constructor(game) { this.g = game; this.next = game.time.total + 900 + Math.random() * 600; this.active = null; }
  baseCenter() {
    const fs = this.g.building.pieces.filter((p) => p.t === 'foundation');
    if (fs.length < 4) return null;
    let x = 0, z = 0; for (const p of fs) { x += p.x; z += p.z; }
    return { x: x / fs.length, z: z / fs.length, n: fs.length };
  }
  start() {
    const g = this.g, c = this.baseCenter();
    if (!c) return false;
    const n = Math.min(5, 2 + Math.floor(c.n / 8));
    const ang = Math.random() * 6.28;
    const home = { x: c.x, z: c.z, R: 30, raid: true };
    const out = [];
    let base = ang;
    for (let k = 0; k < 24; k++) { base = ang + k * 0.27; if (g.world.heightAt(c.x + Math.cos(base) * 70, c.z + Math.sin(base) * 70) > 0.8) break; }
    for (let i = 0, tries = 0; out.length < n && tries < 40; tries++, i++) {
      const a = base + (i - n / 2) * 0.12 + (tries > n ? (Math.random() - 0.5) * 1.5 : 0), r = (tries > n ? 45 : 70) + Math.random() * 10;
      const x = c.x + Math.cos(a) * r, z = c.z + Math.sin(a) * r;
      if (g.world.heightAt(x, z) < 0.5) continue;
      const an = g.animals.spawnRaider(x, z, home);
      out.push(an);
    }
    if (!out.length) return false;
    this.active = { home, list: out, until: g.time.total + 420 };
    g.announce(`⚠️ <b>BASKIN!</b> ${out.length} haydut üssüne geliyor!`, 'big');
    sfx('growl', 0.8);
    return true;
  }
  update(dt) {
    const g = this.g;
    if (!this.active) {
      if (g.time.total >= this.next) {
        this.next = g.time.total + 1500 + Math.random() * 1200;
        if (g.isNight() || Math.random() < 0.35) this.start();
      }
      return;
    }
    const R = this.active;
    for (const a of R.list) {
      if (a.dead) continue;
      const dh = Math.hypot(a.x - R.home.x, a.z - R.home.z);
      a.bombT = (a.bombT || 6) - dt;
      if (!a.see && dh < 30 && a.bombT <= 0) {
        // en yakın yapı parçasına patlayıcı yerleştir
        let best = null, bd = 1e9;
        for (const p of g.building.pieces) { if (p.t === 'foundation' || p.t === 'floor') continue; const d = Math.hypot(p.x - a.x, p.z - a.z); if (d < bd) { bd = d; best = p; } }
        const door = g.building.pieces.find((q) => q.t === 'door' && !q.open && !q.lock && Math.hypot(q.x - a.x, q.z - a.z) < 3);
        if (door) { g.building.toggleDoor(door); sfx('door', 0.6); a.bombT = 4; if (!R.doorMsg) { R.doorMsg = 1; g.announce('🚪 Baskıncılar kilitsiz kapını açtı!', 'warn'); } continue; }
        if (best && bd >= 3.5) { a.tx = best.x + (a.x - best.x) / bd * 1.5; a.tz = best.z + (a.z - best.z) / bd * 1.5; a.t = 1.5; a.bombT = 0.5; }
        else if (best) {
          a.bombT = 22 + Math.random() * 10;
          g.explosives.plant(new THREE.Vector3(a.x + (best.x - a.x) * 0.7, best.y + 1.0, a.z + (best.z - a.z) * 0.7), 'satchel');
          a.tx = a.x - (best.x - a.x) * 2; a.tz = a.z - (best.z - a.z) * 2; a.t = 5;
        } else a.bombT = 3;
      }
    }
    if (R.list.every((a) => a.dead) || g.time.total > R.until) {
      if (R.list.every((a) => a.dead)) { g.announce('🛡️ Baskın püskürtüldü!', 'big'); g.creditAll('raid', 1); }
      for (const a of R.list) if (!a.dead) g.animals.remove(a);
      this.active = null;
    }
  }
}
