// Sentez ses motoru (dosya gerektirmez): efektler, ortam döngüleri (yağmur, rüzgâr, deniz, ateş, motor) ve üretken müzik
let ctx = null;
let noiseBuf = null;
let bus = null;                       // { fx, amb, mus, echo }
const V = { fx: 0.7, amb: 0.6, mus: 0.35 };
let mul = 1, dst = null;

export function initAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
    if (ctx) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const g = (v) => { const n = ctx.createGain(); n.gain.value = v; n.connect(ctx.destination); return n; };
      bus = { fx: g(V.fx), amb: g(V.amb), mus: g(V.mus) };
      // müziğe derinlik veren yankı
      const dl = ctx.createDelay(1.5), fb = ctx.createGain(), lp = ctx.createBiquadFilter();
      dl.delayTime.value = 0.46; fb.gain.value = 0.38; lp.type = 'lowpass'; lp.frequency.value = 1400;
      dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(bus.mus); bus.echo = dl;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

// v: sayı (yalnız efekt) ya da ayarlar nesnesi
export function setVolume(v) {
  if (typeof v === 'object') { V.fx = v.volume; V.amb = v.volAmb == null ? 0.6 : v.volAmb; V.mus = v.volMus == null ? 0.35 : v.volMus; } else V.fx = v;
  if (bus) { bus.fx.gain.value = V.fx; bus.amb.gain.value = V.amb; bus.mus.gain.value = V.mus; }
}
// Uygulama arka plana geçince tamamen sustur
export function suspendAudio(on) { if (!ctx) return; try { if (on) ctx.suspend(); else ctx.resume(); } catch (e) { /* */ } }

function noise(dur, type, freq, gain, q = 1, delay = 0) {
  const t = ctx.currentTime + delay;
  const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.setValueAtTime(gain * mul, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f); f.connect(g); g.connect(dst);
  src.start(t, Math.random() * 1.5); src.stop(t + dur);
}

