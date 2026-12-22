// YABAN'a özel çizilmiş SVG ikonlar (emoji yerine). 32x32 ızgara, koyu dış çizgi.
const O = '#1b130c';
const sw = 'stroke="' + O + '" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"';
// varsayılan çizgi özniteliklerini, ek özniteliklerle birleştir (aynı öznitelik iki kez yazılmasın)
const attrs = (extra) => {
  const m = {};
  for (const src of [sw, extra || '']) for (const [, k, v] of src.matchAll(/([\w-]+)="([^"]*)"/g)) m[k] = v;
  return Object.entries(m).map(([k, v]) => `${k}="${v}"`).join(' ');
};
const P = (d, f = 'none', extra = '') => `<path d="${d}" fill="${f}" ${attrs(extra)}/>`;
const Pn = (d, f) => `<path d="${d}" fill="${f}"/>`; // çizgisiz
const R = (x, y, w, h, f, rx = 1.5, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${attrs(extra)}/>`;
const Ci = (cx, cy, r, f, extra = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}" ${attrs(extra)}/>`;
const Cn = (cx, cy, r, f) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${f}"/>`;
const L = (x1, y1, x2, y2, c = O, w = 1.6) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const svg = (body, px = '') => `<svg class="svgi" viewBox="0 0 32 32" ${px ? `width="${px}" height="${px}"` : ''} xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

// --- yapı taşları ---
const rockShape = (f, fl = []) => P('M5 22 L7 12 L14 7 L23 8 L28 15 L26 24 L16 27 Z', f) + P('M14 7 L16 15 L28 15 M16 15 L16 27', 'none', 'stroke-opacity=".35"') + fl.map(([x, y, c]) => Pn(`M${x} ${y} l2 -1 l1 2 l-2 1 z`, c)).join('');
const handle = (x1, y1, x2, y2, c = '#8a5a32') => L(x1, y1, x2, y2, O, 5) + L(x1, y1, x2, y2, c, 3);
const flame = (x, y, s = 1) => P(`M${x} ${y} c${-5 * s} ${-3 * s} ${-3 * s} ${-9 * s} ${0} ${-13 * s} c${0} ${4 * s} ${5 * s} ${5 * s} ${3 * s} ${9 * s} c${1 * s} ${-1 * s} ${2 * s} ${-2 * s} ${2 * s} ${-4 * s} c${2 * s} ${4 * s} ${0} ${8 * s} ${-5 * s} ${8 * s} z`, '#f08a2a') + Pn(`M${x} ${y - 1 * s} c${-2 * s} ${-2 * s} ${-1 * s} ${-5 * s} ${1 * s} ${-7 * s} c${0} ${3 * s} ${3 * s} ${3 * s} ${1 * s} ${7 * s} z`, '#ffd65a');
const shirt = (f, d = '#0003') => P('M10 6 L6 8 L3 14 L7 16 L9 13 L9 27 L23 27 L23 13 L25 16 L29 14 L26 8 L22 6 C20 9 12 9 10 6 Z', f) + Pn('M12 13 h8 v2 h-8z', d);
const pants = (f) => P('M8 5 L24 5 L26 27 L19 27 L16 13 L13 27 L6 27 Z', f) + L(8, 9, 24, 9, O, 1.2);
const boots = (f, s = '#3a2a1a') => P('M7 6 L14 6 L14 19 L24 21 C27 22 28 24 27 27 L5 27 L6 19 Z', f) + P('M5 27 L27 27 L27 24', 'none') + Pn('M6 25 h21 v2 h-21z', s);
const hood = (f) => P('M16 4 C8 4 5 11 5 18 L5 27 L10 27 L10 18 C10 14 13 12 16 12 C19 12 22 14 22 18 L22 27 L27 27 L27 18 C27 11 24 4 16 4 Z', f) + Pn('M12 18 c0 -3 8 -3 8 0 v9 h-8z', '#2a1c12');
const can = (f, label) => R(9, 6, 14, 21, f, 3) + P('M9 9 h14 M9 24 h14', 'none') + R(11, 12, 10, 9, label, 1);
const seedPack = (c1, c2) => P('M8 5 L24 5 L25 27 L7 27 Z', '#d8c8a0') + P('M8 5 L24 5 L24 9 L8 9 Z', c2) + Ci(16, 17, 5, c1) + P('M16 22 L16 25', 'none');
const fish = (f, s = 1, belly = '#e8e0d0') => `<g transform="translate(16 16) scale(${s}) translate(-16 -16)">` + P('M4 16 C9 8 20 8 25 16 C20 24 9 24 4 16 Z', f) + P('M25 16 L30 10 L30 22 Z', f) + Pn('M7 17 C11 21 19 21 23 17 C19 19 11 19 7 17Z', belly) + Cn(9, 14, 1.4, O) + P('M14 12 C15 14 15 18 14 20', 'none', 'stroke-opacity=".5"') + '</g>';
const gunBody = (len, f, stock = '#6b4a2b') => P(`M3 12 L${len} 12 L${len} 16 L12 16 L11 21 L7 21 L8 16 L3 16 Z`, f) + (stock ? P('M3 12 L3 18 L1 22 L1 13 Z', stock) : '');
const bullet = (x, y, h, c = '#c8a040', tip = '#b07030') => R(x, y + 3, 4, h - 3, c, 0.6) + P(`M${x} ${y + 3} C${x} ${y} ${x + 4} ${y} ${x + 4} ${y + 3}`, tip);

export const ITEM_ICONS = {
  wood: P('M4 20 L22 11 L25 16 L7 25 Z', '#8a5a32') + `<ellipse cx="23.5" cy="13.5" rx="3" ry="3.4" fill="#d6aa6a" ${sw}/>` + P('M6 13 L20 6 L22 10 L8 17 Z', '#9c6a3c') + `<ellipse cx="21" cy="8" rx="2.4" ry="2.6" fill="#e0b878" ${sw}/>` + Cn(23.5, 13.5, 1, '#8a5a32'),
  stone: rockShape('#9a958e'),
  metal_ore: rockShape('#7a6a5e', [[10, 15, '#e07a40'], [19, 11, '#e07a40'], [20, 20, '#c86a30'], [12, 21, '#e07a40']]),
  sulfur_ore: rockShape('#8a8270', [[10, 15, '#f0d040'], [19, 11, '#f0d040'], [20, 20, '#e8c030'], [12, 21, '#f0d040']]),
  cloth: P('M5 12 C9 8 23 8 27 12 L27 22 C23 26 9 26 5 22 Z', '#b8c070') + P('M5 12 C9 16 23 16 27 12', 'none') + P('M10 15 L10 24 M16 16 L16 25 M22 15 L22 24', 'none', 'stroke-opacity=".35"'),
  charcoal: P('M5 22 L9 14 L16 15 L18 23 L10 26 Z', '#2a2a2a') + P('M15 14 L21 7 L28 11 L26 19 L18 20 Z', '#3a3634') + Pn('M20 10 l3 1 l-2 2z', '#666'),
  mushroom: P('M4 16 C4 7 28 7 28 16 Z', '#b84a30') + R(13, 16, 6, 10, '#efe4cc', 2) + Cn(10, 12, 1.6, '#f4e8d0') + Cn(18, 10, 1.4, '#f4e8d0') + Cn(23, 13, 1.2, '#f4e8d0'),
  raw_meat: P('M6 12 C6 6 16 4 22 8 C28 12 28 22 20 25 C12 28 6 22 6 12 Z', '#d0423a') + P('M10 13 C12 10 18 10 21 14', 'none', 'stroke="#f0c0b0"') + Ci(22, 21, 2.6, '#f0e8d8'),
  cooked_meat: P('M6 12 C6 6 16 4 22 8 C28 12 28 22 20 25 C12 28 6 22 6 12 Z', '#8a4a24') + P('M10 12 L18 20 M13 9 L22 17', 'none', 'stroke="#4a2410" stroke-width="2"') + Ci(22, 21, 2.6, '#f0e8d8'),
  fish_raw: fish('#7a98a8'),
  fish_big: fish('#d88a3a', 1.08, '#f4d8b0'),
  fish_cooked: `<ellipse cx="16" cy="21" rx="13" ry="5" fill="#e8e4dc" ${sw}/>` + `<g transform="translate(0 -3)">${fish('#a8643a', 0.85, '#d8a070')}</g>`,
  fish_cooked_big: `<ellipse cx="16" cy="21" rx="14" ry="6" fill="#e8e4dc" ${sw}/>` + `<g transform="translate(0 -3)">${fish('#9a5426', 1, '#d8a070')}</g>` + Cn(26, 21, 1.5, '#5a9a3a'),
  fishing_rod: L(5, 28, 26, 4, O, 3.4) + L(5, 28, 26, 4, '#8a5a32', 1.8) + Ci(10, 22, 3, '#9a9a9a') + P('M26 4 C29 12 27 20 24 26', 'none', 'stroke="#ddd" stroke-width="1"') + Ci(24, 26, 1.8, '#e83a2a'),
  leather: P('M8 6 C12 8 20 8 24 6 L27 12 L24 16 L27 26 C20 24 12 24 5 26 L8 16 L5 12 Z', '#a8743e') + P('M12 13 C14 15 18 15 20 13', 'none', 'stroke-opacity=".4"'),
  arrow: L(6, 26, 25, 7, O, 3.2) + L(6, 26, 25, 7, '#c0965e', 1.6) + P('M25 7 L21 8 L28 4 L24 11 Z', '#9aa0a8') + P('M6 26 L4 22 L9 23 Z M6 26 L10 28 L9 23 Z', '#e8e0d0'),
  metal_frag: P('M4 20 L10 12 L15 18 L9 25 Z', '#a8acb0') + P('M15 11 L22 5 L27 12 L20 17 Z', '#8a9096') + P('M16 21 L24 18 L27 26 L18 27 Z', '#b8bcc0'),
  sulfur: P('M3 26 C6 16 12 12 16 12 C20 12 26 16 29 26 Z', '#e8d040') + Cn(12, 19, 1.2, '#fff6a0') + Cn(19, 17, 1, '#fff6a0') + Cn(22, 22, 1.2, '#c0a020'),
  gunpowder: P('M3 26 C6 16 12 12 16 12 C20 12 26 16 29 26 Z', '#3a3a3e') + Cn(12, 20, 1.2, '#777') + Cn(19, 17, 1, '#777') + Cn(22, 22, 1.2, '#555'),
  scrap: P('M5 23 L8 9 L20 7 L18 15 L26 17 L23 26 Z', '#8a8478') + Ci(13, 14, 2.4, '#b0aaa0') + P('M18 20 L22 22', 'none') + Pn('M7 20 l3 -1 l1 2z', '#a85a2a'),
  rope: Ci(16, 16, 11, '#b89a62') + Ci(16, 16, 7, '#c8aa72') + Ci(16, 16, 3, '#a88a52') + P('M27 16 C29 20 29 24 26 27', 'none', 'stroke-width="2.4"'),
  tarp: P('M4 9 L28 7 L27 24 L5 26 Z', '#4a6a8a') + P('M4 9 L16 16 L28 7 M16 16 L16 25', 'none', 'stroke-opacity=".45"') + Ci(6, 11, 1, '#ddd') + Ci(26, 9, 1, '#ddd'),
  gears: P('M16 3 L19 3 L19.6 7 L23 8.5 L26 6 L28 8.3 L25.5 11.4 L27 15 L31 15.6 L31 18.6 L27 19.2 L25.5 22.7 L28 25.8 L26 28 L23 25.6 L19.6 27 L19 31 L16 31 L15.4 27 L12 25.6 L9 28 L7 25.8 L9.5 22.7 L8 19.2 L4 18.6 L4 15.6 L8 15 L9.5 11.4 L7 8.3 L9 6 L12 8.5 L15.4 7 Z', '#a8a49c', 'transform="translate(-1.5 -1)"') + Ci(16, 16, 4, '#5a5650'),
  blade: P('M4 26 L22 6 C26 4 28 6 26 10 L8 28 Z', '#c8ccd0') + P('M4 26 L8 28 L10 26 L6 24 Z', '#5a4a3a') + P('M10 21 L23 8', 'none', 'stroke-opacity=".3"'),
  pipe: R(4, 11, 24, 10, '#8a9096', 2) + `<ellipse cx="27" cy="16" rx="2.5" ry="5" fill="#3a3e42" ${sw}/>` + P('M9 11 L9 21 M21 11 L21 21', 'none', 'stroke-opacity=".4"'),
  spring: P('M8 5 L24 8 L8 11 L24 14 L8 17 L24 20 L8 23 L24 26', 'none', 'stroke="#1b130c" stroke-width="4"') + P('M8 5 L24 8 L8 11 L24 14 L8 17 L24 20 L8 23 L24 26', 'none', 'stroke="#b8bcc0" stroke-width="2"'),
  sewing: R(5, 13, 11, 13, '#c8a070', 1) + R(4, 11, 13, 3, '#8a5a32', 1) + R(4, 25, 13, 3, '#8a5a32', 1) + P('M6 16 h9 M6 19 h9 M6 22 h9', 'none', 'stroke="#b03a3a"') + L(19, 27, 28, 5, O, 2.6) + L(19, 27, 28, 5, '#d8dce0', 1.2),
  can_beans: can('#a8acb0', '#c85a2a') + Cn(14, 16, 1.4, '#f0d8a0') + Cn(18, 17, 1.4, '#f0d8a0'),
  water_bottle: P('M13 3 L19 3 L19 8 C24 10 24 13 24 16 L24 27 C24 29 8 29 8 27 L8 16 C8 13 8 10 13 8 Z', '#8ac4e8') + Pn('M9.6 17 L22.4 17 L22.4 27 C20 28 12 28 9.6 27Z', '#3a8ac8') + R(12, 2, 8, 3, '#4a4a4a', 1),
  medkit: R(4, 9, 24, 18, '#e8e4dc', 2) + P('M12 9 L12 6 L20 6 L20 9', 'none') + Pn('M14 12 h4 v5 h5 v4 h-5 v5 h-4 v-5 h-5 v-4 h5z', '#d03a30'),
  bandage: `<ellipse cx="11" cy="16" rx="6" ry="9" fill="#efe8dc" ${sw}/>` + P('M11 7 L25 9 L25 23 L11 25', '#e8e0d2') + `<ellipse cx="11" cy="16" rx="2.4" ry="4" fill="#c8bfb0" ${sw}/>` + Pn('M18 13 h3 v2 h-3z', '#c03030'),
  burlap_shirt: shirt('#b59a6a'),
  burlap_pants: pants('#a8905e'),
  burlap_shoes: boots('#b59a6a'),
  hide_hood: hood('#8a5a3a'),
  hide_vest: P('M10 5 L6 9 L6 27 L15 27 L15 12 Z M22 5 L26 9 L26 27 L17 27 L17 12 Z', '#8a5a3a') + Ci(13, 18, 0.8, '#ddd') + Ci(13, 23, 0.8, '#ddd'),
  hide_pants: pants('#7a4e32'),
  hide_boots: boots('#7a4e32', '#2a1a10'),
  metal_mask: P('M7 6 L25 6 L26 18 C26 24 21 28 16 28 C11 28 6 24 6 18 Z', '#9a9ca0') + Pn('M9 13 h6 v2.5 h-6z M17 13 h6 v2.5 h-6z', '#1b130c') + P('M11 21 h10 M12 24 h8', 'none') + Ci(8, 8, 0.7, '#555') + Ci(24, 8, 0.7, '#555'),
  metal_plate: P('M9 5 L6 8 L6 27 L26 27 L26 8 L23 5 C21 8 11 8 9 5 Z', '#9a9ca0') + P('M6 15 h20 M6 21 h20', 'none', 'stroke-opacity=".45"') + Ci(9, 11, 0.8, '#555') + Ci(23, 11, 0.8, '#555'),
  rock: rockShape('#8a857e'),
  torch: handle(9, 29, 18, 12) + R(15, 9, 6, 6, '#b8a070', 1, 'transform="rotate(28 18 12)"') + flame(19, 10, 0.85),
  hatchet: handle(8, 29, 20, 5) + P('M17 6 L26 3 C29 8 28 14 24 15 L19 12 Z', '#9a958e'),
  pickaxe: handle(8, 29, 18, 7) + P('M4 11 C10 3 22 2 29 8 L27 10 C21 6 13 7 7 13 Z', '#9a958e'),
  spear: L(4, 29, 25, 7, O, 4) + L(4, 29, 25, 7, '#9c6a3c', 2.2) + P('M23 9 L24 4 L30 2 L28 8 Z', '#d8d0c0') + P('M21 11 L23 9 L25 11', 'none'),
  bow: P('M8 3 C24 8 24 24 8 29', 'none', 'stroke="#1b130c" stroke-width="5"') + P('M8 3 C24 8 24 24 8 29', 'none', 'stroke="#9c6a3c" stroke-width="3"') + L(8, 3, 8, 29, '#e8e0d0', 1.2) + L(9, 16, 28, 16, O, 1.6) + P('M28 16 L25 14 L25 18 Z', '#9aa0a8'),
  hatchet_metal: handle(8, 29, 20, 5, '#5a4a3a') + P('M17 6 L26 3 C29 8 28 14 24 15 L19 12 Z', '#c8d0d8') + P('M25 4 C27 8 27 12 24 14', 'none', 'stroke="#fff" stroke-opacity=".6" stroke-width="1"'),
  pickaxe_metal: handle(8, 29, 18, 7, '#5a4a3a') + P('M4 11 C10 3 22 2 29 8 L27 10 C21 6 13 7 7 13 Z', '#c8d0d8'),
  machete: P('M10 21 L26 4 C29 3 30 6 28 8 L14 25 Z', '#c8ccd0') + handle(4, 29, 10, 22, '#3a2a20') + L(9, 20, 15, 26, O, 3),
  pistol: P('M4 9 L27 9 L27 15 L14 15 L13 18 L11 18 L10 27 L4 27 L6 15 L4 15 Z', '#4a4c50') + R(24, 7, 3, 2, '#2a2a2a', 0.5) + P('M11 15 L11 19 L14 19', 'none'),
  shotgun: gunBody(30, '#4a4c50') + R(14, 15, 9, 3, '#6b4a2b', 1),
  animal_fat: P('M6 20 C6 12 12 9 17 10 C24 11 27 16 26 21 C25 26 18 27 12 26 C8 25 6 23 6 20 Z', '#f0e0b0') + Pn('M11 15 c2 -2 5 -2 7 -1', '#fff8e0'),
  lowgrade: R(8, 7, 16, 21, '#c83a2a', 2) + R(12, 3, 6, 4, '#3a3c40', 1) + R(11, 13, 10, 8, '#f0d040', 1) + Pn('M16 14 c-2 3 -3 4 -1 6 c1 1 3 0 2 -2 c0 -1 0 -2 -1 -4z', '#c83a2a'),
  minicopter: P('M6 18 C6 12 12 10 17 11 C21 12 22 16 21 20 L8 21 Z', '#c8a23a') + P('M13 12 C14 9 18 10 19 13 Z', '#7ab0d0') + L(21, 16, 30, 15, O, 3) + L(21, 16, 30, 15, '#c8a23a', 1.6) + L(2, 7, 28, 7, O, 2.4) + L(15, 7, 15, 11, O, 2) + L(5, 25, 22, 25, O, 2) + L(9, 21, 9, 25) + L(18, 21, 18, 25),
  hazmat: P('M10 6 L6 8 L3 14 L7 16 L9 13 L9 27 L23 27 L23 13 L25 16 L29 14 L26 8 L22 6 C20 9 12 9 10 6 Z', '#e8c830') + Ci(16, 17, 4, '#2a2a2a') + Pn('M16 17 l-3.4 -2 a4 4 0 0 1 6.8 0z M16 17 l3.4 2 a4 4 0 0 1 -3.4 2z M16 17 l-3.4 2 a4 4 0 0 0 3.4 2z', '#e8c830') + Cn(16, 17, 1, '#2a2a2a'),
  keycard: R(4, 8, 24, 16, '#3a8ad0', 2) + R(7, 11, 7, 6, '#e8e8e8', 1) + R(4, 18, 24, 3, '#2a2a2a', 0) + Pn('M17 12 h8 v1.5 h-8z M17 15 h6 v1.5 h-6z', '#e8f0ff'),
  rad_pills: R(8, 6, 16, 22, '#e8e8e8', 3) + R(8, 6, 16, 6, '#3a8a3a', 2) + Ci(16, 19, 4, '#e8c830') + Cn(16, 19, 1.3, '#2a2a2a'),
  double_door: R(3, 3, 13, 26, '#b08860', 1) + R(16, 3, 13, 26, '#b08860', 1) + Ci(12, 16, 1.2, '#333') + Ci(19, 16, 1.2, '#333'),
  double_door_metal: R(3, 3, 13, 26, '#a8a8a8', 1) + R(16, 3, 13, 26, '#a8a8a8', 1) + Ci(12, 16, 1.2, '#333') + Ci(19, 16, 1.2, '#333') + P('M5 8 h9 M18 8 h9', 'none', 'stroke-opacity=".4"'),
  garage_door: R(3, 4, 26, 25, '#8a9098', 1) + [9, 14, 19, 24].map((y) => L(4, y, 28, y, O, 1.2)).join('') + R(14, 25, 4, 2, '#2a2a2a', 0.5),
  shutter: R(4, 5, 11, 23, '#a07040', 1) + R(17, 5, 11, 23, '#a07040', 1) + [9, 13, 17, 21, 25].map((y) => L(5, y, 14, y, '#6a4428', 1.2) + L(18, y, 27, y, '#6a4428', 1.2)).join(''),
  window_bars: R(4, 4, 24, 24, 'none', 1, 'stroke="#4a4c50" stroke-width="2.5"') + [10, 16, 22].map((x) => L(x, 5, x, 27, '#4a4c50', 2.5)).join('') + L(5, 16, 27, 16, '#4a4c50', 2),
  large_furnace: P('M6 29 L8 9 L24 9 L26 29 Z', '#8a8680') + R(11, 3, 10, 6, '#7a7670', 1) + R(11, 19, 10, 7, '#2a2622', 1) + Pn('M13 25 c1 -4 3 -2 3 -5 c2 2 3 3 3 5z', '#ffa23a'),
  bbq: R(4, 9, 24, 7, '#3a3c40', 2) + L(8, 16, 6, 29) + L(24, 16, 26, 29) + L(4, 12, 28, 12, '#8a8c90', 1) + Pn('M9 9 c1 -4 3 -2 3 -5 c2 2 2 3 2 5z M17 9 c1 -4 3 -2 3 -5 c2 2 2 3 2 5z', '#ffa23a'),
  lantern: R(10, 10, 12, 15, '#ffe08a', 2) + R(9, 25, 14, 3, '#3a3c40', 1) + P('M9 10 L16 4 L23 10 Z', '#3a3c40') + P('M13 4 C13 1 19 1 19 4', 'none') + Ci(16, 17, 3, '#ffb040'),
  bed: R(2, 15, 28, 7, '#8a5a32', 1) + R(3, 12, 26, 5, '#e8e0d0', 1.5) + R(13, 11, 16, 6, '#3a6aa0', 1.5) + R(4, 10, 7, 4, '#f4f0e8', 1.5) + L(3, 22, 3, 27) + L(29, 22, 29, 27),
  table: R(2, 10, 28, 4, '#a06a3a', 1) + L(5, 14, 5, 28, O, 3) + L(27, 14, 27, 28, O, 3) + L(5, 14, 5, 28, '#8a5a32', 1.6) + L(27, 14, 27, 28, '#8a5a32', 1.6),
  chair: R(9, 4, 14, 12, '#a06a3a', 1) + R(7, 16, 18, 4, '#8a5a32', 1) + L(9, 20, 8, 29, O, 2.5) + L(23, 20, 24, 29, O, 2.5),
  rug: R(3, 7, 26, 18, '#b84a2a', 1.5) + R(7, 11, 18, 10, '#e8d8b0', 1) + R(11, 14, 10, 4, '#3a6aa0', 0.5) + P('M3 9 h-2 M3 13 h-2 M3 17 h-2 M3 21 h-2 M29 9 h2 M29 13 h2 M29 17 h2 M29 21 h2', 'none'),
  locker: R(6, 3, 20, 26, '#7a7e84', 1) + L(16, 3, 16, 29) + [7, 9, 11].map((y) => L(9, y, 13, y, O, 1) + L(19, y, 23, y, O, 1)).join('') + R(13, 15, 2, 4, '#2a2a2a', 0.4) + R(17, 15, 2, 4, '#2a2a2a', 0.4),
  fridge: R(7, 2, 18, 28, '#e8e8e0', 2) + L(7, 12, 25, 12) + R(20, 5, 2, 5, '#5a5c60', 0.5) + R(20, 15, 2, 8, '#5a5c60', 0.5),
  shotgun_trap: L(16, 18, 16, 29, O, 3.5) + L(16, 18, 16, 29, '#8a5a32', 2) + R(9, 11, 12, 7, '#8a5a32', 1) + R(18, 13, 12, 3, '#3a3c40', 0.8) + L(10, 29, 22, 29, O, 2.5),
  sam_site: P('M4 29 L8 22 L24 22 L28 29 Z', '#3a3c40') + R(10, 14, 12, 8, '#56603e', 1) + P('M12 14 L22 3 L26 6 L16 17 Z', '#56603e') + Ci(24, 4.5, 2, '#2a2a2a'),
  sam_ammo: P('M4 16 L10 12 L24 12 L29 16 L24 20 L10 20 Z', '#56603e') + P('M24 12 L29 16 L24 20 Z', '#e8e8e8') + P('M4 16 L2 10 L8 13 M4 16 L2 22 L8 19', '#3a3c40'),
  revolver: P('M4 10 L24 10 L24 14 L16 14 L16 17 L12 17 L10 27 L5 27 L8 14 L4 14 Z', '#5a5c60') + Ci(15, 15, 3.4, '#3a3c40') + R(22, 8, 2, 2, '#2a2a2a', 0.3),
  smg: P('M3 11 L26 11 L26 15 L18 15 L17 25 L13 25 L13 15 L9 15 L8 20 L4 20 L5 15 L3 15 Z', '#3a3c40') + R(26, 12, 4, 2, '#2a2a2a', 0.4) + R(14, 15, 3, 9, '#2a2a2a', 0.6),
  ak: gunBody(30, '#3a3c40', '#8a5a2a') + P('M16 16 C17 20 18 23 21 25 L23 23 C21 21 20 19 20 16 Z', '#2a2a2a') + R(20, 12, 8, 4, '#8a5a2a', 0.8),
  sniper: gunBody(31, '#4a5a3a', '#5a4a2a') + R(9, 6, 13, 4, '#1e1e1e', 1.5) + Ci(9, 8, 2, '#6aa0d0') + L(10, 10, 10, 12) + L(20, 10, 20, 12),
  crossbow: R(4, 14, 24, 4, '#7a4a28', 1) + P('M22 4 C26 10 26 22 22 28', 'none', 'stroke="#3a3c40" stroke-width="3"') + P('M22 4 L12 16 L22 28', 'none', 'stroke="#d8d0b0" stroke-width="1"') + R(8, 18, 3, 7, '#5a3a20', 0.6),
  rocket_launcher: R(2, 11, 28, 7, '#4a5a3a', 2) + R(10, 18, 3, 7, '#2a2a2a', 0.6) + R(17, 18, 3, 5, '#2a2a2a', 0.6) + R(8, 7, 6, 4, '#2a2a2a', 1) + Ci(29, 14.5, 2.4, '#2a2a2a'),
  rocket: P('M4 16 L10 12 L24 12 L29 16 L24 20 L10 20 Z', '#c8c8c0') + P('M24 12 L29 16 L24 20 Z', '#c83a2a') + P('M4 16 L2 10 L8 13 M4 16 L2 22 L8 19', '#5a5c60'),
  grenade: Ci(16, 19, 9, '#4a6a3a') + P('M10 15 h12 M9 20 h14 M11 25 h10', 'none', 'stroke-opacity=".4"') + R(13, 6, 6, 5, '#7a7c80', 1) + P('M19 8 C24 7 26 10 24 13', 'none', 'stroke="#c8c8c8"') + Ci(24, 13, 1.6, '#c8c8c8'),
  workbench2: R(3, 11, 26, 4, '#7a7e84', 1) + P('M6 15 L6 28 M26 15 L26 28', 'none', 'stroke-width="3"') + R(5, 20, 22, 2, '#5a5e64', 0.5) + R(16, 3, 10, 8, '#3a6aa0', 1) + Pn('M19 5 h4 v1.5 h-4z M19 8 h4 v1.5 h-4z', '#e8e8e8'),
  workbench3: R(3, 11, 26, 4, '#4a4c50', 1) + P('M6 15 L6 28 M26 15 L26 28', 'none', 'stroke-width="3"') + R(5, 20, 22, 2, '#3a3c40', 0.5) + R(15, 2, 12, 9, '#c84a2a', 1) + Pn('M17 4 h3 v5 h-3z M21.5 4 h3 v5 h-3z', '#ffd84a'),
  beartrap: P('M3 22 C3 12 29 12 29 22 Z', '#7a7c80') + P('M5 22 l2 -4 l2 4 l2 -5 l2 5 l2 -5 l2 5 l2 -5 l2 5 l2 -4 l2 4', 'none', 'stroke="#d8d8d8"') + R(2, 22, 28, 4, '#5a5c60', 1) + Ci(16, 24, 2, '#c83a2a'),
  landmine: P('M4 22 C4 16 28 16 28 22 L28 24 L4 24 Z', '#5a6a4a') + R(13, 12, 6, 5, '#3a3c40', 1) + Ci(16, 12, 2, '#c83a2a') + P('M8 20 h16', 'none', 'stroke-opacity=".4"'),
  barricade: R(2, 20, 28, 4, '#7a4a28', 1) + P('M4 22 L10 6 M12 22 L16 6 M20 22 L22 6 M28 22 L28 6', 'none', 'stroke="#8a5a32" stroke-width="3"') + P('M8 6 l2 -3 l2 3 M14 6 l2 -3 l2 3 M20 6 l2 -3 l2 3 M26 6 l2 -3 l2 3', '#c8c0a0'),
  wall_high_wood: [3, 9, 15, 21, 27].map((x) => P(`M${x - 3} 30 L${x - 3} 6 L${x} 2 L${x + 3} 6 L${x + 3} 30 Z`, '#8a5a32')).join('') + R(1, 12, 30, 2.5, '#5a3a20', 0.4) + R(1, 22, 30, 2.5, '#5a3a20', 0.4),
  wall_high_stone: R(2, 3, 28, 27, '#8a8680', 1) + P('M2 9 h28 M2 16 h28 M2 23 h28 M10 3 v6 M20 9 v7 M8 16 v7 M22 16 v7 M14 23 v7', 'none', 'stroke-opacity=".55"') + P('M2 3 l3 -2 l3 2 l3 -2 l3 2 l3 -2 l3 2 l3 -2 l3 2 l3 -2 l3 2', 'none'),
  ladder: P('M9 2 L9 30 M23 2 L23 30', 'none', 'stroke="#8a5a32" stroke-width="3.5"') + [6, 12, 18, 24].map((y) => L(9, y, 23, y, '#a06a3a', 2.5)).join(''),
  autoturret: R(10, 22, 12, 7, '#4a4c50', 1) + R(14, 16, 4, 6, '#3a3c40', 0.5) + R(7, 9, 14, 8, '#5a5c60', 1.5) + R(21, 11, 9, 3, '#2a2a2a', 0.5) + Ci(12, 13, 1.6, '#e83a2a'),
  double_barrel: gunBody(30, '#4a4c50', '#7a4a28') + L(8, 13, 30, 13, '#2a2a2a', 1) + R(12, 16, 3, 2, '#7a4a28', 0.4),
  semi_rifle: gunBody(30, '#2c2e30', '#3a3c40') + R(16, 16, 4, 6, '#2a2a2a', 0.6) + R(10, 9, 6, 3, '#2a2a2a', 0.8),
  thompson: P('M3 11 L27 11 L27 15 L18 15 L17 23 L13 23 L13 15 L9 15 L8 20 L4 20 L5 15 L3 15 Z', '#6b4a2b') + Ci(15, 20, 4, '#2a2a2a') + R(20, 11, 7, 4, '#3a3c40', 0.5),
  python: P('M3 10 L26 10 L26 14 L16 14 L16 17 L12 17 L10 27 L5 27 L8 14 L3 14 Z', '#a0a4aa') + Ci(15, 15, 3.6, '#5a5c60') + R(6, 8, 20, 2, '#7a7e84', 0.5),
  lmg: gunBody(31, '#1f2022', '#2a2a2a') + R(13, 16, 8, 8, '#4a5a3a', 1) + P('M27 16 L25 24 M29 16 L31 24', 'none') + R(9, 8, 8, 3, '#2a2a2a', 0.8),
  molotov: P('M12 12 L12 27 C12 29 20 29 20 27 L20 12 Z', '#6a8a3a') + R(14, 6, 4, 6, '#6a8a3a', 0.5) + P('M16 6 C12 3 14 1 16 0 C18 2 20 3 16 6 Z', '#ff8a30'),
  syringe: P('M6 26 L22 10 L25 13 L9 29 Z', '#d8eef4') + P('M10 22 L20 12 L22 14 L12 24 Z', '#c83a2a') + L(22, 10, 27, 5, O, 2) + L(25, 3, 29, 7) + L(4, 28, 7, 25),
  blueprint: R(4, 5, 24, 22, '#3a6ad0', 1.5) + P('M8 21 L14 11 L20 21 Z M10 18 h8 M22 9 h3 M22 13 h3', 'none', 'stroke="#e8f0ff" stroke-width="1.2"') + P('M4 5 C8 8 8 24 4 27', 'none'),
  research_table: R(3, 14, 26, 3, '#7a7e84', 1) + L(6, 17, 6, 29, O, 2.5) + L(26, 17, 26, 29, O, 2.5) + R(15, 4, 11, 8, '#2a2c30', 1) + R(16.5, 5.5, 8, 5, '#4ab0ff', 0.5) + Ci(9, 10, 3, '#3a6ad0'),
  solar_panel: P('M3 19 L9 7 L29 7 L23 19 Z', '#1c2c5a') + P('M6 13 L26 13 M13 7 L9 19 M19 7 L16 19 M25 7 L23 19', 'none', 'stroke="#6a8ad0" stroke-width="1"') + L(16, 19, 16, 29, O, 2.5) + L(10, 29, 22, 29),
  wind_turbine: L(16, 13, 16, 30, O, 3) + L(16, 13, 16, 30, '#e8e8e0', 1.6) + P('M16 12 L14 1 L18 1 Z', '#e8e8e0') + P('M16 12 L6 19 L4 16 Z', '#e8e8e0') + P('M16 12 L26 19 L28 16 Z', '#e8e8e0') + Ci(16, 12, 2, '#9a9c9e'),
  generator: R(3, 10, 26, 16, '#c84a2a', 2) + R(6, 13, 9, 9, '#3a3c40', 1) + Ci(10.5, 17.5, 3, '#7a7e84') + R(18, 13, 8, 3, '#2a2a2a', 0.5) + R(20, 6, 3, 4, '#3a3c40', 0.5) + Cn(22, 20, 1.6, '#3aff5a'),
  battery: R(6, 7, 20, 22, '#3a6aa0', 2) + R(9, 4, 4, 3, '#c83a2a', 0.5) + R(19, 4, 4, 3, '#3a3c40', 0.5) + R(10, 14, 12, 4, '#3aff5a', 0.8) + P('M15 21 l3 0 l-2 4 l3 0', 'none', 'stroke="#ffe060"'),
  battery_small: R(9, 11, 14, 16, '#3a6aa0', 2) + R(11, 8, 3, 3, '#c83a2a', 0.5) + R(18, 8, 3, 3, '#3a3c40', 0.5) + R(12, 16, 8, 3, '#3aff5a', 0.8),
  elamp: L(16, 12, 16, 29, O, 2.5) + L(10, 29, 22, 29, O, 3) + P('M8 12 L12 4 L20 4 L24 12 Z', '#7a7e84') + Ci(16, 13, 3.5, '#ffe08a'),
  searchlight: L(16, 18, 16, 29, O, 2.5) + L(9, 29, 23, 29, O, 3) + P('M7 8 L20 5 L22 16 L9 19 Z', '#5a5c60') + P('M20 5 L22 16 L30 14 L28 4 Z', '#ffe08a'),
  heater: R(4, 8, 24, 16, '#d8d4c8', 2) + R(7, 11, 18, 10, '#c83a2a', 1) + P('M10 13 v6 M14 13 v6 M18 13 v6 M22 13 v6', 'none', 'stroke="#ffb060"') + L(7, 24, 7, 28) + L(25, 24, 25, 28),
  electric_furnace: R(5, 4, 22, 25, '#9a9c9e', 2) + R(9, 14, 14, 9, '#3a3c40', 1) + R(11, 16, 10, 5, '#ff8a30', 0.5) + P('M14 6 l3 0 l-2 4 l3 0', 'none', 'stroke="#ffe060" stroke-width="1.4"'),
  water_purifier: R(8, 6, 16, 22, '#3a6aa0', 4) + P('M16 11 C13 15 12 17 12 19 C12 22 20 22 20 19 C20 17 19 15 16 11 Z', '#9ad0f0') + R(24, 18, 5, 2, '#7a7e84', 0.5),
  elec_switch: R(9, 4, 14, 24, '#3a3c40', 2) + R(12, 8, 8, 16, '#2a2a2a', 1) + R(13, 9, 6, 7, '#3aff5a', 1),
  refinery: R(8, 8, 12, 20, '#9a9c9e', 3) + R(10, 3, 3, 5, '#3a3c40', 0.5) + L(20, 14, 27, 10, O, 2.5) + R(23, 20, 7, 8, '#c84a2a', 1) + R(11, 22, 6, 3, '#ff8a30', 0.5),
  crude_oil: R(9, 6, 14, 22, '#2a2a2a', 2) + P('M9 11 h14 M9 23 h14', 'none', 'stroke="#555"') + P('M16 13 C14 16 13 17 13 19 C13 21 19 21 19 19 C19 17 18 16 16 13 Z', '#6a5a2a'),
  flame_turret: R(11, 12, 10, 16, '#c84a2a', 3) + R(14, 8, 4, 4, '#3a3c40', 0.5) + L(18, 10, 25, 10, O, 2.5) + P('M25 10 C28 6 31 9 30 10 C31 11 28 14 25 10 Z', '#ff8a30'),
  saddle: P('M4 16 C8 10 24 10 28 16 L26 20 C20 17 12 17 6 20 Z', '#7a4a28') + P('M10 14 C12 9 14 9 15 12', 'none', 'stroke-width="2.5"') + L(16, 19, 16, 27, O, 1.6) + R(13, 26, 6, 3, '#9a9c9e', 1),
  horse_dung: Ci(12, 21, 6, '#5a3a1a') + Ci(20, 21, 5, '#4a2e14') + Ci(16, 15, 5, '#6a4520'),
  car: P('M3 20 L5 13 L10 12 L13 7 L23 7 L26 12 L29 14 L29 21 Z', '#c84a2a') + P('M14 9 L22 9 L24 12 L12 12 Z', '#9ad0f0') + Ci(9, 22, 3.5, '#2a2a2a') + Ci(23, 22, 3.5, '#2a2a2a'),
  seed_berry: seedPack('#3a2a6a', '#6a4aa0'),
  berry: Ci(11, 18, 5, '#3a2a6a') + Ci(20, 17, 5, '#4a3080') + Ci(16, 23, 5, '#2e2058') + P('M15 12 C16 8 18 6 21 6', 'none', 'stroke="#3f6a2a" stroke-width="2"'),
  fish_trap: P('M4 10 C4 6 28 6 28 10 L28 24 C28 28 4 28 4 24 Z', 'none', 'stroke="#8a5a32" stroke-width="2"') + P('M4 14 h24 M4 19 h24 M10 7 v20 M16 6 v22 M22 7 v20', 'none', 'stroke="#8a5a32" stroke-width="1.2"') + P('M13 16 C16 13 20 14 21 17 C20 20 16 21 13 18 Z', '#7a9ab0'),
  rifle: gunBody(30, '#3e4a3a') + R(10, 8, 9, 3.5, '#2a2a2a', 1) + P('M18 16 L19 22 L21 22 L21 16', '#2a2a2a'),
  // v0.17
  hq_ore: rockShape('#6a7078', [[10, 15, '#8ae0ff'], [19, 11, '#d0f4ff'], [20, 20, '#8ae0ff'], [12, 21, '#d0f4ff']]),
  hqm: P('M3 21 L9 15 L23 15 L29 21 L25 26 L7 26 Z', '#8fa6b4') + P('M9 15 L12 20 L20 20 L23 15 M12 20 L7 26 M20 20 L25 26', 'none', 'stroke-opacity=".45"') + P('M9 12 L13 7 L21 7 L24 12 Z', '#c4dbe6') + P('M22 4 L23 6.5 L25.5 7.5 L23 8.5 L22 11 L21 8.5 L18.5 7.5 L21 6.5 Z', '#ffffff', 'stroke-width=".6"'),
  door_armored: R(7, 3, 18, 26, '#5c666e', 1) + R(10, 6, 12, 7, '#46505a', 0.5) + R(10, 19, 12, 7, '#46505a', 0.5) + R(7, 14.5, 18, 3, '#e0b040', 0.3) + [[9, 5], [23, 5], [9, 27], [23, 27]].map(([x, y]) => Cn(x, y, 1, '#c8ccd0')).join('') + Ci(21, 16, 1.6, '#2a2a2a'),
  repair_bench: R(3, 15, 26, 4, '#7a8086', 1) + P('M6 19 L6 28 M26 19 L26 28', 'none', 'stroke-width="3"') + R(5, 23, 22, 2, '#5a5e64', 0.5) + P('M8 4 C5 5 5 10 8 11 L15 14 L17 12 L12 8 L14 5 C12 3 10 3 8 4 Z', '#c8ccd0') + R(20, 8, 6, 7, '#c83a2a', 1),
  hqm_mask: P('M6 7 L26 7 L27 18 C27 24 21 29 16 29 C11 29 5 24 5 18 Z', '#7d929e') + P('M16 7 L16 29 M5 18 L12 20 M27 18 L20 20', 'none', 'stroke-opacity=".5"') + Pn('M8 13 h6.5 v2.6 h-6.5z M17.5 13 h6.5 v2.6 h-6.5z', '#0f1418') + R(9, 3, 14, 4, '#5d6f7a', 1),
  hqm_plate: P('M8 4 L13 4 C14 7 18 7 19 4 L24 4 L28 9 L26 28 L6 28 L4 9 Z', '#7d929e') + P('M16 7 L16 28 M6 14 L26 14 M7 21 L25 21', 'none', 'stroke-opacity=".5"') + Pn('M9 9 h4 v3 h-4z M19 9 h4 v3 h-4z', '#a8bcc6'),
  ammo_pistol_hv: bullet(7, 8, 16, '#c8a040', '#6ad0ff') + bullet(14, 10, 16, '#c8a040', '#6ad0ff') + bullet(21, 8, 16, '#c8a040', '#6ad0ff'),
  ammo_pistol_inc: bullet(7, 8, 16, '#c8a040', '#ff5a1a') + bullet(14, 10, 16, '#c8a040', '#ff5a1a') + bullet(21, 8, 16, '#c8a040', '#ff5a1a'),
  ammo_rifle_hv: bullet(6, 4, 24, '#c8a040', '#6ad0ff') + bullet(14, 4, 24, '#c8a040', '#6ad0ff') + bullet(22, 4, 24, '#c8a040', '#6ad0ff'),
  ammo_rifle_inc: bullet(6, 4, 24, '#c8a040', '#ff5a1a') + bullet(14, 4, 24, '#c8a040', '#ff5a1a') + bullet(22, 4, 24, '#c8a040', '#ff5a1a'),
  ammo_rifle_exp: bullet(6, 4, 24, '#8a8e92', '#d02a1a') + bullet(14, 4, 24, '#8a8e92', '#d02a1a') + bullet(22, 4, 24, '#8a8e92', '#d02a1a') + Pn('M6 17 h4 v2 h-4z M14 17 h4 v2 h-4z M22 17 h4 v2 h-4z', '#f0d030'),
  ammo_shell_slug: R(5, 10, 8, 17, '#3a7a4a', 1.5) + R(5, 23, 8, 4, '#c8a040', 0.6) + R(16, 6, 8, 17, '#3a7a4a', 1.5) + R(16, 19, 8, 4, '#c8a040', 0.6) + Ci(20, 6.5, 3, '#9aa0a8'),
  ammo_shell_inc: R(5, 10, 8, 17, '#e07a1a', 1.5) + R(5, 23, 8, 4, '#c8a040', 0.6) + R(16, 6, 8, 17, '#e07a1a', 1.5) + R(16, 19, 8, 4, '#c8a040', 0.6) + Pn('M7 13 h4 v6 h-4z M18 9 h4 v6 h-4z', '#ffd84a'),
  arrow_hv: L(6, 26, 25, 7, O, 3.2) + L(6, 26, 25, 7, '#c8ccd0', 1.6) + P('M25 7 L20 8 L29 3 L24 12 Z', '#6ad0ff') + P('M6 26 L4 22 L9 23 Z M6 26 L10 28 L9 23 Z', '#3a8ac8'),
  arrow_fire: L(6, 26, 23, 9, O, 3.2) + L(6, 26, 23, 9, '#c0965e', 1.6) + flame(24, 14, 0.8) + P('M6 26 L4 22 L9 23 Z M6 26 L10 28 L9 23 Z', '#e8e0d0'),
  rocket_hv: P('M4 16 L10 13 L24 13 L30 16 L24 19 L10 19 Z', '#d8dce0') + P('M24 13 L30 16 L24 19 Z', '#3a9ae0') + P('M4 16 L1 9 L9 13.5 M4 16 L1 23 L9 18.5', '#3a4a5a'),
  rocket_inc: P('M4 16 L10 12 L24 12 L29 16 L24 20 L10 20 Z', '#8a8a80') + P('M24 12 L29 16 L24 20 Z', '#ff7a1a') + P('M4 16 L2 10 L8 13 M4 16 L2 22 L8 19', '#5a5c60') + Pn('M13 12.8 h4 v6.4 h-4z', '#ffb030'),
  smoke_grenade: R(11, 9, 10, 19, '#7a8a90', 2) + R(11, 15, 10, 5, '#e8e8e8', 0.4) + R(13, 5, 6, 4, '#5a5c60', 1) + P('M19 6 C24 5 26 8 24 12', 'none', 'stroke="#c8c8c8"') + Ci(6, 8, 3.4, '#c8ccd2') + Ci(4, 14, 2.6, '#d8dce2'),
  flashbang: R(11, 9, 10, 19, '#9aa0a8', 2) + R(11, 13, 10, 3, '#f0d030', 0.3) + R(11, 21, 10, 3, '#f0d030', 0.3) + R(13, 5, 6, 4, '#5a5c60', 1) + P('M4 4 L7 9 M2 11 L7 12 M28 4 L25 9 M30 11 L25 12', 'none', 'stroke="#ffe86a" stroke-width="2"'),
  nvg: P('M3 9 C8 5 24 5 29 9 L28 14 L4 14 Z', '#4a4e44') + R(5, 12, 9, 11, '#2c302a', 2) + R(18, 12, 9, 11, '#2c302a', 2) + Ci(9.5, 20, 4.2, '#3ad05a') + Ci(22.5, 20, 4.2, '#3ad05a') + Cn(8.3, 18.6, 1.2, '#c8ffd0') + Cn(21.3, 18.6, 1.2, '#c8ffd0'),
  binoculars: P('M5 8 L13 8 L14 25 L3 25 Z', '#3c4436') + P('M27 8 L19 8 L18 25 L29 25 Z', '#3c4436') + R(13, 11, 6, 6, '#2a2e26', 1) + R(5, 5, 8, 3, '#1e221a', 1) + R(19, 5, 8, 3, '#1e221a', 1) + `<ellipse cx="8.5" cy="25" rx="5" ry="2.6" fill="#7ab0d0" ${sw}/><ellipse cx="23.5" cy="25" rx="5" ry="2.6" fill="#7ab0d0" ${sw}/>`,
  ammo_pistol: bullet(7, 8, 16) + bullet(14, 10, 16) + bullet(21, 8, 16),
  ammo_shell: R(5, 10, 8, 17, '#c83a2a', 1.5) + R(5, 23, 8, 4, '#c8a040', 0.6) + R(16, 6, 8, 17, '#c83a2a', 1.5) + R(16, 19, 8, 4, '#c8a040', 0.6),
  ammo_rifle: bullet(6, 4, 24, '#c8a040', '#9a5a30') + bullet(14, 4, 24, '#c8a040', '#9a5a30') + bullet(22, 4, 24, '#c8a040', '#9a5a30'),
  hammer: handle(8, 29, 18, 10) + R(10, 3, 16, 8, '#8a8a8a', 1.5, 'transform="rotate(30 18 7)"'),
  plan: P('M5 4 L23 4 L27 8 L27 28 L5 28 Z', '#2a5d9a') + P('M23 4 L23 8 L27 8', '#8ab0d8') + P('M9 10 h12 v10 h-12z M9 15 h12 M15 10 v10', 'none', 'stroke="#d8e8f8" stroke-width="1.2"') + P('M9 24 h8', 'none', 'stroke="#d8e8f8"'),
  campfire: L(5, 27, 27, 21, O, 4.4) + L(5, 27, 27, 21, '#8a5a32', 2.6) + L(5, 21, 27, 27, O, 4.4) + L(5, 21, 27, 27, '#9c6a3c', 2.6) + flame(16, 24, 1.15),
  box: R(4, 9, 24, 17, '#a8743e', 1.5) + P('M4 14 h24 M4 20 h24', 'none', 'stroke-opacity=".4"') + R(13, 12, 6, 5, '#5a5a5a', 1),
  box_large: R(2, 8, 28, 19, '#8a6238', 1.5) + P('M2 13 h28', 'none') + P('M9 8 v19 M23 8 v19', 'none', 'stroke-opacity=".4"') + R(13, 11, 6, 5, '#8a8a8a', 1) + R(2, 8, 28, 3, '#7a7a7a', 1),
  door: R(8, 3, 16, 26, '#9c6a3c', 1) + P('M12 3 v26 M16 3 v26 M20 3 v26', 'none', 'stroke-opacity=".3"') + P('M8 10 L24 22', 'none', 'stroke-opacity=".5"') + Ci(21, 16, 1.4, '#c8a040'),
  door_metal: R(8, 3, 16, 26, '#9a9ca0', 1) + R(11, 6, 10, 8, '#8a8c90', 0.5) + R(11, 17, 10, 9, '#8a8c90', 0.5) + Ci(21, 16, 1.4, '#3a3a3a'),
  furnace: P('M5 28 L7 12 C7 6 25 6 25 12 L27 28 Z', '#8a8580') + R(13, 2, 6, 6, '#6a6560', 1) + P('M11 28 L11 21 C11 17 21 17 21 21 L21 28', '#3a2a20') + flame(16, 27, 0.6) + P('M7 18 h4 M21 14 h4 M7 24 h3', 'none', 'stroke-opacity=".35"'),
  workbench: R(3, 11, 26, 4, '#9c6a3c', 1) + P('M6 15 L6 28 M26 15 L26 28', 'none', 'stroke-width="3"') + R(5, 20, 22, 2, '#8a5a32', 0.5) + R(18, 6, 7, 5, '#7a7e84', 1) + R(20, 4, 3, 2, '#5a5e64', 0.5),
  bomb_can: can('#a8acb0', '#3a6a3a') + P('M16 6 C16 3 19 2 21 4', 'none', 'stroke="#c8a070"') + Cn(21.5, 3.5, 1.8, '#ffb040'),
  satchel: P('M6 12 L26 12 L27 27 L5 27 Z', '#6b5a3a') + P('M6 12 C6 6 26 6 26 12', 'none', 'stroke-width="2.2"') + R(8, 16, 16, 6, '#8a7a50', 1) + Ci(13, 19, 2, '#c03a2a') + P('M24 12 C26 8 29 8 29 5', 'none', 'stroke="#c8a070"') + Cn(29, 4.5, 1.6, '#ffb040'),
  c4: R(3, 10, 26, 14, '#d8d0b0', 1.5) + R(5, 13, 10, 8, '#c8c0a0', 1) + R(18, 13, 8, 5, '#2a2a2a', 0.8) + Cn(20, 15.5, 1, '#ff3020') + Cn(24, 15.5, 1, '#40d040') + P('M15 17 C16 21 19 22 21 21', 'none', 'stroke="#c83a2a"'),
  boat: P('M2 16 L30 16 L26 25 L7 25 Z', '#8a5a32') + P('M2 16 L30 16', 'none', 'stroke-width="2.4"') + P('M5 20 h22', 'none', 'stroke-opacity=".4"') + L(10, 8, 22, 22, O, 2.8) + L(10, 8, 22, 22, '#c0965e', 1.4) + P('M3 28 C8 26 12 30 16 28 C20 26 24 30 29 28', 'none', 'stroke="#4a8ac8" stroke-width="2"'),
  codelock: R(7, 4, 18, 24, '#3a6a4a', 2) + R(10, 7, 12, 5, '#a8e0a0', 1) + [0, 1, 2].map((r) => [0, 1, 2].map((c) => Cn(11.5 + c * 4.5, 16 + r * 4, 1.4, '#e8e8e8')).join('')).join(''),
  planter: R(3, 18, 26, 9, '#8a5a32', 1) + Pn('M4 18 h24 v3 h-24z', '#3a2a1a') + P('M16 18 L16 9', 'none', 'stroke="#2a4a1a" stroke-width="2"') + P('M16 12 C12 12 9 9 9 6 C13 6 16 8 16 12 Z', '#6aae3a') + P('M16 10 C19 10 23 8 23 4 C19 4 16 6 16 10 Z', '#7ac04a'),
  watercatch: P('M3 6 L29 6 L19 14 L13 14 Z', '#4a6a8a') + R(9, 14, 14, 14, '#7a7e84', 2) + Pn('M10.6 18 h10.8 v8.4 h-10.8z', '#3a8ac8') + P('M9 19 h14 M9 24 h14', 'none', 'stroke-opacity=".4"'),
  cupboard: R(7, 3, 18, 26, '#a8743e', 1.5) + P('M16 3 v26', 'none') + Ci(14, 15, 1, '#3a3a3a') + Ci(18, 15, 1, '#3a3a3a') + Cn(22, 6, 1.2, '#ffd65a') + R(9, 22, 14, 4, '#7a7a7a', 0.5),
  seed_hemp: seedPack('#6aae3a', '#4a8a2a'),
  seed_corn: seedPack('#e8c840', '#c8a020'),
  seed_pumpkin: seedPack('#e07a20', '#b85a10'),
  corn: P('M16 3 C22 6 22 24 16 29 C10 24 10 6 16 3 Z', '#e8c840') + P('M13 9 h6 M12 13 h8 M12 17 h8 M12 21 h8 M13 25 h6', 'none', 'stroke="#b8961a" stroke-width="1"') + P('M16 29 C10 26 6 20 7 12 C10 16 12 22 16 29 Z M16 29 C22 26 26 20 25 12 C22 16 20 22 16 29 Z', '#6aae3a'),
  pumpkin: `<ellipse cx="16" cy="18" rx="13" ry="10" fill="#e07a20" ${sw}/>` + P('M16 8 C11 12 11 24 16 28 C21 24 21 12 16 8', 'none', 'stroke-opacity=".5"') + P('M8 10 C5 14 5 22 8 26 M24 10 C27 14 27 22 24 26', 'none', 'stroke-opacity=".35"') + R(14.5, 4, 3, 5, '#4a7a2a', 1),
  sleepbag: R(3, 12, 22, 14, '#4e6b3a', 4) + `<ellipse cx="25" cy="19" rx="5" ry="7" fill="#5e7b4a" ${sw}/>` + `<ellipse cx="25" cy="19" rx="2.5" ry="3.8" fill="#3e5b2a" ${sw}/>` + R(4, 8, 9, 5, '#d8d0b8', 2),
  gate_high_wood: R(3, 3, 26, 26, '#8a5a32', 1) + P('M16 3 v26 M3 10 h26 M3 22 h26', 'none') + P('M3 3 l3 -2 l3 2 l3 -2 l3 2 l3 -2 l3 2 l3 -2 l3 2 l3 -2 l2 2', 'none'),
  gate_high_stone: R(3, 3, 26, 26, '#9a948a', 1) + P('M16 3 v26 M3 11 h26 M3 20 h26 M9 3 v8 M23 11 v9 M9 20 v9', 'none', 'stroke-opacity=".5"') + Ci(13, 16, 1.2, O) + Ci(19, 16, 1.2, O),
  stash: `<ellipse cx="16" cy="22" rx="13" ry="6" fill="#6a5034" ${sw}/>` + R(9, 12, 14, 10, '#8a6a3a', 2) + P('M9 15 h14', 'none') + P('M5 22 l3 -3 M27 22 l-3 -3 M12 26 l1 -2', 'none', 'stroke="#4a7a2a"'),
  sign: L(16, 18, 16, 30, O, 4) + L(16, 18, 16, 30, '#8a5a32', 2) + R(3, 5, 26, 14, '#c0965e', 1.5) + P('M7 10 h18 M7 14 h12', 'none', 'stroke-opacity=".6"'),
  shelf: R(4, 3, 24, 26, '#8a5a32', 1) + P('M4 11 h24 M4 19 h24', 'none', 'stroke-width="2"') + R(7, 6, 5, 5, '#c8a040', 0.5) + R(15, 14, 7, 5, '#5a8ac0', 0.5) + R(8, 22, 6, 7, '#a04040', 0.5),
  torch_holder: R(13, 18, 6, 10, '#5a5048', 1) + L(16, 18, 16, 10, O, 4) + L(16, 18, 16, 10, '#8a5a32', 2) + flame(16, 12, 0.7),
  att_silencer: R(3, 12, 26, 8, '#4a4a4a', 3) + P('M8 12 v8 M13 12 v8 M18 12 v8 M23 12 v8', 'none', 'stroke-opacity=".5"'),
  att_scope: R(5, 12, 22, 7, '#3a3a3a', 3) + Ci(5, 15.5, 4, '#2a2a2a') + Ci(27, 15.5, 4, '#2a2a2a') + Cn(27, 15.5, 2, '#7ab0d0') + R(12, 19, 3, 4, '#3a3a3a', 0.5) + R(18, 19, 3, 4, '#3a3a3a', 0.5),
  att_flash: P('M4 12 L18 12 L24 8 L24 24 L18 20 L4 20 Z', '#4a4a4a') + Pn('M24 10 L31 6 L31 26 L24 22 Z', '#ffe680aa'),
  att_laser: R(4, 11, 14, 10, '#3a3a3a', 2) + Cn(16, 16, 2, '#ff3030') + L(18, 16, 31, 16, '#ff3030', 1.4),
  bucket_helmet: P('M6 10 L26 10 L24 26 L8 26 Z', '#8a8a8a') + P('M6 10 C10 6 22 6 26 10', 'none') + R(11, 14, 10, 3, '#1a1a1a', 1) + P('M8 22 h16', 'none', 'stroke-opacity=".4"'),
  kevlar_vest: P('M9 4 L13 4 C14 7 18 7 19 4 L23 4 L26 9 L26 28 L6 28 L6 9 Z', '#3a4a3a') + R(9, 12, 14, 7, '#2a3a2a', 1) + P('M9 22 h14', 'none'),
  bomb_suit: P('M8 5 L24 5 L27 27 L19 27 L16 14 L13 27 L5 27 Z', '#4a6a8a') + R(7, 9, 18, 4, '#2a3a4a', 1) + P('M6 20 h7 M19 20 h7', 'none', 'stroke-width="2"'),
  dive_tank: R(10, 7, 12, 22, '#e0c020', 5) + R(13, 3, 6, 5, '#5a5a5a', 1) + P('M10 14 h12 M10 22 h12', 'none', 'stroke-opacity=".5"'),
  diving_fins: P('M8 4 L14 4 L16 18 L22 29 L4 29 L6 18 Z', '#2a7ac8') + P('M20 4 L26 4 L27 18 L31 29 L17 29 Z', '#2a7ac8', 'stroke-opacity=".7"') + P('M7 23 h11', 'none', 'stroke-opacity=".4"'),
  diving_mask: R(4, 10, 24, 12, '#3a3a3a', 5) + R(7, 12, 8, 8, '#7ab0d0', 3) + R(17, 12, 8, 8, '#7ab0d0', 3) + L(4, 16, 1, 16, O, 2.4) + L(28, 16, 31, 16, O, 2.4),
  rhib: P('M2 15 L30 15 L27 24 L6 24 Z', '#e06a20') + R(5, 15, 22, 4, '#3a3a3a', 2) + R(18, 9, 6, 6, '#8a8a8a', 1) + P('M3 28 C8 26 12 30 16 28 C20 26 24 30 29 28', 'none', 'stroke="#4a8ac8" stroke-width="2"'),
  submarine: `<ellipse cx="15" cy="19" rx="13" ry="6" fill="#d8b020" ${sw}/>` + R(11, 8, 8, 7, '#d8b020', 2) + L(15, 8, 15, 4) + Cn(9, 19, 1.8, '#7ab0d0') + Cn(15, 19, 1.8, '#7ab0d0') + Cn(21, 19, 1.8, '#7ab0d0') + P('M28 19 L31 15 L31 23 Z', '#a08010'),
  shark_fin: P('M4 26 C10 20 14 10 22 4 C21 12 23 20 28 26 Z', '#6a7a8a') + P('M2 28 C8 26 12 30 16 28 C20 26 24 30 30 28', 'none', 'stroke="#4a8ac8" stroke-width="2"'),
  fuse: R(6, 10, 20, 12, '#d0c8b0', 2) + R(2, 13, 5, 6, '#c8a040', 1) + R(25, 13, 5, 6, '#c8a040', 1) + P('M10 16 h12', 'none', 'stroke="#c04040" stroke-width="2"'),
  quarry: P('M4 28 L10 10 L22 10 L28 28 Z', '#6a6a6a') + R(10, 4, 12, 7, '#c8a020', 1) + L(16, 11, 16, 26, O, 3) + rockShape('#9a948a').replace(/M5 22/, 'M18 28'),
  pumpjack: P('M6 28 L12 12 L18 28 Z', 'none', 'stroke-width="2"') + P('M3 10 L27 6 L28 10 L4 14 Z', '#3a3a3a') + P('M27 6 C31 8 31 14 27 16 Z', '#3a3a3a') + L(28, 16, 28, 28, O, 1.6) + R(2, 27, 28, 3, '#5a5048', 0.5),
  scrap_heli: R(5, 13, 18, 10, '#6a7a4a', 3) + L(23, 17, 30, 15, O, 3) + R(7, 15, 5, 4, '#7ab0d0', 1) + L(2, 8, 30, 8, O, 2.4) + L(10, 8, 10, 13) + L(18, 8, 18, 13) + L(6, 26, 22, 26, O, 2),
  balloon: Ci(16, 12, 10, '#d04a3a') + P('M16 2 C12 6 12 18 16 22 C20 18 20 6 16 2', 'none', 'stroke="#f0c040" stroke-width="2"') + L(9, 19, 12, 25) + L(23, 19, 20, 25) + R(11, 25, 10, 5, '#8a5a32', 1),
  composter: R(5, 6, 22, 22, '#5a6a3a', 1) + P('M5 12 h22 M5 18 h22 M5 24 h22', 'none', 'stroke-opacity=".5"') + Pn('M8 6 C11 2 21 2 24 6 Z', '#4a3a22'),
  fertilizer: P('M8 8 L24 8 L26 28 L6 28 Z', '#d8c8a0') + R(8, 4, 16, 5, '#a8987a', 1) + Pn('M11 15 c3 -3 7 -3 10 0 c-3 3 -7 3 -10 0z', '#6aae3a') + L(16, 15, 16, 22, '#4a7a2a', 1.4),
  mixing_table: R(3, 14, 26, 5, '#8a5a32', 1) + L(6, 19, 6, 29, O, 2.4) + L(26, 19, 26, 29, O, 2.4) + P('M9 14 L9 6 L13 6 L13 14 Z', '#7ab0d0') + P('M18 14 C16 10 18 6 20 6 C22 6 24 10 22 14 Z', '#c86ad0'),
  horse_armor: P('M4 16 C8 10 24 10 28 16 L26 22 C20 19 12 19 6 22 Z', '#8a8a8a') + P('M8 15 h16 M10 19 v-5 M16 18 v-6 M22 19 v-5', 'none', 'stroke-opacity=".5"'),
  horse_shoes: P('M8 26 L8 14 C8 6 24 6 24 14 L24 26 L19 26 L19 14 C19 11 13 11 13 14 L13 26 Z', '#9a9aa0') + Cn(10.5, 18, 1, O) + Cn(21.5, 18, 1, O) + Cn(10.5, 23, 1, O) + Cn(21.5, 23, 1, O),
  tea_ore: P('M7 10 L25 10 L23 27 L9 27 Z', '#b07a3a') + P('M25 13 C30 13 30 21 24 21', 'none', 'stroke-width="2"') + P('M12 7 C11 5 13 4 12 2 M17 7 C16 5 18 4 17 2', 'none', 'stroke-opacity=".5"'),
  tea_wood: P('M7 10 L25 10 L23 27 L9 27 Z', '#6a8a3a') + P('M25 13 C30 13 30 21 24 21', 'none', 'stroke-width="2"') + P('M12 7 C11 5 13 4 12 2 M17 7 C16 5 18 4 17 2', 'none', 'stroke-opacity=".5"'),
  tea_warm: P('M7 10 L25 10 L23 27 L9 27 Z', '#d0603a') + P('M25 13 C30 13 30 21 24 21', 'none', 'stroke-width="2"') + P('M12 7 C11 5 13 4 12 2 M17 7 C16 5 18 4 17 2', 'none', 'stroke-opacity=".5"'),
  tea_heal: P('M7 10 L25 10 L23 27 L9 27 Z', '#c84a6a') + P('M25 13 C30 13 30 21 24 21', 'none', 'stroke-width="2"') + P('M12 7 C11 5 13 4 12 2 M17 7 C16 5 18 4 17 2', 'none', 'stroke-opacity=".5"'),
  tea_scrap: P('M7 10 L25 10 L23 27 L9 27 Z', '#8a8a8a') + P('M25 13 C30 13 30 21 24 21', 'none', 'stroke-width="2"') + P('M12 7 C11 5 13 4 12 2 M17 7 C16 5 18 4 17 2', 'none', 'stroke-opacity=".5"'),
};

// --- arayüz ikonları ---
const UI = {
  heart: P('M16 27 C6 20 3 15 3 10.5 C3 6.5 6 4 9.5 4 C12.5 4 14.6 5.8 16 8 C17.4 5.8 19.5 4 22.5 4 C26 4 29 6.5 29 10.5 C29 15 26 20 16 27 Z', '#e04848'),
  food: ITEM_ICONS.cooked_meat,
  water: P('M16 3 C16 3 6 14 6 20 C6 25.5 10.5 29 16 29 C21.5 29 26 25.5 26 20 C26 14 16 3 16 3 Z', '#3a9ae0') + P('M11 20 C11 23 13 25 15 25', 'none', 'stroke="#fff" stroke-opacity=".7" stroke-width="1.6"'),
  map: P('M3 7 L11 4 L21 7 L29 4 L29 25 L21 28 L11 25 L3 28 Z', '#d8c898') + P('M11 4 L11 25 M21 7 L21 28', 'none', 'stroke-opacity=".5"') + P('M6 19 C9 14 14 20 18 13 C20 10 24 12 26 9', 'none', 'stroke="#b03a2a" stroke-dasharray="2 2"') + P('M24 20 l3 3 m0 -3 l-3 3', 'none', 'stroke="#b03a2a" stroke-width="2"'),
  craft: handle(5, 28, 17, 14) + R(10, 4, 14, 7, '#8a8a8a', 1.5, 'transform="rotate(42 17 7.5)"') + P('M27 28 L18 19 M20 21 C17 21 15 17 17 14 L20 17 L23 16 L22 13 L19 10 C22 8 26 10 26 14 C26 15 25.5 16.5 25 17 Z', '#b8bcc0'),
  backpack: P('M8 10 C8 4 24 4 24 10 L26 27 C26 28 6 28 6 27 Z', '#7a6a3a') + P('M12 9 C12 5 20 5 20 9', 'none') + R(10, 15, 12, 8, '#6a5a2e', 1.5) + P('M10 18 h12', 'none'),
  pause: R(8, 6, 6, 20, '#e8e0d0', 1.5) + R(18, 6, 6, 20, '#e8e0d0', 1.5),
  fist: P('M8 14 C8 10 10 9 12 10 C12 8 14 7 16 8 C17 6 20 6 21 8 C23 7 25 9 25 11 L25 20 C25 25 21 28 16 28 C11 28 8 25 8 21 Z', '#e8b888') + P('M12 10 L12 15 M16 8 L16 15 M21 8 L21 15 M8 16 C11 15 13 16 14 19', 'none', 'stroke-opacity=".6"'),
  hand: P('M10 28 C7 24 5 19 5 16 C5 14 7 13 9 15 L10 17 L10 6 C10 4 13 4 13 6 L13 14 L13 4 C13 2 16 2 16 4 L16 14 L16 5 C16 3 19 3 19 5 L19 15 L19 8 C19 6 22 6 22 8 L22 21 C22 25 20 28 17 28 Z', '#e8b888'),
  jump: P('M16 4 L26 15 L20 15 L20 27 L12 27 L12 15 L6 15 Z', '#e8e0d0'),
  crouch: P('M16 28 L26 17 L20 17 L20 5 L12 5 L12 17 L6 17 Z', '#e8e0d0'),
  build: ITEM_ICONS.plan,
  wall: R(3, 6, 26, 21, '#b0583a', 1) + P('M3 13 h26 M3 20 h26 M11 6 v7 M21 6 v7 M7 13 v7 M16 13 v7 M25 13 v7 M11 20 v7 M21 20 v7', 'none', 'stroke-opacity=".55"'),
  reload: P('M25 12 A10 10 0 1 0 26 19', 'none', 'stroke="#1b130c" stroke-width="5"') + P('M25 12 A10 10 0 1 0 26 19', 'none', 'stroke="#e8e0d0" stroke-width="3"') + P('M29 5 L27 14 L19 11 Z', '#e8e0d0'),
  compass: Ci(16, 16, 12, '#d8d0b8') + P('M16 6 L19 16 L16 26 L13 16 Z', '#e8e8e8') + Pn('M16 6 L19 16 L13 16 Z', '#d03a30') + Cn(16, 16, 1.5, O),
  sun: Ci(16, 16, 6.5, '#ffc838') + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i * Math.PI / 4; return L(16 + Math.cos(a) * 9.5, 16 + Math.sin(a) * 9.5, 16 + Math.cos(a) * 13, 16 + Math.sin(a) * 13, '#ffc838', 2.4); }).join(''),
  star: P('M16 2 L19.5 12.5 L30 16 L19.5 19.5 L16 30 L12.5 19.5 L2 16 L12.5 12.5 Z', '#ffd84a') + P('M26 3 L27.2 6.8 L31 8 L27.2 9.2 L26 13 L24.8 9.2 L21 8 L24.8 6.8 Z', '#fff3b0'),
  fly: P('M16 18 C10 8 4 8 2 10 C5 12 6 15 9 16 C6 17 6 20 9 21 C11 22 14 21 16 18 Z', '#f2f0ea') + P('M16 18 C22 8 28 8 30 10 C27 12 26 15 23 16 C26 17 26 20 23 21 C21 22 18 21 16 18 Z', '#f2f0ea'),
  moon: P('M20 4 C12 5 7 11 7 18 C7 25 13 29 20 28 C25 27 28 24 29 21 C21 24 14 17 20 4 Z', '#e8e0b8'),
  thermo: R(13, 3, 6, 18, '#e8e8e8', 3) + Ci(16, 24, 5, '#e04838') + Pn('M14.8 10 h2.4 v12 h-2.4z', '#e04838'),
  cloud: P('M8 25 C3 25 3 18 8 17 C8 11 15 9 18 13 C21 10 27 12 27 17 C31 18 30 25 26 25 Z', '#d8dce2'),
  rain: P('M8 19 C3 19 3 12 8 11 C8 5 15 3 18 7 C21 4 27 6 27 11 C31 12 30 19 26 19 Z', '#a8b0bc') + L(10, 23, 8, 28, '#3a9ae0', 2) + L(16, 23, 14, 28, '#3a9ae0', 2) + L(22, 23, 20, 28, '#3a9ae0', 2),
  storm: P('M8 18 C3 18 3 11 8 10 C8 4 15 2 18 6 C21 3 27 5 27 10 C31 11 30 18 26 18 Z', '#6a7280') + P('M17 16 L12 24 L16 24 L13 30 L21 21 L17 21 L20 16 Z', '#ffd040'),
  fog: [8, 13, 18, 23].map((y, i) => L(4 + (i % 2) * 3, y, 28 - (i % 2) * 2, y, '#c8ccd2', 3)).join(''),
  plane: P('M16 3 C17.5 3 18 5 18 7 L18 13 L29 19 L29 22 L18 19 L18 25 L21 27 L21 29 L16 28 L11 29 L11 27 L14 25 L14 19 L3 22 L3 19 L14 13 L14 7 C14 5 14.5 3 16 3 Z', '#d8dce2'),
  boom: P('M16 2 L19 10 L28 6 L23 14 L31 18 L22 20 L25 29 L17 23 L11 30 L11 21 L2 20 L9 14 L4 6 L13 10 Z', '#ffb030') + P('M16 9 L18 14 L23 13 L20 17 L23 21 L18 20 L16 24 L14 20 L9 21 L12 17 L9 13 L14 14 Z', '#ffe070', 'stroke="none"'),
  warn: P('M16 3 L30 28 L2 28 Z', '#f0c030') + R(14.5, 11, 3, 9, O, 1, 'stroke="none"') + Cn(16, 24, 1.8, O),
  shield: P('M16 3 L27 7 C27 18 23 25 16 29 C9 25 5 18 5 7 Z', '#6a8ab0') + P('M16 7 L23 9.5 C23 17 20.5 22 16 25 Z', '#8aaad0', 'stroke="none"'),
  skull: P('M16 3 C9 3 5 8 5 14 C5 18 7 20 9 21 L9 26 L23 26 L23 21 C25 20 27 18 27 14 C27 8 23 3 16 3 Z', '#e8e4d8') + Cn(11.5, 14, 3, O) + Cn(20.5, 14, 3, O) + P('M16 18 L14.5 21 L17.5 21 Z', O) + P('M13 26 v-3 M16 26 v-3 M19 26 v-3', 'none'),
  target: Ci(16, 16, 12, '#e8e4d8') + Ci(16, 16, 8, '#d03a30') + Ci(16, 16, 4, '#e8e4d8') + Cn(16, 16, 1.6, '#d03a30'),
  check: P('M5 17 L12 24 L27 8', 'none', 'stroke="#1b130c" stroke-width="5"') + P('M5 17 L12 24 L27 8', 'none', 'stroke="#7ac04a" stroke-width="3"'),
  close: P('M8 8 L24 24 M24 8 L8 24', 'none', 'stroke="#1b130c" stroke-width="5"') + P('M8 8 L24 24 M24 8 L8 24', 'none', 'stroke="#e8e0d0" stroke-width="3"'),
  trash: P('M8 9 L24 9 L22 28 L10 28 Z', '#9a9ca0') + R(5, 6, 22, 3, '#7a7c80', 1) + R(13, 3, 6, 3, '#7a7c80', 1) + P('M13 13 v11 M19 13 v11', 'none'),
  lock: P('M10 14 L10 10 C10 3 22 3 22 10 L22 14', 'none', 'stroke-width="3"') + R(6, 14, 20, 14, '#e0b040', 2) + Cn(16, 20, 2, O) + R(15, 20, 2, 5, O, 0.5),
  unlock: P('M10 14 L10 10 C10 3 22 3 22 8', 'none', 'stroke-width="3"') + R(6, 14, 20, 14, '#a8acb0', 2) + Cn(16, 20, 2, O),
  up: P('M16 4 L27 16 L20 16 L20 28 L12 28 L12 16 L5 16 Z', '#7ac04a'),
  play: P('M9 5 L26 16 L9 27 Z', '#7ac04a'),
  stop: R(7, 7, 18, 18, '#d04838', 2),
  plus: P('M16 5 v22 M5 16 h22', 'none', 'stroke="#1b130c" stroke-width="6"') + P('M16 5 v22 M5 16 h22', 'none', 'stroke="#7ac04a" stroke-width="3.4"'),
  question: Ci(16, 16, 13, '#5a8ac8') + P('M11.5 12 C11.5 7 20.5 7 20.5 12 C20.5 15.5 16 15.5 16 19', 'none', 'stroke="#fff" stroke-width="3"') + Cn(16, 24, 1.8, '#fff'),
  gear: ITEM_ICONS.gears,
  globe: Ci(16, 16, 12.5, '#3a8ac8') + P('M9 8 C13 9 12 13 15 14 C18 15 17 19 14 20 C11 21 10 25 11 27 M20 5 C19 8 22 10 25 9 M22 18 C24 17 27 19 27 22 C25 25 23 23 22 18 Z', '#6aae3a', 'stroke-width="1.2"'),
  island: P('M2 24 C6 19 12 17 17 18 C22 18 27 20 30 24 Z', '#d8c088') + P('M2 27 C7 25 11 29 16 27 C21 25 25 29 30 27', 'none', 'stroke="#3a8ac8" stroke-width="2"') + P('M15 19 C15 14 16 10 18 7', 'none', 'stroke="#7a5a32" stroke-width="2.4"') + P('M18 7 C14 5 10 7 9 10 C12 8 15 8 18 7 C21 4 25 5 27 8 C24 7 21 7 18 7 C20 9 21 12 20 14', '#4a9a3a'),
  phone: R(9, 3, 14, 26, '#3a3e44', 2.5) + R(11, 6, 10, 17, '#8ac4e8', 0.5) + Cn(16, 26, 1.2, '#888'),
  home: P('M4 15 L16 4 L28 15 L25 15 L25 28 L7 28 L7 15 Z', '#c8a070') + P('M3 15 L16 3 L29 15', 'none', 'stroke-width="2.6"') + R(13, 19, 6, 9, '#7a4e2e', 0.5),
  save: P('M5 4 L23 4 L28 9 L28 28 L5 28 Z', '#4a6a9a') + R(9, 4, 12, 8, '#d8e0e8', 0.5) + R(9, 17, 15, 11, '#e8ecf0', 0.5),
  sick: Ci(16, 16, 12.5, '#a8d070') + Cn(11.5, 13, 1.8, O) + Cn(20.5, 13, 1.8, O) + P('M10 21 C13 18 19 18 22 21', 'none', 'stroke-width="2"'),
  hot: Ci(16, 16, 12.5, '#f08a4a') + Cn(11.5, 13, 1.8, O) + Cn(20.5, 13, 1.8, O) + P('M11 21 C14 23 18 23 21 21', 'none', 'stroke-width="2"') + Pn('M24 6 c-2 3 0 5 2 4 c1 -2 -1 -3 -2 -4z', '#3a9ae0'),
  cold: Ci(16, 16, 12.5, '#8ac4e8') + Cn(11.5, 13, 1.8, O) + Cn(20.5, 13, 1.8, O) + P('M10 21 L12 19 L14 21 L16 19 L18 21 L20 19 L22 21', 'none'),
  tree: P('M16 3 L25 15 L20 15 L27 24 L5 24 L12 15 L7 15 Z', '#3a7a3a') + R(14, 24, 4, 5, '#7a4e2e', 0.5),
  monument: P('M4 28 L4 12 L12 12 L12 6 L22 6 L22 14 L28 14 L28 28 Z', '#9a958e') + R(7, 16, 3, 4, O, 0.3, 'stroke="none"') + R(15, 10, 3, 4, O, 0.3, 'stroke="none"') + R(21, 18, 4, 4, O, 0.3, 'stroke="none"') + P('M14 28 L14 22 L18 22 L18 28', '#3a2a20'),
  basket: P('M4 14 L28 14 L25 28 L7 28 Z', '#c8a070') + P('M8 14 C8 4 24 4 24 14', 'none', 'stroke-width="2.4"') + P('M6 19 h20 M7 24 h18 M12 14 l-1 14 M20 14 l1 14', 'none', 'stroke-opacity=".45"') + Cn(12, 12, 2.6, '#e07a20') + Cn(19, 12, 2.6, '#e8c840'),
  sprout: P('M16 28 L16 14', 'none', 'stroke="#2a4a1a" stroke-width="2.4"') + P('M16 18 C10 18 5 14 5 8 C11 8 16 11 16 18 Z', '#6aae3a') + P('M16 15 C21 15 27 12 27 6 C21 6 16 9 16 15 Z', '#7ac04a') + P('M8 28 h16', 'none', 'stroke="#5a3a1a" stroke-width="2.4"'),
  pin: P('M16 29 C16 29 7 18 7 12 C7 7 11 3 16 3 C21 3 25 7 25 12 C25 18 16 29 16 29 Z', '#d03a30') + Ci(16, 12, 3.5, '#fff'),
  eat: P('M9 3 L9 12 C9 15 13 15 13 12 L13 3 M11 13 L11 29', 'none', 'stroke-width="2.2"') + P('M22 3 C18 6 18 14 21 16 L21 29', 'none', 'stroke-width="2.2"'),
  palette: P('M16 3 C8 3 3 9 3 16 C3 23 9 29 16 29 C18 29 19 27 18 25 C17 23 19 21 21 21 L24 21 C27 21 29 19 29 15 C29 8 23 3 16 3 Z', '#d8c8a0') + Cn(9, 14, 2.2, '#d03a30') + Cn(14, 8, 2.2, '#f0c030') + Cn(21, 9, 2.2, '#3a9ae0') + Cn(24, 15, 2.2, '#6aae3a'),
  sound: P('M4 12 L10 12 L17 5 L17 27 L10 20 L4 20 Z', '#e8e0d0') + P('M21 11 C23 13 23 19 21 21 M24 7 C28 11 28 21 24 25', 'none', 'stroke="#e8e0d0" stroke-width="2.2"'),
  pad: P('M6 10 C2 10 2 26 6 25 C8 24 9 21 12 21 L20 21 C23 21 24 24 26 25 C30 26 30 10 26 10 Z', '#7a7e88') + P('M8 15 h6 M11 12 v6', 'none', 'stroke-width="2"') + Cn(22, 14, 1.6, '#d03a30') + Cn(25, 17, 1.6, '#3a9ae0'),
  keyboard: R(2, 9, 28, 15, '#7a7e88', 2) + [0, 1, 2].map((r) => [0, 1, 2, 3, 4, 5].map((c) => `<rect x="${4.5 + c * 4}" y="${11.5 + r * 3.6}" width="3" height="2.4" rx=".4" fill="#e8e8e8"/>`).join('')).join(''),
  deer: P('M8 28 L9 18 C9 15 12 14 16 14 L22 14 L24 8 C24 6 27 6 27 8 L26 14 C25 16 23 17 22 18 L22 28 M12 28 L12 18 M19 28 L19 18', '#b07a4a') + P('M24 7 L21 2 M25 7 L28 2 M22 4 L20 4', 'none'),
  bear: Ci(9, 7, 3, '#5a3a24') + Ci(23, 7, 3, '#5a3a24') + P('M16 5 C8 5 5 11 5 17 C5 24 10 28 16 28 C22 28 27 24 27 17 C27 11 24 5 16 5 Z', '#6a4a30') + `<ellipse cx="16" cy="21" rx="5.5" ry="4.5" fill="#a8845a" ${sw}/>` + Cn(16, 19.5, 1.8, O) + Cn(11, 14, 1.6, O) + Cn(21, 14, 1.6, O),
  fish: ITEM_ICONS.fish_raw,
  fishBig: ITEM_ICONS.fish_big,
  knife: ITEM_ICONS.machete,
  flask: P('M12 3 L20 3 M13 3 L13 11 L5 26 C4 28 6 29 8 29 L24 29 C26 29 28 28 27 26 L19 11 L19 3', '#c8e0e8') + Pn('M9 20 L23 20 L26 26.5 C26 27.5 25 28 24 28 L8 28 C7 28 6 27.5 6 26.5 Z', '#6ac07a'),
  thread: ITEM_ICONS.sewing,
  toolbox: R(3, 12, 26, 15, '#c83a2a', 2) + P('M11 12 L11 8 L21 8 L21 12', 'none', 'stroke-width="2.4"') + P('M3 18 h26', 'none') + R(14, 16, 4, 4, '#c8a040', 0.5),
  helmet: P('M4 22 C4 11 10 5 16 5 C22 5 28 11 28 22 Z', '#5a6a4a') + R(2, 21, 28, 4, '#4a5a3a', 1.5),
  trident: L(16, 29, 16, 8, O, 3.2) + L(16, 29, 16, 8, '#8a5a32', 1.6) + P('M9 4 L9 11 C9 14 23 14 23 11 L23 4 M16 3 L16 12', 'none', 'stroke="#c8ccd0" stroke-width="2.4"'),
  sword: P('M7 25 L23 5 L27 5 L27 9 L7 25', '#c8ccd0') + L(6, 19, 13, 26, O, 3) + handle(3, 29, 8, 24, '#3a2a20'),
  log: ITEM_ICONS.wood,
  boulder: ITEM_ICONS.stone,
  yarn: Ci(16, 17, 11, '#c86a8a') + P('M7 12 C12 16 20 16 26 12 M6 18 C12 22 20 22 27 18 M11 7 C13 14 13 22 11 27', 'none', 'stroke-opacity=".5"'),
  dot: Ci(16, 16, 7, '#7a7a7a'),
  bell: P('M16 4 C10 4 8 9 8 14 C8 20 5 21 5 24 L27 24 C27 21 24 20 24 14 C24 9 22 4 16 4 Z', '#f0c030') + P('M13 25 C13 29 19 29 19 25 Z', '#c89a20') + Cn(16, 3.4, 1.6, O),
  link: P('M13 19 L19 13 M11 15 L7 19 C3 23 9 29 13 25 L17 21 M21 17 L25 13 C29 9 23 3 19 7 L15 11', 'none', 'stroke="#1b130c" stroke-width="5.4"') + P('M13 19 L19 13 M11 15 L7 19 C3 23 9 29 13 25 L17 21 M21 17 L25 13 C29 9 23 3 19 7 L15 11', 'none', 'stroke="#a8c8e8" stroke-width="2.8"'),
  folder: P('M3 7 L12 7 L15 10 L29 10 L29 26 L3 26 Z', '#d8a850') + P('M3 26 L7 14 L31 14 L29 26 Z', '#f0c878'),
  search: Ci(13, 13, 8.5, '#c8e4f4') + L(19.5, 19.5, 28, 28, O, 5.4) + L(20, 20, 27.5, 27.5, '#8a5a32', 3),
  dish: P('M5 6 C5 18 14 27 26 27 Z', '#c8ccd2') + L(15, 17, 23, 9, O, 2.4) + Ci(24, 8, 2.6, '#d03a30') + P('M12 27 L10 30 L22 30 L20 27', '#8a8e96'),
  pencil: P('M5 27 L7 20 L22 5 L27 10 L12 25 Z', '#f0c030') + P('M5 27 L7 20 L12 25 Z', '#f0dcb8') + P('M19 8 L24 13', 'none') + Pn('M5 27 L6 23.5 L8.5 26 Z', O),
  swords: P('M6 4 L9 4 L25 21 L22 24 L6 8 Z', '#c8ccd0') + P('M26 4 L23 4 L7 21 L10 24 L26 8 Z', '#dde0e4') + P('M20 26 L27 19 M12 26 L5 19', 'none', 'stroke-width="3"') + P('M24 23 L28 28 M8 23 L4 28', 'none', 'stroke="#7a4a2a" stroke-width="4"'),
  snow: P('M8 19 C3 19 3 12 8 11 C8 5 15 3 18 7 C21 4 27 6 27 11 C31 12 30 19 26 19 Z', '#c0c8d4') + Cn(9, 24, 1.8, '#fff') + Cn(16, 27, 1.8, '#fff') + Cn(23, 24, 1.8, '#fff'),
  flake: [0, 1, 2].map((i) => { const a = i * Math.PI / 3; return L(16 - Math.cos(a) * 12, 16 - Math.sin(a) * 12, 16 + Math.cos(a) * 12, 16 + Math.sin(a) * 12, '#a8dcf4', 3); }).join('') + Cn(16, 16, 3.4, '#e8f8ff'),
  twister: [[4, 28, 6], [6, 25, 11], [9, 23, 16], [12, 21, 21], [14, 18, 26]].map(([a, b, y]) => L(a, y, b, y, '#d8b878', 3)).join(''),
  anchor: P('M16 9 L16 28 M10 13 L22 13 M5 19 C6 26 11 28 16 28 C21 28 26 26 27 19', 'none', 'stroke="#1b130c" stroke-width="5"') + P('M16 9 L16 28 M10 13 L22 13 M5 19 C6 26 11 28 16 28 C21 28 26 26 27 19', 'none', 'stroke="#b8c0c8" stroke-width="2.8"') + Ci(16, 6, 3, '#b8c0c8'),
  hole: `<ellipse cx="16" cy="19" rx="13" ry="8" fill="#8a7a62" ${sw}/><ellipse cx="16" cy="20.5" rx="9.5" ry="5" fill="#1b130c"/>`,
  eye: P('M2 16 C8 6 24 6 30 16 C24 26 8 26 2 16 Z', '#e8f4e8') + Ci(16, 16, 6, '#3ab05a') + Cn(16, 16, 2.6, O) + Cn(14.4, 14.2, 1.2, '#fff'),
  trophy: P('M9 4 L23 4 L23 13 C23 19 19 21 16 21 C13 21 9 19 9 13 Z', '#f0c030') + P('M9 7 L4 7 C4 13 6 15 9.5 15 M23 7 L28 7 C28 13 26 15 22.5 15', 'none', 'stroke-width="2.2"') + R(14, 21, 4, 4, '#c89a20', 0.5) + R(9, 25, 14, 4, '#7a5a3a', 1) + Pn('M12 7 h2.5 v7 h-2.5z', '#ffe890'),
  chart: R(4, 17, 6, 11, '#3a9ae0', 0.8) + R(13, 10, 6, 18, '#7ac04a', 0.8) + R(22, 4, 6, 24, '#f0a030', 0.8),
  music: P('M12 24 L12 6 L26 3 L26 20', 'none', 'stroke-width="2.6"') + P('M12 6 L26 3 L26 8 L12 11 Z', '#e8e0d0') + `<ellipse cx="9" cy="24" rx="4.4" ry="3.4" fill="#e8e0d0" ${sw}/><ellipse cx="23" cy="20.5" rx="4.4" ry="3.4" fill="#e8e0d0" ${sw}/>`,
  chat: P('M4 6 L28 6 L28 22 L14 22 L8 28 L8 22 L4 22 Z', '#e8e0d0') + Cn(10, 14, 1.8, O) + Cn(16, 14, 1.8, O) + Cn(22, 14, 1.8, O),
  people: Ci(11, 10, 5, '#d8a884') + P('M2 27 C2 19 6 17 11 17 C16 17 20 19 20 27 Z', '#4a7ab0') + Ci(22, 11, 4.4, '#c79a78') + P('M17 27 C20 27 21 24 20 20 C26 16 31 20 31 27 Z', '#b0583a'),
  user: Ci(16, 10, 6, '#d8a884') + P('M4 28 C4 19 9 17 16 17 C23 17 28 19 28 28 Z', '#4a7ab0'),
  shake: P('M2 11 L8 8 L15 11 L22 8 L30 11 L30 20 L25 21 L18 27 L13 26 L6 20 L2 20 Z', '#d8a884') + P('M15 11 L11 16 L15 18 L19 14 L25 21 M13 26 L10 22 M18 27 L14 22', 'none'),
  wifi: P('M3 12 C10 4 22 4 29 12', 'none', 'stroke="#3a9ae0" stroke-width="3"') + P('M8 18 C12 13 20 13 24 18', 'none', 'stroke="#3a9ae0" stroke-width="3"') + Ci(16, 24, 3, '#3a9ae0'),
  server: R(4, 5, 24, 9, '#6a7280', 1.5) + R(4, 17, 24, 9, '#6a7280', 1.5) + Cn(8, 9.5, 1.6, '#6ae06a') + Cn(8, 21.5, 1.6, '#6ae06a') + P('M13 9.5 h11 M13 21.5 h11', 'none'),
  crown: P('M4 25 L3 9 L10 15 L16 5 L22 15 L29 9 L28 25 Z', '#f0c030') + Cn(16, 19, 2, '#d03a30') + Cn(9, 20, 1.5, '#3a9ae0') + Cn(23, 20, 1.5, '#3a9ae0'),
  metro: R(6, 3, 20, 21, '#c8ccd2', 3) + R(9, 7, 14, 8, '#3a6a8a', 1) + Cn(11, 19.5, 1.8, '#f0d030') + Cn(21, 19.5, 1.8, '#f0d030') + P('M10 24 L6 29 M22 24 L26 29', 'none', 'stroke-width="2.4"'),
  key: Ci(10, 11, 6.5, '#e0b040') + Cn(10, 11, 2.4, O) + P('M15 15 L27 27 L29 25 M23 23 L26 20', 'none', 'stroke-width="2.6"'),
  list: P('M7 3 L25 3 L25 29 L7 29 Z', '#e8dcc0') + P('M11 10 h10 M11 15 h10 M11 20 h7', 'none') + R(12, 1.5, 8, 4, '#8a5a32', 1),
  frag: ITEM_ICONS.metal_frag,
  wheel: Ci(16, 16, 12, '#3a3a3a') + Ci(16, 16, 5, '#9a9ca0') + P('M16 4 v7 M16 21 v7 M4 16 h7 M21 16 h7', 'none', 'stroke="#9a9ca0"'),
  bolt: R(13, 10, 6, 18, '#a8acb0', 1) + P('M9 4 L23 4 L25 10 L7 10 Z', '#8a8e92') + P('M13 15 L19 13 M13 20 L19 18 M13 25 L19 23', 'none'),
  tent: P('M3 27 L16 5 L29 27 Z', '#8f8460') + P('M16 5 L16 27 M12 27 L16 18 L20 27', '#3a2a1a'),
  tag: P('M4 4 L16 4 L28 16 L16 28 L4 16 Z', '#e8c840') + Ci(10, 10, 2, '#fff'),
  arrowUp: P('M16 4 L26 14 L20 14 L20 27 L12 27 L12 14 L6 14 Z', '#e8e0d0'),
  arrowDown: P('M16 28 L26 18 L20 18 L20 5 L12 5 L12 18 L6 18 Z', '#e8e0d0'),
  foundation: P('M3 17 L16 10 L29 17 L16 24 Z', '#9a958e') + P('M3 17 L3 21 L16 28 L29 21 L29 17 M16 24 L16 28', '#7a756e'),
  floor: P('M3 15 L16 8 L29 15 L16 22 Z', '#b0905e') + P('M3 15 L3 17 L16 24 L29 17 L29 15', '#8a6a3e'),
  stairs: P('M4 28 L4 22 L10 22 L10 16 L16 16 L16 10 L22 10 L22 4 L28 4 L28 28 Z', '#b0905e'),
  window: R(4, 4, 24, 24, '#b0583a', 1) + R(11, 10, 10, 9, '#8ac4e8', 0.5) + P('M16 10 v9 M11 14.5 h10', 'none'),
  halfwall: R(3, 15, 26, 12, '#b0583a', 1) + P('M3 21 h26 M10 15 v6 M22 15 v6 M16 21 v6', 'none', 'stroke-opacity=".55"'),
  roof: P('M2 22 L16 6 L30 22 Z', '#9a5a3a') + P('M8 22 L16 13 L24 22', 'none', 'stroke-opacity=".4"') + R(4, 22, 24, 4, '#8a6a3e', 0.5),
  doorway: R(4, 4, 24, 24, '#b0583a', 1) + R(11, 11, 10, 17, '#3a2a20', 0.5),
  hammerIcon: ITEM_ICONS.hammer,
  full: P('M4 11 L4 4 L11 4 M21 4 L28 4 L28 11 M28 21 L28 28 L21 28 M11 28 L4 28 L4 21', 'none', 'stroke="#e8e0d0" stroke-width="3"'),
  unfull: P('M11 4 L11 11 L4 11 M21 4 L21 11 L28 11 M28 21 L21 21 L21 28 M11 28 L11 21 L4 21', 'none', 'stroke="#e8e0d0" stroke-width="3"'),
};

export function ui(name) { return svg(UI[name] || UI.dot); }
export function itemIcon(id) { return ITEM_ICONS[id] ? svg(ITEM_ICONS[id]) : svg(UI.dot); }
export const UI_NAMES = UI;

// Emoji → ikon eşlemesi (metinlerdeki emojileri değiştirmek için)
const EMO = {
  '🔔': 'bell', '🔗': 'link', '🗂️': 'folder', '🔎': 'search', '📡': 'dish', '⚔️': 'swords', '🌨️': 'snow', '❄️': 'flake', '🌪️': 'twister', '⚓': 'anchor', '🕳️': 'hole', '🌦️': 'rain', '🏘️': 'home', '🏰': 'monument', '🛋️': 'chair', '🚤': 'boat', '🧑': 'user', '🧑‍🔬': 'user',
  '👁️': 'eye', '👁': 'eye', '🏆': 'trophy', '📊': 'chart', '🎵': 'music', '💬': 'chat', '👥': 'people', '👤': 'user', '🤝': 'shake', '📶': 'wifi', '🖥️': 'server', '🖥': 'server', '👑': 'crown', '🚇': 'metro', '🔑': 'key', '📋': 'list', '🌐': 'globe', '💎': 'hq_ore', '💠': 'hqm', '🔭': 'binoculars', '🥽': 'nvg', '🎬': 'play', '🚫': 'close', '🏴': 'skull', '📤': 'arrowUp', '📥': 'arrowDown', '✏️': 'pencil', '✏': 'pencil', '🎉': 'star',
  '🛠️': 'craft', '📦': 'box', '🔥': 'campfire', '🚪': 'door', '⚙️': 'gear', '🧱': 'wall', '🎣': 'fishing_rod', '🔫': 'pistol', '✋': 'hand',
  '🌱': 'sprout', '🎒': 'backpack', '🔐': 'codelock', '✖': 'close', '🛶': 'boat', '🛢️': 'watercatch', '🛏️': 'sleepbag', '▶': 'play', '✊': 'fist',
  '⚡': 'solar_panel', '🔋': 'battery', '🔬': 'research_table', '📘': 'blueprint', '💉': 'syringe', '🐴': 'saddle', '🐎': 'saddle', '🩸': 'bandage', '💪': 'fist', '💻': 'lock', '🫧': 'dive_tank', '🍵': 'tea_heal', '🔌': 'fuse', '🦈': 'shark_fin', '🎈': 'balloon', '🤿': 'diving_mask', '🔧': 'toolbox', '🪧': 'sign', '⚗️': 'mixing_table', '⚗': 'mixing_table', '🏛️': 'monument', '🪖️': 'metal_mask', '⭐': 'star', '★': 'star', '🚗': 'car', '♨️': 'heater', '🎚️': 'elec_switch', '🫐': 'berry', '💩': 'horse_dung', '🍾': 'molotov', '🚂': 'car', '🛳️': 'boat', '🚢': 'boat',
  '🏮': 'lantern', '🧊': 'fridge', '🪑': 'chair', '💡': 'lantern', '🛒': 'scrap', '☢️': 'hazmat', '☢': 'hazmat', '⛽': 'lowgrade', '🚁': 'minicopter', '🪪': 'keycard', '🚀': 'rocket', '🪤': 'beartrap', '🚧': 'barricade',   '✨': 'star', '🕊️': 'fly', '🕊': 'fly', '🔨': 'hammer', '🗄️': 'cupboard', '💧': 'water', '🏚️': 'monument', '🗺️': 'map', '✔': 'check', '👖': 'burlap_pants', '🗑': 'trash', '➕': 'plus',
  '❓': 'question', '☀️': 'sun', '🌧️': 'rain', '🌫️': 'fog', '✈️': 'plane', '💥': 'boom', '⚠️': 'warn', '⚠': 'warn', '🛡️': 'shield', '🐠': 'fish_big',
  '🐟': 'fish_raw', '🏗️': 'plan', '🏹': 'bow', '🔄': 'reload', '🍄': 'mushroom', '🗃️': 'box_large', '⬆': 'up', '⬆️': 'up', '🥶': 'cold', '🌙': 'moon',
  '❤': 'heart', '❤️': 'heart', '🍶': 'water_bottle', '🟫': 'metal_ore', '🔩': 'metal_frag', '🟨': 'sulfur_ore', '🧂': 'sulfur', '🥩': 'raw_meat', '🍖': 'cooked_meat',
  '🧢': 'hide_hood', '👕': 'burlap_shirt', '🥾': 'hide_boots', '📜': 'plan', '🥫': 'can_beans', '🪓': 'hatchet', '⛏️': 'pickaxe', '🧨': 'c4', '💣': 'satchel',
  '🌽': 'corn', '🎃': 'pumpkin', '🌍': 'globe', '📱': 'phone', '🏠': 'home', '💾': 'save', '💀': 'skull', '🎯': 'target', '⬛': 'foundation',
  '🪜': 'stairs', '🪟': 'window', '🔺': 'roof', '☁️': 'cloud', '⛈️': 'storm', '💨': 'fog', '🏝️': 'island', '📍': 'pin', '🍴': 'eat', '🤢': 'sick',
  '🌿': 'cloth', '🧺': 'basket', '🔒': 'lock', '🌲': 'tree', '🥵': 'hot', '🌡': 'thermo', '🌡️': 'thermo', '🧭': 'compass', '🍗': 'cooked_meat', '⏸': 'pause', '⏸️': 'pause',
  '⏹': 'stop', '⏹️': 'stop', '🔓': 'unlock', '🏖️': 'island', '🪵': 'wood', '🪨': 'stone', '🧶': 'yarn', '⚫': 'charcoal', '🍣': 'fish_cooked', '🍱': 'fish_cooked_big',
  '🟤': 'leather', '🪢': 'rope', '🟩': 'tarp', '🛞': 'gears', '🔪': 'blade', '🧪': 'flask', '➰': 'spring', '🧵': 'sewing', '🧰': 'toolbox', '🩹': 'bandage',
  '🥿': 'burlap_shoes', '🦺': 'hide_vest', '🪖': 'metal_mask', '🔱': 'spear', '🗡️': 'machete', '🏕️': 'tent', '🪴': 'planter', '🎨': 'palette', '🔊': 'sound',
  '🎮': 'pad', '⌨️': 'keyboard', '🦌': 'deer', '🐻': 'bear', '⤒': 'arrowUp', '⤓': 'arrowDown', '▭': 'floor', '▬': 'halfwall', '🎒️': 'backpack',
};
const EMO_RE = /(?:\p{Extended_Pictographic}|[⬛▭▬⤴⤵⤒⤓])(?:️|‍\p{Extended_Pictographic}️?)*/gu;
const KEEP = new Set(['↺', '↻', '⇄', '←', '→', '▲', '■', '▪', '−', '➶', '©', '®', '™']);
export function iconFor(e) {
  if (KEEP.has(e)) return null;
  const k = EMO[e] || EMO[e.replace(/️/g, '')] || EMO[e + '️'];
  if (!k) return svg(UI.dot);
  return ITEM_ICONS[k] ? svg(ITEM_ICONS[k]) : svg(UI[k] || UI.dot);
}
export function emo(s) {
  return String(s).replace(EMO_RE, (m) => { const r = iconFor(m); return r === null ? m : `<i class="ic">${r}</i>`; });
}

// DOM'daki metinlerde kalan emojileri otomatik olarak ikonlara çevir
export function installEmojiReplacer(root = document.body) {
  const test = (t) => { EMO_RE.lastIndex = 0; return EMO_RE.test(t); };
  const fixText = (node) => {
    const t = node.nodeValue;
    if (!t || !test(t)) return;
    const parent = node.parentNode;
    if (!parent || parent.nodeName === 'SCRIPT' || parent.nodeName === 'STYLE' || parent.nodeName === 'OPTION' || parent.nodeName === 'TEXTAREA') return;
    const span = document.createElement('span');
    span.className = 'emo';
    span.innerHTML = emo(t.replace(/&/g, '&amp;').replace(/</g, '&lt;'));
    parent.replaceChild(span, node);
  };
  const walk = (n) => {
    if (n.nodeType === 3) { fixText(n); return; }
    if (n.nodeType !== 1 || n.nodeName === 'svg' || n.nodeName === 'SCRIPT') return;
    for (const c of Array.from(n.childNodes)) walk(c);
  };
  walk(root);
  const mo = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'characterData') fixText(m.target);
      else for (const n of m.addedNodes) walk(n);
    }
  });
  mo.observe(root, { childList: true, subtree: true, characterData: true });
  return mo;
}

// Canvas'a ikon çiz (harita için)
const imgCache = {};
export function iconImage(name) {
  if (imgCache[name]) return imgCache[name];
  const body = ITEM_ICONS[name] || UI[name] || UI.dot;
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(body, 64));
  imgCache[name] = img;
  return img;
}
