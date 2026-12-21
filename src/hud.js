// Oyun içi arayüz: HUD, hızlı çubuk, envanter, üretim, konteyner, inşa/çekiç menüleri, ölüm ekranı
import { emo, ui, iconImage } from './icons.js';
import { ITEMS, RECIPES, moveSlot, costText, WEAR_SLOTS } from './items.js';
import { PIECES, GRADES, GRADE_ORDER, DOORLIKE, doorName, maxHp } from './building.js';
import { ENT } from './entities.js';
import { layoutOf, DEFAULT_LAYOUT } from './settings.js';
import { sfx } from './audio.js';
import { HUD2_HTML, HudMixin } from './hud2.js';
import { skinSwatch, SKINS } from './skins.js';

export const HUD_HTML = `
<div id="look"></div>
<div id="crosshair"></div>
<div class="bowbar" id="bowbar"><b></b></div>
<div id="hint"></div>
<div id="dmg"></div>
<div class="mv" data-id="stats" id="stats">
  <div class="bar hp"><i>${ui('heart')}</i><b></b><span></span></div>
  <div class="bar food"><i>${ui('food')}</i><b></b><span></span></div>
  <div class="bar water"><i>${ui('water')}</i><b></b><span></span></div>
</div>
<div id="topinfo"><span id="clock"></span> <span id="fps"></span></div>
<div id="scopeov"><i></i></div>
<div id="notes"></div>
<div id="queue"></div>
<div id="ammo" data-btn="ammo"></div>
<div class="mv" data-id="hotbar" id="hotbar"></div>
<div class="mv btn" data-id="joy" id="joy"><div class="ring"></div><div class="knob"></div></div>
<div class="mv btn big" data-id="attack" data-btn="attack"><i>${ui('fist')}</i><span>Vur</span></div>
<div class="mv btn" data-id="use" data-btn="use" id="btn-use"><i>${ui('hand')}</i><span>Etkileşim</span></div>
<div class="mv btn" data-id="jump" data-btn="jump"><i>${ui('jump')}</i><span>Zıpla</span></div>
<div class="mv btn" data-id="crouch" data-btn="crouch" id="btn-crouch"><i>${ui('crouch')}</i><span>Eğil</span></div>
<div class="mv btn" data-id="piece" data-btn="piece" id="btn-piece"><i>${ui('plan')}</i><span>Yapı</span></div>
<div class="mv btn sm" data-id="inv" data-btn="inv"><i>${ui('backpack')}</i></div>
<div class="mv btn sm" data-id="craft" data-btn="craft"><i>${ui('craft')}</i></div>
<div class="mv btn sm" data-id="pause" data-btn="pause"><i>${ui('pause')}</i></div>
<div class="mv btn sm" data-id="map" data-btn="map"><i>${ui('map')}</i></div>
<div class="mv btn sm" data-id="full" data-btn="full" id="btn-full"><i>${ui('full')}</i></div>
<div id="mapov"><canvas></canvas><div class="maplg">🗺️ Haritaya dokun: 📍 işaret koy / kaldır · Kenara dokun: kapat</div></div>
` + HUD2_HTML;

const SIZES = { map: 52, joy: 150, attack: 92, use: 68, jump: 68, crouch: 58, piece: 60, inv: 52, craft: 52, pause: 46, nv: 50, chat: 46, players: 46 };

export function applyLayout(root, s) {
  root.querySelectorAll('.mv').forEach((el) => {
    const id = el.dataset.id;
    const L = layoutOf(s, id);
    const isBtn = el.classList.contains('btn');
    const k = (isBtn ? s.btnScale : 1) * (L.k || 1);
    if (SIZES[id]) { el.style.width = el.style.height = SIZES[id] + 'px'; }
    el.style.left = (L.x * 100) + '%';
    el.style.top = (L.y * 100) + '%';
    el.style.transform = `translate(-50%,-50%) scale(${k})`;
    if (isBtn) el.style.opacity = s.btnOpacity;
  });
}

export function slotHTML(it, extra = '') {
  if (!it) return `<div class="slot ${extra}"></div>`;
  const d = ITEMS[it.id];
  const mx = d.dur ? d.dur * Math.max(0.5, 1 - (it.rp || 0) * 0.07) : 0;
  const dur = it.dur != null && d.dur ? `<em style="width:${Math.max(0, Math.min(1, it.dur / d.dur)) * 100}%${it.dur < mx * 0.2 ? ';background:#d6452c' : ''}"></em>${it.rp ? `<em class="mx" style="left:calc(3px + ${mx / d.dur * 88}%)"></em>` : ''}` : '';
  const sk = it.sk && SKINS[it.sk] ? `<u class="sk" style="${skinSwatch(it.sk)}"></u>` : '';
  const n = it.n > 1 ? `<b>${it.n >= 10000 ? Math.floor(it.n / 1000) + 'k' : it.n}</b>` : '';
  const q = it.q ? `<s class="q">${'★'.repeat(it.q)}</s>` : '';
  const o2 = it.o2 != null && d.o2 ? `<em style="width:${Math.max(0, it.o2 / d.o2) * 100}%;background:#4ab0ff"></em>` : '';
  return `<div class="slot full ${extra}"><i>${d.i}</i>${n}${dur}${o2}${q}${sk}</div>`;
}

const SHOP = [
  { id: 'ammo_pistol', n: 20, p: 30 }, { id: 'ammo_rifle', n: 20, p: 45 }, { id: 'ammo_shell', n: 10, p: 30 }, { id: 'arrow', n: 20, p: 15 },
  { id: 'lowgrade', n: 50, p: 25 }, { id: 'medkit', n: 1, p: 30 }, { id: 'rad_pills', n: 2, p: 25 }, { id: 'keycard', n: 1, p: 80 },
  { id: 'cooked_meat', n: 4, p: 10 }, { id: 'water_bottle', n: 2, p: 8 }, { id: 'seed_corn', n: 5, p: 10 }, { id: 'seed_pumpkin', n: 5, p: 15 },
  { id: 'gears', n: 1, p: 30 }, { id: 'pipe', n: 1, p: 25 }, { id: 'spring', n: 1, p: 30 }, { id: 'tarp', n: 1, p: 25 }, { id: 'sewing', n: 1, p: 20 }, { id: 'rope', n: 1, p: 15 },
  { id: 'revolver', n: 1, p: 120 }, { id: 'crossbow', n: 1, p: 90 }, { id: 'hazmat', n: 1, p: 150 }, { id: 'smg', n: 1, p: 350 }, { id: 'beartrap', n: 2, p: 60 }, { id: 'minicopter', n: 1, p: 750 },
  { id: 'fuse', n: 1, p: 60 }, { id: 'att_flash', n: 1, p: 70 }, { id: 'fertilizer', n: 10, p: 25 }, { id: 'dive_tank', n: 1, p: 100 },
  { id: 'blueprint', n: 1, p: 60 }, { id: 'saddle', n: 1, p: 60 }, { id: 'syringe', n: 2, p: 30 }, { id: 'solar_panel', n: 1, p: 120 }, { id: 'battery_small', n: 1, p: 80 }, { id: 'crude_oil', n: 20, p: 20 }, { id: 'seed_berry', n: 5, p: 10 },
];

