// Eşya tanımları, tarifler ve envanter
// tool.gather: tree = ağaçtan odun, ore = kayadan cevher
export const ITEMS = {
  wood: { n: 'Odun', i: '🪵', s: 1000, d: 'İnşa ve üretim için temel malzeme. Ağaçlara vurarak toplanır.' },
  stone: { n: 'Taş', i: '🪨', s: 1000, d: 'Taş kayalarından ve taş yığınlarından toplanır.' },
  metal_ore: { n: 'Metal Cevheri', i: '🟫', s: 1000, d: 'Paslı damarlı kayalardan çıkar. (Fırın ileriki aşamada)' },
  sulfur_ore: { n: 'Sülfür Cevheri', i: '🟨', s: 1000, d: 'Sarı damarlı kayalardan çıkar. (İleriki aşamada barut)' },
  cloth: { n: 'Kumaş', i: '🧶', s: 1000, d: 'Kenevir bitkilerinden toplanır.' },
  charcoal: { n: 'Kömür', i: '⚫', s: 1000, d: 'Kamp ateşinde odun yanınca oluşur.' },
  mushroom: { n: 'Mantar', i: '🍄', s: 10, d: 'Ormanlık alanlarda yetişir. Açlığı biraz giderir.', food: { f: 14, w: 3, h: 3 } },
  raw_meat: { n: 'Çiğ Et', i: '🥩', s: 20, d: 'Hayvanlardan çıkar. Çiğ yemek midene dokunur — kamp ateşinde pişir.', food: { f: 6, w: 0, h: -5 }, cook: 'cooked_meat' },
  cooked_meat: { n: 'Pişmiş Et', i: '🍖', s: 20, d: 'Doyurucu ve sağlıklı.', food: { f: 32, w: 2, h: 8 } },
  leather: { n: 'Deri', i: '🟤', s: 1000, d: 'Hayvan derisi. (Kıyafetler ileriki aşamada)' },
  arrow: { n: 'Tahta Ok', i: '➶', s: 64, d: 'Av Yayı ile atılır. Yere saplanan oklar geri toplanabilir.' },
  bandage: { n: 'Bandaj', i: '🩹', s: 5, d: 'Sağlığı yeniler.', food: { f: 0, w: 0, h: 18 } },

  rock: { n: 'Kaya', i: '✊', s: 1, d: 'Başlangıç aleti. Ağaç ve kayalara vurabilirsin.', tool: { gather: { tree: 10, ore: 8, flesh: 1 }, cd: 0.85, dmg: 10 } },
  torch: { n: 'Meşale', i: '🔥', s: 1, d: 'Karanlıkta etrafı aydınlatır.', tool: { gather: { tree: 3, ore: 2, flesh: 0.7 }, cd: 0.8, dmg: 8, light: true } },
  hatchet: { n: 'Taş Balta', i: '🪓', s: 1, dur: 150, d: 'Ağaç kesmek için.', tool: { gather: { tree: 28, ore: 4, flesh: 1.5 }, cd: 0.75, dmg: 16 } },
  pickaxe: { n: 'Taş Kazma', i: '⛏️', s: 1, dur: 150, d: 'Kayalardan taş ve cevher çıkarmak için.', tool: { gather: { tree: 4, ore: 22, flesh: 1 }, cd: 0.9, dmg: 15 } },
  spear: { n: 'Tahta Mızrak', i: '🔱', s: 1, dur: 120, d: 'Güçlü yakın dövüş silahı. Uzun menzilli.', tool: { gather: { tree: 4, ore: 1, flesh: 1.2 }, cd: 0.95, dmg: 34, reach: 3.4 } },
  bow: { n: 'Av Yayı', i: '🏹', s: 1, dur: 200, d: 'Vur tuşuna basılı tutarak ger, bırakınca ok fırlat. Tahta Ok gerekir.', bow: true },
  hammer: { n: 'Çekiç', i: '🔨', s: 1, d: 'Yapılara vurarak yükseltme / yıkma menüsünü açar. Eşyaları geri toplar.', hammer: true },
  plan: { n: 'İnşa Planı', i: '📜', s: 1, d: 'Temel, duvar, kapı çerçevesi, tavan ve merdiven inşa eder.', plan: true },

  campfire: { n: 'Kamp Ateşi', i: '🏕️', s: 5, d: 'Işık verir. İçine odun koyup yakınca kömür üretir.', deploy: 'campfire' },
  box: { n: 'Küçük Sandık', i: '📦', s: 5, d: '12 yuvalı depolama sandığı.', deploy: 'box' },
  door: { n: 'Ahşap Kapı', i: '🚪', s: 5, d: 'Kapı çerçevesine yerleştirilir.', deploy: 'door' },
  sleepbag: { n: 'Uyku Tulumu', i: '🛏️', s: 5, d: 'Öldüğünde burada yeniden doğabilirsin.', deploy: 'sleepbag' },
};

