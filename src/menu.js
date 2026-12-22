// Ana menü, dünya kayıtları, yeni dünya, ayarlar, tuş düzeni editörü, duraklatma menüsü
import { listWorlds, deleteWorld, loadWorldData, upsertMeta } from './saves.js';
import { toggleFullscreen, canFullscreen, isFullscreen } from './fullscreen.js';
import { ui } from './icons.js';
import { QUALITY, applyQuality, saveSettings, DEFAULT_LAYOUT, LAYOUT_NAMES, layoutOf } from './settings.js';
import { HUD_HTML, applyLayout } from './hud.js';
import { hashStr } from './noise.js';
import { sfx, setVolume, initAudio } from './audio.js';
import { MpMenu } from './mpmenu.js';
import { RecMenu } from './recmenu.js';

const SIZES = { small: { n: 'Küçük', v: 320 }, medium: { n: 'Orta', v: 460 }, large: { n: 'Büyük', v: 640 } };
const DENS = { low: { n: 'Az', v: 0.7 }, normal: { n: 'Normal', v: 1 }, high: { n: 'Bol', v: 1.4 } };
const DIFFS = { easy: 'Kolay', normal: 'Normal', hard: 'Zor' };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function fmtTime(sec) {
  sec = Math.floor(sec || 0);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  return h ? `${h} sa ${m} dk` : `${m} dk`;
}

export class Menu {
  constructor(app) {
    this.app = app;
    this.el = document.getElementById('menu');
    this.pauseEl = document.getElementById('pause');
    this.editor = document.getElementById('editor');
    this.screen = 'main';
    this.el.addEventListener('click', () => initAudio(), { capture: true });
  }

  get s() { return this.app.settings; }

  show(screen = 'main') {
    this.screen = screen;
    this.el.classList.add('show');
    this.el.classList.toggle('overlay', !!this.app.game);
    this[screen]();
  }

  hide() { this.el.classList.remove('show'); }

  bind(map) {
    this.el.querySelectorAll('[data-go]').forEach((b) => {
      b.onclick = () => { sfx('ui'); const v = b.dataset.go; if (map && map[v]) map[v](); else this.show(v); };
    });
  }

  back() {
    if (this.app.game) { this.hide(); this.app.showPause(); } else this.show('main');
  }

  main() {
    const worlds = listWorlds();
    const last = worlds[0];
    const isApp = !!window.AndroidApp;
    this.el.innerHTML = `
      <div class="mbg"></div>
      <div class="mmain">
        <div class="logo"><h1>YABAN</h1><div class="tag">HAYATTA KAL · TOPLA · ÜRET · İNŞA ET</div></div>
        <div class="mbtns">
          ${last ? `<button data-go="cont" class="prime w2">▶ Devam Et <small>${esc(last.name)}</small></button>` : ''}
          <button data-go="worlds">🌍 Dünyalar <small>${worlds.length}</small></button>
          <button data-go="newWorld">➕ Yeni Dünya</button>
          <button data-go="multi" class="w2">🌐 Çok Oyunculu <small>aynı Wi-Fi ya da internet</small></button>
          <button data-go="records">🏆 Başarımlar</button>
          <button data-go="settings">⚙️ Ayarlar</button>
          <button data-go="howto">❓ Nasıl Oynanır</button>
          ${canFullscreen() ? `<button data-go="full">${ui(isFullscreen() ? 'unfull' : 'full')} ${isFullscreen() ? 'Tam Ekrandan Çık' : 'Tam Ekran'}</button>` : ''}
          ${isApp && window.AndroidApp.checkUpdate ? '<button data-go="upd">🔄 Güncelle</button>' : ''}
          ${isApp ? '<button data-go="exit">🚪 Çıkış</button>' : ''}
        </div>
        <div class="ver">Hayatta Kal · Avla · İnşa Et · Savaş · v0.17</div>
      </div>`;
    this.bind({ full: () => { toggleFullscreen(); setTimeout(() => this.show('main'), 400); }, cont: () => this.play(last), exit: () => window.AndroidApp && window.AndroidApp.exit(), upd: () => window.AndroidApp && window.AndroidApp.checkUpdate() });
  }

  play(meta) {
    const data = loadWorldData(meta.id);
    meta.last = Date.now();
    upsertMeta(meta);
    this.app.startWorld(meta, data);
  }

  worlds() {
    const worlds = listWorlds();
    const rows = worlds.map((w) => `
      <div class="wrow">
        <div class="winfo"><b>${esc(w.name)}</b><small>${SIZES[w.sizeKey] ? SIZES[w.sizeKey].n : ''} · ${w.mode === 'creative' ? '✨ Yaratıcı' : DIFFS[w.difficulty] || ''} · Tohum: ${esc(w.seedText)} · Oynama: ${fmtTime(w.playTime)}<br>Son: ${w.last ? new Date(w.last).toLocaleString('tr-TR') : '-'}</small></div>
        <button data-play="${w.id}" class="green">▶ Oyna</button>
        <button data-bk="${w.id}" class="mini" title="Yedekle">💾</button>
        <button data-del="${w.id}" class="red">🗑</button>
      </div>`).join('');
    this.el.innerHTML = `<div class="mbg"></div><div class="mpanel">
      <div class="mtitle"><button data-go="main" class="backb">←</button> 🌍 Dünyalar</div>
      <div class="wlist">${rows || '<div class="muted">Henüz kayıtlı dünya yok. Yeni bir dünya oluştur!</div>'}</div>
      <button data-go="newWorld" class="prime">➕ Yeni Dünya Oluştur</button>
      <div class="srow2"><button data-go="backupIn">🗂️ Yedekten Yükle</button><button data-go="backupAll">💾 Tam Yedek Al</button></div></div>`;
    this.bind({ backupAll: () => { this.bkId = null; this.show('backupOut'); } });
    this.el.querySelectorAll('[data-bk]').forEach((b) => { b.onclick = () => { this.bkId = b.dataset.bk; this.show('backupOut'); }; });
    this.el.querySelectorAll('[data-play]').forEach((b) => { b.onclick = () => this.play(worlds.find((w) => w.id === b.dataset.play)); });
    this.el.querySelectorAll('[data-del]').forEach((b) => {
      b.onclick = () => {
        const w = worlds.find((x) => x.id === b.dataset.del);
        if (b.dataset.sure) { deleteWorld(w.id); this.worlds(); }
        else { b.dataset.sure = '1'; b.textContent = 'Emin misin?'; setTimeout(() => { if (b.isConnected) { b.textContent = '🗑'; delete b.dataset.sure; } }, 2500); }
      };
    });
  }

