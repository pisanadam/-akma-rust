// Çok oyunculu ekranları: yerel ağ + kayıtlı sunucular, sunucu ekle/düzenle, doğrudan bağlan, sunucu aç, bekleme.
import { listWorlds, loadWorldData, upsertMeta } from './saves.js';
import { loadServers, saveServers, ping, scanLan, canScan, hostKind, pageServer } from './nethub.js';
import { parseAddr, DEF_PORT, isObj } from './netutil.js';
import { playerName, setPlayerName, cleanName } from './profile.js';
import { REASONS } from './netclient.js';
import { sfx } from './audio.js';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MODES = { ask: ['🔔', 'istekle'], open: ['🔓', 'herkese açık'], pass: ['🔑', 'şifreli'] };
const bars = (ms) => { const n = ms < 60 ? 4 : ms < 120 ? 3 : ms < 250 ? 2 : 1; return `<span class="pbar">${[1, 2, 3, 4].map((i) => `<i class="${i <= n ? 'f' : ''}" style="height:${i * 25}%"></i>`).join('')}</span>`; };

export const PORT_HELP = `<div class="warnb"><b>🏠 Aynı Wi-Fi / hotspot:</b> Ek ayar gerekmez. Arkadaşların oyunu açınca sunucun <b>Yerel Ağ</b> listesinde kendiliğinden görünür.</div>
<div class="warnb"><b>🌐 İnternetten oynamak için port yönlendirme gerekir:</b><ol>
<li>Modem arayüzüne gir (genelde <b>192.168.1.1</b>).</li>
<li><b>Port Yönlendirme / NAT / Sanal Sunucu</b> bölümünü aç.</li>
<li>Protokol <b>TCP</b>, dış ve iç port <b class="pnum">7777</b>, hedef IP: bu cihazın yerel adresi<span class="pip"></span>.</li>
<li>Arkadaşına <b>dış IP adresini</b> ver (tarayıcıda “IP adresim” diye arat) ve portu söyle.</li></ol>
Mobil veride ve bazı ev internetlerinde (CGNAT) port açılamaz; internet sağlayıcından gerçek/statik IP istemen ya da Tailscale, ZeroTier gibi bir sanal ağ uygulaması kullanman gerekir.<br>Portu yalnız oynarken açık tut ve herkese açık yerine <b>istekle</b> ya da <b>şifreli</b> katılımı seç.</div>`;

