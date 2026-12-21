// Ayarlar ve tuş düzeni (localStorage'da saklanır)
const KEY = 'yaban_settings_v1';

export const QUALITY = {
  potato: { n: 'Çok Düşük', renderScale: 0.42, viewDist: 70, shadows: false, lite: true, tex: 'low', grass: 0 },
  low: { n: 'Düşük', renderScale: 0.6, viewDist: 110, shadows: false, tex: 'low', grass: 0 },
  medium: { n: 'Orta', renderScale: 1.25, viewDist: 280, shadows: true, tex: 'low', grass: 0 },
  high: { n: 'Yüksek', renderScale: 1.25, viewDist: 320, shadows: true, tex: 'hd', grass: 1 },
  ultra: { n: 'Ultra', renderScale: 1.5, viewDist: 400, shadows: true, tex: 'uhd', grass: 2 },
};

// x,y: ekran oranı (merkez), k: öğe ölçeği
export const DEFAULT_LAYOUT = {
  joy: { x: 0.15, y: 0.70, k: 1 },
  attack: { x: 0.885, y: 0.60, k: 1 },
  use: { x: 0.765, y: 0.77, k: 1 },
  jump: { x: 0.915, y: 0.84, k: 1 },
  crouch: { x: 0.955, y: 0.40, k: 1 },
  piece: { x: 0.765, y: 0.55, k: 1 },
  inv: { x: 0.885, y: 0.09, k: 1 },
  craft: { x: 0.81, y: 0.09, k: 1 },
  pause: { x: 0.955, y: 0.09, k: 1 },
  map: { x: 0.735, y: 0.09, k: 1 },
  full: { x: 0.66, y: 0.09, k: 1 },
  hotbar: { x: 0.5, y: 0.915, k: 1 },
  stats: { x: 0.12, y: 0.12, k: 1 },
  nv: { x: 0.955, y: 0.24, k: 1 },
  chat: { x: 0.885, y: 0.24, k: 1 },
  players: { x: 0.82, y: 0.24, k: 1 },
};

export const LAYOUT_NAMES = {
  joy: 'Hareket Çubuğu', attack: 'Vur / Kullan', use: 'Etkileşim', jump: 'Zıpla', crouch: 'Eğil',
  piece: 'Yapı Seçimi', inv: 'Envanter', craft: 'Üretim', map: 'Harita', full: 'Tam Ekran', pause: 'Duraklat', hotbar: 'Hızlı Çubuk', stats: 'Durum Barları', nv: 'Gece Görüşü', chat: 'Sohbet', players: 'Oyuncular',
};

export const DEFAULTS = {
  quality: 'low',
  renderScale: 0.6,
  viewDist: 110,
  shadows: false,
  fov: 72,
  sens: 1,
  invertY: false,
  btnScale: 1,
  btnOpacity: 0.7,
  volume: 0.7,
  volAmb: 0.6,
  volMus: 0.35,
  quests: true,
  showFps: true,
  layout: {},
  lite: false,
  tex: 'low',
  grass: 0,
  fpsCap: 0,
  autoRes: true,
};

export function loadSettings() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
  const first = !s;
  s = s || {};
  const out = Object.assign({}, DEFAULTS, s);
  if (first) {
    // İlk açılış: zayıf cihazları tahmin et
    const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
    const touch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    if (touch && (mem <= 2 || cores <= 4)) applyQuality(out, mem <= 2 ? 'potato' : 'low');
  }
  out.layout = Object.assign({}, s.layout || {});
  return out;
}

export function saveSettings(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* yoksay */ }
}

export function applyQuality(s, q) {
  const p = QUALITY[q];
  if (!p) return;
  s.quality = q; s.renderScale = p.renderScale; s.viewDist = p.viewDist; s.shadows = p.shadows; s.lite = !!p.lite; s.tex = p.tex || 'low'; s.grass = p.grass || 0;
}

export function layoutOf(s, id) {
  return Object.assign({}, DEFAULT_LAYOUT[id], s.layout[id] || {});
}
