// Oyun çekirdeği: oyuncu, fizik, toplama, inşa, hayatta kalma, gün/gece, kayıt
import * as THREE from 'three';
import { World, RT } from './world.js';
import { Building, GRADES, PIECES, DOORLIKE, OPENABLE, doorName, maxHp } from './building.js';
import { Entities, ENT, WB_TIER } from './entities.js';
import { ViewModel } from './viewmodel.js';
import { Inventory, ITEMS, RECIPES, TEAS, ammoOf } from './items.js';
import { setSignText, COMFORT, fillUw } from './ents2.js';
import { HackCrates, Tank } from './events2.js';
import { mulberry32 } from './noise.js';
import { HUD } from './hud.js';
import { Animals, Arrows } from './animals.js';
import { sfx } from './audio.js';
import { saveWorldData, upsertMeta } from './saves.js';
import { rollLoot } from './loot.js';
import { Monuments, pickMonuments } from './monuments.js';
import { Weather, Airdrops, AttackHeli } from './events.js';
import { Explosives, Raids } from './explosives.js';
import { Fishing } from './fishing.js';
import { toggleFullscreen, canFullscreen, isFullscreen } from './fullscreen.js';
import { ui } from './icons.js';
import { setTexQuality } from './textures.js';
import { Grass } from './foliage.js';
import { Power, ELEC } from './power.js';
import { CargoShip } from './sea.js';
import { Railway } from './rail.js';
import { GearMixin } from './gear.js';
import { DefenseMixin } from './defense.js';
import { Progress } from './progress.js';
import { entMaxHp } from './explosives.js';
import { tickAudio } from './audio.js';
import { Metro } from './metro.js';

const DAY_LEN = 1500; // saniye (25 dk tam gün)
const SWIM_Y = -1.35;
const RES_NAMES = {
  pine: 'Çam Ağacı', oak: 'Meşe Ağacı', stone: 'Taş Kayası', metal: 'Metal Kayası', sulfur: 'Sülfür Kayası', hemp: 'Kenevir',
  barrel: 'Varil', crate: 'Erzak Sandığı',
  mushroom: 'Mantar', stonepile: 'Taş Yığını', woodpile: 'Odun Yığını', metalpile: 'Metal Cevheri Yığını', sulfurpile: 'Sülfür Yığını',
};
const DIFF = { easy: 0.5, normal: 1, hard: 1.6 };
// v0.16 araç ayarları
const HELI = { minicopter: { sp: 16, spS: 26, up: 7, fuel: 3, n: 'Mini Helikopter' }, scrap_heli: { sp: 14, spS: 23, up: 6, fuel: 2.2, n: 'Nakliye Helikopteri' } };
const BOATS = { boat: { max: 7.5, maxS: 11, fuel: 0 }, rhib: { max: 15, maxS: 22, fuel: 5 } };
const RIDE_ALL = ['boat', 'minicopter', 'rhib', 'submarine', 'scrap_heli', 'balloon', 'workcart', 'horse', 'car'];
const RIDE = ['boat', 'minicopter', 'rhib', 'submarine', 'scrap_heli', 'balloon'];
// Yolcu koltukları: [sağ, yukarı, arka]
export const SEATS = {
  car: [[0.45, 0.85, 0.3], [-0.45, 0.85, 1.0]], rhib: [[0.4, 0.05, 1.5], [-0.4, 0.05, 1.5], [0, 0.05, -1.4]], boat: [[0, 0.05, -1.0]], minicopter: [[0.75, 0.45, 0.2]],
  scrap_heli: [[0.5, 0.5, 0.2], [-0.5, 0.5, 0.2], [0.5, 0.5, 1.4], [-0.5, 0.5, 1.4]], balloon: [[0.45, 0.9, 0.45], [-0.45, 0.9, -0.45], [0.45, 0.9, -0.45]], submarine: [[0, 0.5, 0.9]], workcart: [[0.5, 0.95, 1.4], [-0.5, 0.95, 1.4]], horse: [[0, 1.6, 0.85]],
};
const WET = { boat: 1, fish_trap: 1, rhib: 1, submarine: 1 };
const VEH_NAMES = { rhib: '🚤 Motorlu Bot', submarine: '🟡 Denizaltı', scrap_heli: '🚁 Nakliye Helikopteri', balloon: '🎈 Sıcak Hava Balonu' };
// Güvenli kasaba tüccarları: { ver, al }
export const TRADES = {
  weapons: { n: 'Silahçı', list: [
    { give: { shark_fin: 2 }, get: ['scrap', 40] }, { give: { metal_frag: 300 }, get: ['ammo_pistol', 30] }, { give: { sulfur: 200 }, get: ['ammo_rifle', 20] },
    { give: { scrap: 120 }, get: ['att_flash', 1] }, { give: { scrap: 150 }, get: ['att_silencer', 1] }, { give: { scrap: 250 }, get: ['att_laser', 1] }, { give: { scrap: 350 }, get: ['att_scope', 1] },
    { give: { scrap: 60 }, get: ['bucket_helmet', 1] }, { give: { scrap: 300 }, get: ['kevlar_vest', 1] }, { give: { scrap: 260 }, get: ['bomb_suit', 1] }, { give: { scrap: 450 }, get: ['semi_rifle', 1] },
  ] },
  farm: { n: 'Çiftçi', list: [
    { give: { corn: 10 }, get: ['scrap', 15] }, { give: { pumpkin: 5 }, get: ['scrap', 15] }, { give: { berry: 20 }, get: ['scrap', 12] }, { give: { leather: 50 }, get: ['scrap', 20] }, { give: { raw_meat: 10 }, get: ['scrap', 10] },
    { give: { scrap: 30 }, get: ['seed_berry', 10] }, { give: { scrap: 25 }, get: ['seed_corn', 10] }, { give: { scrap: 40 }, get: ['fertilizer', 10] }, { give: { scrap: 50 }, get: ['tea_heal', 2] },
    { give: { scrap: 60 }, get: ['horse_shoes', 1] }, { give: { scrap: 100 }, get: ['saddle', 1] }, { give: { scrap: 150 }, get: ['horse_armor', 1] },
  ] },
  tools: { n: 'Hırdavatçı', list: [
    { give: { wood: 1000 }, get: ['scrap', 25] }, { give: { stone: 1000 }, get: ['scrap', 20] }, { give: { metal_frag: 200 }, get: ['scrap', 30] }, { give: { crude_oil: 50 }, get: ['lowgrade', 150] },
    { give: { scrap: 80 }, get: ['fuse', 1] }, { give: { scrap: 150 }, get: ['dive_tank', 1] }, { give: { scrap: 80 }, get: ['diving_fins', 1] }, { give: { scrap: 60 }, get: ['diving_mask', 1] },
    { give: { scrap: 200 }, get: ['gears', 4] }, { give: { scrap: 500 }, get: ['rhib', 1] }, { give: { scrap: 400 }, get: ['balloon', 1] },
  ] },
};
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

class Particles {
  constructor(scene) {
    this.max = 80;
    this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), new THREE.MeshLambertMaterial({ color: '#ffffff' }), this.max);
    this.mesh.frustumCulled = false;
    this.p = [];
    this.m = new THREE.Matrix4();
    this.c = new THREE.Color();
    for (let i = 0; i < this.max; i++) { this.mesh.setMatrixAt(i, this.m.makeScale(0, 0, 0)); this.mesh.setColorAt(i, this.c.set('#fff')); }
    scene.add(this.mesh);
    this.idx = 0;
  }
  burst(pt, color, n = 8) {
    for (let k = 0; k < n; k++) {
      const i = this.idx = (this.idx + 1) % this.max;
      this.p[i] = { x: pt.x, y: pt.y, z: pt.z, vx: (Math.random() - 0.5) * 4, vy: Math.random() * 4 + 1, vz: (Math.random() - 0.5) * 4, life: 0.6 + Math.random() * 0.4 };
      this.mesh.setColorAt(i, this.c.set(color).multiplyScalar(0.8 + Math.random() * 0.4));
    }
    this.mesh.instanceColor.needsUpdate = true;
  }
  update(dt) {
    let any = false;
    for (let i = 0; i < this.max; i++) {
      const p = this.p[i];
      if (!p) continue;
      any = true;
      p.life -= dt;
      if (p.life <= 0) { this.p[i] = null; this.mesh.setMatrixAt(i, this.m.makeScale(0, 0, 0)); continue; }
      p.vy -= 12 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const s = Math.min(1, p.life * 2);
      this.m.makeScale(s, s, s).setPosition(p.x, p.y, p.z);
      this.mesh.setMatrixAt(i, this.m);
    }
    if (any || this._any) this.mesh.instanceMatrix.needsUpdate = true;
    this._any = any;
  }
}

