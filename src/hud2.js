// HUD ekleri: görev kutusu, gece görüşü / flaş / dürbün katmanları, tamir tezgâhı, sohbet ve katılma istekleri
import { ITEMS, costText } from './items.js';
import { ENT } from './entities.js';
import { SKINS, skinOpen, skinnable, skinSwatch } from './skins.js';
import { ACHS } from './progress.js';
import { ui, emo } from './icons.js';
import { sfx } from './audio.js';

export const HUD2_HTML = `
<div id="nvov"></div><div id="blindov"></div>
<div id="binoov"><b></b><span></span></div>
<div id="quest"></div>
<div id="chatlog"></div>
<div id="reqs"></div>
<div class="mv btn sm" data-id="nv" data-btn="nv" id="btn-nv" style="display:none"><i>${ui('eye')}</i></div>
<div class="mv btn sm mponly" data-id="chat" data-btn="chat" id="btn-chat"><i>${ui('chat')}</i></div>
<div class="mv btn sm mponly" data-id="players" data-btn="players" id="btn-players"><i>${ui('people')}</i></div>
<div id="chatbox"><input type="text" maxlength="120" placeholder="Mesaj yaz…" enterkeyhint="send" autocomplete="off"><button data-c="send" class="green">Gönder</button><button data-c="x" class="red">✖</button></div>
`;
export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"'`]/g, (c) => `&#${c.charCodeAt(0)};`);

