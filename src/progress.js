// Başlangıç görevleri, başarımlar ve istatistikler
import { ITEMS } from './items.js';
import { profile, saveProfile } from './profile.js';
import { SKINS, unlockSkin } from './skins.js';
import { sfx } from './audio.js';

// Görevler sırayla açılır. ev: olay adı, id: eşya/tür (dizi olabilir), n: hedef
export const QUESTS = [
  { t: 'Odun topla', d: 'Bir ağaca yaklaş ve Vur tuşuna basılı tut.', ev: 'get', id: 'wood', n: 100, r: { bandage: 2 } },
  { t: 'Taş topla', d: 'Yerdeki taş yığınlarını topla ya da gri kayalara vur.', ev: 'get', id: 'stone', n: 100, r: { cooked_meat: 2 } },
  { t: 'Taş Balta üret', d: 'Üretim menüsünü aç (çekiç simgesi) → Aletler.', ev: 'craft', id: 'hatchet', n: 1, r: { wood: 200 } },
  { t: 'Taş Kazma üret', d: 'Kazma kayaları çok daha hızlı kırar.', ev: 'craft', id: 'pickaxe', n: 1, r: { stone: 200 } },
  { t: 'Kumaş topla', d: 'Uzun yeşil kenevir bitkilerini Etkileşim ile topla.', ev: 'get', id: 'cloth', n: 30, r: { water_bottle: 2 } },
  { t: 'Uyku tulumu koy', d: 'Üret, eline al ve yere yerleştir. Ölürsen burada uyanabilirsin.', ev: 'place', id: ['sleepbag', 'bed'], n: 1, r: { cloth: 40 } },
  { t: 'Kamp ateşi yak', d: 'Kamp ateşi yerleştir, içine odun koy ve yak.', ev: 'light', id: 'campfire', n: 1, r: { raw_meat: 3 } },
  { t: 'Pişmiş yemek ye', d: 'Çiğ eti ateşe koy, pişince ye.', ev: 'eat', id: ['cooked_meat', 'fish_cooked', 'fish_cooked_big'], n: 1, r: { arrow: 15 } },
  { t: 'Yapı kur', d: 'İnşaat Planı üret; temel, duvar ve tavan koy.', ev: 'build', n: 6, r: { wood: 500 } },
  { t: 'Kapı tak', d: 'Kapı çerçevesine bir kapı tak.', ev: 'door', n: 1, r: { codelock: 1 } },
  { t: 'Alet dolabı koy', d: 'Yapını çürümeden korur. İçine bakım malzemesi koy.', ev: 'place', id: 'cupboard', n: 1, r: { stone: 300 } },
  { t: 'Yapını yükselt', d: 'Çekiçle bir yapı parçasına dokun ve ahşap ya da taşa yükselt.', ev: 'upgrade', n: 4, r: { metal_frag: 100 } },
  { t: 'Fırın kur', d: 'Cevherleri eritmek için fırın yerleştir.', ev: 'place', id: ['furnace', 'large_furnace'], n: 1, r: { metal_ore: 200 } },
  { t: 'Tezgâh kur', d: 'Gelişmiş eşyalar için Çalışma Tezgâhı gerekir.', ev: 'place', id: 'workbench', n: 1, r: { scrap: 40 } },
  { t: 'Silah üret', d: 'Yay, arbalet ya da ateşli silah.', ev: 'craftgun', n: 1, r: { bandage: 3, arrow: 10 } },
  { t: 'Hayvan avla', d: 'Kafadan vurmak iki kat hasar verir!', ev: 'hunt', n: 3, r: { leather: 60 } },
  { t: 'Bir anıtı ziyaret et', d: 'Haritayı aç, işaretli yerlerden birine git. Sandıklar ve haydutlar var.', ev: 'visit', n: 1, r: { scrap: 50 } },
  { t: 'Bir haydut öldür', d: 'Anıtlarda nöbet tutarlar. Çantalarını yağmala.', ev: 'bandit', n: 1, r: { ammo_pistol: 24 } },
  { t: 'Tamir tezgâhı kur', d: 'Yıpranan aletlerini onar, silahına kaplama uygula.', ev: 'place', id: 'repair_bench', n: 1, r: { scrap: 60 } },
  { t: 'Yeraltına in', d: 'Haritadaki metro istasyonunun merdivenlerinden aşağı in.', ev: 'metro', n: 1, r: { scrap: 100, syringe: 2 } },
];

