// Basit sentez ses efektleri (dosya gerektirmez)
let ctx = null;
let vol = 0.7;
let mul = 1;
let noiseBuf = null;

export function initAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; }
    if (ctx) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function setVolume(v) { vol = v; }

function noise(dur, type, freq, gain, q = 1) {
  const t = ctx.currentTime;
  const src = ctx.createBufferSource(); src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
  const g = ctx.createGain(); g.gain.setValueAtTime(gain * vol * mul, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(f); f.connect(g); g.connect(ctx.destination);
  src.start(t); src.stop(t + dur);
}

function tone(type, f0, f1, dur, gain, delay = 0) {
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(gain * vol * mul, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(ctx.destination);
  o.start(t); o.stop(t + dur + 0.02);
}

export function sfx(name, m = 1) {
  if (!ctx || vol <= 0 || m < 0.02) return;
  mul = m;
  switch (name) {
    case 'wood': noise(0.14, 'lowpass', 700, 0.9); tone('sine', 140, 70, 0.12, 0.6); break;
    case 'stone': noise(0.1, 'highpass', 1800, 0.7); tone('triangle', 900, 500, 0.06, 0.25); break;
    case 'swing': noise(0.16, 'bandpass', 900, 0.25, 0.8); break;
    case 'thud': noise(0.12, 'lowpass', 300, 0.8); tone('sine', 90, 50, 0.12, 0.5); break;
    case 'thunder': noise(2, 'lowpass', 160, 1.3); noise(0.5, 'lowpass', 700, 0.7); tone('sine', 55, 30, 1.6, 0.5); break;
    case 'pick': tone('sine', 520, 880, 0.09, 0.3); break;
    case 'craft': tone('square', 440, 440, 0.06, 0.12); tone('square', 660, 660, 0.08, 0.12, 0.07); break;
    case 'build': noise(0.2, 'lowpass', 500, 0.8); tone('sine', 120, 60, 0.18, 0.6); break;
    case 'hurt': tone('sawtooth', 260, 110, 0.2, 0.25); break;
    case 'eat': noise(0.08, 'bandpass', 1500, 0.4, 2); noise(0.08, 'bandpass', 1200, 0.4, 2); break;
    case 'drink': tone('sine', 300, 600, 0.12, 0.25); tone('sine', 350, 700, 0.12, 0.2, 0.12); break;
    case 'break': noise(0.3, 'highpass', 1200, 0.8); break;
    case 'door': tone('triangle', 200, 120, 0.25, 0.3); noise(0.1, 'lowpass', 400, 0.5); break;
    case 'bow': tone('triangle', 180, 90, 0.18, 0.35); noise(0.12, 'bandpass', 2200, 0.3, 1.5); break;
    case 'draw': noise(0.25, 'bandpass', 600, 0.12, 3); break;
    case 'flesh': noise(0.1, 'lowpass', 900, 0.8); tone('sine', 160, 90, 0.08, 0.3); break;
    case 'squeal': tone('sawtooth', 700, 1100, 0.18, 0.12); tone('sawtooth', 1000, 600, 0.15, 0.1, 0.15); break;
    case 'growl': tone('sawtooth', 90, 70, 0.6, 0.25); noise(0.5, 'lowpass', 250, 0.3); break;
    case 'bite': noise(0.08, 'highpass', 1500, 0.6); tone('square', 220, 120, 0.1, 0.2); break;
    case 'gun': noise(0.18, 'lowpass', 2500, 1.2); tone('square', 120, 40, 0.15, 0.4); break;
    case 'shotgun': noise(0.3, 'lowpass', 1500, 1.4); tone('square', 90, 30, 0.25, 0.5); break;
    case 'reload': tone('square', 900, 900, 0.03, 0.15); tone('square', 600, 600, 0.03, 0.15, 0.25); tone('square', 1100, 1100, 0.03, 0.15, 0.5); break;
    case 'empty': tone('square', 1500, 1500, 0.02, 0.15); break;
    case 'ui': tone('sine', 700, 700, 0.04, 0.15); break;
    default: break;
  }
}