function tone(type, f0, f1, dur, gain, delay = 0) {
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(gain * mul, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(dst);
  o.start(t); o.stop(t + dur + 0.02);
}

const rnd = (a, b) => a + Math.random() * (b - a);

const FX = {
  wood: () => { noise(0.14, 'lowpass', 700, 0.9); tone('sine', 140, 70, 0.12, 0.6); },
  stone: () => { noise(0.1, 'highpass', 1800, 0.7); tone('triangle', 900, 500, 0.06, 0.25); },
  swing: () => noise(0.16, 'bandpass', 900, 0.25, 0.8),
  thud: () => { noise(0.12, 'lowpass', 300, 0.8); tone('sine', 90, 50, 0.12, 0.5); },
  thunder: () => { noise(2, 'lowpass', 160, 1.3); noise(0.5, 'lowpass', 700, 0.7); tone('sine', 55, 30, 1.6, 0.5); },
  explosion: () => { noise(0.12, 'highpass', 900, 0.9); noise(1.3, 'lowpass', 260, 1.5); noise(0.5, 'lowpass', 900, 0.9); tone('sine', 85, 24, 0.9, 1.0); },
  bang: () => { noise(0.35, 'highpass', 1600, 1.3); noise(0.5, 'lowpass', 600, 1); tone('sine', 2400, 2300, 1.6, 0.12, 0.05); },
  hiss: () => { noise(1.6, 'highpass', 3200, 0.4); noise(2.4, 'bandpass', 1800, 0.18, 0.6, 0.2); },
  pick: () => tone('sine', 520, 880, 0.09, 0.3),
  craft: () => { tone('square', 440, 440, 0.06, 0.12); tone('square', 660, 660, 0.08, 0.12, 0.07); },
  level: () => [523, 659, 784, 1047].forEach((f, i) => { tone('triangle', f, f, 0.32, 0.2, i * 0.1); tone('sine', f * 2, f * 2, 0.2, 0.05, i * 0.1); }),
  build: () => { noise(0.2, 'lowpass', 500, 0.8); tone('sine', 120, 60, 0.18, 0.6); },
  hurt: () => tone('sawtooth', 260, 110, 0.2, 0.25),
  eat: () => { noise(0.08, 'bandpass', 1500, 0.4, 2); noise(0.08, 'bandpass', 1200, 0.4, 2, 0.12); },
  drink: () => { tone('sine', 300, 600, 0.12, 0.25); tone('sine', 350, 700, 0.12, 0.2, 0.12); },
  break: () => { noise(0.3, 'highpass', 1200, 0.8); noise(0.2, 'lowpass', 500, 0.5, 1, 0.05); },
  door: () => { tone('triangle', 200, 120, 0.25, 0.3); noise(0.1, 'lowpass', 400, 0.5); },
  bow: () => { tone('triangle', 180, 90, 0.18, 0.35); noise(0.12, 'bandpass', 2200, 0.3, 1.5); },
  draw: () => noise(0.25, 'bandpass', 600, 0.12, 3),
  flesh: () => { noise(0.1, 'lowpass', 900, 0.8); tone('sine', 160, 90, 0.08, 0.3); },
  squeal: () => { tone('sawtooth', 700, 1100, 0.18, 0.12); tone('sawtooth', 1000, 600, 0.15, 0.1, 0.15); },
  growl: () => { tone('sawtooth', 90, 70, 0.6, 0.25); noise(0.5, 'lowpass', 250, 0.3); },
  bite: () => { noise(0.08, 'highpass', 1500, 0.6); tone('square', 220, 120, 0.1, 0.2); },
  gun: () => { noise(0.05, 'highpass', 2200, 0.8); noise(0.2, 'lowpass', 2500, 1.1); tone('square', 120, 40, 0.15, 0.4); noise(0.6, 'lowpass', 500, 0.16, 1, 0.08); },
  shotgun: () => { noise(0.3, 'lowpass', 1500, 1.4); tone('square', 90, 30, 0.25, 0.5); noise(0.7, 'lowpass', 400, 0.2, 1, 0.1); },
  reload: () => { tone('square', 900, 900, 0.03, 0.15); tone('square', 600, 600, 0.03, 0.15, 0.25); tone('square', 1100, 1100, 0.03, 0.15, 0.5); },
  empty: () => tone('square', 1500, 1500, 0.02, 0.15),
  ui: () => tone('sine', 700, 700, 0.04, 0.15),
  nvon: () => { tone('sine', 900, 2600, 0.35, 0.1); tone('square', 2200, 2200, 0.02, 0.06, 0.34); },
  msg: () => { tone('sine', 880, 880, 0.08, 0.16); tone('sine', 1175, 1175, 0.1, 0.14, 0.08); },
  // ayak sesleri
  step_grass: () => { noise(0.09, 'bandpass', rnd(900, 1300), 0.32, 0.7); noise(0.05, 'highpass', 3000, 0.08, 1, 0.03); },
  step_sand: () => { noise(0.13, 'bandpass', rnd(1800, 2400), 0.2, 0.6); noise(0.08, 'lowpass', 300, 0.2); },
  step_snow: () => { noise(0.07, 'bandpass', rnd(2300, 3000), 0.3, 1.4); noise(0.09, 'bandpass', 1500, 0.2, 1.2, 0.05); },
  step_wood: () => { noise(0.07, 'lowpass', rnd(420, 560), 0.6); tone('sine', rnd(120, 150), 80, 0.07, 0.3); },
  step_stone: () => { noise(0.05, 'bandpass', rnd(1500, 2100), 0.34, 0.9); tone('sine', 110, 70, 0.05, 0.22); },
  step_metal: () => { noise(0.05, 'bandpass', 2600, 0.24, 2); tone('triangle', rnd(420, 520), 380, 0.12, 0.12); },
  step_water: () => { noise(0.2, 'bandpass', rnd(700, 1000), 0.35, 0.8); tone('sine', 420, 700, 0.09, 0.07, 0.05); },
};

// pan: −1 sol … 1 sağ
export function sfx(name, m = 1, pan = 0) {
  if (!ctx || V.fx <= 0 || m < 0.02 || !Object.prototype.hasOwnProperty.call(FX, name)) return;
  mul = Math.min(1.6, m); dst = bus.fx;
  if (Math.abs(pan) > 0.05 && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(bus.fx); dst = p; }
  try { FX[name](); } catch (e) { /* ses bağlamı hazır değil */ }
}

// ---------- Ortam döngüleri ----------
const L = {};
const MAKE = {
  rain: (o) => src(o, [['bandpass', 2600, 0.4]], 0.5),
  wind: (o) => { const f = src(o, [['bandpass', 420, 0.9]], 0.9); o.f = f[0]; },
  sea: (o) => src(o, [['lowpass', 520, 0.3]], 0.9),
  fire: (o) => src(o, [['lowpass', 420, 0.5]], 0.5),
  hum: (o) => { osc(o, 'sawtooth', 55, 0.12, 220); osc(o, 'sine', 110, 0.1); src(o, [['lowpass', 180, 0.5]], 0.5); },
  motor: (o) => { o.o1 = osc(o, 'sawtooth', 60, 0.35, 480); o.o2 = osc(o, 'square', 30, 0.2, 300); src(o, [['lowpass', 300, 0.5]], 0.35); },
  rotor: (o) => {
    // pervane: gürültünün genliğini kare dalga ile kırp
    const am = ctx.createGain(); am.gain.value = 0.5; const lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 12; const d = ctx.createGain(); d.gain.value = 0.5;
    lfo.connect(d); d.connect(am.gain); lfo.start(); o.nodes.push(lfo); o.o1 = lfo; am.connect(o.g);
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 480; s.connect(f); f.connect(am); s.start(); o.nodes.push(s);
    osc(o, 'sawtooth', 84, 0.12, 500);
  },
  water: (o) => src(o, [['lowpass', 260, 0.4]], 1),
};
function src(o, filters, gain) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; let n = s; const fs = [];
  for (const [t, f, q] of filters) { const b = ctx.createBiquadFilter(); b.type = t; b.frequency.value = f; b.Q.value = q; n.connect(b); n = b; fs.push(b); }
  const g = ctx.createGain(); g.gain.value = gain; n.connect(g); g.connect(o.g); s.start(0, Math.random()); o.nodes.push(s);
  return fs;
}
function osc(o, type, f, gain, lp) {
  const s = ctx.createOscillator(); s.type = type; s.frequency.value = f; const g = ctx.createGain(); g.gain.value = gain; let n = s;
  if (lp) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = lp; s.connect(b); n = b; }
  n.connect(g); g.connect(o.g); s.start(); o.nodes.push(s); return s;
}
function loop(name, gain, pan = 0) {
  let o = L[name];
  if (gain < 0.004) {
    if (o) { o.g.gain.setTargetAtTime(0, ctx.currentTime, 0.4); o.idle += 1; if (o.idle > 14) { for (const n of o.nodes) { try { n.stop(); } catch (e) { /* */ } } o.out.disconnect(); delete L[name]; } }
    return null;
  }
  if (!o) {
    o = L[name] = { g: ctx.createGain(), nodes: [], idle: 0 };
    o.g.gain.value = 0; o.out = o.g;
    if (ctx.createStereoPanner) { o.p = ctx.createStereoPanner(); o.g.connect(o.p); o.out = o.p; }
    o.out.connect(bus.amb); MAKE[name](o);
  }
  o.idle = 0; o.g.gain.setTargetAtTime(gain, ctx.currentTime, 0.35);
  if (o.p) o.p.pan.setTargetAtTime(Math.max(-0.8, Math.min(0.8, pan)), ctx.currentTime, 0.2);
  return o;
}
export function loopState() { const r = {}; for (const k in L) r[k] = L[k].idle === 0; return r; }