export class HUD {
  constructor(game, root, settings) {
    this.g = game;
    this.root = root;
    this.s = settings;
    root.innerHTML = HUD_HTML;
    this.$ = (q) => root.querySelector(q);
    applyLayout(root, settings);
    this.hotbar = this.$('#hotbar');
    this.hotbar.addEventListener('pointerdown', (e) => {
      const el = e.target.closest('.slot');
      if (!el) return;
      e.stopPropagation();
      game.selectSlot(Number(el.dataset.i));
    });
    this.panel = document.getElementById('panel');
    this.popup = document.getElementById('popup');
    this.sel = null;
    this.craftSel = 'hatchet';
    this.craftQty = 1;
    this.tab = 'craft';
    this.lastStats = '';
    this.renderHotbar();
  }

  applyLayout() { applyLayout(this.root, this.s); }

  renderHotbar() {
    const inv = this.g.inv;
    let h = '';
    for (let i = 0; i < 6; i++) h += slotHTML(inv.s[i], (i === this.g.active ? 'act ' : '') + 'hb').replace('class="slot', `data-i="${i}" class="slot`);
    this.hotbar.innerHTML = h;
  }

  update(dt) {
    const g = this.g;
    const st = `${Math.ceil(g.hp)}|${Math.ceil(g.food)}|${Math.ceil(g.water)}`;
    if (st !== this.lastStats) {
      this.lastStats = st;
      const set = (cls, v) => {
        const el = this.$(`#stats .${cls}`);
        el.querySelector('b').style.width = Math.max(0, Math.min(100, v)) + '%';
        el.querySelector('span').textContent = Math.ceil(v);
        el.classList.toggle('low', v < 20);
      };
      set('hp', g.hp); set('food', g.food); set('water', g.water);
    }
  }

  setClock(txt) { if (this._clk === txt) return; this._clk = txt; this.$('#clock').innerHTML = emo(txt); }
  setFps(txt) { this.$('#fps').textContent = txt; }

  setUse(label, icon) {
    const b = this.$('#btn-use');
    const k = label || '';
    if (b.dataset.k === k) return;
    b.dataset.k = k;
    b.querySelector('span').textContent = label || 'Etkileşim';
    b.querySelector('i').innerHTML = emo(icon || '✋');
    b.classList.toggle('dim', !label);
  }

  setHint(txt) {
    const h = this.$('#hint');
    if (h.textContent !== txt) h.textContent = txt;
    h.style.display = txt ? 'block' : 'none';
  }

  setAttackIcon(icon, label) {
    const b = this.root.querySelector('[data-btn=attack]');
    if (b.dataset.k === label) return;
    b.dataset.k = label;
    b.querySelector('i').innerHTML = emo(icon); b.querySelector('span').textContent = label;
  }

  showPieceBtn(v, icon = '🧱', label = 'Yapı') { const b = this.$('#btn-piece'); b.style.display = v ? '' : 'none'; if (b.dataset.ic !== icon) { b.dataset.ic = icon; b.querySelector('i').innerHTML = emo(icon); } b.querySelector('span').textContent = label; }
  setAmmo(t, multi) { const a = this.$('#ammo'); a.textContent = t; a.style.display = t ? 'block' : 'none'; a.classList.toggle('multi', !!(t && multi)); }
  setCrouch(v) { this.$('#btn-crouch').classList.toggle('on', v); }

  notify(txt, cls = '') {
    const n = document.createElement('div');
    n.className = 'note ' + cls;
    n.innerHTML = txt;
    const box = this.$('#notes');
    box.appendChild(n);
    while (box.children.length > 6) box.removeChild(box.firstChild);
    setTimeout(() => n.classList.add('out'), 2200);
    setTimeout(() => n.remove(), 2800);
  }

  hitMarker(head) {
    const c = this.$('#crosshair');
    c.classList.remove('hit', 'head'); void c.offsetWidth; c.classList.add('hit'); if (head) c.classList.add('head');
  }

  flashDamage() {
    const d = this.$('#dmg');
    d.classList.remove('on'); void d.offsetWidth; d.classList.add('on');
  }

  renderQueue() {
    const q = this.g.craftQueue;
    this.$('#queue').innerHTML = q.map((c, i) => `<div class="qi" data-q="${i}">${ITEMS[c.id].i} ${ITEMS[c.id].n}${c.n > 1 ? ' x' + c.n : ''} <b>${Math.ceil(c.left)}s</b> <u>✖</u></div>`).join('');
    this.$('#queue').querySelectorAll('.qi').forEach((el) => {
      el.onpointerdown = (e) => { e.stopPropagation(); this.g.cancelCraft(Number(el.dataset.q)); };
    });
  }