export const RECIPES = [
  { id: 'rock', cost: { stone: 10 }, t: 2, cat: 'Aletler' },
  { id: 'torch', cost: { wood: 30, cloth: 5 }, t: 2, cat: 'Aletler' },
  { id: 'hatchet', cost: { wood: 200, stone: 100 }, t: 6, cat: 'Aletler' },
  { id: 'pickaxe', cost: { wood: 200, stone: 100 }, t: 6, cat: 'Aletler' },
  { id: 'spear', cost: { wood: 300 }, t: 5, cat: 'Silahlar' },
  { id: 'bow', cost: { wood: 200, cloth: 50 }, t: 8, cat: 'Silahlar' },
  { id: 'arrow', cost: { wood: 25, stone: 10 }, t: 1.5, cat: 'Silahlar', out: 2 },
  { id: 'hammer', cost: { wood: 100 }, t: 3, cat: 'İnşa' },
  { id: 'plan', cost: { wood: 20 }, t: 2, cat: 'İnşa' },
  { id: 'door', cost: { wood: 300 }, t: 6, cat: 'İnşa' },
  { id: 'campfire', cost: { wood: 100 }, t: 3, cat: 'Eşyalar' },
  { id: 'box', cost: { wood: 100 }, t: 4, cat: 'Eşyalar' },
  { id: 'sleepbag', cost: { cloth: 30 }, t: 4, cat: 'Eşyalar' },
  { id: 'bandage', cost: { cloth: 4 }, t: 2, cat: 'Tıbbi' },
];

export class Inventory {
  constructor(size, hotbar = 0) {
    this.size = size; this.hotbar = hotbar;
    this.s = new Array(size).fill(null);
  }
  static make(id, n) {
    const it = { id, n };
    if (ITEMS[id].dur) it.dur = ITEMS[id].dur;
    return it;
  }
  count(id) { let c = 0; for (const x of this.s) if (x && x.id === id) c += x.n; return c; }
  has(cost, mul = 1) { for (const k in cost) if (this.count(k) < cost[k] * mul) return false; return true; }
  take(cost, mul = 1) { for (const k in cost) this.remove(k, cost[k] * mul); }
  remove(id, n) {
    for (let i = this.size - 1; i >= 0 && n > 0; i--) {
      const x = this.s[i];
      if (x && x.id === id) { const t = Math.min(n, x.n); x.n -= t; n -= t; if (x.n <= 0) this.s[i] = null; }
    }
    return n === 0;
  }
  order(id) {
    const d = ITEMS[id];
    const all = [...Array(this.size).keys()];
    if (!this.hotbar) return all;
    const hot = all.slice(0, this.hotbar), main = all.slice(this.hotbar);
    const toolish = d.tool || d.bow || d.plan || d.hammer || d.deploy || (d.food && !d.cook);
    return toolish ? hot.concat(main) : main.concat(hot);
  }
  // kalan miktarı döndürür
  add(id, n, proto) {
    const max = ITEMS[id].s || 1;
    if (max > 1) {
      for (const x of this.s) {
        if (n <= 0) break;
        if (x && x.id === id && x.n < max) { const t = Math.min(n, max - x.n); x.n += t; n -= t; }
      }
    }
    for (const i of this.order(id)) {
      if (n <= 0) break;
      if (!this.s[i]) {
        const t = Math.min(n, max);
        const it = Inventory.make(id, t);
        if (proto && proto.dur != null) it.dur = proto.dur;
        this.s[i] = it; n -= t;
      }
    }
    return n;
  }
  addItem(it) { return this.add(it.id, it.n, it); }
  isEmpty() { return this.s.every((x) => !x); }
  toJSON() { return this.s; }
  load(arr) { this.s = new Array(this.size).fill(null); (arr || []).forEach((x, i) => { if (i < this.size && x && ITEMS[x.id]) this.s[i] = x; }); }
}

export function moveSlot(aInv, ai, bInv, bi) {
  const A = aInv.s[ai], B = bInv.s[bi];
  if (!A || (aInv === bInv && ai === bi)) return;
  if (B && B.id === A.id && (ITEMS[A.id].s || 1) > 1) {
    const max = ITEMS[A.id].s;
    const t = Math.min(A.n, max - B.n);
    B.n += t; A.n -= t;
    if (A.n <= 0) aInv.s[ai] = null;
    else if (t === 0) { aInv.s[ai] = B; bInv.s[bi] = A; }
  } else { aInv.s[ai] = B; bInv.s[bi] = A; }
}

export function costText(cost, inv) {
  return Object.keys(cost).map((k) => {
    const ok = !inv || inv.count(k) >= cost[k];
    return `<span class="${ok ? 'ok' : 'no'}">${ITEMS[k].i} ${cost[k]} ${ITEMS[k].n}</span>`;
  }).join(' ');
}
