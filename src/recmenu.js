// Menü ekranları: başarımlar, istatistikler, görev listesi ve kayıt yedeği
import { QUESTS, ACHS, statRows } from './progress.js';
import { profile } from './profile.js';
import { ITEMS } from './items.js';
import { SKINS } from './skins.js';
import { listWorlds } from './saves.js';
import { exportWorld, exportAll, fileName, toCode, read, clash, restore, saveFile, copy } from './backup.js';
import { sfx } from './audio.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (v) => Math.floor(v).toLocaleString('tr-TR');
const kb = (n) => (n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');

export const RecMenu = {
  // ---------- Başarımlar / istatistikler ----------
  records(tab) {
    const g = this.app.game, P = profile(); tab = tab || this.recTab || 'ach'; if (tab === 'quest' && !g) tab = 'ach'; this.recTab = tab;
    const got = ACHS.filter((a) => P.ach[a.id]).length, prog = g && g.prog;
    const tabs = [['ach', `🏆 Başarımlar ${got}/${ACHS.length}`], ['stat', '📊 İstatistikler']]; if (prog && !prog.off) tabs.push(['quest', '📋 Görevler']);
    let body = '';
    if (tab === 'ach') {
      const L = ACHS.slice().sort((a, b) => !!P.ach[b.id] - !!P.ach[a.id] || (P.stats[b.s] || 0) / b.g - (P.stats[a.s] || 0) / a.g);
      body = `<div class="achs">${L.map((a) => {
        const k = Math.min(a.g, P.stats[a.s] || 0), on = !!P.ach[a.id];
        return `<div class="ach ${on ? 'got' : ''}"><i>${a.i}</i><div><b>${a.n}</b><small>${a.d}${a.skin ? ` · Ödül: <b class="rw">${SKINS[a.skin].n}</b> kaplaması` : ''}</small>${on ? `<small class="dt">✔ ${new Date(P.ach[a.id]).toLocaleDateString('tr-TR')}</small>` : `<div class="qb"><u style="width:${k / a.g * 100}%"></u></div><small>${nf(k)} / ${nf(a.g)}</small>`}</div></div>`;
      }).join('')}</div>`;
    } else if (tab === 'stat') {
      const grid = (st, no) => { const R = statRows(st); return R.length ? `<div class="stgrid">${R.map(([n, v]) => `<div><span>${n}</span><b>${v}</b></div>`).join('')}</div>` : `<div class="muted">${no}</div>`; };
      body = (prog ? `<div class="sh">🏝️ Bu Dünya</div>${prog.off ? '<div class="muted">Yaratıcı modda istatistik tutulmaz.</div>' : grid(prog.stats, 'Henüz kayıt yok.')}` : '')
        + `<div class="sh">🌍 Bütün Dünyalar</div>${grid(P.stats, 'Henüz kayıt yok. Hayatta kalma modunda oynadıkça burası dolar.')}`;
    } else {
      body = `<div class="muted">Görevler sırayla açılır; ödül kendiliğinden envanterine gelir.${this.s.quests ? '' : ' Görev kutusu Ayarlar’dan kapatılmış.'}</div><div class="achs">${QUESTS.map((q, i) => {
        const on = i < prog.q, cur = i === prog.q;
        return `<div class="ach ${on ? 'got' : ''} ${cur ? 'cur' : ''}"><i>${on ? '✔' : cur ? '▶' : '🔒'}</i><div><b>${i + 1}. ${q.t}</b><small>${q.d}</small>${cur ? `<div class="qb"><u style="width:${Math.min(1, prog.qn / q.n) * 100}%"></u></div>` : ''}<small>Ödül: ${Object.keys(q.r).map((k) => `${q.r[k]} ${ITEMS[k].n}`).join(', ')}</small></div></div>`;
      }).join('')}</div>`;
    }
    this.el.innerHTML = `<div class="mbg"></div><div class="mpanel wide">
      <div class="mtitle"><button data-go="back" class="backb">←</button> 🏆 Başarımlar ve İstatistikler</div>
      <div class="seg" id="rc-tab">${tabs.map(([k, n]) => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${n}</button>`).join('')}</div>${body}</div>`;
    this.bind({ back: () => this.back() });
    this.el.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { sfx('ui'); this.records(b.dataset.t); }; });
  },

  // ---------- Yedek al ----------
  // this.bkId: tek dünya (yoksa tam yedek)
  backupOut() {
    const w = this.bkId ? listWorlds().find((x) => x.id === this.bkId) : null, all = !w;
    const b = all ? exportAll() : exportWorld(w), txt = JSON.stringify(b), n = b.worlds.length;
    this.el.innerHTML = `<div class="mbg"></div><div class="mpanel">
      <div class="mtitle"><button data-go="worlds" class="backb">←</button> 💾 ${all ? 'Tam Yedek' : 'Dünyayı Yedekle'}</div>
      <div class="muted">${all ? `${n} dünya, başarımlar, istatistikler, kaplamalar ve kayıtlı sunucular` : `<b>${esc(w.name)}</b>`} · ${kb(txt.length)}</div>
      <button id="bk-file" class="prime">💾 Dosya Olarak Kaydet</button>
      <div class="muted">${all ? 'Dosyayı yeni telefonuna ya da bilgisayarına aktarıp' : 'Dosyayı başka bir cihaza ya da arkadaşına gönderip'} Dünyalar → “Yedekten Yükle” ile açabilirsin.</div>
      ${all ? '<div class="warnb"><b>Tam yedeği başkasıyla paylaşma.</b> İçinde çok oyunculu kimliğin de var; alan kişi sunucularda senin yerine geçebilir. Arkadaşına dünya göndermek için o dünyanın kendi yedeğini kullan.</div>' : ''}
      <label>ya da metin olarak kopyala<textarea id="bk-txt" readonly>Hazırlanıyor…</textarea></label>
      <button id="bk-copy">🔗 Metni Kopyala</button></div>`;
    this.bind();
    const $ = (q) => this.el.querySelector(q), area = $('#bk-txt'), cp = $('#bk-copy');
    $('#bk-file').onclick = () => { sfx('ui'); saveFile(fileName(b), txt); };
    this.bkReady = toCode(b).then((c) => { area.value = c; });
    cp.onclick = async () => { sfx('ui'); await this.bkReady; const ok = await copy(area); cp.textContent = ok ? '✔ Kopyalandı' : '⚠ Kopyalanamadı — metni elle seçip kopyala'; };
  },

  // ---------- Yedekten yükle ----------
  backupIn() {
    this.el.innerHTML = `<div class="mbg"></div><div class="mpanel">
      <div class="mtitle"><button data-go="worlds" class="backb">←</button> 🗂️ Yedekten Yükle</div>
      <button id="bi-pick" class="prime">🗂️ Yedek Dosyası Seç</button><input id="bi-file" type="file" style="display:none">
      <label>ya da yedek metnini yapıştır<textarea id="bi-txt" placeholder="YABAN1:…"></textarea></label>
      <button id="bi-go">🔎 Yedeği Aç</button><div id="bi-out"></div></div>`;
    this.bind();
    const $ = (q) => this.el.querySelector(q), out = $('#bi-out'), f = $('#bi-file');
    const open = async (txt) => {
      out.innerHTML = '<div class="muted">Yedek okunuyor…</div>';
      let b; try { b = await read(txt); } catch (e) { out.innerHTML = `<div class="warnb">⚠️ ${esc(e.message)}</div>`; return; }
      const c = clash(b), done = (over) => {
        const r = restore(b, over); sfx('ui');
        out.innerHTML = `<div class="warnb"><b>${r.ok || b.profile ? '✔ Yedek yüklendi.' : '⚠️ Yedek yüklenemedi.'}</b> ${r.ok} dünya eklendi${b.profile ? ', başarımlar birleştirildi' : ''}.${r.fail ? ` <b>${r.fail} dünya sığmadı</b> (cihazın oyun depolaması dolu). Kullanmadığın dünyaları silip yeniden dene.` : ''}</div><button data-go="worlds" class="prime">🌍 Dünyalara Git</button>`;
        this.bind();
      };
      out.innerHTML = `<div class="warnb"><b>${b.kind === 'all' ? 'Tam yedek' : 'Dünya yedeği'}</b>${b.when ? ` · ${new Date(b.when).toLocaleString('tr-TR')}` : ''}<br>${b.worlds.map((w) => esc(w.meta.name)).join(', ') || 'Dünya yok'}${b.profile ? '<br>Başarımların en iyi değerle birleştirilir, hiçbiri silinmez.' : ''}${c ? `<br><b>${c} dünya bu cihazda zaten var.</b>` : ''}</div>
        <button id="bi-add" class="prime">➕ ${c ? 'Kopya Olarak Ekle' : 'Yükle'}</button>${c ? '<button id="bi-over" class="red">⚠️ Cihazdakinin Üzerine Yaz</button>' : ''}`;
      $('#bi-add').onclick = () => done(false);
      const o = $('#bi-over'); if (o) o.onclick = () => { if (o.dataset.sure) done(true); else { o.dataset.sure = '1'; o.textContent = 'Cihazdaki kayıt silinecek. Emin misin?'; } };
      requestAnimationFrame(() => out.lastElementChild.scrollIntoView({ block: 'center' }));
    };
    $('#bi-pick').onclick = () => { sfx('ui'); f.click(); };
    f.onchange = () => { const x = f.files && f.files[0]; f.value = ''; if (!x) return; if (x.size > 40e6) { out.innerHTML = '<div class="warnb">⚠️ Dosya çok büyük.</div>'; return; } const r = new FileReader(); r.onload = () => open(String(r.result)); r.onerror = () => { out.innerHTML = '<div class="warnb">⚠️ Dosya okunamadı.</div>'; }; r.readAsText(x); };
    $('#bi-go').onclick = () => { sfx('ui'); open($('#bi-txt').value); };
  },
};