  // ---------- Harita ----------
  mapOpen() { return this.$('#mapov').classList.contains('show'); }
  toggleMap() {
    const m = this.$('#mapov');
    if (m.classList.toggle('show')) this.drawMap();
    m.onpointerdown = (e) => {
      e.stopPropagation();
      const cv = this.$('#mapov canvas');
      if (e.target === cv) {
        const r = cv.getBoundingClientRect(), W = this.g.world;
        const x = ((e.clientX - r.left) / r.width - 0.5) * W.ext, z = ((e.clientY - r.top) / r.height - 0.5) * W.ext;
        this.g.toggleMarker(x, z); this.drawMap(); return;
      }
      m.classList.remove('show');
    };
  }
  drawMap() {
    const g = this.g, W = g.world, img = g.mapImage();
    const cv = this.$('#mapov canvas');
    const S = Math.min(innerWidth, innerHeight) * 0.9;
    cv.width = cv.height = Math.round(S * devicePixelRatio);
    cv.style.width = cv.style.height = S + 'px';
    const c = cv.getContext('2d');
    const k = cv.width / W.ext;
    c.imageSmoothingEnabled = true;
    c.drawImage(img, 0, 0, cv.width, cv.height);
    const X = (x) => (x + W.ext / 2) * k, Z = (z) => (z + W.ext / 2) * k;
    c.fillStyle = '#c9a77f';
    for (const p of g.building.pieces) if (p.t === 'foundation') c.fillRect(X(p.x) - 1.5 * k, Z(p.z) - 1.5 * k, 3 * k, 3 * k);
    c.font = `${Math.round(14 * devicePixelRatio)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const icon = (name, x, y, sz = 20) => { const im = iconImage(name); const s = sz * devicePixelRatio; if (im.complete && im.naturalWidth) c.drawImage(im, x - s / 2, y - s / 2, s, s); else im.onload = () => { if (this.mapOpen()) this.drawMap(); }; };
    for (const e of g.ents.list) {
      if (g.net && (e.type === 'sleepbag' || e.type === 'bag') && (e.own || 0) !== g.pid) continue;
      if (e.type === 'sleepbag') icon('sleepbag', X(e.x), Z(e.z));
      if (e.type === 'bag') icon('backpack', X(e.x), Z(e.z), 16);
      if (e.type === 'airdrop') icon('plane', X(e.x), Z(e.z), 24);
      if (e.type === 'boat') icon('boat', X(e.x), Z(e.z));
      if (e.type === 'minicopter' || e.type === 'car') icon(e.type, X(e.x), Z(e.z));
      if (e.type === 'scrap_heli') icon('minicopter', X(e.x), Z(e.z));
      if (e.type === 'rhib' || e.type === 'submarine') icon('boat', X(e.x), Z(e.z));
      if (e.type === 'hackcrate') icon('lock', X(e.x), Z(e.z), 24);
    }
    if (g.sea && g.sea.ship) { const s = g.sea.ship; icon('boat', X(s.cx), Z(s.cz), 30); c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 3; c.strokeText('Kargo Gemisi', X(s.cx), Z(s.cz) + 20 * devicePixelRatio); c.fillText('Kargo Gemisi', X(s.cx), Z(s.cz) + 20 * devicePixelRatio); }
    if (g.rail && g.rail.path) { c.strokeStyle = '#3a2a1a'; c.lineWidth = 2 * devicePixelRatio; c.setLineDash([4 * devicePixelRatio, 3 * devicePixelRatio]); c.beginPath(); g.rail.path.forEach((p, i) => (i ? c.lineTo(X(p.x), Z(p.z)) : c.moveTo(X(p.x), Z(p.z)))); c.stroke(); c.setLineDash([]); }
    for (const m of g.monuments ? g.monuments.list : []) { icon('monument', X(m.x), Z(m.z), 24); c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 3; c.strokeText(m.n, X(m.x), Z(m.z) + 18 * devicePixelRatio); c.fillText(m.n, X(m.x), Z(m.z) + 18 * devicePixelRatio); }
    if (g.net) for (const p of g.net.mapPlayers()) {
      const s3 = 6 * devicePixelRatio; c.fillStyle = p.col || '#7fd0ff'; c.strokeStyle = '#000'; c.lineWidth = 2; c.beginPath(); c.arc(X(p.pos.x), Z(p.pos.z), s3, 0, 7); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.lineWidth = 3; c.strokeText(p.name, X(p.pos.x), Z(p.pos.z) - s3 * 2); c.fillText(p.name, X(p.pos.x), Z(p.pos.z) - s3 * 2);
    }
    (g.markers || []).forEach((mk, i) => {
      const col = ['#ff5a3a', '#3ab0ff', '#ffd23a', '#5aff7a', '#d05aff', '#ffffff', '#ff9a3a', '#3affe0'][i % 8], s2 = 7 * devicePixelRatio;
      c.fillStyle = col; c.strokeStyle = '#000'; c.lineWidth = 2;
      c.beginPath(); c.arc(X(mk.x), Z(mk.z) - s2, s2, Math.PI, 0); c.lineTo(X(mk.x), Z(mk.z) + s2 * 0.4); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#000'; c.font = `bold ${Math.round(9 * devicePixelRatio)}px sans-serif`; c.fillText(String(i + 1), X(mk.x), Z(mk.z) - s2);
    });
    c.font = `${Math.round(14 * devicePixelRatio)}px sans-serif`;
    c.save(); c.translate(X(g.pos.x), Z(g.pos.z)); c.rotate(-g.yaw);
    const s = 9 * devicePixelRatio;
    c.fillStyle = '#ff5a3a'; c.strokeStyle = '#000'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, -s); c.lineTo(s * 0.7, s); c.lineTo(0, s * 0.5); c.lineTo(-s * 0.7, s); c.closePath(); c.fill(); c.stroke();
    c.restore();
    c.fillStyle = '#fff'; c.font = `bold ${Math.round(16 * devicePixelRatio)}px sans-serif`; c.fillText('K', cv.width / 2, 14 * devicePixelRatio);
  }

  // ---------- Envanter paneli ----------
  isOpen() { return this.panel.classList.contains('show'); }

  open(tab = 'craft', container = null) {
    this.tab = container ? 'cont' : tab;
    this.container = container;
    this.sel = null;
    this.panel.classList.add('show');
    this.renderPanel();
  }

  close() {
    this.panel.classList.remove('show');
    const c = this.container;
    this.container = null;
    this.sel = null;
    this.g.onPanelClosed(c);
  }

  invOf(key) { return key === 'p' ? this.g.inv : key === 'w' ? this.g.wear : this.container && this.container.inv; }

  slotClick(key, i) {
    const inv = this.invOf(key);
    if (!inv) return;
    if (this.sel) {
      const a = this.invOf(this.sel.k);
      if (this.sel.k === key && this.sel.i === i) { this.sel = null; }
      else if (a.s[this.sel.i]) {
        if (moveSlot(a, this.sel.i, inv, i) === false) this.g.hud.notify('Bu eşya oraya giyilemez', 'warn');
        this.sel = inv.s[i] ? { k: key, i } : null;
        sfx('ui');
        this.g.onInvChanged();
      } else this.sel = inv.s[i] ? { k: key, i } : null;
    } else if (inv.s[i]) this.sel = { k: key, i };
    this.renderPanel();
  }

  renderPanel() {
    if (!this.isOpen()) return;
    try { this.renderPanelInner(); } catch (e) {
      // yarım kalan çizim eski sekmeyi göstermesin
      console.error(e);
      this.panel.innerHTML = `<div class="pwrap"><div class="pleft"><div class="ptitle">⚠️ Hata <button class="x" data-a="close">✖</button></div><div class="muted">Bu ekran açılırken bir hata oluştu: ${String(e.message).replace(/</g, '&lt;')}<br>Lütfen bildir.</div></div></div>`;
      this.panel.querySelector('[data-a=close]').onclick = () => this.close();
    }
  }

  renderPanelInner() {
    const g = this.g, inv = g.inv;
    const selOf = (k, i) => (this.sel && this.sel.k === k && this.sel.i === i ? 'sel ' : '');
    let main = '';
    for (let i = 6; i < 30; i++) main += slotHTML(inv.s[i], selOf('p', i)).replace('class="slot', `data-k="p" data-i="${i}" class="slot`);
    let hot = '';
    for (let i = 0; i < 6; i++) hot += slotHTML(inv.s[i], selOf('p', i) + (i === g.active ? 'act ' : '')).replace('class="slot', `data-k="p" data-i="${i}" class="slot`);

    let info = '<div class="muted">Bir eşyaya dokun. Sonra başka bir yuvaya dokunarak taşı / değiştir.</div>';
    if (this.sel) {
      const it = this.invOf(this.sel.k).s[this.sel.i];
      if (it) {
        const d = ITEMS[it.id];
        const btns = [];
        if (d.food) btns.push(`<button data-a="use">${d.med ? 'Kullan' : 'Ye'}</button>`);
        if (this.sel.k === 'p' && this.sel.i >= 6 && (d.tool || d.bow || d.gun || d.throw || d.rod || d.bino || d.plan || d.hammer || d.deploy || d.food)) btns.push('<button data-a="tohot">Hızlı Çubuğa</button>');
        if (it.n > 1) btns.push('<button data-a="split">Böl</button>');
        if (d.wear && this.sel.k !== 'w') btns.push('<button data-a="wear" class="green">Giy</button>');
        if (this.sel.k === 'w') btns.push('<button data-a="unwear">Çıkar</button>');
        if (this.container) btns.push('<button data-a="move">Aktar ⇄</button>');
        btns.push('<button data-a="drop" class="red">At</button>');
        let attH = '';
        const kinds = d.gun || d.bow ? g.ammoChoices(it) : [];
        if (kinds.length > 1) { const cur = g.ammoSel(it); attH = `<div class="sub">Mühimmat türü</div><div class="ibtns">${kinds.map((k) => `<button data-a="amm:${k}" class="${k === cur ? 'on' : ''}">${ITEMS[k].i} ${ITEMS[k].av ? ITEMS[k].av.t : 'Standart'} <small>${g.creative ? '∞' : g.inv.count(k)}</small></button>`).join('')}</div>`; }
        if (d.gun && !d.gun.rocket) {
          const on = it.att || [];
          const have = [...new Set(g.inv.s.filter((x) => x && ITEMS[x.id].att && !on.includes(ITEMS[x.id].att)).map((x) => x.id))];
          attH += `<div class="sub">Ekler (${on.length}/3)</div><div class="ibtns">${on.map((a) => `<button data-a="att-${a}">${ITEMS['att_' + a].i} ${ITEMS['att_' + a].n} ✖</button>`).join('')}${on.length < 3 ? have.map((k) => `<button data-a="att+${k}" class="green">${ITEMS[k].i} Tak: ${ITEMS[k].n}</button>`).join('') : ''}${!on.length && !have.length ? '<span class="muted">Ek yok — susturucu, dürbün, fener, lazer üret ya da bul.</span>' : ''}</div>`;
        }
        info = `<div class="iname">${d.i} ${d.n} ${it.n > 1 ? 'x' + it.n : ''}${it.q ? ' ' + '★'.repeat(it.q) : ''}</div><div class="idesc">${d.d || ''}${it.dur != null && d.dur ? `<br>Dayanıklılık: ${Math.ceil(it.dur)}/${g.maxDur(it)}${it.rp ? ` · ${it.rp} kez onarıldı` : ''}` : ''}${it.sk && SKINS[it.sk] ? `<br>Kaplama: ${SKINS[it.sk].n}` : ''}${it.o2 != null ? `<br>Oksijen: ${Math.ceil(it.o2)} sn` : ''}${d.seed ? `<br>Tohum kalitesi: ${it.q ? '★'.repeat(it.q) : 'normal'} (gübre ve komşu saksılarla artar)` : ''}</div><div class="ibtns">${btns.join('')}</div>${attH}`;
      }
    }

    let right = '';
    const tabs = `<div class="tabs">${this.container ? `<button data-tab="cont" class="${this.tab === 'cont' ? 'on' : ''}">${ENT[this.container.type].n}</button>` : ''}<button data-tab="craft" class="${this.tab === 'craft' ? 'on' : ''}">🛠️ Üretim</button>${g.creative ? `<button data-tab="cre" class="${this.tab === 'cre' ? 'on' : ''}">✨ Yaratıcı</button>` : ''}</div>`;
    if (this.tab === 'cre' && g.creative) {
      const inRec = new Map(RECIPES.map((r) => [r.id, r.cat]));
      const groups = {};
      for (const k in ITEMS) { const c = inRec.get(k) || 'Kaynaklar ve Diğer'; (groups[c] = groups[c] || []).push(k); }
      const order = ['Kaynaklar ve Diğer', ...[...new Set(RECIPES.map((r) => r.cat))]];
      let items = '';
      for (const c of order) {
        if (!groups[c]) continue;
        items += `<div class="rcat">${c}</div><div class="cgrid">`;
        for (const k of groups[c]) items += `<div class="cit" data-give="${k}" title="${ITEMS[k].n}"><i>${ITEMS[k].i}</i><span>${ITEMS[k].n}</span></div>`;
        items += '</div>';
      }
      const gr = g.creativeGrade || 'twig';
      const grBtn = (k, n) => `<button data-cg="${k}" class="${gr === k ? 'on' : ''}">${n}</button>`;
      right = `${tabs}<div class="cre">
        <div class="cbar"><span class="muted">Yapı malzemesi:</span>${grBtn('twig', 'Dal')}${grBtn('wood', 'Ahşap')}${grBtn('stone', 'Taş')}${grBtn('metal', 'Metal')}${grBtn('armored', 'Zırhlı')}</div>
        <div class="cbar"><span class="muted">Zaman:</span><button data-ct="0.3">☀️ Sabah</button><button data-ct="0.5">Öğle</button><button data-ct="0.78">Akşam</button><button data-ct="0.0">🌙 Gece</button></div>
        <div class="cbar"><span class="muted">Hava:</span><button data-cw="clear">Açık</button><button data-cw="rain">Yağmur</button><button data-cw="storm">Fırtına</button><button data-cw="fog">Sis</button></div>
        <div class="cbar"><button data-a="cfly" class="${g.flying ? 'on' : ''}">🕊️ Uçuş ${g.flying ? 'Açık' : 'Kapalı'}</button><button data-a="cclear" class="red">🗑 Envanteri Boşalt</button></div>
        <div class="muted">Eşyaya dokun → bir deste envantere gelir.</div>
        <div class="rlist cl">${items}</div></div>`;
    } else if (this.tab === 'cont' && this.container) {
      const c = this.container;
      let cs = '';
      c.inv.s.forEach((it, i) => { cs += slotHTML(it, selOf('c', i)).replace('class="slot', `data-k="c" data-i="${i}" class="slot`); });
      let extra = '';
      if (c.type === 'recycler') extra = `<div class="cextra"><button data-a="fire" class="${c.on ? 'red' : 'green'}">${c.on ? '⏹ Durdur' : '▶ Çalıştır'}</button><div class="muted">Bileşenleri (halat, branda, dişli, bıçak, boru, yay, dikiş seti) ve metal eşyaları hurda, metal ve kumaşa dönüştürür.</div></div>`;
      if (c.type === 'cupboard') { const cost = g.upkeepOf(c); const t = Object.keys(cost).map((k) => `${Math.ceil(cost[k] / 2)} ${ITEMS[k].i}`).join(', ') || 'yok'; extra = `<div class="cextra"><div class="muted">30m içindeki yapıları çürümeden korur. Her ~5 dakikada bakım: <b>${t}</b>${c.unpaid ? '<br><b style="color:#e66">⚠ Bakım ödenemedi — yapılar çürüyor!</b>' : ''}</div></div>`; }
      if (c.type === 'watercatch') extra = `<div class="cextra"><div class="muted">Her 2 dakikada bir 🍶 su şişesi doldurur. Yağmurda 6 kat hızlı.</div></div>`;
      if (c.type === 'large_furnace') extra = `<div class="cextra"><button data-a="fire" class="${c.on ? 'red' : 'green'}">${c.on ? '🔥 Söndür' : '🔥 Yak'}</button><div class="muted">Normal fırından 4 kat hızlı eritir. Odun koy ve yak.</div></div>`;
      if (c.type === 'bbq') extra = `<div class="cextra"><button data-a="fire" class="${c.on ? 'red' : 'green'}">${c.on ? '🔥 Söndür' : '🔥 Yak'}</button><div class="muted">Odunla yanar, aynı anda 3 parça et/balık pişirir.</div></div>`;
      if (c.type === 'lantern') extra = `<div class="cextra"><button data-a="fire" class="${c.on ? 'red' : 'green'}">${c.on ? '💡 Söndür' : '💡 Yak'}</button><div class="muted">Düşük Kalite Yakıt ile yanar ve etrafı aydınlatır.</div></div>`;
      if (c.type === 'shotgun_trap') extra = `<div class="cextra"><div class="muted">7 m içine giren hayvan ve haydutlara ateş eder. İçine 🧨 Saçma Fişeği koy.</div></div>`;
      if (c.type === 'sam_site') extra = `<div class="cextra"><div class="muted">Saldırı helikopterine otomatik füze atar. İçine Hava Savunma Füzesi koy.</div></div>`;
      const pw = g.power && g.power.info && ['generator', 'electric_furnace', 'water_purifier'].includes(c.type) ? `<div class="muted">${g.power.info(c)}</div>` : '';
      if (c.type === 'generator') extra = `<div class="cextra"><button data-a="fire" class="${c.on ? 'red' : 'green'}">${c.on ? '⏹ Durdur' : '▶ Çalıştır'}</button><div class="muted">Düşük Kalite Yakıt koy. 40⚡ üretir, 20 sn'de 1 yakıt yakar.</div>${pw}</div>`;
      if (c.type === 'electric_furnace') extra = `<div class="cextra"><button data-a="fire" class="${c.on ? 'red' : 'green'}">${c.on ? '⏹ Kapat' : '▶ Aç'}</button><div class="muted">Elektrikle (12⚡) odunsuz cevher eritir.</div>${pw}</div>`;
      if (c.type === 'water_purifier') extra = `<div class="cextra"><button data-a="fire" class="${c.on ? 'red' : 'green'}">${c.on ? '⏹ Kapat' : '▶ Aç'}</button><div class="muted">Elektrikle (4⚡) her 45 sn'de bir 🍶 su şişesi üretir.</div>${pw}</div>`;
      if (c.type === 'refinery') extra = `<div class="cextra"><button data-a="fire" class="${c.on ? 'red' : 'green'}">${c.on ? '🔥 Söndür' : '🔥 Yak'}</button><div class="muted">Odun koy ve yak. 🛢️ Ham Petrol → ⛽ Düşük Kalite Yakıt (1 → 3).</div></div>`;
      if (c.type === 'flame_turret') extra = `<div class="cextra"><div class="muted">5 m içine gelen hayvan ve haydutları yakar. İçine ⛽ Düşük Kalite Yakıt koy.</div></div>`;
      if (c.type === 'fish_trap') extra = `<div class="cextra"><div class="muted">İçine yem koy (çiğ et, mantar, mısır, böğürtlen). Her 1.5 dakikada bir yem yer ve balık yakalar.</div></div>`;
      if (c.type === 'autoturret') extra = `<div class="cextra"><div class="muted">Tüfek veya tabanca mermisi koy. ⚡ Elektriğe bağlıyken (8⚡) menzili 40 m'ye çıkar ve daha hızlı ateş eder.</div>${pw}</div>`;
      if (c.type === 'furnace') extra = `<div class="cextra"><button data-a="fire" class="${c.on ? 'red' : 'green'}">${c.on ? '🔥 Söndür' : '🔥 Yak'}</button><div class="muted">Odun koy ve yak. 🟫 Metal Cevheri → 🔩 Metal Parçası, 🟨 Sülfür Cevheri → 🧂 Sülfür, 💎 Yüksek Kaliteli Cevher → 💠 Yüksek Kaliteli Metal olarak erir. Odun kömüre dönüşür.</div></div>`;
      if (c.type === 'quarry' || c.type === 'pumpjack') extra = `<div class="cextra"><button data-a="fire" class="${c.on ? 'red' : 'green'}">${c.on ? '⏹ Durdur' : '▶ Çalıştır'}</button><div class="muted">⛽ Düşük Kalite Yakıt koy. Her 12 sn'de 1 yakıt yakar ve ${c.type === 'quarry' ? '🪨 taş ile 🟫 metal / 🟨 sülfür cevheri ve az miktarda 💎 yüksek kaliteli cevher' : '🛢️ Ham Petrol'} çıkarır.</div></div>`;
      if (c.type === 'composter') extra = `<div class="cextra"><div class="muted">İçine 💩 at gübresi, et, balık, mısır, kabak, böğürtlen ya da mantar koy. Her 30 sn'de birini 🧪 Gübreye çevirir.</div></div>`;
      if (c.type === 'horse') extra = `<div class="cextra"><div class="muted">Yem koy (mısır, böğürtlen, kabak, mantar): yaralı at iyileşir. 🐴 At Zırhı: binerken hasar −%30 · Nal: +%25 hız.</div></div>`;
      if (c.type === 'stash') extra = `<div class="cextra"><div class="muted">Zula yalnızca çok yakından görünür.</div></div>`;
      if (c.type === 'uwcrate') extra = `<div class="cextra"><div class="muted">Batık sandık boşalınca ~20 dk sonra yeniden dolar.</div></div>`;
      if (c.type === 'campfire') extra = `<div class="cextra"><button data-a="fire" class="${c.on ? 'red' : 'green'}">${c.on ? '🔥 Söndür' : '🔥 Yak'}</button><div class="muted">Odun yakıttır (her 3 odun → 1 kömür). İçine koyduğun 🥩 Çiğ Et, ateş yanarken 🍖 Pişmiş Ete dönüşür.</div></div>`;
      right = `${tabs}<div class="grid c6">${cs}</div>${extra}<div class="ibtns"><button data-a="takeall">Hepsini Al</button></div>`;
    } else {
      const cats = [...new Set(RECIPES.map((r) => r.cat))];
      let list = '';
      for (const cat of cats) {
        list += `<div class="rcat">${cat}</div>`;
        for (const r of RECIPES.filter((x) => x.cat === cat)) {
          const kn = g.known(r.id);
          const can = g.creative || (kn && inv.has(r.cost));
          list += `<div class="rec ${this.craftSel === r.id ? 'sel' : ''} ${can ? '' : 'cant'} ${kn ? '' : 'lock'}" data-r="${r.id}"><i>${ITEMS[r.id].i}</i><span>${kn ? '' : '🔒 '}${ITEMS[r.id].n}</span></div>`;
        }
      }
      const r = RECIPES.find((x) => x.id === this.craftSel) || RECIPES[0];
      const known = g.known(r.id);
      const can = g.creative || (known && inv.has(r.cost, this.craftQty) && (!r.wb || g.nearWorkbench(r.wb)));
      const mulCost = {}; for (const k in r.cost) mulCost[k] = r.cost[k] * this.craftQty;
      right = `${tabs}<div class="craft"><div class="rlist">${list}</div><div class="rdet">
        <div class="iname">${ITEMS[r.id].i} ${ITEMS[r.id].n}</div>
        <div class="idesc">${ITEMS[r.id].d || ''}</div>
        <div class="cost">${costText(mulCost, inv)}</div>
        ${r.wb ? `<div class="${g.nearWorkbench(r.wb) ? 'ok' : 'no'} wbn">🛠️ ${r.wb > 1 ? 'Tezgâh Seviye ' + r.wb : 'Çalışma Tezgâhı'} gerekli${g.nearWorkbench(r.wb) ? ' ✔' : ''}</div>` : ''}
        <div class="muted">Süre: ${r.t * this.craftQty} sn${r.out ? ` · ${r.out * this.craftQty} adet` : ''}</div>
        ${known ? `<div class="qty"><button data-a="q-">−</button><b>${this.craftQty}</b><button data-a="q+">+</button></div>
        <button class="craftbtn ${can ? 'green' : 'off'}" data-a="craft">ÜRET</button>` : `<div class="no wbn">🔒 Bu tarifi bilmiyorsun</div>
        <button class="craftbtn ${inv.count('scrap') >= g.learnCost(r.id) && g.nearWorkbench(r.wb) ? 'green' : 'off'}" data-a="learn">📘 ÖĞREN · ${g.learnCost(r.id)} ${ITEMS.scrap.i}</button>
        <div class="muted">Tezgâh yanında hurdayla öğren, ya da Araştırma Masasında eşyanın kendisini + ${g.learnCost(r.id, true)} hurda vererek. Bulduğun 📘 Planlar rastgele tarif öğretir.</div>`}
      </div></div>`;
    }

    // Yeniden çizerken kaydırma konumlarını koru (liste en üste atlamasın)
    const keep = {};
    for (const cls of ['rlist', 'pleft', 'pright']) { const el = this.panel.querySelector('.' + cls); if (el) keep[cls] = el.scrollTop; }
    this.panel.innerHTML = `
      <div class="pwrap">
        <div class="pleft">
          <div class="ptitle">🎒 Envanter <button class="x" data-a="close">✖</button></div>
          <div class="grid c6">${main}</div>
          <div class="sub">Giyilenler <span class="muted">· Koruma %${Math.round(g.armor().prot * 100)}${g.armor().bul ? ` · Mermi +%${Math.round(g.armor().bul * 100)}` : ''}${g.armor().exp ? ` · Patlama +%${Math.round(g.armor().exp * 100)}` : ''} · Sıcaklık +${g.armor().warm}</span></div>
          <div class="grid c6">${WEAR_SLOTS.map((w, i) => (g.wear.s[i] ? slotHTML(g.wear.s[i], selOf('w', i) + 'wear') : `<div class="slot ${selOf('w', i)}wear"><span class="ph">${ITEMS[{ head: 'hide_hood', body: 'burlap_shirt', legs: 'burlap_pants', feet: 'burlap_shoes' }[w]].i}</span></div>`).replace('class="slot', `data-k="w" data-i="${i}" class="slot`)).join('')}</div>
          <div class="sub">Hızlı Çubuk</div>
          <div class="grid c6">${hot}</div>
          <div class="info">${info}</div>
        </div>
        <div class="pright">${right}</div>
      </div>`;
    for (const cls in keep) { const el = this.panel.querySelector('.' + cls); if (el) el.scrollTop = keep[cls]; }
    this.panel.querySelectorAll('.slot[data-k]').forEach((el) => {
      el.onpointerdown = (e) => { e.stopPropagation(); this.slotClick(el.dataset.k, Number(el.dataset.i)); };
    });
    this.panel.querySelectorAll('[data-tab]').forEach((el) => { el.onclick = () => { this.tab = el.dataset.tab; this.renderPanel(); }; });
    this.panel.querySelectorAll('[data-give]').forEach((el) => { el.onclick = () => { const k = el.dataset.give; g.give(k, Math.min(ITEMS[k].s || 1, 1000)); sfx('pick'); this.renderPanel(); }; });
    this.panel.querySelectorAll('[data-cg]').forEach((el) => { el.onclick = () => { g.creativeGrade = el.dataset.cg; sfx('ui'); this.renderPanel(); }; });
    this.panel.querySelectorAll('[data-ct]').forEach((el) => { el.onclick = () => { g.time.day = Number(el.dataset.ct); sfx('ui'); }; });
    this.panel.querySelectorAll('[data-cw]').forEach((el) => { el.onclick = () => { g.weather.set(el.dataset.cw); g.weather.t = 600; sfx('ui'); }; });
    this.panel.querySelectorAll('[data-r]').forEach((el) => { el.onclick = () => { this.craftSel = el.dataset.r; this.craftQty = 1; this.renderPanel(); }; });
    this.panel.querySelectorAll('[data-a]').forEach((el) => { el.onclick = (e) => { e.stopPropagation(); this.action(el.dataset.a); }; });
  }

  action(a) {
    const g = this.g;
    if (a === 'close') return this.close();
    if (a === 'q-') { this.craftQty = Math.max(1, this.craftQty - 1); return this.renderPanel(); }
    if (a === 'q+') { this.craftQty = Math.min(50, this.craftQty + 1); return this.renderPanel(); }
    if (a === 'cfly') { g.setFlying(!g.flying); return this.renderPanel(); }
    if (a === 'cclear') { g.inv.s.fill(null); this.sel = null; g.onInvChanged(); return this.renderPanel(); }
    if (a === 'craft') { g.queueCraft(this.craftSel, this.craftQty); return this.renderPanel(); }
    if (a === 'learn') { g.learnAtBench(this.craftSel); return this.renderPanel(); }
    if (a === 'fire' && this.container) { g.toggleFire(this.container); return this.renderPanel(); }
    if (a === 'takeall' && this.container) {
      const c = this.container.inv;
      c.s.forEach((it, i) => { if (it) { const left = g.inv.addItem(it); if (left > 0) it.n = left; else c.s[i] = null; } });
      g.onInvChanged(); return this.renderPanel();
    }
    if (!this.sel) return;
    const inv = this.invOf(this.sel.k), it = inv.s[this.sel.i];
    if (!it) return;
    if (a.startsWith('att+')) {
      const k = a.slice(4), A = ITEMS[k] && ITEMS[k].att;
      it.att = it.att || [];
      if (A && it.att.length < 3 && !it.att.includes(A) && g.inv.remove(k, 1)) { it.att.push(A); sfx('build'); this.notify(`🔧 ${ITEMS[k].n} takıldı`); }
    } else if (a.startsWith('att-')) {
      const A = a.slice(4), k = 'att_' + A;
      if (it.att && it.att.includes(A)) { it.att = it.att.filter((x) => x !== A); g.give(k, 1); sfx('ui'); }
    } else if (a.startsWith('amm:')) { g.setAmmoType(it, a.slice(4)); }
    else if (a === 'use') { g.consume(inv, this.sel.i); if (!inv.s[this.sel.i]) this.sel = null; }
    else if (a === 'wear') {
      moveSlot(inv, this.sel.i, g.wear, WEAR_SLOTS.indexOf(ITEMS[it.id].wear.slot));
      this.sel = null; sfx('ui');
    } else if (a === 'unwear') {
      const left = g.inv.addItem(it);
      if (left === 0) inv.s[this.sel.i] = null; else this.g.hud.notify('Envanter dolu', 'warn');
      this.sel = null;
    } else if (a === 'tohot' && inv === g.inv) {
      const e = inv.s.findIndex((x, i) => i < 6 && !x);
      moveSlot(inv, this.sel.i, inv, e >= 0 ? e : g.active);
      this.sel = null;
    } else if (a === 'split') {
      const empty = inv.s.findIndex((x, i) => !x && (inv !== g.inv || i >= 6));
      const e2 = empty >= 0 ? empty : inv.s.findIndex((x) => !x);
      if (e2 >= 0) { const h = Math.floor(it.n / 2); it.n -= h; inv.s[e2] = { id: it.id, n: h }; if (it.q) inv.s[e2].q = it.q; }
    } else if (a === 'move' && this.container) {
      const other = this.sel.k === 'p' ? this.container.inv : g.inv;
      const left = other.addItem(it);
      if (left > 0) it.n = left; else inv.s[this.sel.i] = null;
      this.sel = null;
    } else if (a === 'drop') { g.dropItem(inv, this.sel.i); this.sel = null; }
    g.onInvChanged();
    this.renderPanel();
  }

  // ---------- Açılır menüler ----------
  showPopup(html, bind) {
    this.popup.innerHTML = `<div class="pop">${html}</div>`;
    this.popup.classList.add('show');
    this.popup.querySelectorAll('[data-p]').forEach((el) => { el.onclick = (e) => { e.stopPropagation(); bind(el.dataset.p); }; });
    this.popup.onclick = (e) => { if (e.target === this.popup) this.hidePopup(); };
  }

  hidePopup() { this.popup.classList.remove('show'); this.popup.innerHTML = ''; this.g.onPanelClosed(); }
  popupOpen() { return this.popup.classList.contains('show'); }

  shop() {
    const g = this.g;
    const T = SHOP;
    const render = () => {
      const scrap = g.inv.count('scrap');
      const rows = T.map((t, i) => {
        const can = scrap >= t.p;
        return `<button data-p="b${i}" class="shoprow ${can ? '' : 'off'}"><i>${ITEMS[t.id].i}</i><span>${ITEMS[t.id].n}${t.n > 1 ? ' x' + t.n : ''}</span><b>${t.p} ${ITEMS.scrap.i}</b></button>`;
      }).join('');
      const html = `<div class="ptitle">🛒 Satıcı Makinesi <span class="muted">· Hurdan: <b>${scrap}</b></span> <button class="x" data-p="x">✖</button></div><div class="shop">${rows}</div><div class="muted">Hurda; variller, sandıklar ve geri dönüştürücüden çıkar.</div>`;
      const keep = this.popup.querySelector('.shop'); const st = keep ? keep.scrollTop : 0;
      this.showPopup(html, (p) => {
        if (p === 'x') { this.hidePopup(); return; }
        const t = T[Number(p.slice(1))];
        if (g.inv.count('scrap') < t.p) { this.notify('Yetersiz hurda', 'warn'); sfx('hurt'); return; }
        g.inv.remove('scrap', t.p); g.give(t.id, t.n); sfx('pick');
        render();
      });
      const sh = this.popup.querySelector('.shop'); if (sh) sh.scrollTop = st;
    };
    render();
  }

  researchMenu() {
    const g = this.g;
    if (!g.research) { this.notify('Bu dünyada araştırma sistemi kapalı — bütün tarifleri zaten biliyorsun'); return; }
    const render = () => {
      const scrap = g.inv.count('scrap');
      const ids = [...new Set(g.inv.s.filter(Boolean).map((x) => x.id))].filter((k) => !g.known(k));
      const rows = ids.map((k) => {
        const c = g.learnCost(k, true), can = scrap >= c;
        return `<button data-p="r${k}" class="shoprow ${can ? '' : 'off'}"><i>${ITEMS[k].i}</i><span>${ITEMS[k].n}</span><b>${c} ${ITEMS.scrap.i}</b></button>`;
      }).join('') || '<div class="muted">Envanterinde tarifini bilmediğin eşya yok. Sandıklardan, variller ve haydutlardan bulduğun eşyaları buraya getir.</div>';
      const tot = RECIPES.filter((r) => r.wb).length, kn = RECIPES.filter((r) => r.wb && g.known(r.id)).length;
      const html = `<div class="ptitle">🔬 Araştırma Masası <span class="muted">· Hurdan: <b>${scrap}</b> · Bilinen: ${kn}/${tot}</span> <button class="x" data-p="x">✖</button></div><div class="muted">Eşya araştırılırken yok olur, karşılığında tarifini kalıcı olarak öğrenirsin.</div><div class="shop">${rows}</div>`;
      this.showPopup(html, (p) => {
        if (p === 'x') { this.hidePopup(); return; }
        g.researchItem(p.slice(1)); render();
      });
    };
    render();
  }

  // Yaralı düşme ekranı
  wounded(g) {
    const w = g.wounded; if (!w) return;
    const med = ['syringe', 'medkit'].find((k) => g.inv.count(k) > 0);
    const html = `<div class="ptitle">🩸 Yaralı düştün!</div><div class="muted">Kan kaybediyorsun. <b id="wnd-t">${Math.ceil(w.t)}</b> sn içinde kalkamazsan öleceksin.</div>
      <div class="ibtns"><button data-p="up" class="green" id="wnd-up">${med ? `${ITEMS[med].i} ${ITEMS[med].n} ile kalk (kesin)` : '💪 Kalkmayı dene (%35)'}</button><button data-p="die" class="red">💀 Pes et</button></div>`;
    this.showPopup(html, (p) => { if (p === 'up') g.tryGetUp(); else if (p === 'die') g.giveUp(); });
    this.popup.onclick = null;
  }
  woundTick(g) {
    const w = g.wounded, t = this.popup.querySelector('#wnd-t'), b = this.popup.querySelector('#wnd-up');
    if (!w || !t) return;
    const s = String(Math.ceil(w.t)); if (t.textContent !== s) t.textContent = s;
    if (b) b.classList.toggle('off', w.cd > 0);
  }

  // Tabela yazısı
  signEdit(text, done) {
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
    this.showPopup(`<div class="ptitle">📜 Tabelaya yaz <button class="x" data-p="x">✖</button></div><input id="sign-in" type="text" maxlength="60" value="${esc(text)}" style="width:100%;font-size:16px;padding:8px;background:#2a221c;color:#f0e6d6;border:1px solid #4a3d30;border-radius:4px"><div class="ibtns"><button data-p="ok" class="green">✔ Kaydet</button><button data-p="clr">Temizle</button></div>`, (p) => {
      const inp = this.popup.querySelector('#sign-in');
      if (p === 'clr') { inp.value = ''; return; }
      if (p === 'ok') { const v = inp.value.trim(); this.hidePopup(); done(v); return; }
      this.hidePopup();
    });
    const inp = this.popup.querySelector('#sign-in');
    if (inp) { inp.onkeydown = (e) => { if (e.key === 'Enter') { const v = inp.value.trim(); this.hidePopup(); done(v); } }; setTimeout(() => inp.focus(), 50); }
  }

  // Güvenli kasaba tüccarı
  trade(T) {
    const g = this.g;
    const render = () => {
      const rows = T.list.map((t, i) => {
        const can = g.inv.has(t.give);
        const giv = Object.keys(t.give).map((k) => `${t.give[k]} ${ITEMS[k].i}`).join(' + ');
        return `<button data-p="t${i}" class="shoprow ${can ? '' : 'off'}"><i>${ITEMS[t.get[0]].i}</i><span>${ITEMS[t.get[0]].n}${t.get[1] > 1 ? ' x' + t.get[1] : ''}</span><b>${giv}</b></button>`;
      }).join('');
      const keep = this.popup.querySelector('.shop'); const st = keep ? keep.scrollTop : 0;
      this.showPopup(`<div class="ptitle">🛒 ${T.n} <span class="muted">· Hurdan: <b>${g.inv.count('scrap')}</b></span> <button class="x" data-p="x">✖</button></div><div class="muted">Sağdakini ver, soldakini al.</div><div class="shop">${rows}</div>`, (p) => {
        if (p === 'x') { this.hidePopup(); return; }
        const t = T.list[Number(p.slice(1))];
        if (!t || !g.inv.has(t.give)) { this.notify('Yeterli eşyan yok', 'warn'); sfx('hurt'); return; }
        g.inv.take(t.give); g.give(t.get[0], t.get[1]); sfx('pick');
        render();
      });
      const sh = this.popup.querySelector('.shop'); if (sh) sh.scrollTop = st;
    };
    render();
  }

  // Karışım masası
  mixMenu(TEAS) {
    const g = this.g;
    const render = () => {
      const rows = TEAS.map((t, i) => {
        const can = g.inv.has(t.cost);
        return `<button data-p="m${i}" class="shoprow ${can ? '' : 'off'}"><i>${ITEMS[t.id].i}</i><span>${ITEMS[t.id].n}<br><small class="muted">${ITEMS[t.id].d}</small></span><b>${Object.keys(t.cost).map((k) => `${t.cost[k]} ${ITEMS[k].i}`).join(' ')}</b></button>`;
      }).join('');
      this.showPopup(`<div class="ptitle">⚗️ Karışım Masası <button class="x" data-p="x">✖</button></div><div class="shop">${rows}</div>`, (p) => {
        if (p === 'x') { this.hidePopup(); return; }
        const t = TEAS[Number(p.slice(1))];
        if (!t || !g.inv.has(t.cost)) { this.notify('Malzemen eksik', 'warn'); sfx('hurt'); return; }
        g.inv.take(t.cost); g.give(t.id, 1); sfx('drink');
        render();
      });
    };
    render();
  }

  pieceMenu() {
    const g = this.g;
    const html = `<div class="ptitle">📜 Yapı Seç <button class="x" data-p="x">✖</button></div><div class="pieces">${Object.keys(PIECES).map((k) => `<button data-p="${k}" class="${g.buildType === k ? 'on' : ''}"><i>${PIECES[k].i}</i>${PIECES[k].n}<small>${GRADES.twig.cost.wood} Odun</small></button>`).join('')}</div><div class="muted">Duvar Çerçevesine garaj kapısı, pencereli duvara panjur veya parmaklık takılır (Üretim → İnşa).</div><div class="muted">Temellere ve tavanlara nişan alarak duvar koy. Duvarların üstüne tavan, temel/tavan üstüne merdiven koyabilirsin. Çekiçle yükselt.</div>`;
    this.showPopup(html, (p) => { if (p !== 'x') { g.buildType = p; sfx('ui'); } this.hidePopup(); });
  }

  keypad(title, done) {
    let code = '';
    const render = () => {
      const html = `<div class="ptitle">🔐 ${title} <button class="x" data-p="x">✖</button></div><div class="kpd"><div class="kcode">${(code + '____').slice(0, 4).split('').join(' ')}</div><div class="kgrid">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, 'OK'].map((k) => `<button data-p="k${k}" class="${k === 'OK' ? (code.length === 4 ? 'green' : 'off') : ''}">${k}</button>`).join('')}</div></div>`;
      this.showPopup(html, (p) => {
        if (p === 'x') { this.hidePopup(); return; }
        const k = p.slice(1);
        if (k === 'C') code = '';
        else if (k === 'OK') { if (code.length === 4) { this.hidePopup(); done(code); } return; }
        else if (code.length < 4) code += k;
        sfx('ui'); render();
      });
    };
    render();
  }

  hammerMenu(piece) {
    const g = this.g;
    const idx = GRADE_ORDER.indexOf(piece.g);
    let opts = '';
    const hp = piece.hp, mh = maxHp(piece);
    if (hp < mh - 0.5) { const c = g.fixCost(piece, true); opts = `<button data-p="fix" class="${g.creative || g.inv.has(c) ? 'green' : 'off'}">🔧 Onar (%${Math.max(1, Math.round(hp / mh * 100))} sağlam) <small>${costText(c, g.creative ? null : g.inv) || 'Bedava'}</small></button>`; }
    if (DOORLIKE[piece.t]) opts += '<div class="muted">Kapılar yükseltilemez.</div>' + (piece.lock ? '<button data-p="unlock">🔓 Kilidi Sök</button>' : '');
    else for (let i = idx + 1; i < GRADE_ORDER.length; i++) {
      const gr = GRADES[GRADE_ORDER[i]];
      const can = g.creative || g.inv.has(gr.cost);
      opts += `<button data-p="up:${GRADE_ORDER[i]}" class="${can ? 'green' : 'off'}">⬆ ${gr.n} <small>${costText(gr.cost, g.inv)}</small></button>`;
    }
    const name = DOORLIKE[piece.t] ? doorName(piece) : `${PIECES[piece.t].n} (${GRADES[piece.g].n})`;
    const html = `<div class="ptitle">🔨 ${name} <button class="x" data-p="x">✖</button></div><div class="hopts">${opts}<button data-p="rm" class="red">🗑 Yık (yarı malzeme iade)</button></div>`;
    this.showPopup(html, (p) => {
      if (p.startsWith('up:')) g.upgradePiece(piece, p.slice(3));
      else if (p === 'fix') g.fixObj(piece, true);
      else if (p === 'rm') g.demolish(piece);
      else if (p === 'unlock') { piece.lock = null; g.building.makeMesh(piece); g.give('codelock', 1); }
      this.hidePopup();
    });
  }

  deathScreen(bags, onSpawn, cause = '') {
    const el = document.getElementById('death');
    el.innerHTML = `<div class="dbox"><h1>ÖLDÜN</h1>${cause ? `<p class="dcause">${cause}</p>` : ''}<p>Eşyaların öldüğün yerde bir çantada kaldı.</p>
      <button data-s="beach" class="big">🏖️ Sahilde Uyan</button>
      ${bags.map((b, i) => `<button data-s="${i}" class="big">🛏️ ${b.e.type === 'bed' ? 'Yatakta' : 'Uyku Tulumunda'} Uyan (${Math.round(b.dist)}m)</button>`).join('')}</div>`;
    el.classList.add('show');
    el.querySelectorAll('[data-s]').forEach((b) => {
      b.onclick = () => { el.classList.remove('show'); onSpawn(b.dataset.s === 'beach' ? null : bags[Number(b.dataset.s)].e); };
    });
  }
}

Object.assign(HUD.prototype, HudMixin);

export { DEFAULT_LAYOUT };
