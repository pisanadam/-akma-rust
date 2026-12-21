// Cihazdaki oyuncu profili: toplam istatistikler, başarımlar ve açılmış kaplamalar (bütün dünyalarda ortak)
const KEY = 'yaban_profile_v1';
let P = null;

export function profile() {
  if (P) return P;
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY)); } catch (e) { d = null; }
  P = Object.assign({ v: 1, stats: {}, ach: {}, skins: [] }, d && typeof d === 'object' ? d : {});
  P.stats = Object.assign({}, P.stats); P.ach = Object.assign({}, P.ach); if (!Array.isArray(P.skins)) P.skins = [];
  return P;
}
export function saveProfile() { try { localStorage.setItem(KEY, JSON.stringify(profile())); return true; } catch (e) { return false; } }
export function setProfile(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* yer yok */ } P = null; return profile(); }

// Çok oyunculu kimlik: ad + gizli oyuncu anahtarı (sunucu seni bununla tanır)
const PID = 'yaban_pid', NAME = 'yaban_name';
export function playerSecret() {
  let k = null;
  try { k = localStorage.getItem(PID); } catch (e) { /* */ }
  if (!k || !/^[a-z0-9]{24}$/.test(k)) {
    const a = new Uint8Array(24); crypto.getRandomValues(a);
    k = Array.from(a, (x) => (x % 36).toString(36)).join('');
    try { localStorage.setItem(PID, k); } catch (e) { /* */ }
  }
  return k;
}
export function playerName() {
  let n = '';
  try { n = localStorage.getItem(NAME) || ''; } catch (e) { /* */ }
  if (!n) { n = 'Oyuncu' + (100 + Math.floor(Math.random() * 900)); setPlayerName(n); }
  return n;
}
export function cleanName(n, def = 'Oyuncu') { return String(n == null ? '' : n).replace(/[<>&"'`\\\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16) || def; }
export function setPlayerName(n) { try { localStorage.setItem(NAME, cleanName(n)); } catch (e) { /* */ } }