  newWorld() {
    const n = listWorlds().length + 1;
    const opt = (o, sel) => Object.keys(o).map((k) => `<button data-v="${k}" class="${k === sel ? 'on' : ''}">${o[k].n || o[k]}</button>`).join('');
    this.el.innerHTML = `<div class="mbg"></div><div class="mpanel">
      <div class="mtitle"><button data-go="main" class="backb">←</button> ➕ Yeni Dünya</div>
      <div class="lbl">Oyun Modu</div><div class="seg" id="nw-mode"><button data-v="survival" class="on">🌱 Hayatta Kalma</button><button data-v="creative">✨ Yaratıcı</button></div>
      <div class="muted" id="nw-mnote">Topla, üret, hayatta kal.</div>
      <label>Dünya Adı<input id="nw-name" maxlength="24" value="Ada ${n}"></label>
      <label>Tohum (boş = rastgele)<input id="nw-seed" maxlength="20" placeholder="rastgele"></label>
      <div class="lbl">Ada Boyutu</div><div class="seg" id="nw-size">${opt(SIZES, 'medium')}</div>
      <div class="lbl">Kaynak Yoğunluğu</div><div class="seg" id="nw-dens">${opt(DENS, 'normal')}</div>
      <div class="lbl nw-sv">Zorluk (açlık / susuzluk hızı)</div><div class="seg nw-sv" id="nw-diff">${opt(DIFFS, 'normal')}</div>
      <div class="lbl nw-sv">Araştırma (Plan) Sistemi</div><div class="seg nw-sv" id="nw-res"><button data-v="1" class="on">🔬 Açık</button><button data-v="0">Kapalı</button></div>
      <div class="muted nw-sv">Açıkken tezgâh eşyalarının tarifini önce öğrenmen gerekir: tezgâhta hurdayla, araştırma masasında ya da bulduğun planlarla.</div>
      <button id="nw-go" class="prime">🌱 Dünyayı Oluştur ve Başla</button></div>`;
    this.bind();
    this.el.querySelectorAll('.seg').forEach((seg) => seg.querySelectorAll('button').forEach((b) => {
      b.onclick = () => { seg.querySelectorAll('button').forEach((x) => x.classList.remove('on')); b.classList.add('on'); sfx('ui'); if (seg.id === 'nw-mode') modeUpd(); };
    }));
    const val = (id) => this.el.querySelector(`#${id} .on`).dataset.v;
    const modeUpd = () => {
      const cr = val('nw-mode') === 'creative';
      this.el.querySelectorAll('.nw-sv').forEach((e) => { e.style.display = cr ? 'none' : ''; });
      this.el.querySelector('#nw-mnote').innerHTML = cr ? 'Ölümsüzsün, açlık yok, her şey bedava ve anında. Bütün eşyalar menüde. Zıpla\'ya iki kez bas → uç.' : 'Topla, üret, hayatta kal.';
    };
    this.el.querySelector('#nw-go').onclick = () => {
      const name = this.el.querySelector('#nw-name').value.trim() || `Ada ${n}`;
      let seedText = this.el.querySelector('#nw-seed').value.trim();
      if (!seedText) seedText = String(Math.floor(Math.random() * 1e9));
      const sizeKey = val('nw-size');
      const meta = {
        id: 'w' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36),
        name, seedText, seed: /^\d+$/.test(seedText) ? Number(seedText) >>> 0 : hashStr(seedText),
        sizeKey, size: SIZES[sizeKey].v, density: DENS[val('nw-dens')].v, difficulty: val('nw-diff'), mode: val('nw-mode'), research: val('nw-mode') !== 'creative' && val('nw-res') === '1',
        created: Date.now(), last: Date.now(), playTime: 0,
      };
      upsertMeta(meta);
      this.app.startWorld(meta, null);
    };
  }

  settings() {
    const s = this.s;
    const q = Object.keys(QUALITY).map((k) => `<button data-q="${k}" class="${s.quality === k ? 'on' : ''}">${QUALITY[k].n}</button>`).join('');
    const slider = (id, label, min, max, step, v, fmt) => `<div class="srow"><span>${label}</span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${v}"><b id="${id}-v">${fmt(v)}</b></div>`;
    const tog = (id, label, v) => `<div class="srow"><span>${label}</span><button id="${id}" class="tog ${v ? 'on' : ''}">${v ? 'Açık' : 'Kapalı'}</button></div>`;
    const pct = (v) => Math.round(v * 100) + '%';
    this.el.innerHTML = `<div class="mbg"></div><div class="mpanel wide">
      <div class="mtitle"><button data-go="back" class="backb">←</button> ⚙️ Ayarlar</div>
      <div class="scols"><div>
      <div class="sh">🎨 Grafik</div>
      <div class="lbl">Kalite Ön Ayarı</div><div class="seg" id="s-q">${q}</div>
      ${slider('s-rs', 'Çözünürlük', 0.35, 1.5, 0.05, s.renderScale, pct)}
      ${slider('s-vd', 'Görüş Mesafesi', 60, 420, 10, s.viewDist, (v) => v + ' m')}
      ${slider('s-fov', 'Görüş Açısı (FOV)', 55, 100, 1, s.fov, (v) => v + '°')}
      <div class="lbl">Doku ve Ağaç Ayrıntısı</div><div class="seg" id="s-tex">${[['low', 'Basit'], ['hd', 'HD'], ['uhd', 'Ultra HD']].map(([v, n]) => `<button data-t="${v}" class="${(s.tex || 'low') === v ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div class="muted">HD: gerçekçi yapraklar, kabuk/taş dokuları, kabartmalı yüzeyler. Dünyayı yeniden açınca uygulanır.</div>
      <div class="lbl">Çimen</div><div class="seg" id="s-gr">${[[0, 'Kapalı'], [1, 'Normal'], [2, 'Yoğun']].map(([v, n]) => `<button data-g="${v}" class="${(s.grass || 0) === v ? 'on' : ''}">${n}</button>`).join('')}</div>
      ${tog('s-sh', 'Gölgeler', s.shadows)}
      ${tog('s-lite', 'Hafif Mod (az parçacık/hayvan)', s.lite)}
      ${tog('s-ar', 'Otomatik Çözünürlük', s.autoRes)}
      <div class="lbl">FPS Sınırı (pil tasarrufu)</div><div class="seg" id="s-cap">${[[0, 'Sınırsız'], [30, '30'], [45, '45'], [60, '60']].map(([v, n]) => `<button data-c="${v}" class="${(s.fpsCap || 0) === v ? 'on' : ''}">${n}</button>`).join('')}</div>
      ${tog('s-fps', 'FPS Göster', s.showFps)}
      <div class="sh">🔊 Ses</div>
      ${slider('s-vol', 'Ana Ses', 0, 1, 0.05, s.volume, pct)}
      ${slider('s-amb', 'Ortam (rüzgâr, yağmur, deniz)', 0, 1, 0.05, s.volAmb, pct)}
      ${slider('s-mus', 'Müzik', 0, 1, 0.05, s.volMus, pct)}
      <div class="sh">📋 Oyun</div>
      ${tog('s-qst', 'Başlangıç Görevlerini Göster', s.quests)}
      </div><div>
      <div class="sh">🎮 Kontroller</div>
      ${slider('s-sens', 'Bakış Hassasiyeti', 0.2, 3, 0.05, s.sens, (v) => Number(v).toFixed(2))}
      ${tog('s-inv', 'Y Eksenini Ters Çevir', s.invertY)}
      ${slider('s-bs', 'Tuş Boyutu', 0.6, 1.6, 0.05, s.btnScale, pct)}
      ${slider('s-bo', 'Tuş Opaklığı', 0.2, 1, 0.05, s.btnOpacity, pct)}
      <button data-go="layout" class="prime">✋ Tuş Yerlerini ve Boyutlarını Düzenle</button>
      <button id="s-reset" class="red">↺ Tuş Düzenini Sıfırla</button>
      <div class="muted">Düzenleyicide tuşları sürükleyerek taşı, seçip tek tek boyutlandır.</div>
      </div></div></div>`;
    this.bind({ back: () => this.back(), layout: () => this.openEditor() });
    const changed = () => { saveSettings(s); this.app.applySettings(); };
    this.el.querySelectorAll('#s-q button').forEach((b) => {
      b.onclick = () => { applyQuality(s, b.dataset.q); changed(); this.settings(); sfx('ui'); };
    });
    const hook = (id, key, fmt, num = true) => {
      const inp = this.el.querySelector('#' + id);
      inp.oninput = () => { s[key] = num ? Number(inp.value) : inp.value; this.el.querySelector(`#${id}-v`).textContent = fmt(s[key]); if (key.startsWith('vol')) setVolume(s); };
      inp.onchange = () => { if (['renderScale', 'viewDist', 'fov'].includes(key)) s.quality = 'custom'; changed(); };
    };
    hook('s-rs', 'renderScale', pct); hook('s-vd', 'viewDist', (v) => v + ' m'); hook('s-fov', 'fov', (v) => v + '°');
    hook('s-vol', 'volume', pct); hook('s-amb', 'volAmb', pct); hook('s-mus', 'volMus', pct); hook('s-sens', 'sens', (v) => Number(v).toFixed(2)); hook('s-bs', 'btnScale', pct); hook('s-bo', 'btnOpacity', pct);
    const tg = (id, key) => {
      const b = this.el.querySelector('#' + id);
      b.onclick = () => { s[key] = !s[key]; b.classList.toggle('on', s[key]); b.textContent = s[key] ? 'Açık' : 'Kapalı'; if (key === 'shadows') s.quality = 'custom'; changed(); sfx('ui'); };
    };
    tg('s-sh', 'shadows'); tg('s-lite', 'lite'); tg('s-ar', 'autoRes'); tg('s-fps', 'showFps'); tg('s-qst', 'quests');
    this.el.querySelectorAll('#s-tex button').forEach((b) => { b.onclick = () => { s.tex = b.dataset.t; s.quality = 'custom'; changed(); this.settings(); sfx('ui'); }; });
    this.el.querySelectorAll('#s-gr button').forEach((b) => { b.onclick = () => { s.grass = Number(b.dataset.g); s.quality = 'custom'; changed(); this.settings(); sfx('ui'); }; });
    this.el.querySelectorAll('#s-cap button').forEach((b) => { b.onclick = () => { s.fpsCap = Number(b.dataset.c); changed(); this.settings(); sfx('ui'); }; }); tg('s-inv', 'invertY');
    const rb = this.el.querySelector('#s-reset');
    rb.onclick = () => {
      if (!rb.dataset.sure) { rb.dataset.sure = 1; rb.textContent = 'Emin misin? Tekrar dokun'; return; }
      s.layout = {}; s.btnScale = 1; s.btnOpacity = 0.7; changed(); this.settings();
    };
  }

  howto() {
    this.el.innerHTML = `<div class="mbg"></div><div class="mpanel wide">
      <div class="mtitle"><button data-go="back" class="backb">←</button> ❓ Nasıl Oynanır</div>
      <div class="howto">
      <p><b>Amaç:</b> Issız bir adada çıplak elle başlarsın. Kaynak topla, alet üret, üs inşa et ve hayatta kal.</p>
      <p><b>📱 Mobil:</b> Sol çubukla yürü (sonuna kadar itince koşarsın). Ekranın sağ tarafında parmağını kaydırarak etrafa bak. <b>Vur</b> tuşuna basılı tut: ağaca vurursan odun, kayaya vurursan taş/cevher toplarsın. <b>Etkileşim</b> ile kenevir/mantar topla, sandık ve kapı aç, denizde su iç.</p>
      <p><b>🌐 Çok Oyunculu — aynı Wi-Fi:</b> Dünyanı açacak kişi ana menüde <b>Çok Oyunculu → Sunucu Aç / Oda Kur</b> der (ya da oyundayken Duraklat → <b>Dünyayı Ağa Aç</b>). Aynı Wi-Fi’deki ya da telefonun hotspot’undaki arkadaşları oyunu <b>Yerel Ağ</b> listesinde kendiliğinden görür ve <b>Katıl</b>’a basar; ekranına gelen isteği <b>Kabul Et</b>. “Her Zaman” dersen o kişiye bir daha sorulmaz. Modemde “misafir ağı / istemci yalıtımı” açıksa cihazlar birbirini göremez.</p>
      <p><b>🌐 Çok Oyunculu — internet:</b> Sunucu listesine <b>ad, IP ve port</b> ile sunucu eklenir. Sunucuyu açan kişinin modeminde <b>port yönlendirme</b> yapması gerekir (TCP, varsayılan 7777); adım adım tarif “Sunucu Aç” ekranındadır. Sunucuyu açan kişi oyunda kaldıkça dünya açıktır, çıkınca kapanır. Her oyuncunun envanteri ve yeri o dünyada saklanır. 👥 düğmesinden oyuncu çıkarabilir, katılım kuralını ve <b>savaşı</b> (oyuncular birbirine hasar verebilir) değiştirebilirsin. Kilitsiz kapı ve sandıkları herkes açabilir; <b>Şifreli Kilit</b> şifreyi bilmeyeni durdurur. Alet dolabının çevresinde yalnız yetki verdiklerin inşa edebilir. Savaş kapalıyken kimse başkasına ya da yapısına zarar veremez.</p>
      <p><b>🎯 Kafa vuruşu:</b> Kafaya gelen mermi ve ok iki kat hasar verir. Kask ve <b>Zırhlı Maske</b> bunu azaltır.</p>
      <p><b>🔫 Mermi türleri:</b> <b>Delici</b> (hızlı, zırhı deler), <b>Yangın</b> (tutuşturur), <b>Patlayıcı</b> (yapılara hasar) ve <b>Tek Kurşun</b> fişeği. Silah elindeyken sağdaki mermi sayısına dokunup türünü seç.</p>
      <p><b>🌫️ Sis, flaş, dürbün, gece görüşü:</b> Sis bombası haydutların ve taretlerin nişanını keser, flaş yakındakileri kör eder. <b>El Dürbünü</b> uzaklığı gösterir ve baktığın yeri işaretler. <b>Gece Görüş Gözlüğü</b> 👁️ tuşuyla açılır, pili tamir tezgâhında yenilenir.</p>
      <p><b>🔧 Tamir ve kaplama:</b> <b>Tamir Tezgâhı</b>nda yıpranan alet, silah ve zırhını onar; hurdayla ya da başarımla açılan <b>kaplamaları</b> uygula. Elindeki <b>Çekiç</b> ile hasarlı yapıya vurmak onu onarır (malzeme harcar).</p>
      <p><b>💠 Zırhlı kademe:</b> Yüksek Kaliteli Metal, askerî sandıklardan çıkar ya da cevheri fırında eritilir. Yapıları <b>Zırhlı</b> kademeye yükseltir, zırhlı kapı ve en iyi zırhları üretir.</p>
      <p><b>🚇 Metro:</b> Haritadaki metro istasyonunun merdivenlerinden yeraltına in: karanlık tüneller, sandıklar ve bilim adamları. Işık ya da gece görüşü götür.</p>
      <p><b>🏆 Görevler ve başarımlar:</b> Sol üstteki görev kutusu ilk adımları gösterir ve ödül verir (dokun: ayrıntı / atla). Başarımlar bütün dünyalarda ortaktır, bazıları özel kaplama açar.</p>
      <p><b>✨ Yaratıcı Mod:</b> Yeni Dünya ekranında seç. Ölümsüzsün, açlık/susuzluk yok, üretim bedava ve anında, yapılar seçtiğin malzemeyle (Dal’dan Zırhlı’ya) bedava kurulur, çürüme ve baskın yok. Envanterdeki <b>✨ Yaratıcı</b> sekmesinden her eşyayı al, saati ve havayı değiştir. <b>Zıpla</b>'ya iki kez hızlıca bas → uç (Zıpla: yüksel, Eğil: alçal).</p>
      <p><b>⌨️ Bilgisayar:</b> WASD yürü, Shift koş, fare ile bak (ekrana tıkla), Sol tık vur, E etkileşim, Boşluk zıpla, C eğil, Tab envanter, Q üretim, R yapı seç, 1-6 hızlı çubuk, Esc duraklat.</p>
      <p><b>🛠️ İlk adımlar:</b> 1) Kaya ile ağaçlardan odun, kayalardan taş topla. 2) Üretim menüsünden <b>Taş Balta</b> ve <b>Taş Kazma</b> yap — çok daha hızlı toplarlar. 3) Kenevirden kumaş topla, <b>Uyku Tulumu</b> yap. 4) <b>İnşa Planı</b> ve <b>Çekiç</b> üret.</p>
      <p><b>🏗️ İnşa:</b> İnşa Planını eline al, <b>Yapı</b> tuşundan parça seç. Önce <b>Temel</b> koy, temelin üstüne nişan alarak <b>Duvar</b> / <b>Kapı Çerçevesi</b>, duvarların üstüne <b>Tavan</b>, temel üstüne <b>Merdiven</b> koy. Kapı çerçevesine <b>Ahşap Kapı</b> tak. Parçalar <b>Dal</b> olarak kurulur; <b>Çekiç</b> ile vurup Ahşap ve Taşa yükselt.</p>
      <p><b>❤ Hayatta kalma:</b> Açlık ve susuzluk zamanla düşer. Mantar ye, denizde/kıyıda su iç. Bandaj sağlık verir. Ölürsen eşyaların bir çantada kalır; uyku tulumunda veya sahilde yeniden doğarsın.</p>
      <p><b>🦌 Avcılık:</b> Adada tavuk, geyik, yaban domuzu ve kurt yaşar. Tavuk ve geyik kaçar (eğilirsen fark etmeleri zorlaşır), domuz saldırırsan karşılık verir, kurtlar seni avlar (geceleri daha tehlikeli). <b>Av Yayı</b>: Vur tuşuna basılı tutarak ger, bırakınca at. <b>Tahta Mızrak</b> güçlü yakın dövüş silahıdır. Ölen hayvanın leşine vurarak <b>Çiğ Et</b> ve <b>Deri</b> topla, eti kamp ateşine koyup pişir.</p>
      <p><b>⚙️ Metal ve ganimet:</b> Yollardaki <b>varilleri</b> kır, <b>erzak sandıklarını</b> aç: hurda ve bileşen (halat, dişli, boru, yay...) çıkar. <b>Fırın</b>da metal cevherini <b>Metal Parçası</b>na erit. <b>Çalışma Tezgâhı</b> kur — yanındayken metal aletler, silahlar, mermi, zırh üretebilirsin.</p>
      <p><b>🛠️ Tezgâh Seviyeleri:</b> Tezgâh 1 → 2 → 3. Hafif makineli, el bombası, metal zırh için Seviye 2; saldırı tüfeği, keskin nişancı, roket atar ve plastik patlayıcı için Seviye 3 gerekir.</p>
      <p><b>🛡️ Savunma:</b> Ayı kapanı ve kara mayını üstüne basanı yaralar (sen de dahil!). Dikenli barikat ve yüksek dış duvarlar yolu keser. Otomatik taret içine koyduğun mermiyle kurt, ayı ve haydutlara ateş eder. Merdivene doğru yürüyerek tırman.</p>
      <p><b>🚁 Mini Helikopter:</b> Tezgâh 2'de üretilir. Yere koy, eğilip Etkileşim ile deposuna <b>Düşük Kalite Yakıt</b> koy (3 hayvan yağı + 1 kumaş). Bin: Zıpla yüksel, Eğil alçal, joystick ile git, koşarak hızlan. Havada inersen düşersin!</p>
      <p><b>☢️ Radyasyon:</b> Radar istasyonu ve eski depo radyasyonludur. Radyasyon 25'i geçince canın azalır. Radyasyon Giysisi korur, Radyasyon Hapı düşürür.</p>
      <p><b>🪪 Erişim Kartı:</b> Sandıklarda bulunur. Radar ve depodaki <b>Kilitli Askerî Sandığı</b> açar (çok değerli ganimet, 20 dakikada bir dolar).</p>
      <p><b>🛒 Satıcı Makinesi:</b> Benzinlik ve kamptaki makineden hurdayla mermi, yakıt, kart, bileşen, silah, hatta helikopter alabilirsin.</p>
      <p><b>🚁 Saldırı Helikopteri:</b> Arada bir adada devriye gezer; seni görürse etrafında dönüp ateş eder. Yapıların arkasına saklan ya da tüfek/roketle düşür — enkazında değerli sandıklar olur.</p>
      <p><b>🏗️ Yeni yapılar:</b> Duvar Çerçevesi (içine Garaj Kapısı takılır), Mazgallı Duvar (dar atış deliği), Korkuluk (balkon), Delikli Tavan (merdivenle kat çık). Pencereli duvara Panjur veya Parmaklık takabilirsin.</p>
      <p><b>🛋️ Eşyalar:</b> Büyük Fırın (4 kat hızlı), Mangal (3 parça birden pişirir), Fener (yakıtla yanar), Yatak (doğma noktası), Masa, Sandalye, Halı, Dolap, Buzdolabı. Savunma: Pompalı Tuzak ve saldırı helikopterini vuran Hava Savunma Sistemi.</p>
      <p><b>⚡ Elektrik:</b> Güneş Paneli (gündüz), Rüzgâr Türbini (yükseğe koy) ya da Jeneratör (yakıtla) elektrik üretir. 16 m içindeki elektrikli eşyalara kablo kendiliğinden çekilir. Akü fazlayı depolar, gece verir. Lamba, Projektör, Isıtıcı, Elektrikli Fırın, Su Arıtıcı ve Otomatik Taret (40 m menzil) elektrikle çalışır. Elektrik Anahtarı şebekeyi açıp kapatır. Bakarak üretim/tüketim durumunu görürsün.</p>
      <p><b>🔬 Araştırma:</b> Yeni dünyalarda tezgâh eşyalarının tarifi kilitlidir (🔒). Üretim menüsünde tezgâh yanındayken hurdayla <b>Öğren</b>, Araştırma Masasında eşyanın kendisini + yarı fiyatına hurda vererek öğren, ya da bulduğun 📘 Planları kullan.</p>
      <p><b>🧑‍🔬 Bilim adamları:</b> Askerî Tüneller, Su Arıtma Tesisi, Fırlatma Üssü ve Petrol Platformunu mavi giysili, isabetli bilim adamları korur. Daha iyi ganimet bırakırlar. Fırlatma Üssü ve tüneller radyasyonludur.</p>
      <p><b>🛢️ Petrol Platformu:</b> Denizdeki dev platforma kayık ya da helikopterle git, bacaklarındaki merdivenlerle tırman. Üst katta kilitli askerî sandık var. Ham petrolü Rafineride yakıta çevir.</p>
      <p><b>🚢 Kargo Gemisi:</b> Arada bir adanın açıklarından geçer ve ortada 4 dakika demir atar. Yan merdivenlerle güverteye çık, askerî sandıkları yağmala — gemi seni de taşır, gitmeden in! Gemideyken kaydedersen yüklediğinde yine güvertede olursun.</p>
      <p><b>🚂 Tren:</b> İki uzak yapı bölgesi arasında ray hattı var (haritada kesik çizgi). Maden Trenine bin, ileri/geri sür.</p>
      <p><b>🐴 At ve 🚗 Araba:</b> Yabani atlara elinde Eyer tutarak (eğilip yavaşça yaklaş) Etkileşim ile eyerle. Atın heybesine yem koy, gübre bırakır (saksıya koy → 2 kat hızlı büyüme). Arabayı tezgâhta üret, Düşük Kalite Yakıtla sür.</p>
      <p><b>🔺 Üçgen Temel ve 🚪 Çift Kapı:</b> Yapı menüsündeki Üçgen Temeli kare temelin kenarına nişan alarak koy; dik kenarlarına duvar konur. Çift Kapı, Duvar Çerçevesine takılır.</p>
      <p><b>🔺 Üçgen Tavan ve 🧱 Köşegen Duvar:</b> Köşegen Duvar, üçgen temelin/tavanın eğik kenarına konur. Üçgen Tavan; kare tavanın kenarına, üçgen üstündeki bir duvara ya da köşegen duvara nişan alınarak konur — üçgen odalar ve kuleler yapabilirsin.</p>
      <p><b>🗺️ Harita işaretleri:</b> Haritaya dokununca işaret koyarsın (8'e kadar); dünyada renkli ışık sütunu olarak görünür, üstte uzaklığı yazar. Tekrar dokun → kaldır.</p>
      <p><b>❄️ Biyomlar:</b> Adanın kuzeyi karlı ve çok soğuktur (sıcak giyin, ateş/ısıtıcı yanına git), güneyi çöldür (gündüz sıcak, gece serin). Karlı bölgedeki ağaçlar karla kaplıdır, çöldekiler kurumuştur.</p>
      <p><b>🏰 Yeni üs eşyaları:</b> Yüksek Ahşap/Taş Kapı (yüksek dış duvar hattına, Etkileşimle açılır), toprağa gömülü <b>Zula</b> (sadece çok yakından görünür), üstüne yazı yazılan <b>Tabela</b>, <b>Raf</b> (büyük depo), duvara konan <b>Meşale Tutucu</b>. Sandalye, masa, halı, yatak ve ateş yakınında <b>🪑 Konfor</b> kazanırsın: can kendiliğinden dolar.</p>
      <p><b>🔧 Silah ekleri:</b> Silaha bakarken envanterde <b>Tak</b>: Susturucu (sessiz, ağız alevi yok, biraz daha az hasar), Dürbün (Dürbün tuşu yakınlaştırır), Fener (ışık), Lazer (daha az saçılma ve geri tepme). Bir silaha en fazla 3 ek.</p>
      <p><b>🩸 Kanama ve yaralı düşme:</b> Mermi, kesik ve ısırıklar kanatabilir: bandaj/şırınga/ilk yardım durdurur. Canın bitince hemen ölmez, <b>yaralı düşersin</b>: süre bitmeden şırınga/ilk yardımla kalk ya da şansını dene. Zırhların mermiye (🪖 kask, yelek) ve patlamaya (bomba giysisi) karşı ek korumaları var.</p>
      <p><b>🤿 Dalış:</b> Eğil → dal, Zıpla → yüksel. Dalış Maskesi suyun altında görüşü açar, Palet hızlandırır, <b>Oksijen Tüpü</b> (giyilir) 5 dakika nefes verir. Deniz dibindeki batıklarda <b>su altı sandıkları</b> var. Dikkat: açık denizde 🦈 <b>köpek balıkları</b> dolaşır!</p>
      <p><b>🚤 Motorlu Bot ve Denizaltı:</b> Motorlu Bot hızlıdır, yakıt ister (yakıtsız kürekle yavaş gider) ve deposu vardır. Denizaltıda Eğil ile dal, Zıpla ile yüksel — su altında nefes derdin olmaz.</p>
      <p><b>🏘️ Güvenli Kasaba:</b> Haritadaki kasabada silah kullanmak yasak ve kimse sana saldıramaz. <b>Silahçı, Çiftçi ve Hırdavatçı</b> tüccarlarıyla takas yap, geri dönüştürücü ve satıcı makinesini kullan.</p>
      <p><b>🕳️ Mağara ve 🔌 Sığınak:</b> Mağarada zengin maden damarları var. Sığınakta bulmaca odası: içine <b>Sigorta</b> koy, kart okuyucuya <b>Erişim Kartı</b> göster, kapı açılsın — içeride askerî sandıklar.</p>
      <p><b>🔐 Hack Sandığı:</b> Arada bir helikopter bir yapı bölgesine kilitli sandık bırakır. Etkileşimle hack'i başlat: 2 dakika boyunca bilim adamları saldırır, sayaç bitince sandık açılır.</p>
      <p><b>🪖 Zırhlı Tank:</b> Büyük yapı bölgelerinde devriye gezer, makineli ve topla ateş eder. Mermiler az işler; roket, C4 ve çanta bombası kullan. Yok edince askerî sandıklar bırakır.</p>
      <p><b>⛏️ Taş Ocağı ve 🛢️ Petrol Pompası:</b> Yere koy, içine Düşük Kalite Yakıt doldur ve çalıştır: taş/cevher ya da ham petrol çıkarır.</p>
      <p><b>🚁 Nakliye Helikopteri ve 🎈 Balon:</b> Nakliye helikopteri iki kişilik, depolu ve dayanıklıdır. Sıcak hava balonu yavaştır: Zıpla ısıt-yüksel, Eğil soğut-alçal; rüzgârla sürüklenir, yakıtla çalışır.</p>
      <p><b>🌱 Tarım:</b> <b>Kompost</b>a yiyecek artığı ve at gübresi koy → <b>Gübre</b>. Gübre saksıyı hızlandırır ve tohum kalitesini (★) artırır; yan yana iyi saksılar da kaliteyi yükseltir. Kaliteli tohum daha çok ve daha hızlı ürün verir. <b>Karışım Masası</b>nda böğürtlen, mantar, mısır ve kabakla <b>çay</b> yap: madencilik, odunculuk, ısınma, iyileşme ve hurda çayları süreli güç verir (🍵). Atın heybesine <b>At Zırhı</b> (−%30 hasar) ve <b>Nal</b> (+%25 hız) koy.</p>
      <p><b>🌦️ Hava Durumu:</b> Açık, bulutlu, yağmurlu, fırtınalı ya da sisli olabilir; gökyüzünde bulutlar süzülür. Fırtınada şimşek çakar, gök gürültüsü uzaklığa göre gecikir. Yağmurda zemin ıslanıp koyulaşır. Karlı bölgede yağmur yerine 🌨️ kar yağar (fırtınada tipi — çok soğuk!), çölde ise 🌪️ kum fırtınası görüşü azaltır.</p>
      <p><b>🎣 Balık Kapanı ve 🫐 Böğürtlen:</b> Kapanı suya koy, içine yem bırak. Böğürtlen tohumları varillerden çıkar.</p>
      <p><b>🎯 Dürbün:</b> Keskin nişancı tüfeğini ya da dürbün takılı silahı tutarken Dürbün tuşu yakınlaştırır. Şarjör boşsa ya da tuşa iki kez hızlıca basarsan şarjör değiştirirsin.</p>
      <p><b>🔫 Silahlar:</b> Tabanca, pompalı ve tüfek mermi kullanır; Vur'a basılı tut = ateş, <b>Doldur</b> tuşu (veya R) şarjörü doldurur.</p>
      <p><b>🏚️ Yapı bölgeleri:</b> Haritada (🗺️ / M) görünen <b>Terk Edilmiş Kamp</b> ve <b>Eski Radar İstasyonu</b>nda değerli sandıklar ve <b>Geri Dönüştürücü</b> var ama silahlı <b>haydutlar</b> korur. Eğilerek gizlen, siper al, zırh giy.</p>
      <p><b>🌱 Tarım:</b> Saksı Kutusu kur, elinde tohum tutarak Etkileşim ile ek. Olgunlaşınca hasat et. Kenevir toplarken tohum düşer; mısır ve kabak tohumu varillerden çıkar. Yağmur büyümeyi hızlandırır.</p>
      <p><b>🛢️ Su:</b> Yağmur Toplayıcı zamanla su şişesi doldurur.</p>
      <p><b>🗄️ Alet Dolabı:</b> Dolap olmayan yapılar yavaş yavaş çürür. Dolabın içine odun/taş/metal koy; 30m içindeki yapıları korur.</p>
      <p><b>💣 Patlayıcılar & Baskınlar:</b> Teneke bomba, patlayıcı torba ve plastik patlayıcı yapıları yıkar. Üssün büyüdükçe haydutlar baskın yapar ve duvarlarına patlayıcı koyar — taş/metal duvar ve metal kapı kullan!</p>
      <p><b>✈️ Yardım Kargosu:</b> Ara sıra gökten paraşütlü sandık düşer, haritada 📦 olarak görünür.</p>
      <p><b>🛶 Kayık:</b> Kayığı suya yerleştir, Etkileşim ile bin. Joystick ile kürek çek ve dön. Eğilip Etkileşim ile kayığın deposunu aç.</p>
      <p><b>🎣 Balık:</b> Olta yap, suya nişan alıp at. Şamandıra batıp "VUR!" yazınca hemen Vur'a bas. Derin suda büyük balık çıkar. Kamp ateşinde pişir.</p>
      <p><b>🔐 Şifreli Kilit:</b> Elinde kilit varken kapıya nişan al, Etkileşim ile tak ve 4 haneli şifre belirle. Baskıncılar kilitsiz kapıları açar, kilitliyi patlatmak zorundadır. Çekiçle kilidi sökebilirsin.</p>
      <p><b>🏠 Yeni Yapılar:</b> Pencereli duvar, yarım duvar (korkuluk) ve çatı. Yapı menüsünden seç.</p>
      <p><b>⚙️ Performans:</b> Telefon zorlanıyorsa Ayarlar → "Çok Düşük" kalite, Hafif Mod ve FPS Sınırı 30 kullan. Otomatik Çözünürlük FPS düşünce görüntüyü kendiliğinden hafifletir.</p>
      <p><b>🐻 Ayı:</b> Çok güçlüdür, uzak dur ya da ok/silahla avla.</p>
      <p><b>🥶 Soğuk:</b> Geceleri, dağlarda ve suda üşürsün. Giysi giy veya ateşin yanında dur, yoksa canın azalır.</p>
      <p><b>🌙 Gece:</b> Geceler karanlıktır — <b>Meşale</b> tut veya <b>Kamp Ateşi</b> yak.</p>
      <p><b>💾 Kayıt ve yedek:</b> Oyun her 45 saniyede ve menüye dönerken otomatik kaydedilir. Dünyalar ekranındaki 💾 ile dünyanı dosyaya ya da metne aktar, <b>Yedekten Yükle</b> ile geri al. Telefon değiştirirken <b>Tam Yedek</b> kullan. Uygulamayı silmek kayıtları da siler.</p>
      </div></div>`;
    this.bind({ back: () => this.back() });
  }

  // ---------- Tuş düzeni editörü ----------
  openEditor() {
    this.hide();
    const ed = this.editor;
    ed.innerHTML = `<div class="edbg"></div><div class="edhud">${HUD_HTML}</div>
      <div class="edbar"><b id="ed-name">Bir tuşa dokun ve sürükle</b>
      <span>Boyut</span><input type="range" id="ed-k" min="0.5" max="2" step="0.05" value="1" disabled><b id="ed-kv">-</b>
      <button id="ed-def">↺ Bu tuşu sıfırla</button><button id="ed-save" class="green">✔ Kaydet</button></div>`;
    ed.classList.add('show');
    const hud = ed.querySelector('.edhud');
    hud.querySelector('#hotbar').innerHTML = '<div class="slot"></div>'.repeat(6);
    hud.querySelector('#stats').querySelectorAll('.bar b').forEach((b) => { b.style.width = '70%'; });
    const s = this.s;
    const L = {};
    Object.keys(DEFAULT_LAYOUT).forEach((k) => { L[k] = layoutOf(s, k); });
    const tmp = Object.assign({}, s, { layout: L });
    applyLayout(hud, tmp);
    let sel = null;
    const kIn = ed.querySelector('#ed-k');
    const select = (id) => {
      sel = id;
      hud.querySelectorAll('.mv').forEach((e) => e.classList.toggle('edsel', e.dataset.id === id));
      ed.querySelector('#ed-name').textContent = LAYOUT_NAMES[id];
      kIn.disabled = false; kIn.value = L[id].k; ed.querySelector('#ed-kv').textContent = Math.round(L[id].k * 100) + '%';
    };
    hud.querySelectorAll('.mv').forEach((el) => {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation();
        const id = el.dataset.id;
        select(id);
        const pid = e.pointerId;
        const sx = e.clientX, sy = e.clientY, ox = L[id].x, oy = L[id].y;
        const mv = (ev) => {
          if (ev.pointerId !== pid) return;
          L[id].x = Math.max(0.02, Math.min(0.98, ox + (ev.clientX - sx) / innerWidth));
          L[id].y = Math.max(0.03, Math.min(0.97, oy + (ev.clientY - sy) / innerHeight));
          applyLayout(hud, tmp);
        };
        const up = (ev) => { if (ev.pointerId !== pid) return; window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
        window.addEventListener('pointermove', mv);
        window.addEventListener('pointerup', up);
      });
    });
    kIn.oninput = () => { if (!sel) return; L[sel].k = Number(kIn.value); ed.querySelector('#ed-kv').textContent = Math.round(L[sel].k * 100) + '%'; applyLayout(hud, tmp); };
    ed.querySelector('#ed-def').onclick = () => { if (!sel) return; L[sel] = Object.assign({}, DEFAULT_LAYOUT[sel]); applyLayout(hud, tmp); select(sel); };
    ed.querySelector('#ed-save').onclick = () => {
      s.layout = L;
      saveSettings(s);
      this.app.applySettings();
      ed.classList.remove('show'); ed.innerHTML = '';
      sfx('craft');
      this.show('settings');
    };
  }

  // ---------- Duraklatma ----------
  showPause() {
    const p = this.pauseEl;
    const g = this.app.game, net = g.net, cl = g.isClient;
    p.innerHTML = `<div class="pbox"><h2>${net ? 'MENÜ' : 'DURAKLATILDI'}</h2><div class="muted">${esc(g.meta.name)}${net ? ' · oyun arka planda sürüyor' : ''}</div>
      <div class="pgrid"><button data-p="resume" class="prime w2">▶ Devam Et</button>
      ${cl ? '' : '<button data-p="save">💾 Kaydet</button>'}
      ${net ? '<button data-p="players">👥 Oyuncular</button>' : '<button data-p="lan">🏠 Dünyayı Ağa Aç</button>'}
      ${net && !cl ? '<button data-p="closelan">🔒 Sunucuyu Kapat</button>' : ''}
      <button data-p="records">🏆 Başarımlar</button>
      <button data-p="settings">⚙️ Ayarlar</button>
      <button data-p="howto">❓ Nasıl Oynanır</button>
      ${canFullscreen() ? `<button data-p="full">${ui('full')} Tam Ekran</button>` : ''}
      <button data-p="quit" class="red w2">🚪 ${cl ? 'Sunucudan Ayrıl' : 'Kaydet ve Ana Menüye Dön'}</button></div></div>`;
    p.classList.add('show');
    p.querySelectorAll('[data-p]').forEach((b) => {
      b.onclick = () => {
        sfx('ui');
        const a = b.dataset.p;
        if (a === 'resume') this.app.resume();
        else if (a === 'save') { const ok = this.app.game.save(); b.textContent = ok ? '✔ Kaydedildi' : '⚠ Kayıt başarısız (depolama dolu?)'; }
        else if (a === 'settings') { p.classList.remove('show'); this.show('settings'); }
        else if (a === 'howto' || a === 'records') { p.classList.remove('show'); this.show(a); }
        else if (a === 'quit') this.app.exitToMenu();
        else if (a === 'lan') { p.classList.remove('show'); this.show('hostNew'); }
        else if (a === 'players') { this.app.resume(); g.net.playersMenu(); }
        else if (a === 'closelan') { this.app.closeLan(); this.app.resume(); }
        else if (a === 'full') toggleFullscreen();
      };
    });
  }

  hidePause() { this.pauseEl.classList.remove('show'); }
}
Object.assign(Menu.prototype, MpMenu, RecMenu);
