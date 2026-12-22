// Diğer oyuncuların görünen karakteri: giysi renkleri, elindeki eşya, hareket ve ad etiketi.
import * as THREE from 'three';
import { ITEMS } from './items.js';
import { SKINS, skinMaterial } from './skins.js';

const geo = new THREE.BoxGeometry(1, 1, 1);
const mats = {};
const mat = (c) => mats[c] || (mats[c] = new THREE.MeshLambertMaterial({ color: c, flatShading: true }));
const SKIN = '#c79a78', HAIR = '#3a2a1c';
const WEAR_COL = {
  burlap_shirt: '#9a8560', burlap_pants: '#8a7650', burlap_shoes: '#7a6644', hide_hood: '#7a5230', hide_vest: '#7a5230', hide_pants: '#6a4628', hide_boots: '#5a3a20',
  metal_mask: '#8a9098', metal_plate: '#8a9098', hazmat: '#d8c02a', bucket_helmet: '#7a7e84', kevlar_vest: '#30353c', bomb_suit: '#5a6a3a', diving_fins: '#1e2a34', diving_mask: '#2a6a8a',
  hqm_mask: '#4a525a', hqm_plate: '#4a525a', nvg: '#2a2e26',
};
const gunish = (id) => id === 'crossbow' || !!(ITEMS[id] && (ITEMS[id].gun || ITEMS[id].proj));