const FIRES = { campfire: 1, furnace: 0.9, large_furnace: 1.2, bbq: 1, torch_holder: 0.4, refinery: 0.8 };
const ENG = { car: 1, rhib: 1.1, submarine: 0.5, workcart: 1.2 }, ROT = { minicopter: 1, scrap_heli: 1.4 };

function ambience(g, dt) {
  const P = g.pos, u = g.ugK || 0, out = 1 - u, W = g.weather, c = g.camera.position;
  const rainK = W.k * (1 - W.snowK) * (1 - W.sandK), cov = roofed(g) ? 0.45 : 1;
  loop('rain', rainK * 0.55 * cov * out);
  const w = loop('wind', (0.05 + W.k * (0.18 + W.snowK * 0.2 + W.sandK * 0.3) + (W.state === 'storm' ? 0.15 : 0) + Math.max(0, Math.min(0.25, (P.y - 18) / 160))) * out * cov);
  if (w && w.f) w.f.frequency.setTargetAtTime(340 + Math.sin(g.time.total * 0.23) * 120 + Math.sin(g.time.total * 0.71) * 70 + W.k * 160, ctx.currentTime, 0.6);
  // deniz: kıyıya yaklaştıkça
  const h = g.world.heightAt(P.x, P.z), sea = g.underwater ? 0 : Math.max(0, 1 - Math.max(0, Math.min(h, P.y) - 0.3) / 6);
  loop('sea', sea * (0.16 + 0.09 * Math.sin(g.time.total * 0.55)) * out);
  loop('water', g.underwater ? 0.5 : 0);
  loop('hum', u > 0.3 ? 0.14 * u : 0);
  // en yakın ateş, motor ve pervane
  const pick = [null, null, null], best = [0, 0, 0], spd = [0, 0, 0];
  const cand = (i, x, y, z, lv, R, s = 0) => { const d = Math.hypot(x - c.x, y - c.y, z - c.z); if (d > R) return; const k = lv * (1 - d / R) ** 2; if (k > best[i]) { best[i] = k; pick[i] = [x, z, d]; spd[i] = s; } };
  for (const e of g.ents.list) {
    if (FIRES[e.type]) { if (e.on) cand(0, e.x, e.y, e.z, FIRES[e.type], 14); continue; }
    if (e.type === 'generator' || e.type === 'quarry' || e.type === 'pumpjack') { if (e.on) cand(1, e.x, e.y, e.z, 0.5, 26, 0.2); continue; }
    const mine = g.boat === e, run = mine || e.drv != null;
    if (!run) continue;
    const fuel = !e.inv || e.inv.count('lowgrade') > 0 || g.creative;
    const v = mine && !g.seat ? Math.max(Math.abs(g.boatV || 0) * (e.type === 'rhib' || e.type === 'submarine' ? 1 : 0), Math.abs(e.v || 0)) : e._sp || 0;
    if (ENG[e.type] && fuel) cand(1, e.x, e.y, e.z, ENG[e.type] * 0.8, 70, Math.min(1, v / 18));
    if (ROT[e.type] && fuel) cand(2, e.x, e.y, e.z, ROT[e.type], 130, 0.5);
  }
  const H = g.attackHeli && g.attackHeli.h; if (H) cand(2, H.x, H.y, H.z, 1.6, 230, 0.8);
  const T = g.tank && g.tank.t; if (T) cand(1, T.x, T.y, T.z, 1.3, 90, 0.3);
  const pan = (q) => (!q || q[2] < 1.5 ? 0 : ((q[0] - c.x) * Math.cos(g.yaw) - (q[1] - c.z) * Math.sin(g.yaw)) / q[2] * 0.8);
  loop('fire', best[0] * 0.3, pan(pick[0]));
  if (best[0] > 0.12 && Math.random() < dt * 14) { mul = best[0] * rnd(0.2, 0.7); dst = bus.amb; noise(rnd(0.015, 0.05), 'highpass', rnd(1200, 3200), 0.5, 1); }
  const m = loop('motor', best[1] * 0.42, pan(pick[1]));
  if (m) { m.o1.frequency.setTargetAtTime(46 + spd[1] * 95, ctx.currentTime, 0.15); m.o2.frequency.setTargetAtTime(23 + spd[1] * 47, ctx.currentTime, 0.15); }
  const r = loop('rotor', best[2] * 0.6, pan(pick[2]));
  if (r) r.o1.frequency.setTargetAtTime(9 + spd[2] * 6, ctx.currentTime, 0.4);
  // canlılar: gündüz kuş, gece cırcır böceği; metroda damla
  if (V.amb <= 0) return;
  dst = bus.amb;
  if (u > 0.5) { if (Math.random() < dt * 0.35) { mul = rnd(0.1, 0.35); const f = rnd(1100, 1900); tone('sine', f, f * 0.6, 0.09, 0.4); tone('sine', f, f * 0.6, 0.09, 0.15, 0.22); tone('sine', f, f * 0.6, 0.09, 0.06, 0.44); } return; }
  if (g.underwater || W.k > 0.5) return;
  const bm = g.world.biome(P.x, P.z), life = (1 - bm.snow) * (1 - bm.desert * 0.7) * (h > 1 ? 1 : 0.3);
  if (g.isNight()) {
    if (Math.random() < dt * 1.1 * life) { mul = rnd(0.05, 0.16); const f = rnd(3900, 4700), n = 3 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) tone('sine', f, f * 0.98, 0.04, 0.5, i * 0.065); }
    if (Math.random() < dt * 0.012) { mul = 0.12; tone('sine', 420, 380, 0.4, 0.4); tone('sine', 400, 330, 0.7, 0.4, 0.6); }
  } else if (Math.random() < dt * 0.42 * life) {
    mul = rnd(0.05, 0.17); const f = rnd(2200, 3800), n = 1 + Math.floor(Math.random() * 5), up = Math.random() < 0.5 ? 1.25 : 0.8;
    for (let i = 0; i < n; i++) tone('sine', f * rnd(0.94, 1.06), f * up, 0.07, 0.5, i * rnd(0.09, 0.14));
  } else if (sea > 0.5 && Math.random() < dt * 0.05) { mul = 0.1; for (let i = 0; i < 3; i++) tone('triangle', 1500, 900, 0.22, 0.4, i * 0.3); }
}

