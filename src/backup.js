// Kayıt yedeği: dünyaları ve profili dosyaya / metne aktarır, geri yükler.
import { listWorlds, upsertMeta, loadWorldData, saveWorldData, deleteWorld } from './saves.js';
import { profile, setProfile, playerSecret, playerName, cleanName } from './profile.js';
import { loadServers, saveServers } from './nethub.js';
import { safeParse, safeStr, isObj, isNum, int, num, hasItem, parseAddr } from './netutil.js';
import { SKINS } from './skins.js';

const MAGIC = 'YABAN1:', MAX = 40e6;
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

// ---------- Dışa aktarma ----------
export function exportWorld(meta) {
  const data = loadWorldData(meta.id);
  return { yaban: 1, kind: 'world', when: Date.now(), worlds: [{ meta, data }] };
}
export function exportAll() {
  let pid = null; try { pid = playerSecret(); } catch (e) { /* */ }
  return { yaban: 1, kind: 'all', when: Date.now(), worlds: listWorlds().map((meta) => ({ meta, data: loadWorldData(meta.id) })), profile: profile(), servers: loadServers(), pid, name: playerName() };
}
export function fileName(b) {
  const d = new Date(b.when), p = (n) => String(n).padStart(2, '0'), day = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  const n = b.kind === 'all' ? 'tam-yedek' : String(b.worlds[0].meta.name).toLocaleLowerCase('tr').replace(/[ığüşöçâîû]/g, (c) => 'igusocaiu'['ığüşöçâîû'.indexOf(c)]).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'dunya';
  return `yaban-${n}-${day}.json`; // yalnız ASCII: bazı tarayıcılar Türkçe harfli adı atıyor
}

const b64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (t) => { const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
async function pipe(u, T, name) {
  const st = new Blob([u]).stream().pipeThrough(new T(name)).getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await st.read(); if (done) break; n += value.length; if (n > MAX) { st.cancel(); throw new Error('Yedek çok büyük'); } parts.push(value); }
  const o = new Uint8Array(n); let i = 0; for (const p of parts) { o.set(p, i); i += p.length; } return o;
}
// Kopyala-yapıştır için kısa metin (sıkıştırma yoksa düz JSON)
export async function toCode(b) {
  const j = JSON.stringify(b);
  if (typeof CompressionStream === 'undefined') return j;
  try { return MAGIC + b64(await pipe(new TextEncoder().encode(j), CompressionStream, 'gzip')); } catch (e) { return j; }
}