export const HudMixin = {
  setNv(has, on) {
    const k = (has ? 1 : 0) + (on ? 2 : 0); if (this._nv === k) return; this._nv = k;
    const b = this.$('#btn-nv'); b.style.display = has ? '' : 'none'; b.classList.toggle('on', on);
    this.$('#nvov').style.display = on ? 'block' : 'none';
  },
  setBlind(v) {
    const k = Math.min(1, v / 1.6); if (this._bl === k) return; this._bl = k;
    const e = this.$('#blindov'); e.style.opacity = k; e.style.display = k > 0 ? 'block' : 'none';
  },
  setBino(on) { if (this._bi === on) return; this._bi = on; this.$('#binoov').style.display = on ? 'block' : 'none'; },
  setBinoDist(t) { this.$('#binoov span').textContent = t; },

  setQuest(q) {
    const e = this.$('#quest'); this.q = q;
    if (!q) { e.style.display = 'none'; return; }
    e.style.display = 'block';
    e.innerHTML = `<div class="qh">📋 <b>${q.t}</b><u>${q.k}/${q.n}</u></div><div class="qb"><b style="width:${q.k / q.n * 100}%"></b></div><div class="qd">${q.d}<br>Ödül: ${Object.keys(q.r).map((k) => `${q.r[k]} ${ITEMS[k].i}`).join(' ')} · Görev ${q.i}/${q.of} <button data-q="skip">Atla ▸</button></div>`;
    e.onpointerdown = (ev) => { ev.stopPropagation(); if (ev.target.closest('[data-q]')) this.g.prog.skip(); else e.classList.toggle('open'); };
  },

  // ---------- Tamir tezgâhı ----------
  repairMenu(tab = 'fix', key = null) {
    const g = this.g;
    const all = () => { const L = []; g.inv.s.forEach((it, i) => { if (it) L.push([`p${i}`, it]); }); g.wear.s.forEach((it, i) => { if (it) L.push([`w${i}`, it]); }); return L; };
    const render = () => {
      const L = all(), scrap = g.inv.count('scrap');
      let body;
      if (tab === 'fix') {
        const rows = L.filter(([, it]) => ITEMS[it.id].dur).sort((a, b) => a[1].dur / ITEMS[a[1].id].dur - b[1].dur / ITEMS[b[1].id].dur);
        body = `<div class="muted">Her onarım azami dayanıklılığı biraz düşürür.</div><div class="shop">${rows.map(([k, it]) => {
          const d = ITEMS[it.id], can = g.canRepair(it), c = can ? g.repairCost(it) : null, ok = can && (g.creative || g.inv.has(c));
          return `<button data-p="f${k}" class="shoprow ${ok ? '' : 'off'}"><i>${d.i}</i><span>${d.n}<br><small class="muted">${Math.ceil(it.dur)}/${g.maxDur(it)}</small></span><b class="cst">${can ? costText(c, g.creative ? null : g.inv) : 'Sağlam'}</b></button>`;
        }).join('') || '<div class="muted">Dayanıklılığı olan bir eşyan yok.</div>'}</div>`;
      } else {
        const S = L.filter(([, it]) => skinnable(ITEMS[it.id]));
        const cur = S.find(([k]) => k === key) || S[0];
        if (!cur) body = '<div class="muted">Kaplama uygulanabilecek alet, silah ya da giysin yok.</div>';
        else {
          key = cur[0];
          body = `<div class="sklist">${S.map(([k, it]) => `<button data-p="s${k}" class="${k === key ? 'on' : ''}"><i>${ITEMS[it.id].i}</i></button>`).join('')}</div>
          <div class="sub">${ITEMS[cur[1].id].n} · ${cur[1].sk ? SKINS[cur[1].sk].n : 'Kaplamasız'}</div><div class="skins">
          <button data-p="k" class="${cur[1].sk ? '' : 'on'}"><em></em><span>Yok</span></button>
          ${Object.keys(SKINS).map((id) => {
            const s = SKINS[id], op = skinOpen(id), a = s.ach && ACHS.find((x) => x.skin === id);
            return `<button data-p="k${id}" class="${cur[1].sk === id ? 'on' : ''} ${op || (s.cost && (g.creative || scrap >= s.cost)) ? '' : 'off'}"><em style="${skinSwatch(id)}"></em><span>${s.n}</span><small>${op ? '✔ Açık' : s.cost ? `${s.cost} ${ITEMS.scrap.i}` : `🏆 ${a ? a.n : 'Başarım'}`}</small></button>`;
          }).join('')}</div>`;
        }
      }
      const keep = this.popup.querySelector('.shop,.skins'), st = keep ? keep.scrollTop : 0;
      this.showPopup(`<div class="ptitle">🔧 Tamir Tezgâhı <span class="muted">· Hurdan: <b>${scrap}</b></span> <button class="x" data-p="x">✖</button></div>
        <div class="tabs"><button data-p="tfix" class="${tab === 'fix' ? 'on' : ''}">🔧 Onar</button><button data-p="tskin" class="${tab === 'skin' ? 'on' : ''}">🎨 Kaplama</button></div>${body}`, (p) => {
        if (p === 'x') { this.hidePopup(); return; }
        const get = (k) => (k[0] === 'p' ? g.inv : g.wear).s[Number(k.slice(1))];
        if (p === 'tfix' || p === 'tskin') { tab = p.slice(1); sfx('ui'); }
        else if (p[0] === 'f') { const it = get(p.slice(1)); if (it) g.repairItem(it); }
        else if (p[0] === 's') { key = p.slice(1); sfx('ui'); }
        else if (p[0] === 'k') {
          const it = get(key), id = p.slice(1);
          if (id && !skinOpen(id) && SKINS[id].ach) { const a = ACHS.find((x) => x.skin === id); this.notify(`🏆 Bu kaplama başarımla açılır: ${a ? `<b>${a.n}</b> — ${a.d}` : ''}`, 'warn'); sfx('empty'); } else g.applySkin(it, id || null);
        }
        render();
      });
      const sh = this.popup.querySelector('.shop,.skins'); if (sh) sh.scrollTop = st;
    };
    render();
  },
  // Çekiç: hasarlı eşya
  entMenu(e, take) {
    const g = this.g, [h, m] = g.hpOf(e, false), c = g.fixCost(e, false);
    this.showPopup(`<div class="ptitle">🔨 ${ENT[e.type].n} <button class="x" data-p="x">✖</button></div><div class="muted">Sağlamlık: ${Math.ceil(h)} / ${m}</div><div class="hopts"><button data-p="fix" class="${g.creative || g.inv.has(c) ? 'green' : 'off'}">🔧 Onar <small>${costText(c, g.creative ? null : g.inv)}</small></button><button data-p="take">✋ Yerden al</button></div>`, (p) => {
      this.hidePopup(); if (p === 'fix') g.fixObj(e, false); else if (p === 'take') take();
    });
  },

  // ---------- Sohbet ----------
  chatOpen() {
    const b = this.$('#chatbox'), inp = b.querySelector('input');
    if (this.chatOn) return;
    this.chatOn = true; b.classList.add('show'); this.$('#chatlog').classList.add('open');
    inp.value = ''; setTimeout(() => inp.focus(), 30);
    const send = () => { const v = inp.value.trim(); if (v && this.g.net) this.g.net.chat(v); this.chatClose(); };
    inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') send(); else if (e.key === 'Escape') this.chatClose(); };
    b.onpointerdown = (e) => e.stopPropagation();
    b.querySelectorAll('[data-c]').forEach((x) => { x.onclick = () => (x.dataset.c === 'send' ? send() : this.chatClose()); });
  },
  chatClose() {
    this.chatOn = false; const b = this.$('#chatbox'); b.classList.remove('show'); b.querySelector('input').blur();
    this.$('#chatlog').classList.remove('open'); this.g.controls.reset();
  },
  // name null: sistem iletisi
  chatAdd(name, text, cls = '') {
    const l = this.$('#chatlog'), d = document.createElement('div');
    d.className = 'cm ' + cls; d.innerHTML = name == null ? esc(text) : `<b>${esc(name)}:</b> ${esc(text)}`;
    l.appendChild(d); while (l.children.length > 40) l.removeChild(l.firstChild);
    l.scrollTop = 1e6;
    setTimeout(() => d.classList.add('old'), 9000);
  },

  // Katılma isteği kartı (oyunu durdurmaz)
  joinReq(id, name, ip, cb) {
    const c = document.createElement('div'); c.className = 'req'; c.dataset.r = id;
    c.innerHTML = `<div>🤝 <b>${esc(name)}</b> oyuna katılmak istiyor<small>${esc(ip)}</small></div><div class="rb"><button data-v="yes" class="green">Kabul Et</button><button data-v="always">Her Zaman</button><button data-v="no" class="red">Reddet</button></div>`;
    c.onpointerdown = (e) => e.stopPropagation();
    c.querySelectorAll('[data-v]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); c.remove(); cb(b.dataset.v); }; });
    this.$('#reqs').appendChild(c); sfx('msg'); this.g.controls.exitLock();
  },
  joinReqDone(id) { const c = this.$(`#reqs [data-r="${id}"]`); if (c) c.remove(); },
  setMp(on) { this.root.classList.toggle('mp', on); },
  emoText(t) { return emo(t); },
};