// Üstünde çatı var mı? (yağmur sesi kısılır) — saniyede bir bakılır
let roofT = 0, roofV = false;
function roofed(g) {
  const now = g.time.total;
  if (now - roofT > 1 || now < roofT) { roofT = now; roofV = g.building.pieces.some((p) => (p.t === 'floor' || p.t === 'trifloor' || p.t === 'roof') && Math.abs(p.x - g.pos.x) < 1.6 && Math.abs(p.z - g.pos.z) < 1.6 && p.y > g.pos.y + 1); }
  return roofV;
}

// ---------- Müzik ----------
// Yavaş akorlar + seyrek tınlamalar; tehlikede davul eklenir
const A = 220, S = (n) => A * 2 ** (n / 12);
const PROG = {
  menu: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]],
  day: [[3, 7, 10], [-4, 0, 3], [0, 3, 7], [-2, 2, 5]],
  night: [[0, 3, 7], [5, 8, 12], [-4, 0, 3], [-5, -2, 2]],
  deep: [[0, 3, 6], [-1, 2, 5], [0, 3, 6], [1, 4, 8]],
};
const PENTA = [0, 3, 5, 7, 10, 12, 15, 17, 19];
const mus = { on: false, t: 0, bar: 0, step: 0, wait: 3, left: 0, mode: 'menu', danger: 0 };
function voice(type, f, t, a, hold, r, gain, lp, echo) {
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; o.detune.value = rnd(-5, 5);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + a); g.gain.setValueAtTime(gain, t + a + hold); g.gain.exponentialRampToValueAtTime(0.0006, t + a + hold + r);
  let n = o; if (lp) { const b = ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = lp; o.connect(b); n = b; }
  n.connect(g); g.connect(bus.mus); if (echo) g.connect(bus.echo);
  o.start(t); o.stop(t + a + hold + r + 0.05);
}
function music(dt, g) {
  if (V.mus <= 0) return;
  const m = mus;
  let dg = 0;
  if (g && !g.dead && !g.paused) {
    if (g.lastHit && g.time.total - g.lastHit.t < 9) dg = 1;
    else if (g.animals.list.some((a) => !a.dead && (a.see || a.state === 'chase') && Math.hypot(a.x - g.pos.x, a.z - g.pos.z) < 35)) dg = 0.8;
    else if ((g.attackHeli.h || g.tank.see || (g.raids.active && !g.isClient))) dg = 0.5;
  }
  m.danger += (dg - m.danger) * Math.min(1, dt * (dg > m.danger ? 1.2 : 0.15));
  if (!m.on) {
    m.wait -= dt * (m.danger > 0.4 ? 12 : 1);
    if (m.wait > 0) return;
    m.on = true; m.bar = 0; m.step = 0; m.t = ctx.currentTime + 0.1; m.left = g ? 12 + Math.floor(Math.random() * 10) : 1e9;
    m.mode = g ? ((g.ugK || 0) > 0.5 ? 'deep' : g.isNight() ? 'night' : 'day') : 'menu';
  }
  if (m.t < ctx.currentTime - 1) m.t = ctx.currentTime + 0.1; // uzun duraklamadan sonra yetişmeye çalışma
  const BEAT = 0.72;
  while (m.t < ctx.currentTime + 0.4) {
    const s = m.step % 8, ch = PROG[m.mode][m.bar % 4];
    if (s === 0) {
      for (const n of ch) voice('triangle', S(n), m.t, 1.6, 2.4, 2.6, 0.055, 900);
      voice('sine', S(ch[0] - 12), m.t, 0.8, 3.4, 2, 0.11);
      if (m.mode === 'deep') voice('sawtooth', S(ch[0] - 24), m.t, 2, 2.5, 2, 0.05, 160);
    }
    if (Math.random() < (m.mode === 'deep' ? 0.12 : 0.34)) voice('sine', S(PENTA[Math.floor(Math.random() * PENTA.length)] + (m.mode === 'night' ? 0 : 12)), m.t + rnd(0, 0.02), 0.01, 0.05, 1.5, rnd(0.03, 0.075), 0, true);
    if (m.danger > 0.3) {
      dst = bus.mus; mul = m.danger; const dl = Math.max(0, m.t - ctx.currentTime);
      if (s % 2 === 0) tone('sine', 82, 38, 0.32, 0.5, dl);
      if (s === 3 || s === 7) { tone('sine', 82, 38, 0.2, 0.32, dl + BEAT / 2); noise(0.12, 'lowpass', 900, 0.14, 1, dl); }
      if (s === 6) voice('sawtooth', S(ch[0] - 12 + 1), m.t, 0.05, 0.2, 0.6, 0.05 * m.danger, 500);
    }
    m.step++; m.t += BEAT;
    if (m.step % 8 === 0) { m.bar++; m.left--; if (m.left <= 0 && m.danger < 0.3) { m.on = false; m.wait = 60 + Math.random() * 100; break; } }
  }
}

// Her karede çağrılır. g yoksa (menü) yalnızca müzik çalar.
let tk = 0;
export function tickAudio(g, dt) {
  if (!ctx || ctx.state !== 'running') return;
  try {
    music(dt, g);
    tk += dt; if (g && dt > 0 && tk < 0.12) return;
    const d = tk; tk = 0;
    if (!g || (g.paused && !g.net) || V.amb <= 0 || g.dead) for (const k of Object.keys(L)) loop(k, 0);
    else ambience(g, Math.max(d, 0.001));
  } catch (e) { /* ses hatası oyunu etkilemesin */ }
}