function box(p, w, h, d, m, x, y, z) {
  const o = new THREE.Mesh(geo, m); o.scale.set(w, h, d); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o;
}
// userData içinde nesne tutan modeli güvenle kopyala
function cloneModel(src) {
  const ud = []; src.traverse((o) => { ud.push([o, o.userData]); o.userData = {}; });
  try { return src.clone(true); } finally { for (const [o, u] of ud) o.userData = u; }
}
function tagTexture(name, col) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 56;
  const x = c.getContext('2d');
  x.font = '700 30px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.lineWidth = 7; x.strokeStyle = 'rgba(0,0,0,.85)'; x.lineJoin = 'round'; x.strokeText(name, 128, 29);
  x.fillStyle = col; x.fillText(name, 128, 29);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Avatar {
  constructor(scene, vm, name, col) {
    this.scene = scene; this.vm = vm;
    const g = this.g = new THREE.Group(); g.rotation.order = 'YXZ';
    const b = this.body = new THREE.Group(); g.add(b); // ayak hizasında döner
    this.up = new THREE.Group(); this.up.position.y = 0.94; b.add(this.up); // bel üstü
    this.torso = box(this.up, 0.48, 0.62, 0.27, mat(SKIN), 0, 0.33, 0);
    this.belt = box(this.up, 0.5, 0.1, 0.29, mat('#4a3a28'), 0, 0.02, 0);
    this.pack = box(this.up, 0.32, 0.36, 0.14, mat('#5a4a34'), 0, 0.36, -0.2);
    const head = this.head = new THREE.Group(); head.position.y = 0.72; this.up.add(head);
    this.face = box(head, 0.25, 0.28, 0.25, mat(SKIN), 0, 0.13, 0);
    this.hair = box(head, 0.27, 0.1, 0.27, mat(HAIR), 0, 0.27, -0.01);
    for (const s of [-1, 1]) box(head, 0.035, 0.035, 0.02, mat('#1a1410'), s * 0.06, 0.15, 0.127);
    this.hat = new THREE.Group(); head.add(this.hat);
    const limb = (x, y, w, len, parent) => { const p = new THREE.Group(); p.position.set(x, y, 0); const u = box(p, w, len / 2, w, mat(SKIN), 0, -len / 4, 0); const k = new THREE.Group(); k.position.y = -len / 2; p.add(k); const l = box(k, w * 0.92, len / 2, w * 0.92, mat(SKIN), 0, -len / 4, 0); parent.add(p); return { p, k, u, l }; };
    this.aR = limb(-0.31, 0.6, 0.14, 0.62, this.up); this.aL = limb(0.31, 0.6, 0.14, 0.62, this.up);
    this.lR = limb(-0.13, 0.94, 0.18, 0.94, b); this.lL = limb(0.13, 0.94, 0.18, 0.94, b);
    this.fR = box(this.lR.k, 0.18, 0.1, 0.28, mat(SKIN), 0, -0.43, 0.05); this.fL = box(this.lL.k, 0.18, 0.1, 0.28, mat(SKIN), 0, -0.43, 0.05);
    // eldeki eşya: birinci şahıs modeli öne (-z) bakar, karakter +z'ye
    this.hold = new THREE.Group(); this.hold.position.y = -0.3; this.aR.k.add(this.hold);
    this.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tagTexture(name, col), transparent: true, depthWrite: false, fog: false }));
    this.tag.scale.set(1.5, 0.33, 1); g.add(this.tag);
    this.phase = 0; this.sw = 1; this.k = { crouch: 0, dead: 0, sit: 0, down: 0, swim: 0, aim: 0 };
    this.item = undefined; this.gearKey = '';
    scene.add(g);
  }

  // w: [[id, kaplama] | 0, …] — baş, gövde, bacak, ayak
  setGear(w) {
    const key = JSON.stringify(w); if (key === this.gearKey) return; this.gearKey = key;
    const M = (i, def) => { const q = w[i]; return q && ITEMS[q[0]] ? (q[1] && SKINS[q[1]] ? skinMaterial(q[1]) : mat(WEAR_COL[q[0]] || '#6a5a44')) : mat(def); };
    const body = M(1, SKIN), legs = M(2, SKIN), feet = M(3, SKIN), id0 = w[0] && w[0][0], id1 = w[1] && w[1][0];
    this.torso.material = body; this.belt.material = w[2] ? mat('#3a2e20') : mat('#6a5030');
    const haz = id1 === 'hazmat';
    for (const a of [this.aR, this.aL]) { a.u.material = body; a.l.material = haz || id1 === 'burlap_shirt' ? body : mat(SKIN); }
    for (const l of [this.lR, this.lL]) { l.u.material = haz ? body : legs; l.l.material = haz ? body : legs; }
    this.fR.material = this.fL.material = haz ? body : feet;
    const fin = w[3] && w[3][0] === 'diving_fins'; this.fR.scale.z = this.fL.scale.z = fin ? 0.55 : 0.28;
    while (this.hat.children.length) this.hat.remove(this.hat.children[0]);
    this.hair.visible = !id0 && !haz;
    const hm = haz ? body : M(0, HAIR);
    if (haz) { box(this.hat, 0.33, 0.36, 0.33, hm, 0, 0.14, 0); box(this.hat, 0.22, 0.14, 0.02, mat('#1a2a34'), 0, 0.16, 0.17); }
    else if (id0 === 'metal_mask' || id0 === 'hqm_mask') { box(this.hat, 0.29, 0.31, 0.04, hm, 0, 0.12, 0.14); box(this.hat, 0.29, 0.08, 0.29, hm, 0, 0.29, 0); box(this.hat, 0.18, 0.03, 0.01, mat('#101010'), 0, 0.15, 0.163); }
    else if (id0 === 'bucket_helmet') box(this.hat, 0.31, 0.22, 0.31, hm, 0, 0.25, 0);
    else if (id0 === 'diving_mask') { box(this.hat, 0.24, 0.12, 0.05, hm, 0, 0.16, 0.14); this.hair.visible = true; }
    else if (id0 === 'nvg') { box(this.hat, 0.28, 0.09, 0.28, hm, 0, 0.28, 0); for (const s of [-1, 1]) box(this.hat, 0.07, 0.07, 0.1, mat('#2f6a3a'), s * 0.06, 0.19, 0.17); }
    else if (id0) { box(this.hat, 0.3, 0.14, 0.3, hm, 0, 0.26, 0); box(this.hat, 0.3, 0.26, 0.08, hm, 0, 0.12, -0.13); }
  }

  setItem(id, sk) {
    const key = id ? `${id}|${sk || ''}` : null; if (this.item === key) return; this.item = key; this.itemId = id;
    while (this.hold.children.length) this.hold.remove(this.hold.children[0]);
    if (!id || !ITEMS[id]) return;
    let m = null; try { m = this.vm.skinned(id, sk); } catch (e) { m = null; }
    if (!m) return;
    const c = cloneModel(m), w = new THREE.Group();
    c.position.set(0, 0, 0); w.add(c); w.rotation.set(Math.PI / 2, 0, 0); // kol aşağı iken eşya öne baksın
    const f = new THREE.Group(); f.rotation.y = Math.PI; f.add(w); this.hold.add(f);
    const gun = gunish(id); if (!gun) w.rotation.x = 0.4;
    c.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  }

  swing() { this.sw = 0; }

  // p: { pos, yaw, pitch, vel, crouch, dead, wounded, seat (oturuyor), inWater, sprinting }
  update(dt, p, cam, tagFar, through) {
    const K = this.k, ease = (n, v, s = 9) => { K[n] += (v - K[n]) * Math.min(1, dt * s); return K[n]; };
    const cr = ease('crouch', p.crouch && !p.sit ? 1 : 0), dead = ease('dead', p.dead ? 1 : 0, 6), sit = ease('sit', p.sit ? 1 : 0, 12), down = ease('down', p.wounded && !p.dead ? 1 : 0, 6), swim = ease('swim', p.inWater && !p.sit && !p.dead ? 1 : 0, 5);
    const sp = p.sit || p.dead ? 0 : Math.hypot(p.vel.x, p.vel.z);
    this.phase += sp * dt * 2.5; if (this.phase > 1e4) this.phase = 0;
    const amp = Math.min(0.85, sp * 0.17) * (1 - cr * 0.3), S = Math.sin(this.phase);
    this.g.position.set(p.pos.x, p.pos.y, p.pos.z); this.g.rotation.y = p.yaw + Math.PI;
    const flat = Math.max(dead, down * 0.92);
    // ölünce yan yatar, yaralıyken sırtüstü, yüzerken öne uzanır
    this.body.rotation.set(-down * 1.4 * (1 - dead) + swim * 1.05, 0, dead * 1.5);
    this.body.position.y = dead * 0.16 + down * 0.2 - sit * 0.42 - cr * 0.42 * (1 - flat) + swim * 0.75 + Math.abs(S) * amp * 0.04;
    this.up.rotation.x = cr * 0.42 * (1 - flat);
    const legs = (L, s) => { const w = (swim > 0.5 ? Math.sin(performance.now() / 160 * s + s) * 0.35 : S * amp * s); L.p.rotation.x = -(w * (1 - flat)) - sit * 1.45 - cr * 0.95 * (1 - flat); L.k.rotation.x = Math.max(0, -w * 0.9 + amp * 0.25) * (1 - flat) + sit * 1.4 + cr * 1.5 * (1 - flat); L.p.rotation.z = 0; };
    legs(this.lR, 1); legs(this.lL, -1);
    const pit = Math.max(-1.1, Math.min(1.1, p.pitch)) * (1 - flat);
    this.head.rotation.x = -pit * 0.7 - this.up.rotation.x - swim * 0.8;
    // kollar
    const id = this.itemId, aimed = id && gunish(id) && !p.dead && !p.wounded, bow = !!(id && ITEMS[id] && ITEMS[id].bow) && id !== 'crossbow';
    const aim = ease('aim', aimed || bow ? 1 : 0, 12), base = id ? -0.75 : 0;
    this.sw = Math.min(1, this.sw + dt * 2.6);
    const sw = this.sw < 1 ? (this.sw < 0.35 ? -1.6 * (this.sw / 0.35) : -1.6 + 2.4 * Math.min(1, (this.sw - 0.35) / 0.25) - 0.8 * Math.max(0, (this.sw - 0.6) / 0.4)) : 0;
    const run = S * amp * 0.9 * (1 - aim);
    this.aR.p.rotation.set((base * (1 - aim) + run * (id ? 0.35 : 1) + sw) * (1 - flat) + aim * (-1.5 - pit) - this.up.rotation.x * aim + (sit && !id ? -1.0 : 0), 0, -0.06);
    this.aR.k.rotation.x = -(0.25 + (id ? 0.45 : 0)) * (1 - aim);
    this.aL.p.rotation.set((-run * (1 - flat)) + aim * (-1.35 - pit) - this.up.rotation.x * aim + (sit && !aim ? -1.0 : 0), 0, 0.06 - aim * 0.62);
    this.aL.k.rotation.x = -0.25 * (1 - aim);
    if (swim > 0.5 && !aimed) { const t = performance.now() / 260; this.aR.p.rotation.x = -2.4 + Math.sin(t) * 0.7; this.aL.p.rotation.x = -2.4 - Math.sin(t) * 0.7; }
    // ad etiketi
    const d = Math.hypot(cam.x - p.pos.x, cam.y - p.pos.y - 1, cam.z - p.pos.z);
    this.tag.visible = !p.dead && d < tagFar && !(p.crouch && !through);
    if (this.tag.visible) { const q = Math.max(1, d * 0.11); this.tag.scale.set(1.5 * q, 0.33 * q, 1); this.tag.position.y = (flat > 0.5 ? 0.8 : 2.15 - cr * 0.6 - sit * 0.4) + (q - 1) * 0.16; this.tag.material.depthTest = !through; this.tag.renderOrder = through ? 5 : 0; }
  }

  dispose() { this.scene.remove(this.g); this.tag.material.map.dispose(); this.tag.material.dispose(); }
}
