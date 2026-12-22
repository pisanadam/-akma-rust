// Ağdan ya da dosyadan gelen veriyi güvenle okumak için ortak yardımcılar.
import { ITEMS } from './items.js';
import { SKINS } from './skins.js';

export const PROTO = 1;          // ağ protokolü sürümü: farklıysa bağlanılmaz
export const GAME_VER = '0.17';
export const DEF_PORT = 7777;    // oyun (TCP)
export const LAN_PORT = 47777;   // yerel ağ keşfi (UDP)

const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
export const hasItem = (id) => typeof id === 'string' && own(ITEMS, id);

// Metinlerdeki HTML'e karışabilecek karakterleri ve tehlikeli anahtarları atarak JSON okur
const BAD = /[<>"&\\`\u0000-\u001f\u007f]/g;
export function safeStr(s, n = 1e6) { return String(s == null ? '' : s).replace(BAD, '').replace(/'/g, '’').slice(0, n); }
export function safeParse(txt, max = 8e6) {
  if (typeof txt !== 'string' || txt.length > max) return null;
  try {
    return JSON.parse(txt, (k, v) => {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') return undefined;
      if (k !== '' && /[<>"&'`]/.test(k)) return undefined;
      return typeof v === 'string' ? safeStr(v) : v;
    });
  } catch (e) { return null; }
}
export const isObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
export const isNum = (n) => typeof n === 'number' && isFinite(n);
export function num(v, lo, hi, def = 0) { return isNum(v) ? Math.max(lo, Math.min(hi, v)) : def; }
export function int(v, lo, hi, def = 0) { return Math.round(num(v, lo, hi, def)); }

// Tek eşya kaydı: bilinmeyen alanlar atılır, sayılar sınırlanır
export function cleanItem(it) {
  if (!isObj(it) || !hasItem(it.id)) return null;
  const d = ITEMS[it.id], n = int(it.n, 0, Math.max(1, d.s || 1), 0);
  if (n <= 0) return null;
  const o = { id: it.id, n };
  if (d.dur) o.dur = num(it.dur, 0, d.dur, d.dur);
  if (d.o2) o.o2 = num(it.o2, 0, d.o2, d.o2);
  if (d.gun && it.ammo) o.ammo = int(it.ammo, 0, d.gun.mag || 1, 0);
  if (it.rp) o.rp = int(it.rp, 0, 20);
  if (it.q) o.q = int(it.q, 0, 5);
  if (typeof it.at === 'string' && hasItem(it.at) && ITEMS[it.at].av) o.at = it.at;
  if (typeof it.sk === 'string' && own(SKINS, it.sk)) o.sk = it.sk;
  if (Array.isArray(it.att)) { const a = it.att.filter((x) => typeof x === 'string' && hasItem('att_' + x)).slice(0, 3); if (a.length) o.att = a; }
  return o;
}
export function cleanItems(a, max = 60) { return Array.isArray(a) ? a.slice(0, max).map((x) => (x ? cleanItem(x) : null)) : []; }
// Kıyaslama anahtarı
export function itemSig(it) { return it ? `${it.id}|${it.n}|${it.dur != null ? Math.round(it.dur * 10) : ''}|${it.ammo || 0}|${it.q || 0}|${it.rp || 0}|${it.at || ''}|${it.sk || ''}|${it.att ? it.att.join(',') : ''}|${it.o2 != null ? Math.round(it.o2) : ''}` : ''; }
export function sameKind(a, b) { return !!a && !!b && a.id === b.id && (a.q || 0) === (b.q || 0) && (ITEMS[a.id].s || 1) > 1; }

// Oyuncu kaydı (envanter, can, tarifler, görevler)
export function cleanSelf(d) {
  if (!isObj(d)) return null;
  const p = isObj(d.player) ? d.player : {}, L = 4000;
  const buffs = {}; if (isObj(p.buffs)) for (const k of ['heal', 'warm', 'ore', 'wood', 'scrap', 'rad']) if (p.buffs[k] > 0) buffs[k] = num(p.buffs[k], 0, 7200);
  const queue = (Array.isArray(d.queue) ? d.queue : []).slice(0, 30).filter((q) => isObj(q) && hasItem(q.id)).map((q) => ({ id: q.id, n: int(q.n, 1, 999, 1), t: num(q.t, 0.1, 9999, 5), left: num(q.left, 0, 9999, 5), out: int(q.out, 1, 999, 1) }));
  const st = {}, g = isObj(d.prog) ? d.prog : null;
  if (g && isObj(g.stats)) for (const k of Object.keys(g.stats).slice(0, 80)) if (/^[a-z0-9_]{1,24}$/i.test(k) && isNum(g.stats[k])) st[k] = g.stats[k];
  return {
    player: {
      x: num(p.x, -L, L), y: num(p.y, -200, 400), z: num(p.z, -L, L), yaw: num(p.yaw, -1e6, 1e6), pitch: num(p.pitch, -1.6, 1.6),
      hp: num(p.hp, 0, 100, 100), food: num(p.food, 0, 100, 60), water: num(p.water, 0, 100, 60), rads: num(p.rads, 0, 100), bleed: num(p.bleed, 0, 20), buffs,
      o2: num(p.o2, 0, 100, 100), flying: !!p.flying, active: int(p.active, 0, 5), dead: !!p.dead, inv: cleanItems(p.inv, 30), wear: cleanItems(p.wear, 4),
    },
    queue, buildType: typeof d.buildType === 'string' ? d.buildType : 'foundation',
    learned: (Array.isArray(d.learned) ? d.learned : []).filter(hasItem).slice(0, 400),
    markers: (Array.isArray(d.markers) ? d.markers : []).slice(0, 8).filter(isObj).map((m) => ({ x: int(m.x, -L, L), z: int(m.z, -L, L) })),
    prog: g ? { stats: st, q: int(g.q, 0, 999), qn: num(g.qn, 0, 1e6), seen: (Array.isArray(g.seen) ? g.seen : []).filter((x) => typeof x === 'string' || isNum(x)).slice(0, 200), alive: num(g.alive, 0, 1e9) } : null,
  };
}

// SHA-256 (crypto.subtle güvenli olmayan sayfalarda yok)
export function sha256(str) {
  const K = [], H = [];
  const frac = (x) => ((x - Math.floor(x)) * 4294967296) | 0;
  for (let n = 2, i = 0; i < 64; n++) { let pr = true; for (let f = 2; f * f <= n; f++) if (n % f === 0) { pr = false; break; } if (pr) { if (i < 8) H[i] = frac(Math.sqrt(n)); K[i++] = frac(Math.cbrt(n)); } }
  const b = Array.from(new TextEncoder().encode(str)), bl = b.length * 8;
  b.push(0x80); while (b.length % 64 !== 56) b.push(0);
  for (let i = 7; i >= 0; i--) b.push(i > 3 ? 0 : (bl >>> (i * 8)) & 255);
  const rr = (x, n) => (x >>> n) | (x << (32 - n)), w = new Array(64);
  for (let o = 0; o < b.length; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = (b[o + i * 4] << 24) | (b[o + i * 4 + 1] << 16) | (b[o + i * 4 + 2] << 8) | b[o + i * 4 + 3];
    for (let i = 16; i < 64; i++) { const x = w[i - 15], y = w[i - 2]; w[i] = (w[i - 16] + (rr(x, 7) ^ rr(x, 18) ^ (x >>> 3)) + w[i - 7] + (rr(y, 17) ^ rr(y, 19) ^ (y >>> 10))) | 0; }
    let [A, B, C, D, E, F, G, I] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (I + (rr(E, 6) ^ rr(E, 11) ^ rr(E, 25)) + ((E & F) ^ (~E & G)) + K[i] + w[i]) | 0, t2 = ((rr(A, 2) ^ rr(A, 13) ^ rr(A, 22)) + ((A & B) ^ (A & C) ^ (B & C))) | 0;
      I = G; G = F; F = E; E = (D + t1) | 0; D = C; C = B; B = A; A = (t1 + t2) | 0;
    }
    [A, B, C, D, E, F, G, I].forEach((v, i) => { H[i] = (H[i] + v) | 0; });
  }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
}

// "1.2.3.4:7777", "evim.ddns.net", "ws://…" → { ip, port }
export function parseAddr(s, port) {
  let t = String(s || '').trim().replace(/^[a-z]+:\/\//i, '').replace(/[/?#].*$/, '');
  const m = t.match(/^(.*):(\d{1,5})$/);
  if (m && !m[1].includes(':')) { t = m[1]; if (!port) port = Number(m[2]); }
  t = t.toLowerCase();
  const p = Number(port) || DEF_PORT;
  if (!t || t.length > 253 || !/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/.test(t) || p < 1 || p > 65535) return null;
  if (/^[\d.]+$/.test(t)) { const q = t.split('.'); if (q.length !== 4 || q.some((x) => x === '' || Number(x) > 255)) return null; }
  return { ip: t, port: Math.floor(p) };
}