// Başarımlar: bütün dünyalardaki toplam istatistiğe bakar (yaratıcı mod sayılmaz)
export const ACHS = [
  { id: 'wood1k', n: 'Oduncu', d: '5.000 odun topla', i: '🪵', s: 'wood', g: 5000 },
  { id: 'stone5k', n: 'Taş Ustası', d: '10.000 taş topla', i: '🪨', s: 'stone', g: 10000 },
  { id: 'build100', n: 'Mimar', d: '100 yapı parçası koy', i: '🏗️', s: 'build', g: 100 },
  { id: 'armored', n: 'Kale', d: 'Bir parçayı zırhlı kademeye yükselt', i: '💠', s: 'armored', g: 1 },
  { id: 'craft100', n: 'Zanaatkâr', d: '100 eşya üret', i: '🛠️', s: 'craft', g: 100 },
  { id: 'hunt25', n: 'Avcı', d: '25 hayvan avla', i: '🏹', s: 'hunt', g: 25 },
  { id: 'bear5', n: 'Ayı Avcısı', d: '5 ayı öldür', i: '🐻', s: 'k_bear', g: 5 },
  { id: 'shark1', n: 'Denizlerin Hâkimi', d: 'Bir köpekbalığı öldür', i: '🦈', s: 'k_shark', g: 1 },
  { id: 'bandit25', n: 'Kanun Adamı', d: '25 haydut öldür', i: '💀', s: 'bandit', g: 25 },
  { id: 'scientist25', n: 'Laboratuvar Kapandı', d: '25 bilim adamı öldür', i: '☢️', s: 'k_scientist', g: 25, skin: 'zehir' },
  { id: 'head25', n: 'Keskin Nişancı', d: '25 kafa vuruşu yap', i: '🎯', s: 'head', g: 25 },
  { id: 'long80', n: 'Uzak Atış', d: '80 metreden öldür', i: '🔭', s: 'long', g: 80 },
  { id: 'fish20', n: 'Balıkçı', d: '20 balık yakala', i: '🎣', s: 'fish', g: 20 },
  { id: 'days7', n: 'Hayatta Kalan', d: 'Ölmeden 7 gün geçir', i: '☀️', s: 'days', g: 7 },
  { id: 'days30', n: 'Adanın Kralı', d: 'Ölmeden 30 gün geçir', i: '👑', s: 'days', g: 30, skin: 'kral' },
  { id: 'night', n: 'Gece Kuşu', d: 'Gece görüşüyle 5 dakika geçir', i: '🌙', s: 'nvsec', g: 300, skin: 'gece' },
  { id: 'hack1', n: 'Bilgisayar Korsanı', d: 'Bir hack sandığını aç', i: '💻', s: 'hack', g: 1, skin: 'neon' },
  { id: 'heli1', n: 'Gökler Senin', d: 'Saldırı helikopterini düşür', i: '🚁', s: 'heli', g: 1, skin: 'lav' },
  { id: 'tank1', n: 'Tank Avcısı', d: 'Zırhlı tankı imha et', i: '💥', s: 'tank', g: 1, skin: 'altin' },
  { id: 'raid3', n: 'Yıkılmaz', d: '3 baskını püskürt', i: '🛡️', s: 'raid', g: 3 },
  { id: 'metro', n: 'Yeraltı Kâşifi', d: 'Metro tünelinde 500 metre yürü', i: '🚇', s: 'metrom', g: 500, skin: 'buz' },
  { id: 'tour', n: 'Gezgin', d: '12 anıt ziyareti yap', i: '🗺️', s: 'visit', g: 12 },
  { id: 'walk', n: 'Maratoncu', d: '42 km yol git', i: '🥾', s: 'dist', g: 42000 },
  { id: 'mp1', n: 'Birlikte Daha Güçlü', d: 'Çok oyunculu bir dünyada oyna', i: '🤝', s: 'mp', g: 1 },
  { id: 'pvp10', n: 'Gladyatör', d: '10 oyuncu öldür', i: '🗡️', s: 'k_player', g: 10 },
];