export const MpMenu = {
  // ---------- Sunucu listesi ----------
  multi() {
    const app = this.app; this.sel = this.sel || null; this.lan = this.lan || new Map(); this.stat = this.stat || new Map();
    this.el.innerHTML = `<div class="mbg"></div><div class="mpanel wide">
      <div class="mtitle"><button data-go="main" class="backb">←</button> 🌐 Çok Oyunculu</div>
      <div class="frow"><label>Oyuncu Adın<input id="mp-name" maxlength="16" value="${esc(playerName())}"></label></div>
      <div class="mpcols"><div>
        <div class="sh">📶 Yerel Ağ</div><div class="wlist" id="mp-lan"></div>
        <div class="sh">🗂️ Kayıtlı Sunucular</div><div class="wlist" id="mp-list"></div>
      </div><div>
        <div class="srow2"><button data-go="join" id="mp-join" class="prime">▶ Sunucuya Katıl</button></div>
        <div class="srow2"><button data-go="direct">🔗 Doğrudan Bağlan</button><button data-go="add">➕ Sunucu Ekle</button></div>
        <div class="srow2"><button data-go="edit" id="mp-edit">✏️ Düzenle</button><button data-go="del" id="mp-del">🗑 Sil</button><button data-go="ref">🔄 Yenile</button></div>
        <button data-go="hostNew" class="prime">🏠 Sunucu Aç / Oda Kur</button>
        <div class="muted">${canScan() ? 'Aynı Wi-Fi ya da hotspot’taki açık dünyalar kendiliğinden listelenir. Katılınca dünya sahibine istek gider.' : 'Tarayıcı yerel ağı tarayamaz: sunucunun adresini ekleyerek bağlan. Otomatik bulma Android uygulamasında çalışır.'}</div>
      </div></div></div>`;
    this.bind({
      join: () => { const s = this.picked(); if (s) app.joinServer(s); }, direct: () => this.show('direct'), add: () => { this.editing = null; this.show('serverForm'); },
      edit: () => { const s = this.picked(); if (s && s.i != null) { this.editing = s.i; this.show('serverForm'); } }, ref: () => { this.lan.clear(); this.stat.clear(); this.refresh(true); },
      del: () => { const s = this.picked(), b = this.el.querySelector('#mp-del'); if (!s || s.i == null) return; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Emin misin?'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = '🗑 Sil'; } }, 2500); return; } const l = loadServers(); l.splice(s.i, 1); saveServers(l); this.sel = null; this.multi(); },
    });
    const nm = this.el.querySelector('#mp-name'); nm.onchange = () => { setPlayerName(nm.value); nm.value = playerName(); };
    this.refresh(true);
    clearInterval(this.scanT);
    this.scanT = setInterval(() => { if (this.screen !== 'multi' || !this.el.classList.contains('show')) { clearInterval(this.scanT); return; } this.refresh(++this.scanN % 3 === 0); }, 3500);
  },
  // Listedeki seçili sunucu
  rows() {
    const out = [], P = pageServer(); if (P) out.push(Object.assign({ key: 'page', name: 'Bu sunucu' }, P));
    for (const [k, v] of this.lan) out.push({ key: 'l' + k, name: v.i.name, ip: v.a.ip, port: v.a.port, lan: v });
    loadServers().forEach((s, i) => out.push(Object.assign({ key: 's' + i, i }, s)));
    return out;
  },
  picked() { return this.rows().find((r) => r.key === this.sel) || null; },
  refresh(all) {
    this.scanN = this.scanN || 0; const now = Date.now();
    for (const [k, v] of this.lan) if (now - v.t > 12000) this.lan.delete(k);
    scanLan((a, i) => { this.lan.set(a.ip + ':' + a.port, { a, i, t: Date.now() }); this.draw(); });
    if (all) for (const s of this.rows()) if (!s.lan) { const k = s.ip + ':' + s.port; ping(s).then((r) => { this.stat.set(k, r); this.draw(); }); }
    this.draw();
  },
  draw() {
    if (this.screen !== 'multi') return; const L = this.el.querySelector('#mp-lan'), S = this.el.querySelector('#mp-list'); if (!L || !S) return;
    const rows = this.rows(); if (!rows.some((r) => r.key === this.sel)) this.sel = null;
    const card = (r) => {
      const q = r.lan ? { info: r.lan.i, ms: 5 } : this.stat.get(r.ip + ':' + r.port), i = q && q.info;
      const st = !q ? '…' : i ? `<span class="${i.ok ? 'on' : 'bad'}">${i.n}/${i.max}</span> ${bars(q.ms)}<br>${i.ok ? (r.lan ? 'yerel ağ' : q.ms + ' ms') : 'sürüm farklı'}` : `<span class="bad">${q.err === 'noworld' ? 'dünya kapalı' : q.err === 'other' ? 'YABAN değil' : 'kapalı'}</span>`;
      return `<button class="srv ${r.key === this.sel ? 'sel' : ''}" data-s="${r.key}"><span class="si">${r.lan || r.page ? '🏠' : '🌍'}</span><span class="sn"><b>${esc(r.name)}</b><small>${i ? `👑 ${esc(i.host)} · ${i.cr ? '✨ Yaratıcı' : '🌱 Hayatta kalma'} · ${i.pvp ? '⚔️' : '🤝'} · ${MODES[i.mode].join(' ')}` : `${esc(r.ip)}:${r.port}`}</small><small>${i ? `${esc(r.ip)}:${r.port}` : ''}</small></span><span class="st">${st}</span></button>`;
    };
    const lan = rows.filter((r) => r.i == null), saved = rows.filter((r) => r.i != null);
    L.innerHTML = lan.map(card).join('') || `<div class="muted">${canScan() ? '🔎 Aranıyor… Aynı ağdaki bir arkadaşın sunucu açınca burada görünür.' : 'Yerel ağ taraması yalnız Android uygulamasında var.'}</div>`;
    S.innerHTML = saved.map(card).join('') || '<div class="muted">Kayıtlı sunucu yok. ➕ Sunucu Ekle ile ad, IP ve port gir.</div>';
    this.el.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => { const k = b.dataset.s, now = Date.now(); if (this.sel === k && now - (this.tapT || 0) < 450) { const s = this.picked(); if (s) this.app.joinServer(s); return; } this.tapT = now; this.sel = k; sfx('ui'); this.draw(); }; });
    const s = this.picked(), off = (id, v) => { const b = this.el.querySelector(id); if (b) b.classList.toggle('off', v); };
    off('#mp-join', !s); off('#mp-edit', !s || s.i == null); off('#mp-del', !s || s.i == null);
  },

  // ---------- Ekle / düzenle / doğrudan bağlan ----------
  serverForm() {
    const l = loadServers(), e = this.editing != null ? l[this.editing] : null;
    this.addrForm({ title: e ? '✏️ Sunucuyu Düzenle' : '➕ Sunucu Ekle', name: e ? e.name : '', named: true, ip: e ? e.ip : '', port: e ? e.port : DEF_PORT, btn: '✔ Kaydet', go: (a, name) => { const s = { name: name || a.ip, ip: a.ip, port: a.port }; if (e) l[this.editing] = s; else l.push(s); saveServers(l); this.sel = 's' + (e ? this.editing : l.length - 1); this.show('multi'); } });
  },
  direct() {
    let q = null; try { q = JSON.parse(localStorage.getItem('yaban_last_srv')); } catch (e) { /* */ }
    this.addrForm({ title: '🔗 Doğrudan Bağlan', ip: isObj(q) ? q.ip : '', port: isObj(q) ? q.port : DEF_PORT, btn: '▶ Katıl', go: (a) => { try { localStorage.setItem('yaban_last_srv', JSON.stringify(a)); } catch (e) { /* */ } this.app.joinServer(a); } });
  },
  addrForm(o) {
    this.el.innerHTML = `<div class="mbg"></div><div class="mpanel">
      <div class="mtitle"><button data-go="multi" class="backb">←</button> ${o.title}</div>
      ${o.named ? `<label>Sunucu Adı<input id="sf-name" maxlength="24" placeholder="Arkadaşımın adası" value="${esc(o.name)}"></label>` : ''}
      <div class="frow"><label style="flex:2.2">Sunucu IP Adresi<input id="sf-ip" maxlength="253" inputmode="url" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="192.168.1.20 ya da oyun.ornek.com" value="${esc(o.ip)}"></label>
      <label>Port<input id="sf-port" type="number" min="1" max="65535" value="${Number(o.port) || DEF_PORT}"></label></div>
      <div class="muted" id="sf-err">Port, sunucuyu açan kişinin seçtiği sayıdır (varsayılan ${DEF_PORT}).</div>
      <button id="sf-go" class="prime">${o.btn}</button></div>`;
    this.bind();
    const $ = (q) => this.el.querySelector(q), ip = $('#sf-ip'), port = $('#sf-port');
    // "ip:port" yapıştırıldıysa ayır
    ip.onchange = () => { const m = ip.value.trim().match(/:(\d{1,5})\/?$/); if (m) { const a = parseAddr(ip.value); if (a) { ip.value = a.ip; port.value = a.port; } } };
    const go = () => { ip.onchange(); const a = parseAddr(ip.value, port.value); if (!a) { const er = $('#sf-err'); er.innerHTML = '<span style="color:#ff9a86">Geçerli bir IP adresi ya da alan adı ve 1–65535 arası port gir.</span>'; sfx('empty'); return; } sfx('ui'); o.go(a, o.named ? cleanName($('#sf-name').value, '').slice(0, 24) : ''); };
    $('#sf-go').onclick = go; this.el.querySelectorAll('input').forEach((i) => { i.onkeydown = (e) => { if (e.key === 'Enter') go(); }; });
  },

  // ---------- Bekleme / sonuç ----------
  waiting() {
    const w = this.wst || {}, T = { connect: ['📡 Bağlanılıyor…', ''], hello: ['📡 Bağlanılıyor…', ''], wait: ['🔔 İstek gönderildi', 'Dünya sahibi kabul edince oyun başlayacak.'], load: ['🌍 Dünya indiriliyor…', ''] }[w.st];
    const box = w.fail ? `<h3>⚠️ ${esc(w.title || 'Bağlanılamadı')}</h3><div>${esc(w.fail)}</div><div class="muted">${esc(w.addr.ip)}:${w.addr.port}</div><div class="srow2" style="width:100%;max-width:420px"><button data-go="again" class="prime">🔄 Yeniden Bağlan</button><button data-go="multi">Sunucu Listesi</button></div>`
      : w.st === 'pass' ? `<h3>🔑 ${esc(w.name || '')}</h3><div>Bu sunucu şifreli.</div><input id="wp" type="password" maxlength="24" placeholder="Şifre" style="max-width:260px;width:100%"><div class="srow2" style="width:100%;max-width:420px"><button data-go="passgo" class="prime">▶ Katıl</button><button data-go="cancel">Vazgeç</button></div>`
        : `<div class="spin"></div><h3>${T ? T[0] : ''}</h3><div>${esc(w.name || '')}</div><div class="muted">${T && T[1] ? T[1] : `${esc(w.addr.ip)}:${w.addr.port}`}</div>${w.st === 'load' ? '' : '<div class="srow2" style="width:100%;max-width:260px"><button data-go="cancel">Vazgeç</button></div>'}`;
    this.el.innerHTML = `<div class="mbg"></div><div class="mpanel"><div class="mtitle">🌐 Çok Oyunculu</div><div class="wait">${box}</div></div>`;
    const pass = () => { const v = this.el.querySelector('#wp').value; if (v) w.join.withPass(v); };
    this.bind({ cancel: () => { if (w.join) w.join.cancel(); this.show('multi'); }, again: () => this.app.joinServer(w.addr, w.pass), passgo: pass });
    const i = this.el.querySelector('#wp'); if (i) { i.focus(); i.onkeydown = (e) => { if (e.key === 'Enter') pass(); }; }
  },
  waitState(p) { this.wst = Object.assign({}, p.fresh ? {} : this.wst, p); this.show('waiting'); },
  failText(r, x) { return (REASONS[r] || REASONS.lost) + (r === 'kick' && x ? `: ${x}` : ''); },

  // ---------- Sunucu aç ----------
  hostNew() {
    const g = this.app.game, kind = hostKind(), worlds = listWorlds(), back = g ? 'back' : 'multi';
    if (!kind) {
      this.el.innerHTML = `<div class="mbg"></div><div class="mpanel"><div class="mtitle"><button data-go="${back}" class="backb">←</button> 🏠 Sunucu Aç</div>
        <div class="warnb"><b>Tarayıcı tek başına sunucu olamaz.</b><br>• <b>Telefonda:</b> Android uygulamasını kullan; sunucu doğrudan oyunun içinden açılır.<br>• <b>Bilgisayarda:</b> Oyun klasöründe <span class="codeb">node server/sunucu.mjs</span> komutunu çalıştır ve <span class="codeb">http://localhost:${DEF_PORT}</span> adresini aç; bu düğme orada çalışır.</div>${PORT_HELP}</div>`;
      this.bind({ back: () => this.back() }); return;
    }
    const cur = g ? g.meta : worlds.find((w) => w.id === this.hostW) || worlds[0], mp = (cur && cur.mp) || {};
    const seg = (id, L, v) => `<div class="seg" id="${id}">${L.map(([k, n]) => `<button data-v="${k}" class="${String(k) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    if (!cur) { this.el.innerHTML = `<div class="mbg"></div><div class="mpanel"><div class="mtitle"><button data-go="multi" class="backb">←</button> 🏠 Sunucu Aç</div><div class="muted">Önce arkadaşlarınla oynayacağın bir dünya oluştur.</div><button data-go="newWorld" class="prime">➕ Yeni Dünya</button></div>`; this.bind(); return; }
    this.el.innerHTML = `<div class="mbg"></div><div class="mpanel wide">
      <div class="mtitle"><button data-go="${back}" class="backb">←</button> 🏠 ${g ? 'Bu Dünyayı Ağa Aç' : 'Sunucu Aç / Oda Kur'}</div>
      <div class="mpcols"><div>
        ${g ? `<div class="muted">Dünya: <b>${esc(cur.name)}</b></div>` : `<div class="lbl">Dünya</div><div class="wlist" style="max-height:170px;overflow:auto">${worlds.map((w) => `<button class="srv ${w.id === cur.id ? 'sel' : ''}" data-w="${esc(w.id)}"><span class="si">🌍</span><span class="sn"><b>${esc(w.name)}</b><small>${w.mode === 'creative' ? '✨ Yaratıcı' : '🌱 Hayatta kalma'}</small></span></button>`).join('')}</div>`}
        <label>Sunucu Adı<input id="h-name" maxlength="24" value="${esc(mp.name || cur.name)}"></label>
        <div class="frow"><label>Oyuncu Adın<input id="h-me" maxlength="16" value="${esc(playerName())}"></label>${kind === 'app' ? `<label>Port<input id="h-port" type="number" min="1024" max="65535" value="${mp.port || DEF_PORT}"></label>` : ''}</div>
        <div class="lbl">En Fazla Oyuncu</div>${seg('h-max', [[2, '2'], [4, '4'], [6, '6'], [8, '8'], [12, '12']], mp.max || 4)}
        <div class="lbl">Kimler Katılabilir</div>${seg('h-mode', [['ask', '🔔 İstekle'], ['pass', '🔑 Şifreyle'], ['open', '🔓 Herkes']], mp.mode || 'ask')}
        <label id="h-pl">Şifre<input id="h-pass" maxlength="24" autocomplete="off" value="${esc(mp.pass || '')}"></label>
        <div class="lbl">Oyuncular Arası Savaş</div>${seg('h-pvp', [[0, '🤝 Dostluk'], [1, '⚔️ Savaş açık']], mp.pvp ? 1 : 0)}
        <div class="muted" id="h-err"></div><button id="h-go" class="prime">🏠 Sunucuyu Aç</button>
      </div><div>${PORT_HELP}<div class="warnb"><b>📱 Dünya bu cihazda çalışır.</b> Oyun ekranda açık kaldığı sürece sunucu açıktır; oyunu kapatırsan ya da uzun süre arka plana atarsan herkesin bağlantısı kesilir. Arkadaşlarının eşyaları bu dünyada saklanır, tekrar geldiklerinde kaldıkları yerden sürer.</div></div></div></div>`;
    this.bind({ back: () => this.back() });
    const $ = (q) => this.el.querySelector(q), val = (id) => $(`#${id} .on`).dataset.v, upd = () => { $('#h-pl').style.display = val('h-mode') === 'pass' ? '' : 'none'; };
    this.el.querySelectorAll('.seg').forEach((s) => s.querySelectorAll('button').forEach((b) => { b.onclick = () => { s.querySelectorAll('button').forEach((x) => x.classList.remove('on')); b.classList.add('on'); sfx('ui'); upd(); }; }));
    this.el.querySelectorAll('[data-w]').forEach((b) => { b.onclick = () => { this.hostW = b.dataset.w; sfx('ui'); this.hostNew(); }; });
    const pn = $('#h-port'), num = $('.pnum'); if (pn) pn.oninput = () => { num.textContent = pn.value || DEF_PORT; }; if (num) num.textContent = kind === 'app' ? pn.value : location.port || 80;
    upd();
    $('#h-go').onclick = () => {
      const port = pn ? Math.floor(Number(pn.value)) : 0, mode = val('h-mode'), pass = $('#h-pass').value.trim(), er = (t) => { $('#h-err').innerHTML = `<span style="color:#ff9a86">${t}</span>`; sfx('empty'); };
      if (pn && !(port >= 1024 && port <= 65535)) { er('Port 1024 ile 65535 arasında olmalı.'); return; }
      if (mode === 'pass' && pass.length < 3) { er('Şifre en az 3 karakter olmalı.'); return; }
      setPlayerName($('#h-me').value);
      const o = { name: cleanName($('#h-name').value, cur.name).slice(0, 24), port, max: Number(val('h-max')), mode, pass: mode === 'pass' ? pass : '', pvp: val('h-pvp') === '1' };
      cur.mp = { name: $('#h-name').value.trim().slice(0, 24), port: port || mp.port, max: o.max, mode, pass, pvp: o.pvp }; upsertMeta(cur);
      if (g) this.app.openLan(o); else { cur.last = Date.now(); upsertMeta(cur); this.app.startWorld(cur, loadWorldData(cur.id), () => this.app.openLan(o)); }
    };
  },
};
