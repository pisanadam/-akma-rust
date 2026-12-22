// Sunucu açma, yerel ağ taraması ve kayıtlı sunucu listesi.
import { Host } from './nethost.js';
import { safeParse, safeStr, isObj, isNum, int, parseAddr, DEF_PORT, PROTO } from './netutil.js';
import { cleanName } from './profile.js';

const A = () => window.AndroidApp;
const LOOP = /^(localhost|127\.0\.0\.1|\[::1\])$/;

// Bu cihaz sunucu açabilir mi? 'app' (Android), 'relay' (bilgisayar sunucusundan açılan sayfa) ya da null
export function hostKind() {
  if (A() && A().startServer) return 'app';
  if (location.protocol === 'http:' && LOOP.test(location.hostname)) return 'relay';
  return null;
}
export const canScan = () => !!(A() && A().scanLan);
// Oyun bir YABAN sunucusunun sayfasından mı açıldı?
export const pageServer = () => (location.protocol === 'http:' && !A() ? { ip: location.hostname, port: Number(location.port) || 80, page: true } : null);

// ---------- Kayıtlı sunucular ----------
const LIST = 'yaban_servers_v1';
export function loadServers() {
  try { const l = JSON.parse(localStorage.getItem(LIST)); return Array.isArray(l) ? l.filter((s) => isObj(s) && parseAddr(s.ip, s.port)).slice(0, 60).map((s) => ({ name: safeStr(s.name, 24) || s.ip, ip: String(s.ip), port: Number(s.port) || DEF_PORT })) : []; } catch (e) { return []; }
}
export function saveServers(l) { try { localStorage.setItem(LIST, JSON.stringify(l)); } catch (e) { /* yer yok */ } }

export function cleanInfo(j) {
  if (!isObj(j) || !j.yaban) return null;
  return { v: int(j.v, 0, 1e6), name: safeStr(j.name, 24) || 'YABAN', host: cleanName(j.host), n: int(j.n, 0, 99), max: int(j.max, 0, 99), mode: ['ask', 'open', 'pass'].includes(j.mode) ? j.mode : 'ask', pvp: !!j.pvp, cr: !!j.cr, id: safeStr(j.id, 40), ok: j.v === PROTO };
}
// Durum sorgusu → { info, ms } ya da { err }
export async function ping(s, ms = 4000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms), t0 = performance.now();
  try {
    const r = await fetch(`http://${s.ip}:${s.port}/info`, { signal: c.signal, cache: 'no-store' }), d = performance.now() - t0, i = cleanInfo(safeParse(await r.text(), 4000));
    return i ? { info: i, ms: Math.round(d) } : { err: r.status === 503 ? 'noworld' : 'other' };
  } catch (e) { return { err: 'off' }; } finally { clearTimeout(t); }
}

// ---------- Yerel ağ taraması (yalnız uygulamada) ----------
let lanCb = null;
window.onLan = (txt) => { const m = safeParse(txt, 4000), i = m && cleanInfo(m), a = m && parseAddr(m.ip, m.port); if (i && a && lanCb) lanCb(a, i); };
export function scanLan(cb) { lanCb = cb; if (canScan()) { try { A().scanLan(); } catch (e) { /* */ } } }
export function localIps() { try { return String(A() && A().localIps ? A().localIps() : '').split(',').filter((x) => /^[\d.]+$/.test(x)); } catch (e) { return []; } }

// ---------- Sunucu aç ----------
// opts: { name, port, max, mode, pass, pvp }. Başarılıysa Host, değilse Error
export function openServer(g, opts, onLost) {
  return new Promise((ok, no) => {
    const kind = hostKind(); let url;
    if (!kind) { no(new Error('Bu cihazda sunucu açılamıyor')); return; }
    if (kind === 'app') {
      const key = Array.from(crypto.getRandomValues(new Uint8Array(20)), (x) => (x % 36).toString(36)).join('');
      const err = A().startServer(opts.port, key); if (err) { no(new Error(/in use|EADDRINUSE/i.test(err) ? `${opts.port} portu kullanımda. Başka bir port dene.` : err)); return; }
      url = `ws://127.0.0.1:${opts.port}/host?key=${key}`; opts.addr = localIps();
    } else { url = `ws://${location.host}/host`; opts.port = Number(location.port) || 80; opts.addr = []; }
    let h = null; const ws = new WebSocket(url), stop = () => { if (kind === 'app') { try { A().stopServer(); } catch (e) { /* */ } } };
    const to = setTimeout(() => { ws.onclose = null; ws.close(); stop(); no(new Error('Sunucu başlatılamadı (yanıt yok)')); }, 6000);
    const q = [];
    ws.onmessage = (e) => { if (typeof e.data !== 'string') return; if (h) h.onFrame(e.data); else q.push(e.data); };
    ws.onclose = () => { clearTimeout(to); if (h) { if (!h.closed) { h.close(); if (g.net === h) g.net = null; onLost(); } } else { stop(); no(new Error(kind === 'relay' ? 'Bu bilgisayar sunucusunda zaten açık bir dünya var (başka sekme?)' : 'Sunucu başlatılamadı')); } };
    ws.onopen = () => {
      clearTimeout(to);
      try {
        const link = { send: (t) => { if (ws.readyState === 1) ws.send(t); }, buffered: () => ws.bufferedAmount, close: () => { setTimeout(() => { ws.close(); stop(); }, 250); } };
        h = new Host(g, opts, link); for (const t of q.splice(0)) h.onFrame(t); ok(h);
      } catch (e) { ws.onclose = null; ws.close(); stop(); no(e); }
    };
  });
}