export const STAT_NAMES = [
  ['play', 'Oyun süresi', (v) => (v >= 3600 ? `${Math.floor(v / 3600)} sa ${Math.floor(v % 3600 / 60)} dk` : `${Math.floor(v / 60)} dk`)],
  ['days', 'En uzun yaşam', (v) => `${v.toFixed(1)} gün`], ['death', 'Ölüm'], ['dist', 'Gidilen yol', (v) => `${(v / 1000).toFixed(1)} km`],
  ['hunt', 'Avlanan hayvan'], ['bandit', 'Öldürülen haydut'], ['k_scientist', 'Bilim adamı'], ['k_player', 'Öldürülen oyuncu'], ['head', 'Kafa vuruşu'],
  ['long', 'En uzak öldürme', (v) => `${Math.round(v)} m`], ['shot', 'Atılan mermi/ok'], ['acc', 'İsabet', (v) => `%${Math.round(v)}`],
  ['wood', 'Odun'], ['stone', 'Taş'], ['ore', 'Cevher'], ['craft', 'Üretilen eşya'], ['build', 'Konan yapı parçası'], ['repair', 'Onarım'], ['fish', 'Balık'],
  ['heli', 'Düşürülen helikopter'], ['tank', 'İmha edilen tank'], ['raid', 'Püskürtülen baskın'], ['hack', 'Açılan hack sandığı'], ['visit', 'Anıt ziyareti'], ['metrom', 'Metroda yürüyüş', (v) => `${Math.round(v)} m`],
];
const nf = (v) => Math.round(v).toLocaleString('tr-TR');
export function statRows(st) {
  const s = Object.assign({}, st); if (s.shot) s.acc = Math.min(100, (s.hit || 0) / s.shot * 100);
  return STAT_NAMES.filter(([k]) => s[k]).map(([k, n, f]) => [n, f ? f(s[k]) : nf(s[k])]);
}

const MAXK = { days: 1, long: 1 }; // en yüksek değer tutulur, toplanmaz