// ---------- İçe aktarma ----------
// Bilinmeyen eşyaları kaldırır (başka sürümden gelen kayıt oyunu düşürmesin)
function scrub(o, depth = 0) {
  if (depth > 12) return;
  for (const k of Object.keys(o)) {
    const v = o[k]; if (!v || typeof v !== 'object') continue;
    if ((k === 'inv' || k === 'wear' || k === 'items' || k === 's') && Array.isArray(v)) { for (let i = 0; i < v.length; i++) if (isObj(v[i]) && typeof v[i].id === 'string' && !hasItem(v[i].id)) v[i] = null; }
    scrub(v, depth + 1);
  }
}
const SIZE = { small: 320, medium: 460, large: 640 };
function cleanMeta(m) {
  if (!isObj(m) || !isNum(m.seed)) return null;
  const sizeKey = has(SIZE, m.sizeKey) ? m.sizeKey : 'medium', now = Date.now();
  const o = {
    id: typeof m.id === 'string' && /^w[a-z0-9]{3,30}$/.test(m.id) ? m.id : '', name: safeStr(m.name, 24).trim() || 'Ada', seedText: safeStr(m.seedText, 20) || String(m.seed), seed: m.seed >>> 0,
    sizeKey, size: num(m.size, 200, 1200, SIZE[sizeKey]), density: num(m.density, 0.3, 3, 1), difficulty: ['easy', 'normal', 'hard'].includes(m.difficulty) ? m.difficulty : 'normal',
    mode: m.mode === 'creative' ? 'creative' : 'survival', research: !!m.research, created: num(m.created, 0, now, now), last: num(m.last, 0, now, now), playTime: num(m.playTime, 0, 1e9),
  };
  for (const k of Object.keys(m)) if (!has(o, k) && ['number', 'boolean', 'string'].includes(typeof m[k])) o[k] = m[k];
  return o;
}
// Metin → temizlenmiş yedek. Bozuksa anlaşılır hata fırlatır.
export async function read(txt) {
  let t = String(txt || '').trim();
  if (!t) throw new Error('Önce bir dosya seç ya da yedek metnini yapıştır.');
  if (t.startsWith(MAGIC)) {
    if (typeof DecompressionStream === 'undefined') throw new Error('Bu cihaz sıkıştırılmış yedek metnini açamıyor. Yedek dosyasını (.json) kullan.');
    try { t = new TextDecoder().decode(await pipe(unb64(t.slice(MAGIC.length).replace(/\s+/g, '')), DecompressionStream, 'gzip')); } catch (e) { throw new Error('Yedek metni eksik ya da bozuk. Tamamını kopyaladığından emin ol.'); }
  }
  const j = safeParse(t, MAX);
  if (!isObj(j) || j.yaban !== 1 || !Array.isArray(j.worlds)) throw new Error('Bu bir YABAN yedeği değil ya da dosya bozuk.');
  const worlds = [];
  for (const w of j.worlds.slice(0, 200)) {
    const meta = isObj(w) && cleanMeta(w.meta); if (!meta) continue;
    const data = isObj(w.data) ? w.data : null; if (data) scrub(data);
    worlds.push({ meta, data });
  }
  const o = { kind: j.kind === 'all' ? 'all' : 'world', when: num(j.when, 0, 1e14), worlds };
  if (o.kind === 'all') {
    if (isObj(j.profile)) {
      const p = j.profile, st = {}, ach = {};
      if (isObj(p.stats)) for (const k of Object.keys(p.stats).slice(0, 200)) if (/^\w{1,24}$/.test(k) && isNum(p.stats[k]) && p.stats[k] >= 0) st[k] = p.stats[k];
      if (isObj(p.ach)) for (const k of Object.keys(p.ach).slice(0, 200)) if (/^\w{1,24}$/.test(k) && p.ach[k]) ach[k] = p.ach[k];
      o.profile = { stats: st, ach, skins: (Array.isArray(p.skins) ? p.skins : []).filter((s) => typeof s === 'string' && has(SKINS, s)) };
    }
    o.servers = (Array.isArray(j.servers) ? j.servers : []).slice(0, 60).map((s) => { const a = isObj(s) && parseAddr(s.ip, s.port); return a ? { name: safeStr(s.name, 24) || a.ip, ip: a.ip, port: a.port } : null; }).filter(Boolean);
    if (typeof j.pid === 'string' && /^[a-z0-9]{24}$/.test(j.pid)) o.pid = j.pid;
    o.name = j.name ? cleanName(j.name) : '';
  }
  if (!worlds.length && !o.profile) throw new Error('Yedekte yüklenecek bir şey yok.');
  return o;
}
export const clash = (b) => { const l = new Set(listWorlds().map((w) => w.id)); return b.worlds.filter((w) => l.has(w.meta.id)).length; };

// Yükler. over: cihazdaki aynı dünyanın üzerine yaz (yoksa kopya eklenir). → { ok, fail }
export function restore(b, over) {
  const ids = new Set(listWorlds().map((w) => w.id)); let ok = 0, fail = 0;
  for (const { meta, data } of b.worlds) {
    const m = Object.assign({}, meta), dup = ids.has(m.id);
    if (!m.id || (dup && !over)) { m.id = 'w' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36) + ok; if (dup) { m.mpid = meta.mpid || meta.id; m.name = `${m.name.slice(0, 16)} (yedek)`; } }
    const old = dup && over ? loadWorldData(m.id) : null;
    if (data && !saveWorldData(m.id, data)) { fail++; if (old) saveWorldData(m.id, old); else if (!dup) deleteWorld(m.id); continue; }
    upsertMeta(m); ids.add(m.id); ok++;
  }
  if (b.profile) { // iki profilin en iyisi: hiçbir ilerleme silinmez
    const p = profile(), n = { v: 1, stats: Object.assign({}, p.stats), ach: Object.assign({}, b.profile.ach, p.ach), skins: [...new Set([...p.skins, ...b.profile.skins])] };
    for (const k in b.profile.stats) n.stats[k] = Math.max(n.stats[k] || 0, b.profile.stats[k]);
    setProfile(Object.assign({}, p, n));
  }
  if (b.servers && b.servers.length) { const l = loadServers(); for (const s of b.servers) if (!l.some((x) => x.ip === s.ip && x.port === s.port)) l.push(s); saveServers(l); }
  try { if (b.pid) localStorage.setItem('yaban_pid', b.pid); if (b.name) localStorage.setItem('yaban_name', b.name); } catch (e) { /* */ }
  return { ok, fail };
}

// ---------- Dosya ve pano ----------
export function saveFile(name, text) {
  const A = window.AndroidApp;
  if (A && A.saveFile) { A.saveFile(name, text); return; }
  const a = document.createElement('a'), u = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 30000);
}
export async function copy(area) {
  try { await navigator.clipboard.writeText(area.value); return true; } catch (e) { /* eski yol */ }
  area.focus(); area.select(); area.setSelectionRange(0, area.value.length);
  try { return document.execCommand('copy'); } catch (e) { return false; }
}