export class Game {
  constructor(app, meta, data) {
    this.app = app;
    this.meta = meta;
    this.s = app.settings;
    this.renderer = app.renderer;
    this.controls = app.controls;
    this.diff = DIFF[meta.difficulty] || 1;
    this.creative = meta.mode === 'creative';
    this.research = !this.creative && !!meta.research;
    this.learned = new Set();
    this.markers = [];
    this.markerMeshes = [];
    this.flying = false;
    // Çok oyunculu: net = Sunucu ya da İstemci (tek kişilikte null)
    this.net = null; this.isClient = false; this.pid = 0;
    this.blind = 0; this.nvOn = false; this.bino = false; this.underG = false;

    const scene = this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(this.s.fov, innerWidth / innerHeight, 0.08, this.s.viewDist + 40);
    this.camera.rotation.order = 'YXZ';
    scene.fog = new THREE.Fog('#9cc4dd', 30, 150);
    this.hemi = new THREE.HemisphereLight('#cfe3ff', '#4a4232', 0.9);
    this.sun = new THREE.DirectionalLight('#fff4e0', 1.6);
    const smap = this.s.tex === 'uhd' ? 4096 : this.s.tex === 'hd' ? 2048 : 1024;
    this.sun.shadow.mapSize.set(smap, smap);
    const sc = this.sun.shadow.camera;
    sc.left = sc.bottom = -40; sc.right = sc.top = 40; sc.near = 1; sc.far = 200;
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.04;
    scene.add(this.hemi, this.sun, this.sun.target);
    this.torchLight = new THREE.PointLight('#ffae5a', 0, 22, 1);
    this.fireLight = new THREE.PointLight('#ff9a40', 0, 24, 1);
    scene.add(this.torchLight, this.fireLight);
    this.skyNight = new THREE.Color('#142036');
    this.skyDay = new THREE.Color('#9cc4dd');
    this.skyDusk = new THREE.Color('#d98c5f');
    this.skyCol = new THREE.Color();

    // Doku/yaprak kalitesi dünya açılırken uygulanır
    const tq = this.s.tex || 'low';
    setTexQuality(tq, app.renderer.capabilities.getMaxAnisotropy());
    this.gfx = { hd: tq !== 'low', dense: tq === 'uhd', grass: this.s.grass || 0 };
    this.world = new World(scene, { seed: meta.seed, size: meta.size, density: meta.density, gfx: this.gfx });
    this.world.buildTerrain();
    this.monuments = new Monuments(scene, this.world, data && data.mons ? data.mons.map((m) => Object.assign({}, m)) : pickMonuments(this.world, (data && data.pieces) || [], (data && data.ents) || []));
    this.metro = new Metro(this, data);
    this.world.genResources((w) => { this.monuments.addLoot(w); this.metro.addLoot(w); });
    this.monuments.build(this);
    this.metro.build();
    this.building = new Building(scene);
    this.ents = new Entities(scene);
    this.particles = new Particles(scene);
    this.vm = new ViewModel();
    this.animals = new Animals(scene, this.world, this.building);
    this.tracers = [];
    this.weather = new Weather(scene);
    this.arrows = new Arrows(scene);
    this.drawing = false; this.drawT = 0;

    this.inv = new Inventory(30, 6);
    this.wear = new Inventory(4); this.wear.wear = true;
    this.temp = 20;
    this.active = 0;
    this.pos = new THREE.Vector3();
    this.vel = new THREE.Vector3();
    this.yaw = 0; this.pitch = 0;
    this.onGround = false; this.crouch = false; this.inWater = false;
    this.eyeH = 1.62;
    this.hp = 100; this.food = 60; this.water = 60;
    this.bleed = 0; this.buffs = {}; this.o2 = 100; this.comfort = 0; this.wounded = null; this.inSafe = false; this.underwater = false;
    this.time = { total: 0, day: 0.3 };
    this.craftQueue = [];
    this.buildType = 'foundation';
    this.cool = 0; this.hitT = 0;
    this.ctx = null; this.ctxT = 0;
    this.visT = 0; this.saveT = 45; this.hudT = 0;
    this.fpsF = 0; this.fpsT = 0;
    this.dead = false;
    this.paused = false;
    this.lookDir = new THREE.Vector3(0, 0, -1);
    this.ghostMat = { ok: this.building.ghostOk, bad: this.building.ghostBad };
    this.dGhost = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), this.ghostMat.ok);
    this.dGhost.visible = false;
    scene.add(this.dGhost);

    if (data) this.load(data);
    if (!data || data.fresh) this.newPlayer(data && data.near);
    this.airdrops = new Airdrops(this);
    this.explosives = new Explosives(this);
    this.raids = new Raids(this);
    this.fishing = new Fishing(this);
    this.attackHeli = new AttackHeli(this);
    this.power = new Power(this);
    this.sea = new CargoShip(this);
    this.rail = new Railway(this, data ? data.rail : undefined);
    this.hack = new HackCrates(this);
    this.tank = new Tank(this);
    if (data && data.nextCargo) this.sea.next = data.nextCargo;
    if (data && data.cargo) { try { this.sea.start(data.cargo); } catch (e) { console.warn('kargo yüklenemedi', e); this.sea.ship = null; } }
    if (data && data.nextHeli) this.attackHeli.next = data.nextHeli;
    if (data && data.nextRaid) this.raids.next = data.nextRaid;
    if (data && data.weather) { this.weather.set(data.weather); this.airdrops.next = data.nextDrop || this.airdrops.next; }
    for (const m of this.monuments.list) {
      const rc = m.recycler || [0, 0], x = m.x + rc[0], z = m.z + rc[1];
      const my = (px, pz) => Math.max(m.y, this.world.heightAt(px, pz));
      if (m.recycler) this.ents.add({ type: 'recycler', x, y: m.type !== 'camp' ? Math.max(m.y, this.world.heightAt(x, z)) : this.world.heightAt(x, z), z, rot: 0, mon: true });
      if (m.vend) { const vx = m.x + m.vend[0], vz = m.z + m.vend[1]; this.ents.add({ type: 'vending', x: vx, y: my(vx, vz), z: vz, rot: Math.PI / 2, mon: true }); }
      for (const [tx, tz, kind] of m.traders || []) this.ents.add({ type: 'trader', x: m.x + tx, y: my(m.x + tx, m.z + tz), z: m.z + tz, rot: 0, mon: true, kind });
      if (m.fuseAt) {
        const f = m.fuseAt, r = m.readerAt, d = m.doorAt;
        m.fuse = this.ents.add({ type: 'fusebox', x: m.x + f[0], y: m.y, z: m.z + f[1], rot: Math.PI / 2, mon: true });
        m.reader = this.ents.add({ type: 'cardreader', x: m.x + r[0], y: m.y, z: m.z + r[1], rot: 0, mon: true });
        m.door = this.ents.add({ type: 'mondoor', x: m.x + d[0], y: m.y, z: m.z + d[1], rot: 0, mon: true });
        m.door.fuse = m.fuse; m.door.reader = m.reader; m.reader.door = m.door; m.reader.fuse = m.fuse;
      }
      if (m.type === 'station' || m.type === 'camp') {
        let vx = x - 2.4, vz = z;
        this.ents.add({ type: 'vending', x: vx, y: m.type !== 'camp' ? Math.max(m.y, this.world.heightAt(vx, vz)) : this.world.heightAt(vx, vz), z: vz, rot: Math.PI / 2, mon: true });
      }
      if (m.locked) {
        const lx = m.x + m.locked[0], lz = m.z + m.locked[1];
        this.ents.add({ type: 'lockedcrate', x: lx, y: m.locked[2] != null ? m.locked[2] : Math.max(m.y, this.world.heightAt(lx, lz)), z: lz, rot: 0, mon: true, locked: true });
      } else if (m.type === 'radar' || m.type === 'warehouse') {
        let lx = x + 2.6, lz = z;
        for (const [ox, oz] of [[2.6, 0], [-2.6, 0], [0, 2.6], [0, -2.6]]) { const bx = x + ox, bz = z + oz; let hit = false; this.monuments.boxesNear(bx, bz, 0.8, (b) => { if (b[4] > m.y + 0.5 && bx + 0.7 > b[0] && bx - 0.7 < b[3] && bz + 0.4 > b[2] && bz - 0.4 < b[5]) hit = true; }); if (!hit) { lx = bx; lz = bz; break; } }
        this.ents.add({ type: 'lockedcrate', x: lx, y: Math.max(m.y, this.world.heightAt(lx, lz)), z: lz, rot: 0, mon: true, locked: true });
      }
    }

    this.spawnWrecks();
    this.metro.addEnts();
    // dünyanın sabit eşyaları her cihazda aynı sırayla kurulur: ağda bu numarayla anılırlar
    this.ents.list.filter((e) => e.mon && e._u == null).forEach((e, i) => { e.nk = 'm' + i; });
    this.prog = new Progress(this, data && data.prog);
    this.hud = new HUD(this, document.getElementById('hud'), this.s);
    this.syncMarkers();
    { const fb = document.getElementById('btn-full');
      if (fb) {
        if (!canFullscreen()) fb.style.display = 'none';
        this._fsUpd = () => { fb.querySelector('i').innerHTML = ui(isFullscreen() ? 'unfull' : 'full'); };
        document.addEventListener('fullscreenchange', this._fsUpd); document.addEventListener('webkitfullscreenchange', this._fsUpd); this._fsUpd();
      } }
    this.controls.attach(document.getElementById('hud'), this.renderer.domElement);
    this.controls.reset();
    this.applySettings();
    this.selectSlot(this.active);
    this.prog.render();
    this.world.updateVisibility(this.pos.x, this.pos.z, this.s.viewDist);
    if (!data || data.fresh) setTimeout(() => this.hud.notify('🏝️ Hayatta kal! Ağaçlara ve kayalara <b>Vur</b>. 🛠️ ile alet üret.', 'big'), 600);
  }

  // Deniz dibindeki batıklar ve sandıklar (her yüklemede tohumdan aynı yere)
  spawnWrecks() {
    const W = this.world, rng = mulberry32(((this.meta.seed || 1) ^ 0x3c6ef3) >>> 0);
    const n = W.size < 400 ? 2 : W.size < 600 ? 3 : 4, got = [];
    const rig = this.monuments.list.find((m) => m.type === 'oilrig');
    for (let k = 0; k < 4000 && got.length < n; k++) {
      const x = (rng() - 0.5) * W.ext * 0.85, z = (rng() - 0.5) * W.ext * 0.85, fl = W.heightAt(x, z);
      if (fl > -7 || fl < -22) continue;
      if (rig && Math.hypot(rig.x - x, rig.z - z) < 45) continue;
      if (got.some((q) => Math.hypot(q.x - x, q.z - z) < 70)) continue;
      let land = false;
      for (let a = 0; a < 8 && !land; a++) for (const r of [35, 60, 90]) if (W.heightAt(x + Math.cos(a * 0.785) * r, z + Math.sin(a * 0.785) * r) > 0.5) { land = true; break; }
      if (!land) continue;
      const rot = rng() * 6.28;
      this.ents.add({ type: 'wreck', x, y: fl - 0.4, z, rot, mon: true });
      for (let i = 0; i < 3; i++) {
        const a = rot + i * 2.1 + 0.5, cx = x + Math.cos(a) * 5, cz = z + Math.sin(a) * 5, cy = W.heightAt(cx, cz);
        if (cy > -2) continue;
        fillUw(this.ents.add({ type: 'uwcrate', x: cx, y: cy, z: cz, rot: rng() * 6, mon: true }));
      }
      got.push({ x, z });
    }
    this.wrecks = got;
  }

  // Güvenli bölge (kasaba) içinde mi?
  safeAt(x, z, pad = 0) { for (const m of this.monuments.list) if (m.safe && Math.hypot(m.x - x, m.z - z) < m.R - 3 + pad) return true; return false; }

  // ---------- Kurulum / kayıt ----------
  // near: [x, z] verilirse (arkadaşla oyun) ona en yakın kıyı seçilir
  newPlayer(near) {
    let sp = this.world.findBeachSpawn();
    if (near) { let bd = Math.hypot(sp.x - near[0], sp.z - near[1]); for (let k = 0; k < 14; k++) { const q = this.world.findBeachSpawn(), d = Math.hypot(q.x - near[0], q.z - near[1]); if (d < bd) { bd = d; sp = q; } } }
    this.pos.set(sp.x, sp.y + 0.2, sp.z);
    this.yaw = Math.atan2(sp.x, sp.z);
    if (this.creative) {
      for (const [k, n] of [['plan', 1], ['hammer', 1], ['pickaxe_metal', 1], ['hatchet_metal', 1], ['torch', 1], ['rifle', 1]]) if (ITEMS[k]) this.inv.add(k, n);
      this.hp = 100; this.food = 100; this.water = 100;
      return;
    }
    this.inv.add('rock', 1);
    this.inv.add('torch', 1);
    this.hp = 100; this.food = 60; this.water = 60;
  }

  // Yalnız oyuncuya ait kayıt (çok oyunculuda sunucuda saklanır)
  selfData() {
    return {
      player: {
        x: this.pos.x, y: this.pos.y, z: this.pos.z, yaw: this.yaw, pitch: this.pitch,
        hp: this.hp, food: this.food, water: this.water, rads: this.rads || 0, bleed: this.bleed || 0, buffs: this.buffs, o2: this.o2, flying: this.flying, inv: this.inv.toJSON(), wear: this.wear.toJSON(), active: this.active, dead: this.dead, boat: this.boat && !this.net ? this.boat.id : null,
      },
      queue: this.craftQueue,
      buildType: this.buildType,
      learned: [...this.learned], markers: this.markers, prog: this.prog.toJSON(),
    };
  }

  serialize() {
    return Object.assign({
      v: 1,
      time: this.time,
      res: this.world.serialize(),
      pieces: this.building.serialize(),
      ents: this.ents.serialize(),
      mons: this.monuments.saveList(), metro: this.metro.save(), mp: this.mpData || undefined,
      weather: this.weather.state, nextDrop: this.airdrops.next, nextRaid: this.raids.next, nextHeli: this.attackHeli.next, nextCargo: this.sea ? this.sea.next : 0, cargo: this.sea ? this.sea.serialize() : null,
    }, this.selfData());
  }

  load(d) {
    this.time = Object.assign({ total: 0, day: 0.3 }, d.time);
    const p = d.player || {};
    this.pos.set(p.x || 0, p.y || 0, p.z || 0);
    this.yaw = p.yaw || 0; this.pitch = p.pitch || 0;
    this.hp = p.hp != null ? p.hp : 100; this.food = p.food != null ? p.food : 60; this.water = p.water != null ? p.water : 60;
    this.inv.load(p.inv);
    this.wear.load(p.wear);
    this.active = p.active || 0;
    this.flying = this.creative && !!p.flying;
    this.rads = p.rads || 0;
    this.bleed = p.bleed || 0; this.buffs = Object.assign({}, p.buffs || {}); this.o2 = p.o2 != null ? p.o2 : 100;
    this.learned = new Set((d.learned || []).filter((k) => ITEMS[k]));
    this.markers = (d.markers || []).slice(0, 8);
    this.mpData = d.mp || null;
    this.world.load(d.res);
    this.building.load(d.pieces);
    this.ents.load(d.ents);
    this.craftQueue = (d.queue || []).filter((q) => ITEMS[q.id]);
    this.buildType = PIECES[d.buildType] ? d.buildType : 'foundation';
    if (p.boat) { const b = this.ents.list.find((e) => e.id === p.boat && RIDE.includes(e.type)); if (b) { this.boat = b; this.boatV = 0; } }
    if (p.dead || this.hp <= 0) { const sp = this.world.findBeachSpawn(); this.pos.set(sp.x, sp.y + 0.2, sp.z); this.hp = 60; }
    // Arazinin altına düşmeyi önle
    const gh = this.world.heightAt(this.pos.x, this.pos.z);
    if (this.pos.y < gh - 0.5 && !this.metro.inside(this.pos.x, this.pos.y + 0.5, this.pos.z)) this.pos.y = gh + 0.2;
  }

  save() {
    if (this.prog) this.prog.flush();
    if (this.isClient) { this.net.sendSelf(true); return true; }
    if (this.net) this.net.storeAll();
    const ok = saveWorldData(this.meta.id, this.serialize());
    this.meta.last = Date.now();
    this.meta.playTime = (this.meta.playTime || 0) + (this.time.total - (this._savedAt || 0));
    this._savedAt = this.time.total;
    upsertMeta(this.meta);
    return ok;
  }

  applySettings() {
    const s = this.s;
    this.camera.fov = s.fov;
    this.camera.far = s.viewDist + 40;
    this.camera.updateProjectionMatrix();
    this.renderer.shadowMap.enabled = s.shadows;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.setGrass(s.grass || 0);
    this.sun.castShadow = s.shadows;
    this.world.setShadows(s.shadows);
    this.scene.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.needsUpdate = true; }); });
    this.app.resize();
    if (this.hud) this.hud.applyLayout();
    this.world.updateVisibility(this.pos.x, this.pos.z, s.viewDist);
    if (this.weather) this.weather.rain.geometry.setDrawRange(0, this.weather.N * (s.lite ? 0.7 : 2));
    if (this.animals) { this.animals.baseMax = this.animals.baseMax || this.animals.max; this.animals.max = Math.round(this.animals.baseMax * (s.lite ? 0.6 : 1)); }
  }

  // Çimen: 0 kapalı, 1 normal, 2 yoğun (anında açılıp kapanabilir)
  setGrass(level) {
    if (this.grass && this.grass.level === level) return;
    if (this.grass) { this.grass.dispose(); this.grass = null; }
    if (!level) return;
    this.world.isBlockedForGrass = (x, z) => this.inMonument(x, z) || this.building.pieces.some((p) => p.t === 'foundation' && Math.abs(p.x - x) < 1.8 && Math.abs(p.z - z) < 1.8);
    this.grass = new Grass(this.scene, this.world, level);
    this.grass.level = level;
  }

  dispose() {
    if (this.net) { this.net.close(); this.net = null; }
    tickAudio(null, 0);
    if (this.grass) this.grass.dispose();
    if (this._fsUpd) { document.removeEventListener("fullscreenchange", this._fsUpd); document.removeEventListener("webkitfullscreenchange", this._fsUpd); }
    this.controls.detach();
    this.world.dispose();
  }

  mapImage() {
    if (this._map) return this._map;
    const W = this.world, N = 256, cv = document.createElement('canvas');
    cv.width = cv.height = N;
    const c = cv.getContext('2d'), im = c.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = -W.ext / 2 + (i + 0.5) * W.ext / N, z = -W.ext / 2 + (j + 0.5) * W.ext / N, h = W.heightAt(x, z);
      let col;
      if (h < -3) col = [28, 70, 90]; else if (h < 0) col = [45, 105, 120]; else if (h < 1.8) col = [194, 176, 131];
      else if (h > 42) col = [225, 230, 232]; else if (W.slopeAt(x, z) > 0.7) col = [110, 106, 98];
      else { const f = W.n3.fbm(x * 0.012, z * 0.012, 3); col = f > 0.05 ? [58, 78, 40] : [95, 110, 50]; const bm = W.biome(x, z); if (bm.snow) col = col.map((v, q) => v + ([228, 234, 238][q] - v) * bm.snow * 0.85); if (bm.desert) col = col.map((v, q) => v + ([212, 185, 124][q] - v) * bm.desert * 0.85); }
      const sh = 1 + (W.heightAt(x - 2, z - 2) - h) * 0.04;
      const o = (j * N + i) * 4;
      im.data[o] = col[0] * sh; im.data[o + 1] = col[1] * sh; im.data[o + 2] = col[2] * sh; im.data[o + 3] = 255;
    }
    c.putImageData(im, 0, 0);
    this._map = cv;
    return cv;
  }

  // ---------- Yardımcılar ----------
  nearWorkbench(lv = 1) { return this.ents.list.some((e) => (WB_TIER[e.type] || 0) >= lv && Math.hypot(e.x - this.pos.x, e.z - this.pos.z) < 4 && Math.abs(e.y - this.pos.y) < 3); }

  armor() {
    let p = 0, w = 0, r = 0, bul = 0, exp = 0, mel = 0, swim = 1, mask = 0, hs = 0;
    for (const it of this.wear.s) if (it) { const W = ITEMS[it.id].wear; p += W.prot; w += W.warm; r += W.rad || 0.04; bul += W.bul || 0; exp += W.exp || 0; mel += W.mel || 0; if (W.swim) swim = W.swim; if (W.mask) mask = 1; if (W.hs) hs = W.hs; else if (W.slot === 'head') hs = Math.max(hs, (W.prot || 0) * 0.5); }
    return { hs, prot: Math.min(0.7, p), warm: w, rad: Math.min(0.97, r), bul, exp, mel, swim, mask };
  }
  radAt(x, z) {
    let lv = 0;
    for (const m of this.monuments.list) {
      const k = { radar: 6, warehouse: 2.2, tunnel: 3, water: 1.5, launch: 5 }[m.type]; if (!k) continue;
      const d = Math.hypot(m.x - x, m.z - z);
      if (d < m.R + 4) lv = Math.max(lv, k * (d < m.R * 0.7 ? 1 : 0.5));
    }
    return lv;
  }

  // Harita işaretleri: dünyada uzaktan görülen ışık sütunu
  toggleMarker(x, z) {
    const i = this.markers.findIndex((m) => Math.hypot(m.x - x, m.z - z) < this.world.ext * 0.03);
    if (i >= 0) this.markers.splice(i, 1);
    else { if (this.markers.length >= 8) this.markers.shift(); this.markers.push({ x: Math.round(x), z: Math.round(z) }); }
    this.syncMarkers(); sfx('ui');
  }
  syncMarkers() {
    for (const m of this.markerMeshes) this.scene.remove(m);
    this.markerMeshes = this.markers.map((m, i) => {
      const g = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 160, 8, 1, true), new THREE.MeshBasicMaterial({ color: ['#ff5a3a', '#3ab0ff', '#ffd23a', '#5aff7a', '#d05aff', '#ffffff', '#ff9a3a', '#3affe0'][i % 8], transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }));
      g.position.set(m.x, Math.max(0, this.world.heightAt(m.x, m.z)) + 80, m.z);
      this.scene.add(g);
      return g;
    });
  }

  lootMul(list) { return this.buffs.scrap ? list.map(([id, n]) => [id, id === 'scrap' ? n * 2 : n]) : list; }

  inMonument(x, z) { return this.monuments.list.some((m) => Math.hypot(m.x - x, m.z - z) < m.R + 6); }

  tracer(a, b) {
    if (this.net && !this.isClient) this.net.fx(['t', +a.x.toFixed(1), +a.y.toFixed(1), +a.z.toFixed(1), +b.x.toFixed(1), +b.y.toFixed(1), +b.z.toFixed(1)], a.x, a.z, 160);
    const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
    const l = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.9 }));
    this.scene.add(l);
    this.tracers.push({ l, t: 0.08 });
  }

  // Zemin yüksekliği: metro içindeyse tünel zemini
  groundY(x, y, z) { return this.metro.ok && this.metro.inside(x, y + 0.3, z) ? this.metro.floorAt(x, z) : this.world.heightAt(x, z); }

  isNight() { const h = this.time.day * 24; return h < 5.5 || h >= 20; }

  held() { return this.inv.s[this.active]; }

  selectSlot(i) {
    this.active = i;
    const it = this.held();
    this.vm.setItem(it ? it.id : null, it && it.sk);
    this.hud.renderHotbar();
    const d = it ? ITEMS[it.id] : null;
    let icon = '✊', label = 'Vur';
    if (d) {
      if (d.plan) { icon = '🏗️'; label = 'İnşa Et'; }
      else if (d.hammer) { icon = '🔨'; label = 'Çekiç'; }
      else if (d.deploy) { icon = '📍'; label = 'Yerleştir'; }
      else if (d.food) { icon = d.med ? d.i : '🍴'; label = d.med ? 'Kullan' : 'Ye'; }
      else if (d.bow) { icon = '🏹'; label = 'Ger / At'; }
      else if (d.gun) { icon = '🔫'; label = 'Ateş'; }
      else if (d.throw) { icon = d.i; label = 'At'; }
      else if (d.rod) { icon = '🎣'; label = 'At / Çek'; }
      else if (d.bino) { icon = '🔭'; label = 'Dürbün'; }
      else if (d.tool) { icon = d.i; label = 'Vur'; }
    }
    this.hud.setAttackIcon(icon, label);
    const sc = d && d.gun && (d.gun.scope || (it.att && it.att.includes('scope')));
    this.hud.showPieceBtn(!!(d && (d.plan || d.gun || d.bino || d.hammer)), d && d.gun ? (sc ? '🎯' : '🔄') : d && d.bino ? '📍' : d && d.hammer ? '🔧' : '🧱', d && d.gun ? (sc ? 'Dürbün' : 'Doldur') : d && d.bino ? 'İşaretle' : d && d.hammer ? 'Onar' : 'Yapı');
    this.bino = false;
    this.reloading = false;
    this.updateAmmo();
    this.building.hideGhost();
    this.dGhost.visible = false;
    this.placement = null;
  }

  onInvChanged() {
    this.selectSlot(this.active);
    if (this.hud.isOpen()) this.hud.renderPanel();
  }

  onContainerChanged(e) {
    if (this.hud.isOpen() && this.hud.container === e) this.hud.renderPanel();
  }

  onPanelClosed(cont) {
    this.controls.reset();
    if (cont && cont.ephemeral && cont.res) {
      if (cont.inv.isEmpty()) { this.world.deplete(cont.res, this.time.total); cont.res.cont = null; }
    }
  }

  give(id, n, proto = null) {
    n = Math.round(n);
    if (n <= 0) return;
    const left = this.inv.add(id, n, proto);
    if (left < n) { this.hud.notify(`+${n - left} ${ITEMS[id].i} ${ITEMS[id].n}`); this.credit('get', id, n - left); }
    if (left > 0) { this.spawnDrop(Object.assign({}, proto || {}, { id, n: left })); this.hud.notify('Envanter dolu! Eşya yere düştü.', 'warn'); }
    this.onInvChanged();
  }

  spawnDrop(it) {
    const y = this.groundY(this.pos.x, this.pos.y, this.pos.z);
    const a = Math.random() * Math.PI * 2;
    const e = this.ents.add({ type: 'drop', x: this.pos.x + Math.cos(a) * 0.6, y: Math.max(y, this.pos.y), z: this.pos.z + Math.sin(a) * 0.6, rot: a, expire: this.time.total + 1800 });
    e.inv.s[0] = it;
  }

  dropItem(inv, i) {
    const it = inv.s[i];
    if (!it) return;
    inv.s[i] = null;
    this.spawnDrop(it);
    sfx('ui');
  }

  consume(inv, i) {
    const it = inv.s[i];
    if (!it) return;
    const f = ITEMS[it.id].food;
    if (!f) return;
    if (this.hp >= 100 && !this.bleed && (it.id === 'bandage' || it.id === 'syringe')) { this.hud.notify('Sağlığın zaten dolu'); return; }
    if (ITEMS[it.id].med && this.bleed && !ITEMS[it.id].bp && it.id !== 'rad_pills') { this.bleed = 0; this.hud.notify('🩹 Kanama durdu'); }
    if (ITEMS[it.id].buff) { const B = ITEMS[it.id].buff; this.buffs[B.k] = B.t; }
    if (ITEMS[it.id].bp) { this.useBlueprint(); it.n -= 1; if (it.n <= 0) inv.s[i] = null; this.onInvChanged(); return; }
    this.food = Math.min(100, this.food + f.f);
    this.water = Math.max(0, Math.min(100, this.water + f.w));
    this.hp = Math.max(1, Math.min(100, this.hp + f.h));
    if (f.rad) this.rads = Math.max(0, (this.rads || 0) + f.rad);
    if (f.h < 0) { this.hud.flashDamage(); this.hud.notify('🤢 Çiğ et midene dokundu. Pişirerek ye!', 'warn'); }
    it.n -= 1;
    if (it.n <= 0) inv.s[i] = null;
    sfx('eat'); this.credit('eat', it.id);
    this.hud.notify(`${ITEMS[it.id].i} ${ITEMS[it.id].n} kullanıldı`);
    this.onInvChanged();
  }

  wearTool() {
    const it = this.held();
    if (!it || it.dur == null || this.creative) return;
    it.dur -= 1;
    if (it.dur <= 0) {
      this.inv.s[this.active] = null;
      this.hud.notify(`${ITEMS[it.id].i} ${ITEMS[it.id].n} kırıldı!`, 'warn');
      sfx('break');
      this.onInvChanged();
    } else if (this.hud.isOpen()) this.hud.renderPanel();
    else this.hud.renderHotbar();
  }

  // ---------- Üretim ----------
  queueCraft(id, n) {
    const r = RECIPES.find((x) => x.id === id);
    if (!r) return;
    if (this.creative) {
      this.give(id, (r.out || 1) * n);
      sfx('pick');
      return;
    }
    if (!this.known(id)) { this.hud.notify('🔒 Bu tarifi henüz bilmiyorsun — önce öğren', 'warn'); sfx('hurt'); return; }
    if (r.wb && !this.nearWorkbench(r.wb)) { this.hud.notify(`🛠️ Bunun için ${r.wb > 1 ? 'Tezgâh Seviye ' + r.wb : 'Çalışma Tezgâhı'} yanında olmalısın`, 'warn'); sfx('hurt'); return; }
    if (!this.inv.has(r.cost, n)) { this.hud.notify('Yetersiz malzeme', 'warn'); sfx('hurt'); return; }
    this.inv.take(r.cost, n);
    this.craftQueue.push({ id, n, t: r.t, left: r.t, out: r.out || 1 });
    sfx('ui');
    this.onInvChanged();
    this.hud.renderQueue();
  }

  // ---------- Araştırma ----------
  known(id) {
    if (!this.research) return true;
    const r = RECIPES.find((x) => x.id === id);
    return !r || !r.wb || this.learned.has(id);
  }
  learnCost(id, table) {
    const r = RECIPES.find((x) => x.id === id);
    const c = { 1: 60, 2: 150, 3: 400 }[r.wb] || 30;
    return table ? Math.round(c / 2) : c;
  }
  learn(id, quiet) {
    this.learned.add(id);
    if (!quiet) { sfx('craft'); this.hud.notify(`📘 Yeni tarif öğrenildi: ${ITEMS[id].i} ${ITEMS[id].n}`, 'big'); }
  }
  // Tezgâhta hurdayla öğren
  learnAtBench(id) {
    const r = RECIPES.find((x) => x.id === id);
    if (!r || this.known(id)) return;
    if (!this.nearWorkbench(r.wb)) { this.hud.notify(`🛠️ Öğrenmek için ${r.wb > 1 ? 'Tezgâh Seviye ' + r.wb : 'Çalışma Tezgâhı'} yanında olmalısın`, 'warn'); sfx('hurt'); return; }
    const c = this.learnCost(id);
    if (this.inv.count('scrap') < c) { this.hud.notify(`Yetersiz hurda (${c} gerekli)`, 'warn'); sfx('hurt'); return; }
    this.inv.remove('scrap', c); this.learn(id); this.onInvChanged();
  }
  // Araştırma masasında eşyayı vererek öğren
  researchItem(id) {
    if (this.known(id)) return;
    const c = this.learnCost(id, true);
    if (this.inv.count('scrap') < c) { this.hud.notify(`Yetersiz hurda (${c} gerekli)`, 'warn'); sfx('hurt'); return; }
    if (!this.inv.remove(id, 1)) return;
    this.inv.remove('scrap', c); this.learn(id); this.onInvChanged();
  }
  useBlueprint() {
    const locked = RECIPES.filter((r) => r.wb && !this.learned.has(r.id));
    if (!this.research || !locked.length) { this.hud.notify('Bütün tarifleri zaten biliyorsun — planı hurdaya dönüştür'); this.give('scrap', 20); return true; }
    const w = locked.map((r) => 4 - r.wb);
    let x = Math.random() * w.reduce((a, b) => a + b, 0), pick = locked[0];
    for (let i = 0; i < locked.length; i++) { x -= w[i]; if (x <= 0) { pick = locked[i]; break; } }
    this.learn(pick.id);
    return true;
  }

  cancelCraft(i) {
    const q = this.craftQueue[i];
    if (!q) return;
    const r = RECIPES.find((x) => x.id === q.id);
    for (const k in r.cost) this.give(k, r.cost[k] * q.n);
    this.craftQueue.splice(i, 1);
    this.hud.renderQueue();
  }

  updateCraft(dt) {
    const q = this.craftQueue[0];
    if (!q) return;
    q.left -= dt;
    if (q.left <= 0) {
      this.give(q.id, q.out || 1);
      sfx('craft'); this.credit('craft', q.id, q.out || 1);
      q.n -= 1;
      if (q.n <= 0) this.craftQueue.shift(); else q.left = q.t;
    }
    this.qT = (this.qT || 0) - dt;
    if (this.qT <= 0) { this.qT = 0.25; this.hud.renderQueue(); }
  }

  // ---------- Işın / nişan ----------
  aim(maxD, opts = {}) {
    const o = this.camera.position, d = this.lookDir;
    let best = null;
    const consider = (c) => { if (c && c.t <= maxD && (!best || c.t < best.t)) best = c; };
    if (!opts.noRes) { const r = this.world.rayRes(o, d, maxD); if (r) consider({ kind: 'res', res: r.res, t: r.t }); }
    if (!opts.noRes) { const an = this.animals.rayCast(o, d, maxD); if (an) consider({ kind: 'animal', a: an.a, t: an.t, head: an.head }); }
    if (this.net && !opts.noRes) { const pl = this.net.rayPlayer(o, d, maxD); if (pl) consider({ kind: 'player', p: pl.p, t: pl.t, head: pl.head }); }
    const p = this.building.rayCast(o, d, maxD); if (p) consider({ kind: 'piece', piece: p.piece, t: p.t, n: p.n, point: p.point });
    if (!opts.noEnt) { const e = this.ents.rayCast(o, d, maxD); if (e) consider({ kind: 'ent', ent: e.ent, t: e.t }); }
    const mh = this.monuments.rayCast(o, d, maxD); if (mh) consider({ kind: 'mon', t: mh.t, n: mh.n, point: mh.point });
    const t = this.underG ? null : this.world.rayTerrain(o, d, maxD);
    if (t) consider({ kind: 'terrain', t: t.t });
    if (best && !best.point) best.point = new THREE.Vector3(o.x + d.x * best.t, o.y + d.y * best.t, o.z + d.z * best.t);
    if (best && best.kind === 'terrain') best.n = this.world.normalAt(best.point.x, best.point.z, new THREE.Vector3());
    return best;
  }

  computeCtx() {
    const h = this.aim(3.2);
    let c = null;
    if (h) {
      if (h.kind === 'res') {
        const r = h.res;
        if (r.kind === 'hemp') c = { type: 'res', r, label: 'Topla', icon: '🌿' };
        else if (r.kind === 'food') c = { type: 'res', r, label: 'Topla', icon: '🍄' };
        else if (r.kind === 'pile') c = { type: 'res', r, label: 'Topla', icon: '✋' };
        else if (r.kind === 'crate') c = { type: 'crate', r, label: 'Aç', icon: '📦' };
        else c = { type: 'info', label: null };
        c.hint = RES_NAMES[r.type] + (r.max > 1 ? ` · ${Math.ceil((r.amt / r.max) * 100)}%` : '');
      } else if (h.kind === 'animal' && h.a.type === 'horse' && !h.a.dead) {
        const hd = this.held();
        c = hd && hd.id === 'saddle' ? { type: 'saddle', a: h.a, label: 'Eyerle', icon: '🐴', hint: 'Yabani At · eyerle ve evcilleştir' } : { type: 'info', label: null, hint: 'Yabani At · evcilleştirmek için elinde Eyer tut (eğilerek yaklaş)' };
      } else if (h.kind === 'animal') {
        const a = h.a;
        c = { type: 'info', label: null, hint: a.dead ? (a.D.behave === 'bandit' ? a.D.n : `${a.D.n} leşi · vurarak parçala`) : `${a.D.n} · ${Math.max(0, Math.ceil((a.hp / a.D.hp) * 100))}%` };
      } else if (h.kind === 'ent') {
        const e = h.ent;
        if (e.type === 'repair_bench') c = { type: 'repair', e, label: 'Kullan', icon: '🔧', hint: 'Tamir Tezgâhı · onar ve kaplama uygula' };
        else if (e.drv != null && RIDE_ALL.includes(e.type) && e.drv !== this.pid) c = (this.net && this.net.rideCtx(e)) || { type: 'info', label: null, hint: `${ENT[e.type].n} · ${this.net ? this.net.nameOf(e.drv) : 'biri'} kullanıyor` };
        else if (e.type === 'drop' || e.type === 'arrow') c = { type: 'pick', e, label: 'Al', icon: '✋', hint: this.ents.label(e) };
        else if (e.type === 'gate_high_wood' || e.type === 'gate_high_stone') c = { type: 'gate', e, label: e.open ? 'Kapat' : 'Aç', icon: '🚪', hint: ENT[e.type].n + (e.hp != null ? ` · ${Math.ceil(e.hp)} can` : '') };
        else if (e.type === 'sign') c = { type: 'sign', e, label: 'Yaz', icon: '📜', hint: e.text ? `Tabela: “${e.text}”` : 'Boş tabela' };
        else if (e.type === 'torch_holder') c = { type: 'toggle', e, label: e.on ? 'Söndür' : 'Yak', icon: '🔥', hint: 'Meşale Tutucu' };
        else if (e.type === 'trader') c = { type: 'trade', e, label: 'Takas', icon: '🛒', hint: `${(TRADES[e.kind] || TRADES.tools).n} · takas yap` };
        else if (e.type === 'mixing_table') c = { type: 'mix', e, label: 'Karıştır', icon: '🍵', hint: 'Karışım Masası · çay hazırla' };
        else if (e.type === 'wreck') c = { type: 'info', label: null, hint: 'Batık Gemi Enkazı · etrafta sandıklar olabilir' };
        else if (e.type === 'fusebox') c = e.on ? { type: 'info', label: null, hint: '⚡ Sigorta Kutusu · güç var' } : this.inv.count('fuse') > 0 ? { type: 'fuse', e, label: 'Sigorta Tak', icon: '⚡', hint: 'Sigorta Kutusu · kart okuyucuya güç ver' } : { type: 'info', label: null, hint: 'Sigorta Kutusu · 🔌 Sigorta gerekir' };
        else if (e.type === 'cardreader') {
          const dr = e.door;
          if (dr && dr.open) c = { type: 'info', label: null, hint: `Kapı açık · ${Math.max(0, Math.ceil((dr.openUntil - this.time.total) / 60))} dk` };
          else if (!e.fuse || !e.fuse.on) c = { type: 'info', label: null, hint: 'Kart Okuyucu · güç yok — önce sigorta kutusuna sigorta tak' };
          else c = this.inv.count('keycard') > 0 ? { type: 'reader', e, label: 'Kartı Kullan', icon: '🪪', hint: 'Kart Okuyucu · güvenlik kapısını aç' } : { type: 'info', label: null, hint: 'Kart Okuyucu · 🪪 Erişim Kartı gerekir' };
        }
        else if (e.type === 'mondoor') c = { type: 'info', label: null, hint: e.open ? 'Güvenlik Kapısı · açık' : '🔒 Güvenlik Kapısı · sigorta + kart okuyucu ile açılır' };
        else if (e.type === 'hackcrate') {
          if (e.falling) c = { type: 'info', label: null, hint: 'Hack sandığı düşüyor…' };
          else if (e.locked && !e.hackUntil) c = { type: 'hack', e, label: 'Hackle', icon: '🔐', hint: 'Kilitli Hack Sandığı · 2 dk sürer, bilim adamları gelir' };
          else if (e.locked) c = { type: 'info', label: null, hint: `💻 Hackleniyor… ${Math.ceil(e.hackUntil - this.time.total)} sn` };
          else c = { type: 'open', e, label: 'Aç', icon: '📦', hint: 'Hack Sandığı · açık' };
        }
        else if (RIDE.includes(e.type) && e.type !== 'boat' && e.type !== 'minicopter') c = { type: 'board', e, label: 'Bin', icon: { rhib: '🛶', submarine: '🛶', scrap_heli: '🚁', balloon: '☁️' }[e.type], hint: `${ENT[e.type].n} · yakıt ${e.inv.count('lowgrade')} · yakıt/depo için eğilip etkileşim` };
        else if (e.type === 'sleepbag' || e.type === 'bed') c = { type: 'info', label: null, hint: `${ENT[e.type].n} (doğma noktası)` };
        else if (e.type === 'vending') c = { type: 'shop', e, label: 'Alışveriş', icon: '🛒', hint: 'Satıcı Makinesi · hurdayla alışveriş' };
        else if (e.type === 'research_table') c = { type: 'research', e, label: 'Araştır', icon: '🔬', hint: this.research ? 'Araştırma Masası · eşya + hurda ver, tarifini öğren' : 'Araştırma Masası (bu dünyada araştırma kapalı)' };
        else if (ELEC[e.type] && !e.inv) {
          const tog = ['elamp', 'searchlight', 'heater', 'elec_switch'].includes(e.type);
          c = tog ? { type: 'power', e, label: e.on ? 'Kapat' : 'Aç', icon: '💡', hint: `${ENT[e.type].n} · ${this.power.info(e)}` } : { type: 'info', label: null, hint: `${ENT[e.type].n} · ${this.power.info(e)}` };
        }
        else if (e.type === 'fish_trap') c = { type: 'open', e, label: 'Aç', icon: '🐟', hint: 'Balık Kapanı · içine yem koy' };
        else if (WB_TIER[e.type]) c = { type: 'info', label: null, hint: `🛠️ ${ENT[e.type].n} · yanında seviye ${WB_TIER[e.type]} üretim yapabilirsin` };
        else if (e.type === 'beartrap') c = { type: 'info', label: null, hint: e.sprung ? 'Ayı Kapanı · kapandı, yeniden kuruluyor' : '⚠️ Ayı Kapanı · kurulu' };
        else if (!e.inv) c = { type: 'info', label: null, hint: ENT[e.type].n + (e.hp != null ? ` · ${Math.ceil(e.hp)} can` : '') };
        else if (e.type === 'boat') c = { type: 'board', e, label: 'Bin', icon: '🛶', hint: 'Kayık · depo için eğilip etkileşim' };
        else if (e.type === 'workcart') c = { type: 'board', e, label: 'Bin', icon: '🚂', hint: 'Maden Treni · raylarda ileri/geri sürülür' };
        else if (e.type === 'horse') c = { type: 'board', e, label: 'Bin', icon: '🐴', hint: `Eyerli At · ${Math.ceil(e.hp ?? 150)} can · yem için eğilip etkileşim` };
        else if (e.type === 'car') c = { type: 'board', e, label: 'Bin', icon: '🚗', hint: `Araba · yakıt ${e.inv.count('lowgrade')} · bagaj/yakıt için eğilip etkileşim` };
        else if (e.type === 'minicopter') c = { type: 'board', e, label: 'Bin', icon: '🚁', hint: `Mini Helikopter · yakıt ${e.inv.count('lowgrade')} · yakıt koymak için eğilip etkileşim` };
        else if (e.type === 'lockedcrate' && e.locked) c = this.inv.count('keycard') > 0 && !(e.refill > this.time.total) ? { type: 'card', e, label: 'Kartı Kullan', icon: '🪪', hint: 'Kilitli Askerî Sandık' } : { type: 'info', label: null, hint: '🔒 Kilitli Askerî Sandık · Erişim Kartı gerekir' + (e.refill ? ` · ${Math.ceil((e.refill - this.time.total) / 60)} dk sonra dolar` : '') };
        else if (e.type === 'planter') {
          const hd = this.held(), sd = hd && ITEMS[hd.id].seed;
          if (e.crop && hd && (hd.id === 'horse_dung' || hd.id === 'fertilizer')) c = { type: 'fert', e, label: 'Gübrele', icon: '💩', hint: 'Saksıyı gübrele' };
          else if (!e.crop) c = sd ? { type: 'plant', e, label: 'Ek', icon: '🌱', hint: `Saksı · ${ITEMS[hd.id].n} ek` } : { type: 'info', label: null, hint: 'Boş saksı · elinde tohum tutarak ek' };
          else { const k = (e.grow || 0) / ITEMS[e.crop].seed.t, st = e.q ? ' ' + '★'.repeat(e.q) : ''; c = k >= 1 ? { type: 'harvest', e, label: 'Hasat', icon: '🧺', hint: ITEMS[e.crop].n.replace(' Tohumu', '') + st + ' · olgun!' } : { type: 'info', label: null, hint: `${ITEMS[e.crop].n.replace(' Tohumu', '')}${st} · büyüyor %${Math.floor(k * 100)}${e.fert > 0 ? ' · gübreli' : ''}` }; }
        }
        else if (e.type === 'airdrop' && e.falling) c = { type: 'info', label: null, hint: 'Yardım Kargosu düşüyor…' };
        else c = { type: 'open', e, label: 'Aç', icon: { large_furnace: '🔥', bbq: '🔥', lantern: '🔥', autoturret: '🔫', cupboard: '🗄️', watercatch: '🛢️', airdrop: '📦', campfire: '🔥', furnace: '🔥', box: '📦', box_large: '🗃️' }[e.type] || '🎒', hint: e.corpse ? `💀 ${e.corpse} · çantası` : ENT[e.type].n };
      } else if (h.kind === 'piece') {
        const p = h.piece;
        const hd = this.held();
        if ((p.t === 'door' || p.t === 'garage' || p.t === 'double') && !p.lock && hd && hd.id === 'codelock') c = { type: 'lock', p, label: 'Kilit Tak', icon: '🔐', hint: 'Kapıya şifreli kilit tak' };
        else if (OPENABLE.includes(p.t)) c = { type: 'door', p, label: p.open ? 'Kapat' : 'Aç', icon: '🚪', hint: doorName(p) + (p.lock ? ' · 🔒 Kilitli' : '') };
        else if (p.t === 'bars') c = { type: 'info', label: null, hint: 'Pencere Parmaklığı' };
        else c = { type: 'info', label: null, hint: `${PIECES[p.t].n} · ${GRADES[p.g].n}` };
        if (c && c.hint && p.hp < maxHp(p) - 0.5) c.hint += ` · %${Math.max(1, Math.round(p.hp / maxHp(p) * 100))} sağlam`;
      } else if (h.kind === 'player') c = this.net.playerCtx(h.p);
    }
    if (!c) { const m = this.metro.ctx(); if (m) c = m; }
    // Kapı çerçevesine (açık kapının boşluğuna) bakınca da kapı aç/kapat
    if (!c || !c.label) {
      const o = this.camera.position, d = this.lookDir;
      let best = null, bt = 1e9;
      for (const p of this.building.pieces) {
        if (p.t !== 'door' && p.t !== 'garage' && p.t !== 'double') continue;
        const vx = p.x - o.x, vy = p.y + 1.1 - o.y, vz = p.z - o.z;
        const t = vx * d.x + vy * d.y + vz * d.z;
        if (t < 0 || t > 3.6) continue;
        const px = vx - d.x * t, py = vy - d.y * t, pz = vz - d.z * t;
        if (Math.hypot(px, pz) < 0.75 && Math.abs(py) < 1.2 && t < bt) { bt = t; best = p; }
      }
      if (best) {
        const hd = this.held();
        if (!best.lock && hd && hd.id === 'codelock') c = { type: 'lock', p: best, label: 'Kilit Tak', icon: '🔐', hint: 'Kapıya şifreli kilit tak' };
        else c = { type: 'door', p: best, label: best.open ? 'Kapat' : 'Aç', icon: '🚪', hint: doorName(best) + (best.lock ? ' · 🔒 Kilitli' : '') };
      }
    }
    if (this.boat) c = { type: 'unboard', label: 'İn', icon: '⬆️', hint: {
      minicopter: `Mini Helikopter · yakıt ${this.boat.inv.count('lowgrade')} · Zıpla: yüksel, Eğil: alçal`,
      workcart: `Maden Treni · ileri/geri · hız ${Math.abs(Math.round((this.boat.v || 0) * 3.6))} km/s`,
      horse: `At · Koş: dörtnala · Zıpla: atla`,
      car: `Araba · yakıt ${this.boat.inv ? this.boat.inv.count('lowgrade') : 0} · hız ${Math.abs(Math.round((this.boat.v || 0) * 3.6))} km/s`,
      rhib: `Motorlu Bot · yakıt ${this.boat.inv.count('lowgrade')} · hız ${Math.abs(Math.round((this.boatV || 0) * 3.6))} km/s`,
      submarine: `Denizaltı · yakıt ${this.boat.inv.count('lowgrade')} · derinlik ${Math.max(0, Math.round(-this.boat.y))} m · Zıpla: çık, Eğil: dal`,
      scrap_heli: `Nakliye Helikopteri · yakıt ${this.boat.inv.count('lowgrade')} · Zıpla: yüksel, Eğil: alçal`,
      balloon: `Balon · yakıt ${this.boat.inv.count('lowgrade')} · yükseklik ${Math.round(this.boat.y)} m · Zıpla: brülör, Eğil: havayı boşalt`,
    }[this.boat.type] || 'Kayık · ileri/geri kürek, sağ/sol dön' };
    if (!this.boat && (!c || !c.label) && this.pos.y < 0.05 && this.world.heightAt(this.pos.x, this.pos.z) < 0.05) {
      c = Object.assign(c || {}, { type: 'water', label: 'Su İç', icon: '💧' });
    }
    this.ctx = c;
    this.hud.setUse(c && c.label, c && c.icon);
    this.hud.setHint(c && c.hint ? c.hint : '');
  }

  doUse() {
    this.computeCtx();
    const c = this.ctx;
    if (!c || !c.label) return;
    if (this.net && this.net.use(c)) { this.ctxT = 0; return; }
    if (c.type === 'repair') { this.controls.exitLock(); this.hud.repairMenu(); sfx('ui'); }
    else if (c.type === 'res') {
      const r = c.r, T = RT[r.type];
      this.give(T.give[0], T.give[1] + (r.kind === 'hemp' ? Math.floor(Math.random() * 5) - 2 : 0));
      if (r.kind === 'hemp' && Math.random() < 0.5) this.give('seed_hemp', 1);
      this.world.deplete(r, this.time.total);
      sfx('pick');
    } else if (c.type === 'pick') {
      const it = c.e.inv.s[0];
      if (it) {
        const left = this.inv.addItem(it);
        if (left < it.n) { this.hud.notify(`+${it.n - left} ${ITEMS[it.id].i} ${ITEMS[it.id].n}`); this.credit('get', it.id, it.n - left); }
        if (left > 0) it.n = left; else { c.e.inv.s[0] = null; this.ents.remove(c.e); }
        sfx('pick');
        this.onInvChanged();
      }
    } else if (c.type === 'crate') {
      const r = c.r;
      if (!r.cont) {
        r.cont = { type: 'crate', inv: new Inventory(8), x: r.x, y: r.y, z: r.z, ephemeral: true, res: r };
        for (const [id, n] of this.lootMul(rollLoot(r.elite || Math.random() < 0.08 ? 'elite' : 'crate'))) r.cont.inv.add(id, n);
      }
      this.controls.exitLock();
      this.hud.open('cont', r.cont);
      sfx('door');
    } else if (c.type === 'open') {
      this.controls.exitLock();
      this.hud.open('cont', c.e);
      sfx('ui');
    } else if (c.type === 'board') {
      if (this.crouch) { this.controls.exitLock(); this.hud.open('cont', c.e); sfx('ui'); this.ctxT = 0; return; }
      this.boat = c.e; this.boatV = 0; this.vel.set(0, 0, 0); this.crouch = false; this.hud.setCrouch(false); this.flying = false;
      if (HELI[c.e.type] || c.e.type === 'balloon' || c.e.type === 'submarine') { c.e.vx = c.e.vy = c.e.vz = 0; this.yaw = c.e.rot || 0; }
      if (VEH_NAMES[c.e.type]) { sfx('door'); this.hud.notify(`${VEH_NAMES[c.e.type]} · ${c.e.inv.count('lowgrade') > 0 || this.creative ? 'bindin.' : 'yakıt yok! İnip eğil + Etkileşim ile Düşük Kalite Yakıt koy.'}`); this.ctxT = 0; return; }
      if (c.e.type === 'workcart' || c.e.type === 'car' || c.e.type === 'horse') { c.e.v = c.e.v || 0; this.yaw = c.e.rot || 0; this.hud.notify({ workcart: '🚂 Trene bindin. İleri/geri sür, Koş: hızlan.', car: c.e.inv.count('lowgrade') > 0 || this.creative ? '🚗 Arabaya bindin. Koş: hızlan.' : '🚗 Yakıt yok! İnip eğil + Etkileşim ile Düşük Kalite Yakıt koy.', horse: '🐴 Ata bindin. Koş: dörtnala, Zıpla: engelden atla.' }[c.e.type]); sfx('door'); this.boat = c.e; this.boatV = 0; this.vel.set(0, 0, 0); this.crouch = false; this.hud.setCrouch(false); this.flying = false; this.ctxT = 0; return; }
      sfx('door'); this.hud.notify(c.e.type === 'minicopter' ? (c.e.inv.count('lowgrade') > 0 ? '🚁 Helikoptere bindin. Zıpla: yüksel, Eğil: alçal, Koş: hızlan.' : '🚁 Yakıt yok! İnip eğil + Etkileşim ile Düşük Kalite Yakıt koy.') : '🛶 Kayığa bindin. İnmek için Etkileşim.');
    } else if (c.type === 'unboard') {
      this.leaveBoat();
    } else if (c.type === 'gate') {
      c.e.open = !c.e.open; this.sfxAll('door', c.e.x, c.e.y, c.e.z, 1, 40);
    } else if (c.type === 'toggle') {
      if (!c.e.on) this.credit('light', c.e.type);
      c.e.on = !c.e.on; sfx(c.e.on ? 'build' : 'ui');
    } else if (c.type === 'sign') {
      this.controls.exitLock();
      this.hud.signEdit(c.e.text || '', (txt) => { setSignText(c.e, txt); sfx('build'); });
    } else if (c.type === 'trade') {
      this.controls.exitLock();
      this.hud.trade(TRADES[c.e.kind] || TRADES.tools);
    } else if (c.type === 'mix') {
      this.controls.exitLock();
      this.hud.mixMenu(TEAS);
    } else if (c.type === 'fuse') {
      if (!this.inv.remove('fuse', 1)) return;
      c.e.on = true; if (c.e.led) c.e.led.material = this.ents.mats.greenGlow;
      sfx('build'); this.hud.notify('⚡ Sigorta takıldı — kart okuyucuda güç var!');
      this.onInvChanged();
    } else if (c.type === 'reader') {
      const dr = c.e.door;
      if (!dr || !this.inv.remove('keycard', 1)) return;
      dr.open = true; dr.openUntil = this.time.total + 600;
      if (c.e.led) c.e.led.material = this.ents.mats.greenGlow;
      sfx('door'); this.hud.notify('🪪 Kart kabul edildi — güvenlik kapısı 10 dakika açık!', 'big');
      this.onInvChanged();
    } else if (c.type === 'hack') {
      c.e.hackBy = this.pid; this.hack.hack(c.e);
    } else if (c.type === 'saddle') {
      const a = c.a;
      if (a.dead || !this.inv.remove('saddle', 1)) return;
      this.animals.remove(a);
      const e = this.ents.add({ type: 'horse', x: a.x, y: a.y, z: a.z, rot: a.yaw + Math.PI, hp: a.hp });
      e.v = 0;
      sfx('pick'); this.hud.notify('🐴 At eyerlendi! Artık senin. Etkileşim ile bin; eğilip etkileşimle heybesine yem koy.', 'big');
      this.onInvChanged();
    } else if (c.type === 'power') {
      c.e.on = !c.e.on; sfx('ui');
      this.power.t = 1;
    } else if (c.type === 'research') {
      this.controls.exitLock();
      this.hud.researchMenu();
    } else if (c.type === 'fert') {
      const hd = this.held(), fz = hd && hd.id === 'fertilizer';
      if (!this.inv.remove(fz ? 'fertilizer' : 'horse_dung', 1)) return;
      c.e.fert = (c.e.fert || 0) + (fz ? 600 : 300); sfx('pick'); this.hud.notify(`💩 Gübre verildi · ${fz ? 10 : 5} dk boyunca 2 kat hızlı büyüme, daha kaliteli tohum`);
      this.onInvChanged();
    } else if (c.type === 'shop') {
      this.controls.exitLock();
      this.hud.shop();
    } else if (c.type === 'card') {
      const e = c.e;
      if (!this.inv.remove('keycard', 1)) return;
      e.locked = false; e.refill = 0;
      e.inv.s.fill(null);
      for (const [id, n] of rollLoot('elite').concat(rollLoot('elite'))) e.inv.add(id, n);
      if (e.led) e.led.material = this.ents.mats.greenGlow;
      sfx('door'); this.hud.notify('🪪 Kart kabul edildi — sandık açıldı!');
      this.onInvChanged();
      this.controls.exitLock(); this.hud.open('cont', e);
    } else if (c.type === 'plant') {
      const hd = this.held();
      if (!hd || !ITEMS[hd.id].seed) return;
      c.e.crop = hd.id; c.e.grow = 0; c.e.q = hd.q || 0; c.e.fu = 0;
      hd.n -= 1; if (hd.n <= 0) this.inv.s[this.active] = null;
      sfx('pick'); this.hud.notify(`🌱 ${ITEMS[c.e.crop].n} ekildi`);
      this.onInvChanged();
    } else if (c.type === 'harvest') {
      const S = ITEMS[c.e.crop].seed, q = c.e.q || 0;
      this.give(S.give, Math.round(S.n * (1 + q * 0.2)));
      // genler: gübre ve aynı ürünü yetiştiren komşu saksı tohum kalitesini artırır
      const nb = this.ents.list.some((o) => o !== c.e && o.type === 'planter' && o.crop === c.e.crop && Math.hypot(o.x - c.e.x, o.z - c.e.z) < 3.5);
      const nq = Math.min(5, q + (c.e.fu ? 1 : 0) + (nb && Math.random() < 0.4 ? 1 : 0));
      this.give(c.e.crop, 1 + (Math.random() < 0.5 ? 1 : 0), nq ? { q: nq } : null);
      if (nq > q) this.hud.notify(`🌱 Daha kaliteli tohum elde ettin: ${'★'.repeat(nq)}`);
      c.e.crop = null; c.e.grow = 0; c.e.q = 0; c.e.fu = 0;
      sfx('pick');
    } else if (c.type === 'lock') {
      this.controls.exitLock();
      this.hud.keypad('Yeni 4 haneli şifre belirle', (code) => {
        const hd = this.held();
        if (!hd || hd.id !== 'codelock' || c.p.lock) return;
        c.p.lock = code; if (this.net) c.p.la = [this.pid];
        hd.n -= 1; if (hd.n <= 0) this.inv.s[this.active] = null;
        this.building.makeMesh(c.p);
        sfx('build'); this.hud.notify(`🔐 Kilit takıldı · şifre ${code}`);
        this.onInvChanged();
      });
    } else if (c.type === 'door') {
      const go = () => { this.building.toggleDoor(c.p); this.sfxAll('door', c.p.x, c.p.y, c.p.z, 1, 30); };
      if (this.net && !this.net.mayOpen(c.p, go)) { this.ctxT = 0; return; }
      go();
    } else if (c.type === 'water') {
      if (this.water >= 100) { this.hud.notify('Susuz değilsin'); return; }
      this.water = Math.min(100, this.water + 15);
      sfx('drink');
      this.hud.notify('💧 Su içtin');
    }
    this.ctxT = 0;
  }

  doHit() {
    const it = this.held();
    const tool = it && ITEMS[it.id].tool ? ITEMS[it.id].tool : { gather: { tree: 2, ore: 1, flesh: 0.5 }, dmg: 4 };
    const h = this.aim(tool.reach || 2.8);
    if (!h) return;
    if (h.kind === 'player') {
      if (!this.net.pvp || h.p.inSafe) { sfx('swing'); if (!this._frNote || this.time.total - this._frNote > 8) { this._frNote = this.time.total; this.hud.notify(`🤝 ${h.p.name} · dostluk açık, oyuncular birbirine zarar veremez`); } return; }
      this.net.hitPlayer(h.p, (tool.dmg || 5) * (h.head ? 1.5 : 1), 'melee', { head: h.head });
      this.particles.burst(h.point, '#8a1a12', 10); sfx('flesh'); this.hud.hitMarker(h.head);
      this.wearTool();
      return;
    }
    if (h.kind === 'animal') {
      const a = h.a;
      if (a.dead && a.D.behave === 'bandit') return;
      if (a.dead) { this.animals.harvest(a, tool.gather.flesh || 1, this); this.particles.burst(h.point, '#7a1a12', 8); sfx('flesh'); }
      else {
        this.animals.damage(a, (tool.dmg || 5) * (h.head ? 1.5 : 1), this, { head: h.head, dist: h.t });
        if (h.head) this.credit('head', 1);
        this.particles.burst(h.point, '#8a1a12', h.head ? 16 : 10); sfx('flesh'); this.hud.hitMarker(h.head);
      }
      this.wearTool();
      return;
    }
    if (h.kind === 'res') {
      const r = h.res;
      if (r.kind === 'tree') {
        const take = Math.min(tool.gather.tree, r.amt);
        r.amt -= take; this.world.dirty.add(r);
        this.give('wood', take * (this.buffs.wood ? 1.5 : 1));
        sfx('wood');
        this.particles.burst(h.point, '#7a5634', 7);
        if (r.amt <= 0) { this.world.deplete(r, this.time.total, Math.atan2(r.x - this.pos.x, r.z - this.pos.z)); this.hud.notify('🌲 Ağaç devrildi!'); }
        this.wearTool();
      } else if (r.kind === 'node') {
        const take = Math.min(tool.gather.ore, r.amt);
        r.amt -= take; this.world.dirty.add(r);
        const T = RT[r.type];
        const om = this.buffs.ore ? 1.5 : 1;
        if (T.ore === 'stone') this.give('stone', take * om);
        else {
          this.give(T.ore === 'metal' ? 'metal_ore' : 'sulfur_ore', Math.max(1, Math.round(take * 0.55 * om)));
          this.give('stone', Math.round(take * 0.45 * om));
        }
        sfx('stone');
        this.particles.burst(h.point, T.ore === 'stone' ? '#8a8580' : T.ore === 'metal' ? '#8c5734' : '#d1b53a', 8);
        if (r.amt <= 0) {
          this.world.deplete(r, this.time.total);
          this.particles.burst(new THREE.Vector3(r.x, r.y + 0.6, r.z), '#8a8580', 20);
          this.give(T.ore === 'stone' ? 'stone' : T.ore === 'metal' ? 'metal_ore' : 'sulfur_ore', 30);
          if (T.ore === 'metal') this.give('hq_ore', 2 + Math.floor(Math.random() * 3));
        }
        this.wearTool();
      } else if (r.kind === 'barrel') {
        r.amt -= tool.dmg || 5; this.world.dirty.add(r);
        sfx('thud');
        this.particles.burst(h.point, '#2f5a7a', 6);
        if (r.amt <= 0) {
          this.world.deplete(r, this.time.total);
          sfx('break');
          this.particles.burst(new THREE.Vector3(r.x, r.y + 0.5, r.z), '#2f5a7a', 18);
          const e = this.ents.add({ type: 'bag', x: r.x, y: r.y, z: r.z, rot: 0, expire: this.time.total + 600 });
          for (const [id, n] of this.lootMul(rollLoot('barrel'))) e.inv.add(id, n);
          this.hud.notify('🛢️ Varil kırıldı! Ganimet çantasını aç.');
        }
      } else if (r.kind === 'crate') {
        sfx('thud');
      } else {
        this.ctx = { type: 'res', r, label: 'x' };
        this.doUse();
      }
    } else if (h.kind === 'piece' || h.kind === 'ent' || h.kind === 'mon') {
      if (this.net) this.net.meleeStruct(h, tool);
      sfx(h.kind === 'piece' && h.piece.g === 'wood' ? 'wood' : 'thud');
      this.particles.burst(h.point, '#9a8a70', 4);
    } else if (h.kind === 'terrain') {
      sfx('thud');
      this.particles.burst(h.point, '#5b5030', 4);
    }
  }

  // ---------- İnşa / yerleştirme ----------
  resBlock(cx, cz, half) {
    let b = false;
    this.world.nearby(cx, cz, half + 2, (r) => {
      if (r.cr > 0 && Math.abs(r.x - cx) < half + r.cr && Math.abs(r.z - cz) < half + r.cr) b = true;
    });
    return b;
  }

  updatePlacement() {
    const it = this.held();
    const d = it ? ITEMS[it.id] : null;
    this.placement = null;
    if (!d || (!d.plan && !d.deploy) || this.hud.isOpen()) { this.building.hideGhost(); this.dGhost.visible = false; return; }
    const type = d.plan ? this.buildType : d.deploy;
    if (d.plan || DOORLIKE[type]) {
      this.dGhost.visible = false;
      const h = this.aim(DOORLIKE[type] ? 4 : 7, { noRes: false, noEnt: true });
      const hit = h && (h.kind === 'piece' || h.kind === 'terrain') ? { piece: h.piece, n: h.n, point: h.point } : null;
      const pl = hit ? this.building.computePlacement(type, hit, this.lookDir, this.pos, this.world, (x, z, r) => this.resBlock(x, z, r)) : null;
      if (pl && pl.ok && !DOORLIKE[type] && (this.inMonument(pl.p.x, pl.p.z) || this.metro.blocks(pl.p.x, pl.p.z))) { pl.ok = false; pl.reason = 'Yapı bölgesine inşa edilemez'; }
      if (pl && pl.ok && this.net && !this.net.mayBuild(pl.p.x, pl.p.z)) { pl.ok = false; pl.reason = 'Burası başka bir oyuncunun alanı'; }
      this.placement = pl ? { kind: 'piece', pl } : null;
      this.building.showGhost(pl);
      if (pl && !pl.ok) this.hud.setHint(pl.reason);
      else if (pl) this.hud.setHint(`${DOORLIKE[type] ? ITEMS[it.id].n : PIECES[type].n}${d.plan ? ' · ' + GRADES.twig.cost.wood + ' Odun' : ''}`);
      else this.hud.setHint(d.plan ? (type === 'tri' ? 'Kare temelin kenarına nişan al' : type === 'trifloor' ? 'Tavanın kenarına, üçgen üstündeki duvara ya da köşegen duvara nişan al' : type === 'diagwall' ? 'Üçgen temel / tavana nişan al' : type === 'foundation' ? 'Zemine nişan al' : type === 'floor' ? 'Duvar üstüne / tavana nişan al' : 'Temel veya tavana nişan al') : { doorway: 'Kapı çerçevesine', wallframe: 'Duvar çerçevesine', window: 'Pencereli duvara' }[DOORLIKE[type]] + ' nişan al');
      return;
    }
    this.building.hideGhost();
    const h = this.aim(WET[type] && type !== 'fish_trap' ? 9 : 4.5, { noRes: true });
    if (WET[type]) {
      const trap = type === 'fish_trap';
      let pt = null;
      const d = this.lookDir, o = this.camera.position;
      if (d.y < -0.05) { const t = -o.y / d.y; if (t > 0 && t < 9) pt = o.clone().addScaledVector(d, t); }
      if (!pt) { this.dGhost.visible = false; this.placement = null; this.hud.setHint('Suya nişan al'); return; }
      const reason = this.world.heightAt(pt.x, pt.z) > (trap ? -0.25 : -0.6) ? 'Burası çok sığ' : '';
      if (trap) this.dGhost.scale.set(0.6, 0.5, 0.6); else if (type === 'boat') this.dGhost.scale.set(1.3, 0.5, 3.6); else if (type === 'rhib') this.dGhost.scale.set(2.3, 0.8, 5.6); else this.dGhost.scale.set(2.2, 2, 5.2);
      this.dGhost.position.set(pt.x, 0.1, pt.z); this.dGhost.rotation.set(0, this.yaw, 0);
      this.dGhost.material = reason ? this.ghostMat.bad : this.ghostMat.ok; this.dGhost.visible = true;
      this.placement = { kind: 'ent', type, x: pt.x, y: 0, z: pt.z, rot: this.yaw, ok: !reason, reason };
      this.hud.setHint(reason || ITEMS[it.id].n);
      return;
    }
    if (!h || (h.kind !== 'terrain' && h.kind !== 'piece')) { this.dGhost.visible = false; this.placement = null; this.hud.setHint('Yere nişan al'); return; }
    const pt = h.point;
    const size = { campfire: [1.1, 0.4, 1.1], box: [1, 0.6, 0.6], box_large: [1.5, 0.8, 0.8], furnace: [1.2, 1.5, 1.2], workbench: [1.6, 0.9, 0.8], repair_bench: [1.7, 1.1, 0.8], workbench2: [1.8, 1.0, 0.9], workbench3: [1.8, 1.0, 0.9], planter: [1.6, 0.45, 1.0], watercatch: [1.2, 1.4, 1.2], cupboard: [0.9, 1.6, 0.5], beartrap: [0.8, 0.12, 0.8], landmine: [0.6, 0.12, 0.6], barricade: [2.0, 1.1, 0.6], wall_high_wood: [4, 5.5, 0.5], wall_high_stone: [4, 5.5, 0.6], ladder: [0.6, 4.5, 0.15], autoturret: [0.8, 1.0, 0.8], minicopter: [2.0, 1.9, 3.2], large_furnace: [2.2, 3.0, 2.2], bbq: [1.0, 0.9, 0.55], lantern: [0.3, 0.4, 0.3], bed: [1.1, 0.6, 2.1], table: [1.5, 0.85, 0.9], chair: [0.5, 1.0, 0.5], rug: [2.0, 0.05, 1.4], locker: [1.0, 1.95, 0.55], fridge: [0.8, 1.8, 0.7], shotgun_trap: [0.4, 0.8, 0.5], sam_site: [1.9, 1.6, 1.9], solar_panel: [1.6, 1.0, 1.0], wind_turbine: [0.5, 6.2, 0.5], generator: [1.2, 1.0, 0.8], battery: [0.8, 1.0, 0.6], battery_small: [0.5, 0.6, 0.4], elamp: [0.45, 1.9, 0.45], searchlight: [0.45, 1.4, 0.45], heater: [0.7, 0.7, 0.4], electric_furnace: [0.9, 1.1, 0.8], water_purifier: [0.9, 1.2, 0.8], elec_switch: [0.3, 0.4, 0.2], refinery: [1.6, 2.4, 1.3], flame_turret: [0.5, 1.0, 0.5], research_table: [1.6, 1.2, 0.9], car: [2.0, 1.5, 4.0], gate_high_wood: [4, 5.8, 0.5], gate_high_stone: [4, 5.8, 0.7], stash: [0.6, 0.15, 0.42], sign: [1.3, 1.95, 0.2], shelf: [1.6, 2.0, 0.5], torch_holder: [0.3, 1.6, 0.3], quarry: [2.4, 3.0, 2.4], pumpjack: [2.6, 3.0, 1.2], scrap_heli: [2.6, 3.5, 6.5], balloon: [1.6, 2.2, 1.6], composter: [1.0, 1.0, 1.0], mixing_table: [1.5, 1.1, 0.8] }[type] || [0.8, 0.15, 1.9];
    const snapRot = type === 'wall_high_wood' || type === 'wall_high_stone' || type === 'barricade' || type === 'gate_high_wood' || type === 'gate_high_stone';
    let reason = '';
    if (h.n.y < (snapRot ? 0.55 : 0.75)) reason = 'Zemin çok eğimli';
    else if (pt.y < -0.2) reason = 'Su içine konamaz';
    else if (this.ents.list.some((e) => Math.hypot(e.x - pt.x, e.z - pt.z) < 0.9 && Math.abs(e.y - pt.y) < 1)) reason = 'Çok yakın';
    else if (this.resBlock(pt.x, pt.z, 0.4)) reason = 'Engel var';
    else if (this.inMonument(pt.x, pt.z) || this.underG) reason = 'Yapı bölgesine konamaz';
    else if (this.net && !this.net.mayBuild(pt.x, pt.z)) reason = 'Burası başka bir oyuncunun alanı';
    const rot = snapRot ? Math.round(this.yaw / (Math.PI / 2)) * (Math.PI / 2) : this.yaw;
    if (snapRot) pt.y -= 0.25;
    this.dGhost.scale.set(size[0], size[1], size[2]);
    this.dGhost.position.set(pt.x, pt.y + size[1] / 2, pt.z);
    this.dGhost.rotation.set(0, rot, 0);
    this.dGhost.material = reason ? this.ghostMat.bad : this.ghostMat.ok;
    this.dGhost.visible = true;
    this.placement = { kind: 'ent', type, x: pt.x, y: pt.y, z: pt.z, rot, ok: !reason, reason };
    this.hud.setHint(reason || ITEMS[it.id].n);
  }

  placeAction() {
    const it = this.held();
    if (!it) return;
    const d = ITEMS[it.id];
    const P = this.placement;
    if (!P) { this.hud.notify('Geçerli bir yere nişan al', 'warn'); return; }
    if (P.kind === 'piece') {
      if (!P.pl.ok) { this.hud.notify(P.pl.reason, 'warn'); return; }
      if (d.plan) {
        const cost = GRADES.twig.cost;
        if (!this.creative) {
          if (!this.inv.has(cost)) { this.hud.notify(`Yetersiz malzeme (${cost.wood} Odun gerekli)`, 'warn'); sfx('hurt'); return; }
          this.inv.take(cost);
        }
        const pg = this.creative && !DOORLIKE[P.pl.p.t] ? (this.creativeGrade || 'twig') : 'twig';
        this.building.add(Object.assign({}, P.pl.p, { g: pg, own: this.net ? this.pid : undefined }));
        this.credit('build', P.pl.p.t);
        if (this.grass && P.pl.p.t === 'foundation') this.grass.cx = 1e9;
      } else {
        this.building.add(Object.assign({}, P.pl.p, { g: it.id === 'door_armored' ? 'armored' : it.id === 'door_metal' || it.id === 'garage_door' || it.id === 'window_bars' || it.id === 'double_door_metal' ? 'metal' : 'wood', own: this.net ? this.pid : undefined }));
        if (!this.creative) { it.n -= 1; if (it.n <= 0) this.inv.s[this.active] = null; }
        this.credit('door', P.pl.p.t);
      }
      this.building.ghostKey = '';
      sfx('build');
      this.particles.burst(P.pl.p.t === 'foundation' ? new THREE.Vector3(P.pl.p.x, P.pl.p.y, P.pl.p.z) : this.camera.position.clone().addScaledVector(this.lookDir, 3), '#a08458', 10);
      this.onInvChanged();
      return;
    }
    if (!P.ok) { this.hud.notify(P.reason, 'warn'); return; }
    const e = this.ents.add({ type: P.type, x: P.x, y: P.y, z: P.z, rot: P.rot, own: this.net ? this.pid : undefined, auth: P.type === 'cupboard' && this.net ? [this.pid] : undefined });
    this.credit('place', e.type);
    if (!this.creative) { it.n -= 1; if (it.n <= 0) this.inv.s[this.active] = null; }
    sfx('build');
    this.hud.notify(`${ITEMS[it.id].i} ${ENT[e.type].n} yerleştirildi`);
    this.onInvChanged();
  }

  hammerAction() {
    const h = this.aim(4);
    if (!h) return;
    if (h.kind === 'piece') {
      if (this.net && !this.net.mayTouch(h.piece)) { this.hud.notify('🔒 Burası başka bir oyuncunun alanı', 'warn'); return; }
      this.controls.exitLock();
      this.hud.hammerMenu(h.piece);
    } else if (h.kind === 'ent') {
      const e = h.ent;
      if (e.mon || !ITEMS[e.type] || e.type === 'bag' || e.type === 'drop' || e.type === 'arrow') { this.hud.notify('Bu toplanamaz', 'warn'); return; }
      if (e === this.boat) { this.hud.notify('Önce kayıktan in', 'warn'); return; }
      if (this.net && !this.net.mayTouch(e)) { this.hud.notify('🔒 Bu başka bir oyuncunun', 'warn'); return; }
      const take = () => {
        if (!this.ents.list.includes(e)) return;
        if (e.inv && !e.inv.isEmpty()) { this.hud.notify('Önce içini boşalt', 'warn'); return; }
        this.ents.remove(e);
        this.give(e.type, 1);
        sfx('pick');
      };
      const mx = entMaxHp(e.type);
      if (mx && e.hp != null && e.hp < mx - 0.5) { this.controls.exitLock(); this.hud.entMenu(e, take); } else take();
    }
  }

  upgradePiece(p, g) {
    const gr = GRADES[g];
    if (!this.creative) {
      if (!this.inv.has(gr.cost)) { this.hud.notify('Yetersiz malzeme', 'warn'); sfx('hurt'); return; }
      this.inv.take(gr.cost);
    }
    this.building.setGrade(p, g);
    this.sfxAll('build', p.x, p.y, p.z, 1, 40); this.credit('upgrade', g);
    this.hud.notify(`⬆ ${PIECES[p.t].n} → ${gr.n}`);
    this.onInvChanged();
  }

  demolish(p) {
    const refund = (piece) => {
      if (this.creative) return;
      if (DOORLIKE[piece.t]) { this.give(this.doorItem(piece), 1); if (piece.lock) this.give('codelock', 1); return; }
      const c = GRADES[piece.g].cost;
      for (const k in c) this.give(k, Math.floor(c[k] / 2));
    };
    this.building.remove(p);
    refund(p);
    const extra = this.building.collapseUnsupported();
    extra.forEach(refund);
    sfx('break');
    if (extra.length) this.hud.notify(`Desteksiz kalan ${extra.length} parça yıkıldı`, 'warn');
  }

  // Bina çürümesi ve alet dolabı bakımı (30 sn'de bir)
  upkeepOf(tc) {
    const cost = {};
    for (const p of this.building.pieces) {
      if (DOORLIKE[p.t] || Math.hypot(p.x - tc.x, p.z - tc.z) > 30) continue;
      const k = { wood: 'wood', stone: 'stone', metal: 'metal_frag', armored: 'hqm' }[p.g];
      if (k) cost[k] = (cost[k] || 0) + ({ metal: 0.5, armored: 0.12 }[p.g] || 1);
    }
    return cost;
  }
  updateDecay() {
    if (this.creative) return;
    const tcs = this.ents.list.filter((e) => e.type === 'cupboard');
    const ok = new Set();
    for (const tc of tcs) {
      const cost = this.upkeepOf(tc);
      tc.upk = (tc.upk || 0) + 1;
      let paid = true;
      if (tc.upk >= 10) { // ~5 dakikada bir bakım
        tc.upk = 0;
        for (const k in cost) { const n = Math.ceil(cost[k] / 2); if (tc.inv.count(k) < n) paid = false; }
        if (paid) for (const k in cost) tc.inv.remove(k, Math.ceil(cost[k] / 2));
        tc.unpaid = !paid;
        this.onContainerChanged(tc);
      }
      tc.fire.visible = !tc.unpaid;
      if (!tc.unpaid) ok.add(tc);
    }
    const broken = [];
    for (const p of this.building.pieces) {
      if (DOORLIKE[p.t]) continue;
      if ([...ok].some((tc) => Math.hypot(p.x - tc.x, p.z - tc.z) <= 30)) continue;
      const mx = GRADES[p.g].hp;
      p.hp -= p.g === 'twig' ? 0.25 : mx * 0.004;
      if (p.hp <= 0) broken.push(p);
    }
    if (broken.length) {
      for (const p of broken) this.building.remove(p);
      this.building.collapseUnsupported();
      this.announce(`🏚️ ${broken.length} yapı parçası çürüyüp yıkıldı. Alet dolabı kur!`, 'warn');
    }
  }

  breakBarrel(r) {
    if (!r.alive || this.isClient) return;
    this.world.deplete(r, this.time.total);
    this.particles.burst(new THREE.Vector3(r.x, r.y + 0.5, r.z), '#2f5a7a', 18);
    const e = this.ents.add({ type: 'bag', x: r.x, y: r.y, z: r.z, rot: 0, expire: this.time.total + 600 });
    for (const [id, n] of this.lootMul(rollLoot('barrel'))) e.inv.add(id, n);
  }

  toggleFire(e) {
    if (!e.on) this.credit('light', e.type);
    if (e.type === 'generator') { if (!e.on && e.inv.count('lowgrade') <= 0 && !this.creative) { this.hud.notify('Jeneratör için içine Düşük Kalite Yakıt koy', 'warn'); return; } e.on = !e.on; this.power.t = 1; sfx(e.on ? 'build' : 'ui'); return; }
    if (e.type === 'electric_furnace' || e.type === 'water_purifier') { e.on = !e.on; this.power.t = 1; sfx('ui'); if (e.on && !e.powered) this.hud.notify('⚡ Elektrik gelince çalışacak (güneş paneli, türbin veya jeneratör koy)', 'warn'); return; }
    if (e.type === 'quarry' || e.type === 'pumpjack') { if (!e.on && e.inv.count('lowgrade') <= 0 && !this.creative) { this.hud.notify('Çalıştırmak için içine Düşük Kalite Yakıt koy', 'warn'); return; } e.on = !e.on; e.t = 0; sfx(e.on ? 'build' : 'ui'); return; }
    if (e.type === 'lantern') { if (!e.on && e.inv.count('lowgrade') <= 0) { this.hud.notify('Fener için içine Düşük Kalite Yakıt koy', 'warn'); return; } e.on = !e.on; sfx('ui'); return; }
    if (!e.on && e.inv.count('wood') <= 0) { this.hud.notify('Yakmak için içine odun koy', 'warn'); return; }
    e.on = !e.on;
    sfx(e.on ? 'build' : 'ui');
  }

  // ---------- Hayatta kalma ----------
  // kind: 'bullet' | 'melee' | 'bite' | 'explosion' | '' (açlık, soğuk, düşme, boğulma…)
  // src: { head, pierce, fire (sn), by: 'ad' | oyuncu }
  damage(x, flash = true, armored = false, kind = '', src = null) {
    if (this.dead || this.creative || this.spawnT > 0) return;
    if (kind && this.inSafe) return;
    if (src && src.by) this.lastHit = { by: src.by, t: this.time.total, kind, head: !!src.head };
    if (this.wounded) { if (!kind) return; this.giveUp(); return; }
    if (kind && this.boat && this.boat.type === 'horse' && this.boat.inv && this.boat.inv.count('horse_armor') > 0) x *= 0.7;
    if (armored) {
      const A = this.armor();
      const ex = kind === 'bullet' ? A.bul : kind === 'explosion' ? A.exp : kind === 'melee' || kind === 'bite' ? A.mel : 0;
      let k = Math.min(0.85, A.prot + ex);
      if (src && src.head) k = Math.min(0.88, k * 0.5 + A.hs); // kafada başlık belirleyicidir
      if (src && src.pierce) k *= 0.5;
      x *= 1 - k;
    }
    if (src && src.fire) this.burnT = Math.max(this.burnT || 0, src.fire); else if (kind === 'fire') this.burnT = Math.max(this.burnT || 0, 1.5);
    this.hp -= x;
    if ((kind === 'bullet' || kind === 'melee' || kind === 'bite') && x > 2 && Math.random() < (kind === 'bite' ? 0.9 : 0.45)) {
      if (!this.bleed) this.hud.notify('🩸 Kanıyorsun! Bandaj, şırınga ya da ilk yardım kullan.', 'warn');
      this.bleed = Math.min(14, (this.bleed || 0) + x * 0.35);
    }
    if (flash) { this.hud.flashDamage(); sfx('hurt'); }
    if (kind === 'explosion') this.shake = Math.max(this.shake || 0, 0.5);
    if (this.hp <= 0) { if (kind && !this.boat) this.goWounded(); else this.die(); }
  }

  // Yaralı düşme: kalkmayı dene ya da öl
  goWounded() {
    this.hp = 5; this.bleed = 0;
    this.wounded = { t: 25, cd: 0 };
    this.crouch = true; this.hud.setCrouch(true);
    this.reloading = false; this.drawing = false; this.scoped = false;
    this.controls.exitLock();
    if (this.hud.isOpen()) this.hud.close();
    this.hud.wounded(this);
    sfx('hurt');
  }

  tryGetUp() {
    const w = this.wounded; if (!w || w.cd > 0) return;
    const med = ['syringe', 'medkit'].find((k) => this.inv.count(k) > 0);
    if (med || Math.random() < 0.35) {
      if (med) this.inv.remove(med, 1);
      this.wounded = null; this.hp = med ? 30 : 10;
      this.crouch = false; this.hud.setCrouch(false);
      this.hud.hidePopup();
      this.hud.notify(med ? `${ITEMS[med].i} ${ITEMS[med].n} ile ayağa kalktın` : '💪 Ayağa kalkmayı başardın!');
      this.onInvChanged();
    } else { w.cd = 4; sfx('hurt'); this.hud.notify('Kalkamadın… biraz bekle ve yeniden dene', 'warn'); this.hud.woundTick(this); }
  }

  giveUp() { this.wounded = null; if (this.hud.popupOpen()) this.hud.hidePopup(); this.hp = 0; this.die(); }

  // Kanama, çay etkileri, konfor, nefes ve yaralı süresi
  updateStatus(dt) {
    for (const k in this.buffs) { this.buffs[k] -= dt; if (this.buffs[k] <= 0) { delete this.buffs[k]; this.hud.notify('🍵 Çay etkisi geçti'); } }
    if (this.wounded) {
      const w = this.wounded; w.t -= dt; w.cd -= dt;
      if (!this.hud.popupOpen()) this.hud.wounded(this); else this.hud.woundTick(this);
      if (w.t <= 0) { this.hud.notify('💀 Kan kaybından öldün', 'warn'); this.giveUp(); }
      return;
    }
    if (this.burnT > 0) {
      this.burnT -= dt * (this.inWater ? 99 : this.weather.kind() === 'rain' && !this.underG ? 1 + this.weather.k * 2 : 1);
      if (Math.random() < dt * 10) this.particles.burst(this.camera.position.clone().addScaledVector(this.lookDir, 0.8).add(new THREE.Vector3((Math.random() - 0.5) * 0.8, -0.5, (Math.random() - 0.5) * 0.8)), '#ff8a30', 1);
      this.damage(dt * 5, false);
      this.burnF = (this.burnF || 0) - dt; if (this.burnF <= 0) { this.burnF = 0.8; this.hud.flashDamage(); }
      if (this.dead || this.wounded) return;
    }
    if (this.bleed > 0) {
      const d = Math.min(this.bleed, dt * 0.9);
      this.bleed = Math.max(0, this.bleed - d * 0.6 - dt * 0.03);
      this.damage(d, false);
      if (this.dead) return;
    }
    this.comfT = (this.comfT || 0) - dt;
    if (this.comfT <= 0) {
      this.comfT = 0.5;
      let c = 0;
      for (const e of this.ents.list) {
        if (Math.abs(e.x - this.pos.x) > 5 || Math.abs(e.z - this.pos.z) > 5 || Math.abs(e.y - this.pos.y) > 3) continue;
        const v = e.type === 'campfire' ? (e.on ? 0.3 : 0) : e.type === 'heater' ? (e.powered ? 0.2 : 0) : e.type === 'torch_holder' ? (e.on ? COMFORT.torch_holder : 0) : COMFORT[e.type] || 0;
        c += v;
      }
      this.comfort = Math.min(1, c);
    }
    if (this.food > 20 && this.water > 20 && this.hp < 100 && !this.bleed) this.hp = Math.min(100, this.hp + dt * (this.comfort * 0.5 + (this.buffs.heal ? 0.6 : 0)));
    if (this.underwater && !this.boat) {
      const tank = this.inv.s.find((x) => x && x.id === 'dive_tank' && x.o2 > 0);
      if (tank) {
        tank.o2 -= dt; this.o2 = Math.min(100, this.o2 + dt * 20);
        if (tank.o2 <= 0) { this.inv.s[this.inv.s.indexOf(tank)] = null; this.hud.notify('🫧 Oksijen tüpü bitti!', 'warn'); this.onInvChanged(); }
      } else {
        this.o2 = Math.max(0, this.o2 - dt * 100 / 35);
        if (this.o2 <= 0) this.damage(dt * 9, false);
        else if (this.o2 < 30 && !this._o2Note) { this._o2Note = 1; this.hud.notify('🫧 Nefesin tükeniyor! Yüzeye çık!', 'warn'); }
      }
    } else { this.o2 = Math.min(100, this.o2 + dt * 35); if (this.o2 > 60) this._o2Note = 0; }
  }

  die() {
    this.wounded = null; this.bleed = 0; this.burnT = 0; this.buffs = {}; this.o2 = 100; this.scoped = false; this.bino = false; this.blind = 0;
    if (this.hud.popupOpen()) this.hud.hidePopup();
    if (this.boat && !this.seat) this.boat.drv = null;
    this.boat = null; this.seat = 0;
    this.hp = 0;
    this.dead = true;
    this.controls.exitLock();
    if (this.hud.isOpen()) this.hud.close();
    if (!this.inv.isEmpty() || !this.wear.isEmpty()) {
      const e = this.ents.add({ type: 'bag', x: this.pos.x, y: Math.max(this.groundY(this.pos.x, this.pos.y, this.pos.z), this.pos.y), z: this.pos.z, rot: 0, expire: this.time.total + 3600, corpse: this.net ? this.net.nameOf(this.pid) : undefined });
      e.inv.load(this.inv.s.concat(this.wear.s).filter(Boolean));
      this.inv.load([]);
      this.wear.load([]);
    }
    this.credit('death', 1);
    if (this.net) this.net.onDeath(this, this.killer());
    const bags = this.ents.list.filter((e) => (e.type === 'sleepbag' || e.type === 'bed') && (!this.net || (e.own || 0) === this.pid)).map((e) => ({ e, dist: Math.hypot(e.x - this.pos.x, e.z - this.pos.z) }));
    this.hud.deathScreen(bags, (bag) => this.respawn(bag), this.deathText());
    this.save();
  }

  // Son 12 saniyede vuran
  killer() { const h = this.lastHit; return h && this.time.total - h.t < 12 ? h : null; }
  deathText() {
    const h = this.killer();
    if (h) { const n = typeof h.by === 'string' ? h.by : h.by === this ? 'Kendi patlayıcın' : this.net ? this.net.nameOf(h.by.pid) : ''; return `Öldüren: <b>${n}</b>${h.head ? ' · kafadan' : ''}`; }
    if (this.food <= 0) return 'Açlıktan öldün'; if (this.water <= 0) return 'Susuzluktan öldün';
    if (this.o2 <= 0) return 'Boğuldun'; if (this.rads > 25) return 'Radyasyondan öldün'; if (this.temp < 5) return 'Donarak öldün';
    return '';
  }

  respawn(bag) {
    if (bag) this.pos.set(bag.x, bag.y + 0.3, bag.z);
    else { const sp = this.world.findBeachSpawn(); this.pos.set(sp.x, sp.y + 0.2, sp.z); this.yaw = Math.atan2(sp.x, sp.z); }
    this.vel.set(0, 0, 0);
    this.hp = 60; this.food = Math.max(this.food, 40); this.water = Math.max(this.water, 40); this.rads = 0; this.lastHit = null;
    this.spawnT = this.net ? 4 : 0; // çok oyunculuda kısa doğma koruması
    this.inv.add('rock', 1); this.inv.add('torch', 1);
    this.active = 0;
    this.dead = false;
    this.onInvChanged();
    this.controls.reset();
  }

  // ---------- Ateşli silahlar ----------
  updateAmmo() {
    const it = this.held(), g = it && ITEMS[it.id].gun, id = this.ammoSel(it);
    const av = id && ITEMS[id].av, tag = av ? ` · ${av.t}` : '';
    this.hud.setAmmo(g ? `${this.reloading ? '🔄 ' : ''}${it.ammo || 0} / ${this.inv.count(id)}${tag}` : it && ITEMS[it.id].bow ? `➶ ${this.inv.count(id)}${tag}` : '', this.ammoChoices(it).length > 1);
  }

  startReload(it, G) {
    if (this.reloading || (it.ammo || 0) >= G.mag) return;
    const id = this.ammoSel(it);
    if (!this.creative && this.inv.count(id) <= 0) {
      if (!this._noAmmoT || this.time.total - this._noAmmoT > 1.5) { this._noAmmoT = this.time.total; this.hud.notify(`Mermi yok! (${ITEMS[id].n})${this.ammoChoices(it).some((k) => this.inv.count(k) > 0) ? ' · Mermi türünü değiştirebilirsin' : ''}`, 'warn'); sfx('empty'); }
      return;
    }
    this.reloading = true; this.reloadT = G.reload; this.reloadItem = it;
    sfx('reload'); this.vm.swing(G.reload);
    this.updateAmmo();
  }

  fireGun(it, G) {
    it.ammo -= 1;
    this.cool = G.cd;
    const id = this.ammoSel(it), av = ITEMS[id].av || {};
    const o = this.camera.position.clone().addScaledVector(this.lookDir, 0.4);
    this.credit('shot', 1);
    if (G.rocket) {
      this.explosives.throw(this.camera.position.clone().addScaledVector(this.lookDir, 0.9), this.lookDir.clone().multiplyScalar(G.speed * (av.sp || 1)), id);
      this.pitch = Math.min(1.5, this.pitch + G.recoil);
      this.flashT = 0.08; this.vm.kick(); sfx('shotgun'); this.noise = 60;
      if (this.net) this.net.fxShot(o, null, { s: 'shotgun', v: 1 });
      this.wearTool(); this.updateAmmo();
      return;
    }
    const att = it.att || [], sil = att.includes('silencer'), las = att.includes('laser');
    const slug = !!av.slug, n = slug ? 1 : G.pellets || 1;
    const dmg = (slug ? G.dmg * G.pellets * 0.7 : G.dmg) * (av.dmg || 1) * (sil ? 0.9 : 1), sp = G.speed * (av.sp || 1);
    const s = G.spread * (this.vel.lengthSq() > 2 ? 1.6 : 1) * (las ? 0.5 : 1) * (slug ? 0.15 : 1);
    for (let k = 0; k < n; k++) {
      const dir = this.lookDir.clone().add(new THREE.Vector3((Math.random() - 0.5) * s, (Math.random() - 0.5) * s, (Math.random() - 0.5) * s)).normalize();
      this.arrows.fire(o, dir.multiplyScalar(sp), { dmg, n, hs: n > 1 ? 1.4 : 2, pierce: av.pierce, fire: av.fire, exp: av.exp });
    }
    if (this.net) this.net.fxShot(o, this.lookDir.clone().multiplyScalar(sp), { n, sp: s, k: av.pierce ? 'p' : av.fire ? 'f' : av.exp ? 'e' : '', s: G.pellets ? 'shotgun' : 'gun', v: sil ? 0.2 : 1 });
    const rc = G.recoil * (las ? 0.8 : 1);
    this.pitch = Math.min(1.5, this.pitch + rc);
    this.yaw += (Math.random() - 0.5) * rc * 0.5;
    if (!sil) this.flashT = 0.06;
    this.vm.kick();
    sfx(G.pellets ? 'shotgun' : 'gun', sil ? 0.22 : 1);
    this.noise = sil ? 15 : 60;
    if (av.wear && it.dur != null) it.dur = Math.max(1, it.dur - (av.wear - 1));
    this.wearTool();
    this.updateAmmo();
  }

  // ---------- Yay ----------
  fireArrow(power) {
    const id = this.ammoSel(this.held()), av = ITEMS[id].av || {};
    if (!this.creative && !this.inv.remove(id, 1)) return;
    this.updateAmmo(); this.credit('shot', 1);
    const o = this.camera.position.clone().addScaledVector(this.lookDir, 0.5);
    const spread = (1 - power) * 0.03;
    const dir = this.lookDir.clone().add(new THREE.Vector3((Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread, (Math.random() - 0.5) * spread)).normalize();
    const v = dir.multiplyScalar((18 + 40 * power) * (av.sp || 1));
    this.arrows.fire(o, v, { arrow: true, id, dmgK: av.dmg || 1, fire: av.fire });
    if (this.net) this.net.fxShot(o, v, { n: 1, k: 'a', s: 'bow', v: 0.5 });
    sfx('bow');
    this.wearTool();
    this.onInvChanged();
  }

  // ---------- Fizik ----------
  resolve(boxes, axis, R, H, STEP) {
    const P = this.pos;
    for (const b of boxes) {
      if (b[4] - P.y <= STEP || b[1] >= P.y + H) continue;
      if (P.x + R > b[0] && P.x - R < b[3] && P.z + R > b[2] && P.z - R < b[5]) {
        if (axis === 'x') { P.x = P.x < (b[0] + b[3]) / 2 ? b[0] - R : b[3] + R; this.vel.x = 0; }
        else { P.z = P.z < (b[2] + b[5]) / 2 ? b[2] - R : b[5] + R; this.vel.z = 0; }
      }
    }
  }

  leaveBoat() {
    const b = this.boat; if (!b) return;
    if (this.seat) this.seat = 0; else b.drv = null;
    if (b.type === 'submarine') {
      this.boat = null;
      const s = Math.sin(b.rot || 0), co = Math.cos(b.rot || 0);
      if (b.y > -0.6) {
        for (const r of [2.4, 4, 6]) for (let a = 0; a < 8; a++) { const x = b.x + Math.cos(a * 0.785) * r, z = b.z + Math.sin(a * 0.785) * r, h = this.world.heightAt(x, z); if (h > 0.05) { this.pos.set(x, h + 0.2, z); this.vel.set(0, 0, 0); sfx('door'); return; } }
      }
      this.pos.set(b.x + co * 1.8, Math.min(SWIM_Y, b.y), b.z - s * 1.8);
      this.vel.set(0, 0, 0); sfx('door');
      return;
    }
    if (HELI[b.type] || b.type === 'balloon') {
      const gh = Math.max(this.world.heightAt(b.x, b.z), 0);
      if (b.y - gh > 2.5 && !this.creative) { this.hud.notify('⚠️ Havadayken inersen düşersin!', 'warn'); }
      this.boat = null;
      if (b.rotor) b.rotor.userData.mat.opacity = 1;
      const s = Math.sin(b.rot || 0), co = Math.cos(b.rot || 0), off = b.type === 'scrap_heli' ? 2.0 : b.type === 'balloon' ? 1.3 : 1.6;
      this.pos.set(b.x + co * off, b.y + 0.3, b.z - s * off);
      this.vel.set(0, 0, 0); sfx('door');
      return;
    }
    if (b.type === 'workcart' || b.type === 'horse' || b.type === 'car') {
      this.boat = null;
      const s = Math.sin(b.rot || 0), co = Math.cos(b.rot || 0);
      for (const sd of [1, -1, 2]) {
        const x = b.x + co * (b.type === 'horse' ? 1.3 : 2.1) * sd, z = b.z - s * (b.type === 'horse' ? 1.3 : 2.1) * sd, h = this.world.heightAt(x, z);
        if (h > -0.5 || sd === 2) { this.pos.set(x, Math.max(h, b.type === 'workcart' ? b.y - 0.2 : h) + 0.2, z); break; }
      }
      this.vel.set(0, 0, 0); sfx('door');
      b.v = 0;
      return;
    }
    this.boat = null;
    // en yakın karaya ya da yanına in
    let best = null;
    for (let a = 0; a < 16; a++) for (const r of [2.2, 3.5, 5]) {
      const x = b.x + Math.cos(a * 0.39) * r, z = b.z + Math.sin(a * 0.39) * r, h = this.world.heightAt(x, z);
      if (h > 0.05 && (!best || r < best.r)) best = { x, z, h, r };
    }
    if (best) this.pos.set(best.x, best.h + 0.2, best.z);
    else this.pos.set(b.x + Math.cos(b.rot) * 1.6, 0.2, b.z - Math.sin(b.rot) * 1.6);
    this.vel.set(0, 0, 0);
    sfx('door');
  }

  // Sıcak hava balonu: brülör (Zıpla) yükseltir, Eğil havayı boşaltır, rüzgârla sürüklenir
  balloonPhysics(dt, mv) {
    const b = this.boat, c = this.controls;
    const fuel = b.inv.count('lowgrade') > 0 || this.creative;
    const burn = c.held.jump && fuel, vent = c.held.crouch;
    b.burning = burn;
    if (burn && !this.creative) { b.fuelT = (b.fuelT || 0) + dt; if (b.fuelT > 4) { b.fuelT = 0; b.inv.remove('lowgrade', 1); if (b.inv.count('lowgrade') === 0) this.hud.notify('⛽ Balonun yakıtı bitti — yavaşça alçalıyorsun', 'warn'); } }
    b.vy = b.vy || 0; b.vx = b.vx || 0; b.vz = b.vz || 0;
    const tv = burn ? 3.2 : vent ? -3 : -0.7;
    b.vy += (tv - b.vy) * Math.min(1, dt * 0.8);
    const gh = Math.max(this.world.heightAt(b.x, b.z), 0);
    const air = b.y > gh + 0.3;
    const wa = this.weather.windA || 0.7, ws = air ? 1.5 + this.weather.k * 3 + Math.min(1, (b.y - gh) / 60) * 2 : 0;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw), fwd = -mv.y, right = mv.x;
    const cx = (-sin * fwd + cos * right) * (air ? 2.5 : 0), cz = (-cos * fwd - sin * right) * (air ? 2.5 : 0);
    b.vx += (Math.cos(wa) * ws + cx - b.vx) * Math.min(1, dt * 0.6);
    b.vz += (Math.sin(wa) * ws + cz - b.vz) * Math.min(1, dt * 0.6);
    b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt;
    const lim = this.world.ext / 2 - 6;
    b.x = Math.max(-lim, Math.min(lim, b.x)); b.z = Math.max(-lim, Math.min(lim, b.z));
    const g2 = Math.max(this.world.heightAt(b.x, b.z), 0);
    if (b.y < g2) { if (b.vy < -6 && !this.creative) this.damage((-b.vy - 6) * 5); b.y = g2; b.vy = Math.max(0, b.vy); b.vx *= 0.5; b.vz *= 0.5; }
    b.y = Math.min(b.y, 130);
    b.mesh.position.set(b.x, b.y, b.z); b.mesh.rotation.set(Math.sin(this.time.total * 0.7) * 0.02, b.rot || 0, Math.cos(this.time.total * 0.6) * 0.02);
    this.pos.set(b.x, b.y + 0.9, b.z);
    this.vel.set(b.vx, b.vy, b.vz);
    this.onGround = !air; this.inWater = false; this.sprinting = false;
    if (burn && Math.random() < dt * 6) sfx('swing', 0.12);
  }

  // Denizaltı: Zıpla yüzeye, Eğil dibe; dipten ve yüzeyden taşmaz
  subPhysics(dt, mv) {
    const b = this.boat, c = this.controls;
    const fuel = b.inv.count('lowgrade') > 0 || this.creative;
    const fwd = -mv.y, turn = mv.x;
    const up = (c.held.jump ? 1 : 0) - (c.held.crouch ? 1 : 0);
    if (fuel && !this.creative && (Math.abs(fwd) > 0.1 || up)) { b.fuelT = (b.fuelT || 0) + dt; if (b.fuelT > 5) { b.fuelT = 0; b.inv.remove('lowgrade', 1); if (b.inv.count('lowgrade') === 0) this.hud.notify('⛽ Denizaltının yakıtı bitti — yüzeye çıkıyor', 'warn'); } }
    const max = fuel ? (mv.sprint ? 10 : 6.5) : 0;
    this.boatV += (fwd * max - this.boatV) * Math.min(1, dt * 0.7);
    b.rot = (b.rot || 0) - turn * dt * 0.9;
    b.vy = b.vy || 0;
    b.vy += ((fuel ? up * 2.6 : 0.8) - b.vy) * Math.min(1, dt * 1.5);
    const hx = -Math.sin(b.rot), hz = -Math.cos(b.rot);
    const nx = b.x + hx * this.boatV * dt, nz = b.z + hz * this.boatV * dt;
    const fl = this.world.heightAt(nx + hx * 2.8 * Math.sign(this.boatV || 1), nz + hz * 2.8 * Math.sign(this.boatV || 1));
    if (fl < b.y - 0.6 && fl < -1) { b.x = nx; b.z = nz; } else { this.boatV *= -0.2; sfx('thud', 0.3); }
    const lim = this.world.ext / 2 - 6;
    b.x = Math.max(-lim, Math.min(lim, b.x)); b.z = Math.max(-lim, Math.min(lim, b.z));
    const floor = this.world.heightAt(b.x, b.z) + 0.3;
    b.y = Math.min(-0.05, Math.max(floor, b.y + b.vy * dt));
    if (b.y === floor && b.vy < 0) b.vy = 0;
    const bob = b.y > -0.3 ? Math.sin(this.time.total * 1.4) * 0.05 : 0;
    b.mesh.position.set(b.x, b.y + bob, b.z); b.mesh.rotation.set(-b.vy * 0.06, b.rot, 0, 'YXZ');
    if (b.prop) b.prop.rotation.z += dt * this.boatV * 3;
    this.pos.set(b.x - hx * 0.5, b.y + 0.5, b.z - hz * 0.5);
    this.vel.set(hx * this.boatV, b.vy, hz * this.boatV);
    this.onGround = true; this.inWater = false; this.sprinting = false;
    if (b.y < -1 && Math.random() < dt * 3) this.particles.burst(new THREE.Vector3(b.x + hx * -2.6, b.y + 0.6, b.z + hz * -2.6), '#cfe8f0', 1);
  }

  heliPhysics(dt, mv) {
    const b = this.boat, c = this.controls, H = HELI[b.type] || HELI.minicopter;
    const fuel = b.inv.count('lowgrade') > 0 || this.creative;
    b.fuelT = (b.fuelT || 0) + dt;
    if (fuel && !this.creative && b.fuelT > H.fuel) { b.fuelT = 0; b.inv.remove('lowgrade', 1); if (b.inv.count('lowgrade') === 0) this.hud.notify('⛽ Helikopterin yakıtı bitti!', 'warn'); }
    b.rot = this.yaw;
    const fwd = -mv.y, right = mv.x;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const wx = -sin * fwd + cos * right, wz = -cos * fwd - sin * right;
    const gh = Math.max(this.world.heightAt(b.x, b.z), 0);
    const landed = b.y <= gh + 0.02;
    const sp = mv.sprint ? H.spS : H.sp;
    const up = (c.held.jump ? 1 : 0) - (c.held.crouch ? 1 : 0);
    b.vx = b.vx || 0; b.vy = b.vy || 0; b.vz = b.vz || 0;
    const k = Math.min(1, dt * 1.6);
    if (fuel) {
      const air = landed && up <= 0 ? 0 : 1;
      b.vx += (wx * sp * air - b.vx) * k; b.vz += (wz * sp * air - b.vz) * k;
      b.vy += (up * H.up - b.vy) * Math.min(1, dt * 3);
    } else { b.vx *= 1 - dt * 0.6; b.vz *= 1 - dt * 0.6; b.vy += (-5 - b.vy) * Math.min(1, dt); }
    b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt;
    const lim = this.world.ext / 2 - 6;
    b.x = Math.max(-lim, Math.min(lim, b.x)); b.z = Math.max(-lim, Math.min(lim, b.z));
    const g2 = Math.max(this.world.heightAt(b.x, b.z), 0);
    if (b.y < g2) { if (b.vy < -9 && !this.creative) this.damage((-b.vy - 9) * 6); b.y = g2; b.vy = 0; }
    b.y = Math.min(b.y, 140);
    b.rotSpin = (b.rotSpin || 0) + dt * (fuel ? (landed && up <= 0 ? 18 : 42) : 6);
    if (b.rotor) { b.rotor.rotation.y = b.rotSpin; b.rotor.userData.mat.opacity = fuel ? 0.18 : 0.9; }
    if (b.rotor2) b.rotor2.rotation.y = -b.rotSpin;
    if (b.trotor) b.trotor.rotation.x = b.rotSpin * 1.3;
    const lf = -(b.vx * -sin + b.vz * -cos) / 30, ls = (b.vx * cos - b.vz * sin) / 30;
    b.mesh.position.set(b.x, b.y, b.z); b.mesh.rotation.set(lf * 0.5, b.rot, -ls * 0.5, 'YXZ');
    const seat = b.type === 'scrap_heli' ? [-2.2, 0.9] : [0.3, 0.45];
    this.pos.set(b.x - sin * seat[0], b.y + seat[1], b.z - cos * seat[0]);
    this.vel.set(b.vx, b.vy, b.vz);
    this.onGround = landed; this.inWater = false; this.sprinting = false;
    if (fuel && !landed && Math.random() < dt * 3) sfx('swing', 0.15);
  }

  // At ve araba: arazide giden araçlar
  groundVehicle(dt, mv) {
    const b = this.boat, car = b.type === 'car', c = this.controls;
    const fuel = !car || this.creative || b.inv.count('lowgrade') > 0;
    const fwd = -mv.y, turn = mv.x;
    const max = (car ? (mv.sprint ? 26 : 15) : (mv.sprint ? 11 : 5)) * (!car && b.inv && b.inv.count('horse_shoes') > 0 ? 1.25 : 1);
    const target = fuel ? fwd * max * (fwd < 0 ? 0.35 : 1) : 0;
    b.v = b.v || 0;
    b.v += (target - b.v) * Math.min(1, dt * (car ? (fwd ? 0.7 : 1.2) : 2.5));
    if (car && fuel && !this.creative && Math.abs(fwd) > 0.1) {
      b.fuelT = (b.fuelT || 0) + dt;
      if (b.fuelT > 4) { b.fuelT = 0; b.inv.remove('lowgrade', 1); if (b.inv.count('lowgrade') === 0) this.hud.notify('⛽ Arabanın yakıtı bitti!', 'warn'); }
    }
    b.rot = (b.rot || 0) - turn * dt * (car ? Math.min(1.5, Math.abs(b.v) / 4) * (b.v < -0.1 ? -1 : 1) : 2.0);
    const hx = -Math.sin(b.rot), hz = -Math.cos(b.rot);
    const R = car ? 1.0 : 0.55, ahead = car ? 2.0 : 1.0;
    const nx = b.x + hx * b.v * dt, nz = b.z + hz * b.v * dt;
    const px = nx + hx * ahead * Math.sign(b.v || 1), pz = nz + hz * ahead * Math.sign(b.v || 1);
    let blocked = this.world.heightAt(px, pz) < (car ? -0.6 : -1.1);
    const chk = (q) => { if (!blocked && q[4] > b.y + (car ? 0.45 : 0.7) && q[1] < b.y + 1.6 && px + R > q[0] && px - R < q[3] && pz + R > q[2] && pz - R < q[5]) blocked = true; };
    this.building.boxesNear(px, pz, 3, chk); this.monuments.boxesNear(px, pz, 2, chk);
    this.ents.boxesNear(px, pz, (q) => { if (q[0] < b.x && q[3] > b.x && q[2] < b.z && q[5] > b.z) return; chk(q); });
    this.world.nearby(px, pz, 3, (r) => { if (!blocked && r.cr && Math.hypot(px - r.x, pz - r.z) < r.cr + R * 0.7 && b.y < r.y + (r.kind === 'tree' ? r.h : 1.1 * r.s)) blocked = true; });
    if (blocked && Math.abs(b.v) > 0.3) {
      if (car && Math.abs(b.v) > 9 && !this.creative) this.damage((Math.abs(b.v) - 9) * 2.5);
      b.v *= -0.25; sfx('thud', 0.5);
    } else if (!blocked) { b.x = nx; b.z = nz; }
    const lim = this.world.ext / 2 - 6;
    b.x = Math.max(-lim, Math.min(lim, b.x)); b.z = Math.max(-lim, Math.min(lim, b.z));
    let ground = Math.max(this.world.heightAt(b.x, b.z), -1.2);
    const up = (q) => { if (b.x > q[0] && b.x < q[3] && b.z > q[2] && b.z < q[5] && q[4] <= b.y + 0.6 && q[4] > ground) ground = q[4]; };
    this.building.boxesNear(b.x, b.z, 2, up); this.monuments.boxesNear(b.x, b.z, 1, up);
    b.vy = (b.vy || 0) - 18 * dt;
    const onG = b.y <= ground + 0.05;
    if (!car && onG && c.held.jump && Math.abs(b.v) > 2) { b.vy = 6.5; sfx('swing', 0.4); }
    b.y += b.vy * dt;
    if (b.y <= ground) { if (b.vy < -14 && !this.creative) this.damage((-b.vy - 14) * 5); b.y = ground; b.vy = 0; }
    // eğim
    const f1 = this.world.heightAt(b.x + hx * 1.5, b.z + hz * 1.5), f0 = this.world.heightAt(b.x - hx * 1.5, b.z - hz * 1.5);
    const pitch = onG ? Math.atan2(f1 - f0, 3) * 0.8 : 0;
    b.mesh.position.set(b.x, b.y, b.z); b.mesh.rotation.set(pitch, b.rot, 0, 'YXZ');
    if (car && b.wheels) for (const w of b.wheels) w.rotation.x -= b.v * dt * 2.6;
    if (!car && b.legs) {
      b.phase = (b.phase || 0) + Math.abs(b.v) * dt * 1.6;
      const amp = Math.min(0.8, Math.abs(b.v) * 0.12);
      b.legs.forEach((l, i) => { l.rotation.x = Math.sin(b.phase + [0, Math.PI, Math.PI, 0][i]) * amp; });
    }
    const seat = car ? 1.05 : 1.75;
    this.pos.set(b.x - hx * (car ? -0.3 : 0.35), b.y + seat - 0.2, b.z - hz * (car ? -0.3 : 0.35));
    this.vel.set(hx * b.v, b.vy, hz * b.v);
    this.onGround = onG; this.inWater = false; this.sprinting = false;
    if (car && fuel && Math.random() < dt * (2 + Math.abs(b.v) * 0.3)) sfx('swing', 0.08);
  }

  // Yolcu: aracı başkası sürer, konum araçtan gelir
  rideAlong(b) {
    const s = SEATS[b.type] || SEATS.car, q = s[Math.min(s.length - 1, this.seat - 1)];
    const sin = Math.sin(b.rot || 0), cos = Math.cos(b.rot || 0);
    this.pos.set(b.x + cos * q[0] + sin * q[2], b.y + q[1], b.z - sin * q[0] + cos * q[2]);
    this.vel.set(0, 0, 0); this.onGround = true; this.inWater = false; this.sprinting = false;
  }

  boatPhysics(dt, mv) {
    const b = this.boat;
    if (!this.ents.list.includes(b)) { this.boat = null; this.seat = 0; return; }
    if (this.seat) return this.rideAlong(b);
    if (this.net) b.drv = this.pid;
    if (HELI[b.type]) return this.heliPhysics(dt, mv);
    if (b.type === 'balloon') return this.balloonPhysics(dt, mv);
    if (b.type === 'submarine') return this.subPhysics(dt, mv);
    if (b.type === 'workcart') { this.rail.drive(dt, mv, this); this.onGround = true; this.inWater = false; this.sprinting = false; return; }
    if (b.type === 'horse' || b.type === 'car') return this.groundVehicle(dt, mv);
    const fwd = -mv.y, turn = mv.x, BP = BOATS[b.type] || BOATS.boat;
    let max = mv.sprint ? BP.maxS : BP.max;
    if (BP.fuel && !this.creative) {
      if (b.inv.count('lowgrade') <= 0) max = 2.5; // kürekle yavaş
      else if (Math.abs(fwd) > 0.1) { b.fuelT = (b.fuelT || 0) + dt; if (b.fuelT > BP.fuel) { b.fuelT = 0; b.inv.remove('lowgrade', 1); if (b.inv.count('lowgrade') === 0) this.hud.notify('⛽ Botun yakıtı bitti! (kürekle yavaş gider)', 'warn'); } }
    }
    this.boatV += (fwd * max - this.boatV) * Math.min(1, dt * (fwd ? 0.8 : 0.5));
    b.rot -= turn * dt * (0.6 + Math.min(1, Math.abs(this.boatV) / 4)) * (this.boatV < -0.1 ? -1 : 1);
    const hx = -Math.sin(b.rot), hz = -Math.cos(b.rot);
    const nx = b.x + hx * this.boatV * dt, nz = b.z + hz * this.boatV * dt;
    const BL = b.type === 'rhib' ? 2.8 : 1.8;
    const ahead = this.world.heightAt(nx + hx * BL * Math.sign(this.boatV || 1), nz + hz * BL * Math.sign(this.boatV || 1));
    if (ahead < -0.35) { b.x = nx; b.z = nz; } else { this.boatV *= -0.2; sfx('thud', 0.3); }
    const lim = this.world.ext / 2 - 6;
    b.x = Math.max(-lim, Math.min(lim, b.x)); b.z = Math.max(-lim, Math.min(lim, b.z));
    const bob = Math.sin(this.time.total * 1.4 + b.x * 0.1) * 0.06;
    b.y = bob;
    b.mesh.position.set(b.x, b.y, b.z); b.mesh.rotation.set(Math.sin(this.time.total * 1.1) * 0.03, b.rot, Math.sin(this.time.total * 0.9) * 0.04);
    const ph = this.time.total * 4 * Math.min(1, Math.abs(this.boatV) / 3);
    if (b.oars) { b.oars[0].rotation.y = Math.sin(ph) * 0.5; b.oars[1].rotation.y = -Math.sin(ph) * 0.5; }
    if (b.type === 'rhib') { b.mesh.rotation.x -= Math.min(0.12, Math.abs(this.boatV) / 150); if (Math.abs(this.boatV) > 3 && Math.random() < dt * 3) sfx('swing', 0.1); }
    this.pos.set(b.x - hx * (b.type === 'rhib' ? -0.9 : 0.1), b.y + 0.05, b.z - hz * (b.type === 'rhib' ? -0.9 : 0.1));
    this.vel.set(hx * this.boatV, 0, hz * this.boatV);
    this.onGround = true; this.inWater = false; this.sprinting = false;
    if (Math.abs(this.boatV) > 2 && Math.random() < dt * 4) this.particles.burst(new THREE.Vector3(b.x + hx * 1.8, 0.1, b.z + hz * 1.8), '#d8e8f0', 2);
  }

  physics(dt, mv) {
    if (this.boat) return this.boatPhysics(dt, mv);
    if (this.flying) return this.flyPhysics(dt, mv);
    const P = this.pos, V = this.vel;
    const H = this.crouch ? 1.15 : 1.75, R = 0.3, STEP = 0.55;
    const M = this.metro, under = this.underG;
    const wasWet = this.inWater;
    this.inWater = !under && this.world.heightAt(P.x, P.z) < SWIM_Y + 0.05 && P.y <= SWIM_Y + 0.4;
    if (this.inWater && !wasWet && this.crouch) { this.crouch = false; this.hud.setCrouch(false); }
    const A = this.inWater ? this.armor() : null;

    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const fwd = -mv.y, right = mv.x;
    let wx = -sin * fwd + cos * right, wz = -cos * fwd - sin * right;
    const sprint = mv.sprint && fwd > 0.3 && !this.crouch;
    this.sprinting = sprint && (wx || wz);
    const fins = A ? A.swim : 1;
    const speed = this.inWater ? 2.6 * fins * (P.y < SWIM_Y - 0.3 ? 1.1 : 1) : (this.crouch ? 1.9 : sprint ? 6.2 : 4.0) * (this.wear.s[3] && this.wear.s[3].id === 'diving_fins' ? 0.8 : 1);
    const acc = this.onGround || this.inWater ? 12 : 2.5;
    V.x += (wx * speed - V.x) * Math.min(1, acc * dt);
    V.z += (wz * speed - V.z) * Math.min(1, acc * dt);
    if (this.inWater) {
      // dalış: Eğil = dal, Zıpla (basılı) = yüksel, bırakınca yavaşça yüzeye çık
      const c = this.controls, dive = c.held.crouch || this.crouch;
      const tv = c.held.jump ? 2.8 : dive ? -2.4 * Math.min(1.5, fins) : 1.1;
      V.y += (tv - V.y) * Math.min(1, dt * 3);
    } else V.y -= 18 * dt;
    // merdiven
    this.onLadder = false;
    const lads = this.monuments.ladders.concat(this.sea ? this.sea.ladders() : []);
    for (const e of this.ents.list) if (e.type === 'ladder') lads.push({ x: e.x, z: e.z, y0: e.y, y1: e.y + 4.5 });
    for (const e of lads) {
      if (Math.abs(e.x - P.x) > 1.2 || Math.abs(e.z - P.z) > 1.2) continue;
      if (Math.hypot(e.x - P.x, e.z - P.z) < 0.85 && P.y > e.y0 - 0.5 && P.y < e.y1 + 0.1) {
        this.onLadder = true;
        V.y = fwd > 0.3 ? 3 : fwd < -0.3 ? -3 : 0;
        if (fwd > 0.3 && P.y < e.y1 - 0.2) { V.x = 0; V.z = 0; } // tırmanırken yerinde kal
        else if (P.y >= e.y1 - 0.2 && fwd > 0.3) { V.y = 3; V.x = wx * 3; V.z = wz * 3; }
        break;
      }
    }

    const boxes = [];
    this.building.boxesNear(P.x, P.z, 3, (b) => boxes.push(b));
    this.ents.boxesNear(P.x, P.z, (b) => boxes.push(b));
    this.monuments.boxesNear(P.x, P.z, 3, (b) => boxes.push(b));
    if (this.tank) this.tank.boxesNear(P.x, P.z, (b) => boxes.push(b));

    P.x += V.x * dt; this.resolve(boxes, 'x', R, H, STEP);
    P.z += V.z * dt; this.resolve(boxes, 'z', R, H, STEP);
    this.world.nearby(P.x, P.z, 3, (r) => {
      if (!r.cr) return;
      if (P.y > r.y + (r.kind === 'tree' ? r.h : 1.1 * r.s) || P.y + H < r.y - 0.5) return;
      const dx = P.x - r.x, dz = P.z - r.z, d = Math.hypot(dx, dz), min = r.cr + R;
      if (d < min && d > 1e-4) { P.x = r.x + (dx / d) * min; P.z = r.z + (dz / d) * min; }
    });
    const lim = this.world.ext / 2 - 4;
    P.x = Math.max(-lim, Math.min(lim, P.x)); P.z = Math.max(-lim, Math.min(lim, P.z));

    const oldY = P.y;
    P.y += V.y * dt;
    let ground = under || M.hole(P.x, P.z) ? (M.inside(P.x, oldY + 0.5, P.z) ? M.floorAt(P.x, P.z) : under ? oldY : this.world.heightAt(P.x, P.z)) : this.world.heightAt(P.x, P.z);
    let hard = under;
    const deep = !under && ground < SWIM_Y;
    // derin suda zemin deniz dibidir; yüzeyden yukarı çıkılmaz (merdiven hariç)
    if (deep && !this.onLadder && P.y > SWIM_Y && oldY <= SWIM_Y + 0.05) { P.y = SWIM_Y; if (V.y > 0) V.y = 0; }
    for (const b of boxes) {
      if (!(P.x + R - 0.02 > b[0] && P.x - R + 0.02 < b[3] && P.z + R - 0.02 > b[2] && P.z - R + 0.02 < b[5])) continue;
      if (b[4] <= oldY + STEP + 0.001) { if (b[4] > ground) { ground = b[4]; hard = true; } }
      else if (V.y > 0 && P.y + H > b[1] && oldY + H <= b[1] + 0.05) { P.y = b[1] - H; V.y = 0; }
    }
    if (P.y <= ground) {
      if (!this.onGround && V.y < -12 && !this.inWater) this.damage((-V.y - 12) * 7);
      // Basamak çıkarken yumuşak yükselme
      P.y = ground - P.y > 0.05 && ground - oldY < STEP + 0.01 ? Math.min(ground, oldY + Math.max(0.12, dt * 6)) : ground;
      if (P.y < ground - 0.3) P.y = ground;
      V.y = 0;
      this.onGround = true;
    } else this.onGround = P.y - ground < 0.06;
    this.hardG = hard;
  }

  setFlying(v) {
    this.flying = v;
    this.vel.y = 0;
    if (v) { this.crouch = false; this.hud.setCrouch(false); }
    this.hud.notify(v ? '🕊️ Uçuş açık — Zıpla: yüksel, Eğil: alçal. Kapatmak için Zıpla\'ya iki kez bas.' : '🕊️ Uçuş kapalı');
    sfx('ui');
  }

  flyPhysics(dt, mv) {
    const P = this.pos, V = this.vel, c = this.controls;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const fwd = -mv.y, right = mv.x;
    const wx = -sin * fwd + cos * right, wz = -cos * fwd - sin * right;
    const sp = mv.sprint ? 22 : 11;
    const up = (c.held.jump ? 1 : 0) - (c.held.crouch ? 1 : 0);
    const k = Math.min(1, dt * 8);
    V.x += (wx * sp - V.x) * k; V.z += (wz * sp - V.z) * k; V.y += (up * 9 - V.y) * k;
    P.x += V.x * dt; P.z += V.z * dt; P.y += V.y * dt;
    const lim = this.world.ext / 2 - 4;
    P.x = Math.max(-lim, Math.min(lim, P.x)); P.z = Math.max(-lim, Math.min(lim, P.z));
    let g = this.groundY(P.x, P.y, P.z); if (g < SWIM_Y && !this.underG) g = SWIM_Y;
    P.y = Math.min(160, Math.max(g, P.y));
    if (this.underG) { const bx = []; this.monuments.boxesNear(P.x, P.z, 3, (b) => bx.push(b)); this.resolve(bx, 'x', 0.3, 1.75, 0.1); this.resolve(bx, 'z', 0.3, 1.75, 0.1); }
    this.onGround = false; this.inWater = false; this.sprinting = false;
  }

  // ---------- Girdi ----------
  handleTap(t) {
    const hud = this.hud;
    if (hud.chatOn) return;
    if (hud.isOpen()) { if (t === 'inv' || t === 'pause' || t === 'craft') hud.close(); return; }
    if (hud.popupOpen()) { if (t === 'pause') hud.hidePopup(); return; }
    const it = this.held();
    const d = it ? ITEMS[it.id] : null;
    switch (t) {
      case 'jump':
        if (this.creative && !this.boat) {
          const now = this.time.total;
          if (now - (this._jumpT || -9) < 0.35) { this._jumpT = -9; this.setFlying(!this.flying); break; }
          this._jumpT = now;
          if (this.flying) break;
        }
        if (this.crouch) { this.crouch = false; this.hud.setCrouch(false); }
        else if (this.onGround || this.inWater) { this.vel.y = this.inWater ? 3.5 : 5.4; this.onGround = false; }
        break;
      case 'use': this.doUse(); break;
      case 'crouch': if (this.flying || this.boat) break; this.crouch = !this.crouch; this.hud.setCrouch(this.crouch); break;
      case 'inv': this.controls.exitLock(); hud.open('craft'); sfx('ui'); break;
      case 'craft': this.controls.exitLock(); hud.open('craft'); sfx('ui'); break;
      case 'piece': if (d && d.plan) { this.controls.exitLock(); hud.pieceMenu(); } else if (d && d.gun && (d.gun.scope || (it.att && it.att.includes('scope')))) {
        // dürbünlü silah: tek dokunuş dürbün, boş şarjör ya da çift dokunuş şarjör değiştir
        const now = this.time.total, dbl = now - (this._pieceT || -9) < 0.4;
        this._pieceT = now;
        if (!(it.ammo > 0) || dbl) { this.scoped = false; this.startReload(it, d.gun); } else { this.scoped = !this.scoped; sfx('ui'); }
      } else if (d && d.gun) this.startReload(it, d.gun);
        else if (d && d.bino) this.binoMark();
        else if (d && d.hammer) this.fixAround();
        break;
      case 'nv': this.toggleNv(); break;
      case 'ammo': this.cycleAmmo(); break;
      case 'chat': if (this.net) { this.controls.exitLock(); hud.chatOpen(); } break;
      case 'players': if (this.net) { this.controls.exitLock(); this.net.playersMenu(); } break;
      case 'pause': this.app.pause(); break;
      case 'map': hud.toggleMap(); sfx('ui'); break;
      case 'full': toggleFullscreen(); sfx('ui'); break;
      case 'next': this.selectSlot((this.active + 1) % 6); break;
      case 'prev': this.selectSlot((this.active + 5) % 6); break;
      case 'attack':
        if (d && (d.plan || d.deploy)) this.placeAction();
        else if (d && d.hammer) this.hammerAction();
        else if (d && d.rod) this.fishing.action();
        else if (d && d.food) this.consume(this.inv, this.active);
        else if (d && d.bow && !this.creative && this.inv.count(this.ammoSel(it)) <= 0) this.hud.notify(`${ITEMS[this.ammoSel(it)].n} yok! Üretim → Silahlar${this.ammoChoices(it).some((k) => this.inv.count(k) > 0) ? ' · ya da ok türünü değiştir' : ''}`, 'warn');
        else if (d && d.bino) { this.bino = !this.bino; sfx('ui'); }
        break;
      default:
        if (t.startsWith('slot')) this.selectSlot(Number(t.slice(4)));
    }
  }

  // ---------- Ana döngü ----------
  update(dt) {
    const c = this.controls;
    const block = this.dead || this.paused || this.hud.isOpen() || this.hud.popupOpen() || this.hud.chatOn;
    c.enabled = !this.paused && !this.dead;
    for (const t of c.consumeTaps()) if (!this.dead && !this.paused) this.handleTap(t);
    if (this.paused && !this.net) { tickAudio(this, dt); return; }
    this.inSafe = this.safeAt(this.pos.x, this.pos.z);
    this.underG = this.metro.ok && this.metro.inside(this.pos.x, this.pos.y + 0.5, this.pos.z);
    if (this.spawnT > 0) this.spawnT -= dt;

    const l = c.consumeLook();
    if (!block) {
      const k = (c.locked ? 0.0024 : 0.0048) * this.s.sens * (this.bino ? 0.16 : this.scoped ? 0.3 : 1);
      this.yaw -= l.x * k;
      this.pitch -= l.y * k * (this.s.invertY ? -1 : 1);
      this.pitch = Math.max(-1.55, Math.min(1.55, this.pitch));
    }
    const mv = this.dead || block || this.wounded ? { x: 0, y: 0, sprint: false } : c.moveVector();
    if (!this.dead) this.physics(dt, mv);

    const vEye = this.boat ? ({ minicopter: 0.9, scrap_heli: 0.9, submarine: 0.55, balloon: 1.62 }[this.boat.type] ?? 1.05) : this.wounded ? 0.45 : this.crouch ? 1.05 : 1.62;
    this.eyeH += (vEye - this.eyeH) * Math.min(1, dt * 10);
    this.camera.position.set(this.pos.x, this.pos.y + this.eyeH, this.pos.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0);
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 0.9); const s = this.shake * 0.09; this.camera.rotation.x += (Math.random() - 0.5) * s; this.camera.rotation.z = (Math.random() - 0.5) * s; }
    this.camera.updateMatrixWorld();
    this.lookDir.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
    this.underwater = this.camera.position.y < -0.08 && !this.underG && this.world.heightAt(this.pos.x, this.pos.z) < -0.1 && !(this.boat && this.boat.type !== 'submarine');

    // Vuruş
    const it = this.held();
    const d = it ? ITEMS[it.id] : null;
    this.cool -= dt;
    const noFight = (this.inSafe || this.wounded) && !this.creative;
    if (noFight && c.held.attack && !block && this.inSafe && (!this._safeNote || this.time.total - this._safeNote > 4)) { this._safeNote = this.time.total; this.hud.notify('🛡️ Güvenli Kasabada silah ve alet kullanamazsın', 'warn'); }
    const atk = c.held.attack && !noFight;
    if (!block && atk && this.cool <= 0 && (!d || d.tool)) {
      const cd = d ? d.tool.cd : 0.7;
      this.cool = cd;
      this.vm.swing(cd);
      this.hitT = cd * 0.4;
      sfx('swing');
    }
    if (this.hitT > 0) { this.hitT -= dt; if (this.hitT <= 0) this.doHit(); }

    // Yay: basılı tut = ger, bırak = at
    const isBow = d && d.bow;
    if (isBow && !block) {
      if (atk) {
        if (!this.drawing && (this.creative || this.inv.count(this.ammoSel(it)) > 0) && this.cool <= 0) { this.drawing = true; this.drawT = 0; sfx('draw'); }
        else if (this.drawing) this.drawT += dt;
      } else if (this.drawing) {
        this.drawing = false;
        if (this.drawT > 0.12) { this.fireArrow(Math.min(1, this.drawT / 0.8)); this.cool = 0.35; }
      }
    } else this.drawing = false;
    if (d && d.throw && !block && atk && this.cool <= 0) {
      this.cool = 1.0;
      const v = this.lookDir.clone().multiplyScalar(13).add(new THREE.Vector3(0, 3, 0));
      this.explosives.throw(this.camera.position.clone().addScaledVector(this.lookDir, 0.6), v, it.id);
      if (!this.creative) { it.n -= 1; if (it.n <= 0) this.inv.s[this.active] = null; }
      this.vm.swing(0.5);
      this.onInvChanged();
    }
    const isGun = d && d.gun;
    if (isGun) {
      if (it.ammo == null) it.ammo = 0;
      if (this.reloading) {
        this.reloadT -= dt;
        if (this.reloadT <= 0) {
          this.reloading = false;
          const n = this.creative ? d.gun.mag - it.ammo : Math.min(d.gun.mag - it.ammo, this.inv.count(this.ammoSel(it)));
          if (!this.creative) this.inv.remove(this.ammoSel(it), n);
          it.ammo += n;
          this.onInvChanged();
        }
      } else if (!block && atk && this.cool <= 0) {
        if (it.ammo > 0) this.fireGun(it, d.gun); else this.startReload(it, d.gun);
      }
    } else this.reloading = false;
    this.noise = Math.max(0, (this.noise || 0) - dt * 20);
    const drawK = this.drawing ? Math.min(1, this.drawT / 0.8) : 0;
    this.vm.drawK = drawK;
    const bb = this.hud.$('#bowbar');
    bb.style.display = this.drawing ? 'block' : 'none';
    if (this.drawing) bb.firstChild.style.width = drawK * 100 + '%';
    const scopeK = isGun ? (d.gun.scope ? 18 : it.att && it.att.includes('scope') ? 28 : 0) : 0;
    if (this.scoped && !scopeK) this.scoped = false;
    if (this._scopeShown !== !!this.scoped) { this._scopeShown = !!this.scoped; this.hud.$('#scopeov').style.display = this.scoped ? 'block' : 'none'; }
    if (this.vm.root) this.vm.root.visible = !this.scoped && !this.bino;
    const fov = this.bino ? 9 : this.scoped ? scopeK : this.s.fov - drawK * 14;
    if (Math.abs(this.camera.fov - fov) > 0.05) { this.camera.fov += (fov - this.camera.fov) * Math.min(1, dt * 10); this.camera.updateProjectionMatrix(); }

    this.ctxT -= dt;
    if (this.ctxT <= 0 && !this.dead) {
      this.ctxT = 0.12;
      const placing = d && (d.plan || d.deploy);
      if (placing) { this.computeCtx(); this.updatePlacement(); } else this.computeCtx();
    }

    // Hayatta kalma
    if (this.creative) { this.hp = 100; this.food = 100; this.water = 100; this.updateTemp(dt); }
    else if (!this.dead) {
      const k = this.diff * (this.sprinting ? 1.5 : 1);
      this.food = Math.max(0, this.food - (dt / 28) * k);
      this.water = Math.max(0, this.water - (dt / 17) * k);
      this.updateTemp(dt);
      if (this.food <= 0 || this.water <= 0) this.damage(dt * 0.6, false);
      else if (this.temp < 5) { this.damage(dt * (5 - this.temp) * 0.06, false); this.food = Math.max(0, this.food - dt / 40); }
      else if (this.food > 35 && this.water > 35 && this.hp < 100 && (this.rads || 0) < 10) this.hp = Math.min(100, this.hp + dt * 0.15);
      // radyasyon
      const rl = this.underG ? 0 : this.radAt(this.pos.x, this.pos.z);
      if (rl > 0 && !this.wounded) {
        this.rads = Math.min(100, (this.rads || 0) + rl * dt * (1 - this.armor().rad));
        if (!this._radNote || this.time.total - this._radNote > 25) { this._radNote = this.time.total; this.hud.notify(this.armor().rad > 0.5 ? '☢️ Radyasyon bölgesi · giysin seni koruyor' : '☢️ Radyasyon bölgesi! Radyasyon giysisi olmadan uzun kalma.', 'warn'); }
      } else this.rads = Math.max(0, (this.rads || 0) - dt * 0.35);
      if (this.rads > 25) this.damage(dt * (this.rads - 25) * 0.03, false);
      if (!this.dead) this.updateStatus(dt);
      // yakındaki yanan ateş hafifçe iyileştirir
    }

    // Zaman
    this.time.total += dt;
    this.time.day = (this.time.day + dt / DAY_LEN) % 1;
    this.updateSky();

    this.world.update(dt, this.time.total, this.isClient ? null : (x, z) => this.minPD(x, z));
    this.metro.update(dt);
    this.ents.update(dt, this.time.total, this);
    if (!this.isClient) { this.decayT = (this.decayT || 0) + dt; if (this.decayT >= 30) { this.decayT = 0; this.updateDecay(); } }
    if (this.isClient) this.net.animate(dt); else this.animals.update(dt, this);
    this.monuments.update(dt);
    this.weather.update(dt, this);
    this.airdrops.update(dt);
    this.explosives.update(dt);
    if (this.isClient) this.viewDefense(dt); else this.updateDefense(dt);
    this.power.update(dt);
    this.sea.update(dt);
    this.attackHeli.update(dt);
    this.hack.update(dt);
    this.tank.update(dt);
    if (!this.creative && !this.isClient) this.raids.update(dt);
    this.updateNv(dt); this.updateBino(dt); this.prog.update(dt);
    if (this.net) this.net.update(dt);
    tickAudio(this, dt);
    if (this.grass) this.grass.update(dt, this.pos.x, this.pos.z);
    this.fishing.update(dt);
    for (const tr of this.tracers.slice()) { tr.t -= dt; if (tr.t <= 0) { this.scene.remove(tr.l); tr.l.geometry.dispose(); this.tracers.splice(this.tracers.indexOf(tr), 1); } }
    if (!this._monNote) { const m = this.monuments.list.find((mm) => Math.hypot(mm.x - this.pos.x, mm.z - this.pos.z) < mm.R + 25); if (m) { this._monNote = 30; this.hud.notify(m.safe ? `🛡️ ${m.n} — burada silahlar çalışmaz. Tüccarlarla takas yap.` : `⚠️ ${m.n} — ${m.type === 'cave' ? 'karanlıkta haydutlar olabilir' : 'haydutlara dikkat'}!`, m.safe ? '' : 'warn'); } } else this._monNote = Math.max(0, this._monNote - dt) || 0;
    this.arrows.update(dt, this);
    this.particles.update(dt);
    this.updateCraft(dt);

    // Işıklar
    const torch = it && it.id === 'torch';
    const flashl = !torch && it && it.att && it.att.includes('flash');
    this.flashT = (this.flashT || 0) - dt;
    this.torchLight.intensity = this.flashT > 0 ? 9 : torch ? 4.5 + Math.sin(this.time.total * 21) * 0.35 : flashl ? 8 : 0;
    this.torchLight.color.set(flashl && this.flashT <= 0 ? '#eef2ff' : '#ffae5a');
    if (torch || flashl || this.flashT > 0) this.torchLight.position.copy(this.camera.position).addScaledVector(this.lookDir, flashl && this.flashT <= 0 ? 3.5 : 0.6).add(new THREE.Vector3(0, 0.2, 0));
    let bestF = null, bd = 45;
    for (const e of this.ents.list) if ((((e.type === 'campfire' || e.type === 'furnace' || e.type === 'large_furnace' || e.type === 'bbq' || e.type === 'lantern' || e.type === 'refinery' || e.type === 'torch_holder') && e.on) || ((e.type === 'elamp' || e.type === 'searchlight') && e.powered))) { const dd = Math.hypot(e.x - this.pos.x, e.z - this.pos.z); if (dd < bd) { bd = dd; bestF = e; } }
    if (bestF) {
      const el = bestF.type === 'elamp' || bestF.type === 'searchlight';
      this.fireLight.position.set(bestF.x, bestF.y + (el ? 1.6 : 0.8), bestF.z);
      this.fireLight.color.set(el ? '#fff2d0' : '#ff9a40');
      this.fireLight.intensity = el ? (bestF.type === 'searchlight' ? 12 : 7) : 5 + Math.sin(this.time.total * 17) * 0.5;
    } else this.fireLight.intensity = 0;

    // Açık konteynerden uzaklaşınca kapat
    if (this.hud.isOpen() && this.hud.container) {
      const e = this.hud.container;
      if ((!e.ephemeral && !this.ents.list.includes(e)) || Math.hypot(e.x - this.pos.x, e.z - this.pos.z) > 4.5) this.hud.close();
    }

    this.visT -= dt;
    if (this.visT <= 0) { this.visT = 0.5; this.world.updateVisibility(this.pos.x, this.pos.z, this.s.viewDist); }
    this.hudT -= dt;
    if (this.hudT <= 0) {
      this.hudT = 0.25;
      this.hud.update();
      const hh = Math.floor(this.time.day * 24), mm = Math.floor((this.time.day * 24 - hh) * 60);
      const dirs = ['K', 'KB', 'B', 'GB', 'G', 'GD', 'D', 'KD'];
      const di = dirs[((Math.round(this.yaw / (Math.PI / 4)) % 8) + 8) % 8];
      const tc = this.temp < 5 ? '🥶' : this.temp > 30 ? '🥵' : '🌡';
      this.hud.setClock(`${hh < 6 || hh >= 20 ? '🌙' : '☀️'} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} · 🧭 ${di} · ${tc} ${Math.round(this.temp)}°C · ${this.weather.label()}${this.rads >= 1 ? ` · <b style="color:${this.rads > 25 ? '#ff6a4a' : '#e8d84a'}">☢️ ${Math.round(this.rads)}</b>` : ''}${this.bleed > 0 ? ' · <b style="color:#ff6a4a">🩸</b>' : ''}${this.o2 < 99.5 ? ` · 🫧 ${Math.round(this.o2)}%` : ''}${this.comfort > 0.05 ? ` · 🪑 %${Math.round(this.comfort * 100)}` : ''}${Object.keys(this.buffs).length ? ' · ' + Object.keys(this.buffs).map(() => '🍵').join('') : ''}${this.inSafe ? ' · 🛡️' : ''}${this.markers.length ? ` · 📍 ${Math.round(Math.min(...this.markers.map((m) => Math.hypot(m.x - this.pos.x, m.z - this.pos.z))))} m` : ''}`);
    }
    this.fpsF++; this.fpsT += dt;
    if (this.fpsT >= 1) { this.hud.setFps(this.s.showFps ? `${this.fpsF} FPS` : ''); this.fpsF = 0; this.fpsT = 0; }

    this.saveT -= dt;
    if (this.saveT <= 0) { this.saveT = 45; if (!this.save() && !this._saveWarn) { this._saveWarn = true; this.hud.notify('⚠️ Otomatik kayıt başarısız — cihaz depolaması dolu olabilir', 'warn'); } }

    const moving = Math.hypot(this.vel.x, this.vel.z) > 0.5 && this.onGround;
    this.vm.update(dt, moving, this.sprinting, this.dayLight, this.time.total);
    this.footsteps(dt, moving);
  }

  // Ayak sesi: zemine göre
  footsteps(dt, moving) {
    if (!moving || this.boat || this.flying || this.dead) { this.stepD = 0.9; return; }
    this.stepD = (this.stepD || 0) + Math.hypot(this.vel.x, this.vel.z) * dt;
    if (this.stepD < (this.sprinting ? 2.3 : this.crouch ? 1.5 : 1.8)) return;
    this.stepD = 0;
    sfx('step_' + this.surface(this.pos.x, this.pos.y, this.pos.z, this.hardG), this.crouch ? 0.18 : this.sprinting ? 0.75 : 0.45);
  }
  surface(x, y, z, hard) {
    if (hard) {
      if (this.underG) return 'stone';
      let b = null, bd = 3;
      for (const p of this.building.pieces) { if (Math.abs(p.x - x) > 3 || Math.abs(p.z - z) > 3 || Math.abs(p.y - y) > 1.2) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; b = p; } }
      return b ? { twig: 'wood', wood: 'wood', metal: 'metal', armored: 'metal' }[b.g] || 'stone' : 'stone';
    }
    if (this.world.heightAt(x, z) < 0.05) return 'water';
    const bm = this.world.biome(x, z);
    return bm.snow > 0.5 ? 'snow' : y < 1.8 || bm.desert > 0.5 ? 'sand' : 'grass';
  }

  updateTemp(dt) {
    const hh = this.time.day * 24;
    let t = 6 + 16 * Math.max(0, Math.sin(((hh - 5) / 16) * Math.PI));
    t -= Math.max(0, this.pos.y - 20) * 0.3;
    const bm = this.world.biome(this.pos.x, this.pos.z);
    t -= bm.snow * 15;
    t += bm.desert * (hh > 7 && hh < 19 ? 12 : -4);
    if (this.inWater || this.pos.y < -0.3) t -= 8;
    for (const e of this.ents.list) if ((((e.type === 'campfire' || e.type === 'furnace' || e.type === 'large_furnace' || e.type === 'bbq' || e.type === 'lantern') && e.on) || ((e.type === 'heater' || e.type === 'electric_furnace') && e.powered)) && Math.hypot(e.x - this.pos.x, e.z - this.pos.z) < 5) { t += 15; break; }
    t -= this.weather.k * (6 + this.weather.snowK * 6) * (1 - this.weather.sandK) + this.weather.fogK * 2;
    if (this.underG) t = 13;
    t += this.armor().warm;
    if (this.buffs.warm) t += 12;
    this.temp += (t - this.temp) * Math.min(1, dt * 0.5);
  }

  updateSky() {
    const a = (this.time.day - 0.25) * Math.PI * 2;
    const el = Math.sin(a);
    const dayK = smooth(-0.1, 0.3, el);
    const duskK = Math.max(0, 1 - Math.abs(el - 0.02) * 5);
    this.skyCol.copy(this.skyNight).lerp(this.skyDay, dayK).lerp(this.skyDusk, duskK * 0.55);
    this.scene.fog.color.copy(this.skyCol);
    const vd = this.s.viewDist;
    const fk = this.weather.fogK;
    this.skyCol.lerp(new THREE.Color('#7d848a').multiplyScalar(0.35 + dayK * 0.65), Math.min(0.8, fk + this.weather.k * 0.4));
    // kum fırtınası: turuncu yoğun toz; tipi: beyaz
    const dust = this.weather.dust(), bliz = this.weather.k * this.weather.snowK * (this.weather.state === 'storm' ? 1 : 0.4);
    if (dust > 0.01) this.skyCol.lerp(new THREE.Color('#c08a50').multiplyScalar(0.4 + dayK * 0.6), Math.min(0.9, dust));
    if (bliz > 0.01) this.skyCol.lerp(new THREE.Color('#d8dee6').multiplyScalar(0.3 + dayK * 0.7), Math.min(0.7, bliz));
    this.scene.fog.color.copy(this.skyCol);
    const fz = Math.min(0.92, Math.max(fk, dust * (this.weather.state === 'storm' ? 1 : 0.85), bliz * 0.8));
    this.scene.fog.near = vd * 0.3 * (1 - fz * 0.85);
    this.scene.fog.far = vd * (1 - fz * 0.7);
    // yağmurdan ıslanmış zemin daha koyu
    if (this.world.terrain) this.world.terrain.material.color.setScalar(1 - this.weather.wet * 0.26);
    this.lightning = Math.max(0, (this.lightning || 0) - 1 / 60);
    if (this.lightning > 0) this.skyCol.lerp(new THREE.Color('#e8eef8'), this.lightning * 2);
    const sunDir = new THREE.Vector3(Math.cos(a), Math.max(el, -1), 0.35).normalize();
    const lightDir = el > -0.05 ? sunDir : sunDir.clone().negate();
    if (lightDir.y < 0.15) lightDir.y = 0.15;
    lightDir.normalize();
    this.sun.position.copy(this.pos).addScaledVector(lightDir, 80);
    this.sun.target.position.copy(this.pos);
    this.sun.target.updateMatrixWorld();
    if (el > -0.05) {
      this.sun.intensity = (0.15 + dayK * 1.55) * (1 - (this.weather ? this.weather.k * 0.5 + this.weather.fogK * 0.3 : 0));
      this.sun.color.setRGB(1, 0.75 + dayK * 0.22, 0.55 + dayK * 0.38);
    } else {
      this.sun.intensity = 0.4;
      this.sun.color.set('#8aa2e0');
    }
    this.hemi.intensity = 0.45 + dayK * 0.5;
    this.hemi.color.setRGB(0.55 + dayK * 0.25, 0.62 + dayK * 0.25, 0.85 + dayK * 0.12);
    this.dayLight = Math.max(0.25, dayK);
    const wd = this.world.waterMat.color;
    wd.setRGB(0.1 + dayK * 0.08, 0.2 + dayK * 0.24, 0.26 + dayK * 0.24);
    // su altı: mavi, kısa görüş (maske ile uzak)
    if (this.underwater) {
      this.skyCol.setRGB(0.05 + dayK * 0.08, 0.2 + dayK * 0.18, 0.3 + dayK * 0.2);
      this.scene.fog.color.copy(this.skyCol);
      this.scene.fog.near = 0.5; this.scene.fog.far = this.armor().mask ? 45 : 16;
    }
    // yer altı: karanlık, kısa görüş; ışık lambalardan gelir
    const u = this.ugK = (this.ugK || 0) + ((this.underG ? this.metro.depth(this.pos.x, this.pos.y, this.pos.z) : 0) - (this.ugK || 0)) * 0.12;
    if (u > 0.005) {
      this.skyCol.lerp(new THREE.Color('#0a0b0d'), u); this.scene.fog.color.copy(this.skyCol);
      this.scene.fog.near += (4 - this.scene.fog.near) * u; this.scene.fog.far += (58 - this.scene.fog.far) * u;
      this.sun.intensity *= 1 - u; this.hemi.intensity += (0.34 - this.hemi.intensity) * u;
      this.dayLight = Math.max(0.25, this.dayLight * (1 - u));
    }
    // gece görüşü: her yer yeşilimsi ve aydınlık
    if (this.nvActive()) {
      this.hemi.intensity = Math.max(2.1, this.hemi.intensity); this.hemi.color.setRGB(0.6, 1, 0.65); this.dayLight = 1;
      this.skyCol.lerp(new THREE.Color('#2f5a3a'), 0.6 * (1 - dayK)); this.scene.fog.color.copy(this.skyCol);
      if (this.underG) this.scene.fog.far = 80;
    }
  }

  render() {
    const r = this.renderer;
    r.setClearColor(this.skyCol);
    r.clear();
    r.render(this.scene, this.camera);
    r.clearDepth();
    this.vm.cam.aspect = this.camera.aspect;
    this.vm.cam.updateProjectionMatrix();
    if (!this.dead) r.render(this.vm.scene, this.vm.cam);
  }
}

Object.assign(Game.prototype, GearMixin, DefenseMixin);