export class Progress {
  constructor(game, data) {
    this.g = game;
    const d = data || {};
    this.stats = Object.assign({}, d.stats);
    this.q = Math.min(QUESTS.length, d.q || 0); this.qn = d.qn || 0; this.seen = new Set(d.seen || []);
    this.alive = d.alive || 0; // son ölümden beri oyun süresi (sn)
    this.t = 0; this.last = null; this.dirty = false;
    this.off = game.creative;
    this.fresh = [];
  }
  toJSON() { return { stats: this.stats, q: this.q, qn: this.qn, seen: [...this.seen], alive: this.alive }; }
  add(k, n = 1) {
    if (this.off) return;
    const P = profile();
    for (const st of [this.stats, P.stats]) st[k] = MAXK[k] ? Math.max(st[k] || 0, n) : (st[k] || 0) + n;
    this.dirty = true;
  }
  // Oyundan gelen olaylar
  on(kind, type, src) {
    if (this.off) return;
    switch (kind) {
      case 'get':
        if (type === 'wood') this.add('wood', src); else if (type === 'stone') this.add('stone', src);
        else if (/_ore$/.test(type)) this.add('ore', src); else if (type === 'fish_raw' || type === 'fish_big') this.add('fish', src);
        this.quest('get', type, src); break;
      case 'craft': this.add('craft', src || 1); this.quest('craft', type, 1); { const d = ITEMS[type]; if (d && (d.gun || d.bow)) this.quest('craftgun', type, 1); } break;
      case 'kill': {
        const human = type === 'bandit' || type === 'scientist';
        this.add('k_' + type); this.add(human ? 'bandit' : 'hunt');
        if (src && src.dist) this.add('long', src.dist);
        this.quest(human ? 'bandit' : 'hunt', type, 1); break;
      }
      case 'player': this.add('k_player'); if (src && src.dist) this.add('long', src.dist); break;
      case 'eat': case 'place': case 'light': case 'upgrade': case 'door': this.quest(kind, type, 1); if (type === 'armored') this.add('armored'); break;
      case 'build': this.add('build'); this.quest('build', type, 1); break;
      case 'death': this.add('death'); this.alive = 0; this.flush(); break;
      default: this.add(kind, typeof type === 'number' ? type : 1); // head, shot, hit, heli, tank, raid, hack, repair, nvsec…
    }
  }
  quest(ev, id, n) {
    const Q = QUESTS[this.q]; if (!Q || Q.ev !== ev) return;
    if (Q.id && !(Array.isArray(Q.id) ? Q.id.includes(id) : Q.id === id)) return;
    this.qn = Math.min(Q.n, this.qn + (n || 1));
    if (this.qn >= Q.n) this.complete(Q); else this.render();
  }
  complete(Q) {
    const g = this.g; if (QUESTS[this.q] !== Q) return;
    this.q++; this.qn = 0;
    sfx('level');
    g.hud.notify(`📋 Görev tamam: <b>${Q.t}</b>`, 'big');
    for (const k in Q.r) if (ITEMS[k]) g.give(k, Q.r[k]);
    if (this.q >= QUESTS.length) g.hud.notify('🎉 Başlangıç görevlerinin hepsi bitti! Artık ada senin.', 'big');
    this.render();
  }
  skip() { if (QUESTS[this.q]) { this.q++; this.qn = 0; this.render(); } }
  render() {
    const h = this.g.hud; if (!h || !h.setQuest) return;
    const Q = this.off || !this.g.s.quests ? null : QUESTS[this.q];
    h.setQuest(Q ? { i: this.q + 1, of: QUESTS.length, t: Q.t, d: Q.d, k: Math.min(this.qn, Q.n), n: Q.n, r: Q.r } : null);
  }
  update(dt) {
    if (this.off) return;
    const g = this.g;
    if (!g.dead) this.alive += dt;
    this.t += dt;
    if (this.t < 1) return;
    const T = this.t; this.t = 0;
    this.add('play', T);
    if (!g.dead) {
      this.add('days', this.alive / 1500);
      const P = g.pos, L = this.last;
      if (L) { const d = Math.hypot(P.x - L.x, P.z - L.z); if (d < 45 && d > 0.2) { this.add('dist', d); if (g.underG && !g.boat) this.add('metrom', d); } }
      this.last = { x: P.x, z: P.z };
      if (g.underG && !this.seen.has('metro')) { this.seen.add('metro'); this.quest('metro', '', 1); }
      for (const m of g.monuments.list) if (Math.hypot(m.x - P.x, m.z - P.z) < m.R + 4) { const k = `${m.type}:${Math.round(m.x)}`; if (!this.seen.has(k)) { this.seen.add(k); this.add('visit'); this.quest('visit', m.type, 1); } }
      if (g.nvActive && g.nvActive()) this.add('nvsec', T);
    }
    this.check();
    this.saveT = (this.saveT || 0) + T;
    if (this.saveT > 20) this.flush();
  }
  check() {
    const P = profile();
    for (const a of ACHS) {
      if (P.ach[a.id] || (P.stats[a.s] || 0) < a.g) continue;
      P.ach[a.id] = Date.now(); this.dirty = true;
      sfx('level');
      this.g.hud.notify(`🏆 Başarım: <b>${a.n}</b> — ${a.d}`, 'big');
      if (a.skin && unlockSkin(a.skin)) this.g.hud.notify(`🎨 Yeni kaplama açıldı: <b>${SKINS[a.skin].n}</b> (Tamir Tezgâhında uygula)`, 'big');
    }
  }
  flush() { this.saveT = 0; if (this.dirty) { this.dirty = false; saveProfile(); } }
}
