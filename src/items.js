import { itemIcon } from './icons.js';
// Eşya tanımları, tarifler ve envanter
// tool.gather: tree = ağaçtan odun, ore = kayadan cevher
export const ITEMS = {
  wood: { n: 'Odun', i: '🪵', s: 1000, d: 'İnşa ve üretim için temel malzeme. Ağaçlara vurarak toplanır.' },
  stone: { n: 'Taş', i: '🪨', s: 1000, d: 'Taş kayalarından ve taş yığınlarından toplanır.' },
  metal_ore: { n: 'Metal Cevheri', i: '🟫', s: 1000, d: 'Paslı damarlı kayalardan çıkar. Fırında eritilir.' },
  sulfur_ore: { n: 'Sülfür Cevheri', i: '🟨', s: 1000, d: 'Sarı damarlı kayalardan çıkar. Fırında eritilir, barut yapımında kullanılır.' },
  cloth: { n: 'Kumaş', i: '🧶', s: 1000, d: 'Kenevir bitkilerinden toplanır.' },
  charcoal: { n: 'Kömür', i: '⚫', s: 1000, d: 'Kamp ateşinde odun yanınca oluşur.' },
  mushroom: { n: 'Mantar', i: '🍄', s: 10, d: 'Ormanlık alanlarda yetişir. Açlığı biraz giderir.', food: { f: 14, w: 3, h: 3 } },
  raw_meat: { n: 'Çiğ Et', i: '🥩', s: 20, d: 'Hayvanlardan çıkar. Çiğ yemek midene dokunur — kamp ateşinde pişir.', food: { f: 6, w: 0, h: -5 }, cook: 'cooked_meat' },
  fish_raw: { n: 'Çiğ Balık', i: '🐟', s: 20, d: 'Kamp ateşinde pişir.', food: { f: 5, w: 0, h: -3 }, cook: 'fish_cooked' },
  fish_big: { n: 'Büyük Balık', i: '🐠', s: 10, d: 'Kamp ateşinde pişir. Çok doyurur.', food: { f: 8, w: 0, h: -4 }, cook: 'fish_cooked_big' },
  fish_cooked: { n: 'Pişmiş Balık', i: '🍣', s: 20, d: 'Hafif ve sağlıklı.', food: { f: 22, w: 4, h: 5 } },
  fish_cooked_big: { n: 'Pişmiş Büyük Balık', i: '🍱', s: 10, d: 'Çok doyurucu.', food: { f: 45, w: 6, h: 10 } },
  fishing_rod: { n: 'Olta', i: '🎣', s: 1, d: 'Suya nişan al ve at. Şamandıra batınca hemen Vur tuşuna bas!', rod: 1 },
  cooked_meat: { n: 'Pişmiş Et', i: '🍖', s: 20, d: 'Doyurucu ve sağlıklı.', food: { f: 32, w: 2, h: 8 } },
  leather: { n: 'Deri', i: '🟤', s: 1000, d: 'Hayvan derisi. Kıyafet yapımında kullanılır.' },
  arrow: { n: 'Tahta Ok', i: '➶', s: 64, d: 'Av Yayı ile atılır. Yere saplanan oklar geri toplanabilir.' },
  metal_frag: { n: 'Metal Parçası', i: '🔩', s: 1000, d: 'Fırında metal cevheri eritilerek elde edilir.' },
  sulfur: { n: 'Sülfür', i: '🧂', s: 1000, d: 'Fırında sülfür cevheri eritilerek elde edilir.' },
  gunpowder: { n: 'Barut', i: '💥', s: 1000, d: 'Kömür ve sülfürden tezgâhta yapılır. Mermi üretiminde kullanılır.' },
  scrap: { n: 'Hurda', i: '⚙️', s: 1000, d: 'Variller ve sandıklardan çıkar. Tezgâh ve gelişmiş eşyalar için gerekir.' },
  rope: { n: 'Halat', i: '🪢', s: 50, d: 'Bileşen. Variller ve sandıklarda bulunur.' },
  tarp: { n: 'Branda', i: '🟩', s: 20, d: 'Bileşen. Variller ve sandıklarda bulunur.' },
  gears: { n: 'Dişli', i: '🛞', s: 20, d: 'Bileşen. Variller ve sandıklarda bulunur.' },
  blade: { n: 'Metal Bıçak', i: '🔪', s: 20, d: 'Bileşen. Variller ve sandıklarda bulunur.' },
  pipe: { n: 'Metal Boru', i: '🧪', s: 20, d: 'Bileşen. Silah yapımında kullanılır.' },
  spring: { n: 'Metal Yay', i: '➰', s: 20, d: 'Bileşen. Silah yapımında kullanılır.' },
  sewing: { n: 'Dikiş Seti', i: '🧵', s: 20, d: 'Bileşen. Zırh yapımında kullanılır.' },
  can_beans: { n: 'Fasulye Konservesi', i: '🥫', s: 10, d: 'Sandıklardan çıkar. Doyurucu.', food: { f: 30, w: 4, h: 3 } },
  water_bottle: { n: 'Su Şişesi', i: '🍶', s: 10, d: 'Susuzluğu giderir.', food: { f: 0, w: 40, h: 0 } },
  medkit: { n: 'İlk Yardım Çantası', i: '🧰', s: 3, d: 'Çok sağlık yeniler.', food: { f: 0, w: 0, h: 60 } },
  bandage: { n: 'Bandaj', i: '🩹', s: 5, d: 'Sağlığı yeniler.', food: { f: 0, w: 0, h: 18 } },

  burlap_shirt: { n: 'Çuval Gömlek', i: '👕', s: 1, d: 'Biraz koruma ve sıcaklık.', wear: { slot: 'body', prot: 0.05, warm: 4 } },
  burlap_pants: { n: 'Çuval Pantolon', i: '👖', s: 1, d: 'Biraz koruma ve sıcaklık.', wear: { slot: 'legs', prot: 0.05, warm: 4 } },
  burlap_shoes: { n: 'Çuval Ayakkabı', i: '🥿', s: 1, d: 'Biraz sıcaklık.', wear: { slot: 'feet', prot: 0.03, warm: 2 } },
  hide_hood: { n: 'Deri Başlık', i: '🧢', s: 1, d: 'Başı korur, sıcak tutar.', wear: { slot: 'head', prot: 0.08, warm: 3 } },
  hide_vest: { n: 'Deri Yelek', i: '🦺', s: 1, d: 'İyi koruma ve sıcaklık.', wear: { slot: 'body', prot: 0.12, warm: 6 } },
  hide_pants: { n: 'Deri Pantolon', i: '👖', s: 1, d: 'İyi koruma ve sıcaklık.', wear: { slot: 'legs', prot: 0.1, warm: 5 } },
  hide_boots: { n: 'Deri Çizme', i: '🥾', s: 1, d: 'Ayakları korur.', wear: { slot: 'feet', prot: 0.06, warm: 3 } },
  metal_mask: { n: 'Metal Maske', i: '🪖', s: 1, d: 'Güçlü baş koruması. Soğuk tutar.', wear: { slot: 'head', prot: 0.25, warm: -1, bul: 0.08 } },
  metal_plate: { n: 'Metal Göğüslük', i: '🛡️', s: 1, d: 'Güçlü gövde koruması. Soğuk tutar.', wear: { slot: 'body', prot: 0.3, warm: -2, bul: 0.1, exp: 0.05 } },
  rock: { n: 'Kaya', i: '✊', s: 1, d: 'Başlangıç aleti. Ağaç ve kayalara vurabilirsin.', tool: { gather: { tree: 10, ore: 8, flesh: 1 }, cd: 0.85, dmg: 10 } },
  torch: { n: 'Meşale', i: '🔥', s: 1, d: 'Karanlıkta etrafı aydınlatır.', tool: { gather: { tree: 3, ore: 2, flesh: 0.7 }, cd: 0.8, dmg: 8, light: true } },
  hatchet: { n: 'Taş Balta', i: '🪓', s: 1, dur: 150, d: 'Ağaç kesmek için.', tool: { gather: { tree: 28, ore: 4, flesh: 1.5 }, cd: 0.75, dmg: 16 } },
  pickaxe: { n: 'Taş Kazma', i: '⛏️', s: 1, dur: 150, d: 'Kayalardan taş ve cevher çıkarmak için.', tool: { gather: { tree: 4, ore: 22, flesh: 1 }, cd: 0.9, dmg: 15 } },
  spear: { n: 'Tahta Mızrak', i: '🔱', s: 1, dur: 120, d: 'Güçlü yakın dövüş silahı. Uzun menzilli.', tool: { gather: { tree: 4, ore: 1, flesh: 1.2 }, cd: 0.95, dmg: 34, reach: 3.4 } },
  bow: { n: 'Av Yayı', i: '🏹', s: 1, dur: 200, d: 'Vur tuşuna basılı tutarak ger, bırakınca ok fırlat. Tahta Ok gerekir.', bow: true },
  hatchet_metal: { n: 'Metal Balta', i: '🪓', s: 1, dur: 300, d: 'Hızlı ağaç keser. (Tezgâh gerekir)', tool: { gather: { tree: 50, ore: 6, flesh: 2 }, cd: 0.7, dmg: 24 }, metal: true },
  pickaxe_metal: { n: 'Metal Kazma', i: '⛏️', s: 1, dur: 300, d: 'Hızlı kaya kazar. (Tezgâh gerekir)', tool: { gather: { tree: 6, ore: 40, flesh: 1 }, cd: 0.85, dmg: 22 }, metal: true },
  machete: { n: 'Pala', i: '🗡️', s: 1, dur: 250, d: 'Güçlü yakın dövüş silahı.', tool: { gather: { tree: 8, ore: 2, flesh: 2.5 }, cd: 0.75, dmg: 42, reach: 3 } },
  pistol: { n: 'El Yapımı Tabanca', i: '🔫', s: 1, dur: 300, d: 'Yarı otomatik tabanca. 8 mermilik şarjör. Boşalınca otomatik doldurur.', gun: { dmg: 34, cd: 0.28, mag: 8, reload: 1.8, speed: 140, ammo: 'ammo_pistol', spread: 0.012, recoil: 0.035 } },
  shotgun: { n: 'Pompalı Av Tüfeği', i: '🔫', s: 1, dur: 250, d: 'Yakın mesafede çok güçlü. 4 fişek alır.', gun: { dmg: 14, pellets: 8, cd: 0.9, mag: 4, reload: 3, speed: 110, ammo: 'ammo_shell', spread: 0.07, recoil: 0.09 } },
  rifle: { n: 'Kurma Tüfek', i: '🔫', s: 1, dur: 300, d: 'Uzun menzilli, güçlü tek atış tüfeği. 4 mermi alır.', gun: { dmg: 80, cd: 1.2, mag: 4, reload: 2.6, speed: 260, ammo: 'ammo_rifle', spread: 0.002, recoil: 0.08 } },
  revolver: { n: 'Altıpatlar', i: '🔫', s: 1, dur: 300, d: 'Güvenilir altı atımlık tabanca. Tabanca mermisi kullanır.', gun: { dmg: 38, cd: 0.36, mag: 6, reload: 2.2, speed: 150, ammo: 'ammo_pistol', spread: 0.01, recoil: 0.04 } },
  smg: { n: 'Hafif Makineli', i: '🔫', s: 1, dur: 400, d: 'Tam otomatik. Basılı tut, yağmur gibi ateş et. Tabanca mermisi kullanır. (Tezgâh 2)', gun: { dmg: 22, cd: 0.1, mag: 24, reload: 2.6, speed: 160, ammo: 'ammo_pistol', spread: 0.032, recoil: 0.014 } },
  ak: { n: 'Saldırı Tüfeği', i: '🔫', s: 1, dur: 500, d: 'Güçlü tam otomatik tüfek, 30 mermi. Geri tepmesi sert. (Tezgâh 3)', gun: { dmg: 40, cd: 0.13, mag: 30, reload: 3, speed: 250, ammo: 'ammo_rifle', spread: 0.018, recoil: 0.024 } },
  sniper: { n: 'Keskin Nişancı Tüfeği', i: '🔫', s: 1, dur: 300, d: 'Dürbünlü, çok güçlü tek atış. Yapı (Nişan) tuşu dürbünü açar. (Tezgâh 3)', gun: { dmg: 150, cd: 1.6, mag: 4, reload: 3.2, speed: 380, ammo: 'ammo_rifle', spread: 0.0005, recoil: 0.1, scope: 1 } },
  crossbow: { n: 'Arbalet', i: '🏹', s: 1, dur: 250, d: 'Yaydan güçlü, gerilmeyi beklemez. Tahta ok kullanır, tek atımlık.', gun: { dmg: 62, cd: 0.5, mag: 1, reload: 1.6, speed: 95, ammo: 'arrow', spread: 0.004, recoil: 0.03 } },
  rocket_launcher: { n: 'Roket Atar', i: '🚀', s: 1, dur: 60, d: 'Roket fırlatır. Çarptığı yerde patlar; duvarları yıkar. (Tezgâh 3)', gun: { rocket: 1, cd: 0.8, mag: 1, reload: 4, speed: 42, ammo: 'rocket', spread: 0, recoil: 0.12 } },
  rocket: { n: 'Roket', i: '🚀', s: 3, d: 'Roket Atar mühimmatı.', proj: { fuse: 6, r: 4.5, dmg: 110, build: 380, impact: 1, grav: 0.12 } },
  grenade: { n: 'El Bombası', i: '💣', s: 10, d: 'At, 3 saniyede patlar. Hayvan ve haydutlara karşı etkili. (Tezgâh 2)', throw: { fuse: 3, r: 5, dmg: 110, build: 45 } },
  ammo_pistol: { n: 'Tabanca Mermisi', i: '•', s: 128, d: 'Tabanca, Altıpatlar ve Hafif Makineli için.' },
  ammo_shell: { n: 'Saçma Fişeği', i: '🧨', s: 64, d: 'Pompalı Av Tüfeği için.' },
  ammo_rifle: { n: 'Tüfek Mermisi', i: '▪', s: 128, d: 'Kurma Tüfek, Saldırı Tüfeği ve Keskin Nişancı için.' },
  hammer: { n: 'Çekiç', i: '🔨', s: 1, d: 'Yapılara vurarak yükseltme / yıkma menüsünü açar. Eşyaları geri toplar.', hammer: true },
  plan: { n: 'İnşa Planı', i: '📜', s: 1, d: 'Temel, duvar, kapı çerçevesi, tavan ve merdiven inşa eder.', plan: true },

  campfire: { n: 'Kamp Ateşi', i: '🏕️', s: 5, d: 'Işık verir. İçine odun koyup yakınca kömür üretir.', deploy: 'campfire' },
  box: { n: 'Küçük Sandık', i: '📦', s: 5, d: '12 yuvalı depolama sandığı.', deploy: 'box' },
  door: { n: 'Ahşap Kapı', i: '🚪', s: 5, d: 'Kapı çerçevesine yerleştirilir.', deploy: 'door' },
  furnace: { n: 'Fırın', i: '🧱', s: 3, d: 'Odunla yakılır. Metal ve sülfür cevherini eritir.', deploy: 'furnace' },
  workbench: { n: 'Çalışma Tezgâhı', i: '🛠️', s: 2, d: 'Yanındayken gelişmiş eşyalar üretilebilir.', deploy: 'workbench' },
  box_large: { n: 'Büyük Sandık', i: '🗃️', s: 3, d: '30 yuvalı büyük depolama sandığı.', deploy: 'box_large' },
  garage_door: { n: 'Garaj Kapısı', i: '🚪', s: 2, d: 'Duvar Çerçevesine takılır. Geniş, sağlam, yukarı açılır.', deploy: 'garage' },
  shutter: { n: 'Ahşap Panjur', i: '🪟', s: 5, d: 'Pencereli duvara takılır. Açılıp kapanır.', deploy: 'shutter' },
  double_door: { n: 'Ahşap Çift Kapı', i: '🚪', s: 2, d: 'Duvar Çerçevesine takılır. İki kanatlı geniş kapı; şifreli kilit takılabilir.', deploy: 'double' },
  double_door_metal: { n: 'Metal Çift Kapı', i: '🚪', s: 2, d: 'Duvar Çerçevesine takılır. Sağlam iki kanatlı kapı.', deploy: 'double' },
  window_bars: { n: 'Pencere Parmaklığı', i: '🪟', s: 5, d: 'Pencereli duvara takılır. İçeri girilmesini engeller, ateş edebilirsin.', deploy: 'bars' },
  door_metal: { n: 'Metal Kapı', i: '🚪', s: 5, d: 'Sağlam metal kapı. Kapı çerçevesine takılır.', deploy: 'door' },
  bomb_can: { n: 'Teneke Bomba', i: '🥫', s: 10, d: 'At ve kaç! Bazen fitili söner. Zayıf yapılara karşı etkili.', throw: { fuse: 3.5, r: 4, dmg: 60, build: 90, dud: 0.2 } },
  satchel: { n: 'Patlayıcı Torba', i: '💣', s: 10, d: 'Yapılara yapışır. Duvar ve kapı kırmak için.', throw: { fuse: 5, r: 4.5, dmg: 80, build: 240, stick: 1, dud: 0.1 } },
  c4: { n: 'Plastik Patlayıcı', i: '🧨', s: 10, d: 'Güçlü, güvenilir yapışkan patlayıcı. Metal duvarları bile deler.', throw: { fuse: 8, r: 5, dmg: 120, build: 650, stick: 1 } },
  boat: { n: 'Kayık', i: '🛶', s: 1, d: 'Suya yerleştir, Etkileşim ile bin. Adalar arası hızlı ulaşım; içinde 6 yuvalık depo var.', deploy: 'boat' },
  codelock: { n: 'Şifreli Kilit', i: '🔐', s: 5, d: 'Elinde tutarken kapıya nişan alıp Etkileşim ile tak. Baskıncılar kilitli kapıyı açamaz, patlatmak zorunda kalır.', lockItem: 1 },
  planter: { n: 'Saksı Kutusu', i: '🪴', s: 5, d: 'Tohum ek, zamanla büyür. Yağmur büyümeyi hızlandırır.', deploy: 'planter' },
  watercatch: { n: 'Yağmur Toplayıcı', i: '🛢️', s: 3, d: 'Zamanla su şişesi doldurur. Yağmurda çok daha hızlıdır.', deploy: 'watercatch' },
  cupboard: { n: 'Alet Dolabı', i: '🗄️', s: 1, d: '30m içindeki yapıları çürümeye karşı korur. İçine bakım malzemesi (odun/taş/metal) koy.', deploy: 'cupboard' },
  seed_hemp: { n: 'Kenevir Tohumu', i: '🌱', s: 50, d: 'Saksıya ekilir. Kumaş verir.', seed: { give: 'cloth', n: 25, t: 300 } },
  seed_corn: { n: 'Mısır Tohumu', i: '🌽', s: 50, d: 'Saksıya ekilir. Mısır verir.', seed: { give: 'corn', n: 4, t: 360 } },
  seed_pumpkin: { n: 'Kabak Tohumu', i: '🎃', s: 50, d: 'Saksıya ekilir. Kabak verir.', seed: { give: 'pumpkin', n: 2, t: 420 } },
  corn: { n: 'Mısır', i: '🌽', s: 20, d: 'Doyurucu. Biraz su da verir.', food: { f: 18, w: 6, h: 2 } },
  pumpkin: { n: 'Kabak', i: '🎃', s: 10, d: 'Çok doyurucu ve sulu.', food: { f: 35, w: 15, h: 4 } },
  workbench2: { n: 'Tezgâh Seviye 2', i: '🛠️', s: 1, d: 'Hafif makineli, el bombası, metal zırh gibi ileri eşyaları açar.', deploy: 'workbench2' },
  workbench3: { n: 'Tezgâh Seviye 3', i: '🛠️', s: 1, d: 'Saldırı tüfeği, roket, plastik patlayıcı gibi en güçlü eşyaları açar.', deploy: 'workbench3' },
  beartrap: { n: 'Ayı Kapanı', i: '🪤', s: 5, d: 'Üstüne basan hayvan, haydut — ya da sen — ağır yaralanır. 20 sn sonra kendini yeniden kurar.', deploy: 'beartrap' },
  landmine: { n: 'Kara Mayını', i: '💣', s: 5, d: 'Üstüne basan her şey havaya uçar. Dikkat: sen de!', deploy: 'landmine' },
  barricade: { n: 'Dikenli Barikat', i: '🚧', s: 5, d: 'Geçişi engeller; dokunan hayvan ve haydutlar yaralanır.', deploy: 'barricade' },
  wall_high_wood: { n: 'Yüksek Ahşap Dış Duvar', i: '🧱', s: 10, d: '5.5 m yüksekliğinde, 4 m genişliğinde çit duvar. Üssünü çevrele.', deploy: 'wall_high_wood' },
  wall_high_stone: { n: 'Yüksek Taş Dış Duvar', i: '🧱', s: 10, d: '5.5 m yüksekliğinde, 4 m genişliğinde sağlam taş duvar.', deploy: 'wall_high_stone' },
  ladder: { n: 'Merdiven', i: '🪜', s: 5, d: 'Önüne gelip ileri yürüyerek tırman. 4.5 m yükseklik.', deploy: 'ladder' },
  autoturret: { n: 'Otomatik Taret', i: '🔫', s: 1, d: '30 m içindeki düşman hayvan ve haydutlara otomatik ateş eder. İçine tabanca veya tüfek mermisi koy.', deploy: 'autoturret' },
  animal_fat: { n: 'Hayvan Yağı', i: '🧈', s: 1000, d: 'Hayvanlardan çıkar. Düşük kalite yakıt yapımında kullanılır.' },
  lowgrade: { n: 'Düşük Kalite Yakıt', i: '⛽', s: 500, d: 'Mini helikopterin yakıtı. Hayvan yağı ve kumaştan yapılır.' },
  minicopter: { n: 'Mini Helikopter', i: '🚁', s: 1, d: 'Yere koy, Etkileşim ile bin. Eğilip Etkileşim ile yakıt deposunu aç (Düşük Kalite Yakıt). Zıpla: yüksel, Eğil: alçal.', deploy: 'minicopter' },
  hazmat: { n: 'Radyasyon Giysisi', i: '☢️', s: 1, d: 'Radyasyonun %90\'ını engeller. Radarda dolaşmak için şart. (Tezgâh 2)', wear: { slot: 'body', prot: 0.12, warm: 5, rad: 0.9 } },
  keycard: { n: 'Erişim Kartı', i: '🪪', s: 5, d: 'Radar ve depolardaki kilitli askerî sandıkları açar. Sandıklarda ve kargolarda bulunur.' },
  rad_pills: { n: 'Radyasyon Hapı', i: '💊', s: 10, d: 'Vücuttaki radyasyonu hızla düşürür.', food: { f: 0, w: -5, h: 0, rad: -50 } },
  large_furnace: { n: 'Büyük Fırın', i: '🧱', s: 1, d: 'Normal fırından 4 kat hızlı cevher eritir. 18 yuva.', deploy: 'large_furnace' },
  bbq: { n: 'Mangal', i: '🔥', s: 1, d: 'Aynı anda 3 parça pişirir.', deploy: 'bbq' },
  lantern: { n: 'Fener', i: '🏮', s: 5, d: 'Düşük Kalite Yakıtla yanar, gece etrafı aydınlatır.', deploy: 'lantern' },
  bed: { n: 'Yatak', i: '🛏️', s: 1, d: 'Uyku tulumu gibi doğma noktasıdır. Daha rahat!', deploy: 'bed' },
  table: { n: 'Masa', i: '🪑', s: 3, d: 'Üssünü döşe.', deploy: 'table' },
  chair: { n: 'Sandalye', i: '🪑', s: 5, d: 'Üssünü döşe.', deploy: 'chair' },
  rug: { n: 'Halı', i: '🟥', s: 5, d: 'Zemine serilir. Üssüne renk kat.', deploy: 'rug' },
  locker: { n: 'Dolap', i: '🗄️', s: 2, d: '18 yuvalı metal dolap.', deploy: 'locker' },
  fridge: { n: 'Buzdolabı', i: '🧊', s: 2, d: '12 yuvalı yiyecek dolabı.', deploy: 'fridge' },
  shotgun_trap: { n: 'Pompalı Tuzak', i: '🔫', s: 2, d: '7 m içine giren hayvanlara saçma atar. Saçma fişeği koy.', deploy: 'shotgun_trap' },
  sam_site: { n: 'Hava Savunma Sistemi', i: '🚀', s: 1, d: 'Saldırı helikopterini otomatik füzeyle vurur. (Tezgâh 3)', deploy: 'sam_site' },
  sam_ammo: { n: 'Hava Savunma Füzesi', i: '🚀', s: 24, d: 'Hava Savunma Sistemi mühimmatı.' },
  sleepbag: { n: 'Uyku Tulumu', i: '🛏️', s: 5, d: 'Öldüğünde burada yeniden doğabilirsin.', deploy: 'sleepbag' },
  // --- Elektrik ---
  solar_panel: { n: 'Güneş Paneli', i: '⚡', s: 3, d: 'Gündüz 20⚡ üretir (bulutlu havada az). 16 m içindeki elektrikli eşyalara kendiliğinden kablo çekilir.', deploy: 'solar_panel' },
  wind_turbine: { n: 'Rüzgâr Türbini', i: '⚡', s: 1, d: 'Gece gündüz çalışır; yükseğe ve fırtınaya göre 35⚡\'a kadar üretir.', deploy: 'wind_turbine' },
  generator: { n: 'Jeneratör', i: '⚡', s: 1, d: 'Düşük Kalite Yakıtla 40⚡ üretir (20 sn\'de 1 yakıt).', deploy: 'generator' },
  battery: { n: 'Büyük Akü', i: '🔋', s: 1, d: 'Fazla elektriği depolar, üretim yetmeyince (gece) verir. Büyük kapasite.', deploy: 'battery' },
  battery_small: { n: 'Küçük Akü', i: '🔋', s: 3, d: 'Fazla elektriği depolar. Küçük kapasite.', deploy: 'battery_small' },
  elamp: { n: 'Elektrik Lambası', i: '💡', s: 5, d: 'Elektrikle yanar, 2⚡ harcar. Etkileşim ile aç/kapat.', deploy: 'elamp' },
  searchlight: { n: 'Projektör', i: '💡', s: 3, d: 'Güçlü ışık. 4⚡ harcar.', deploy: 'searchlight' },
  heater: { n: 'Elektrikli Isıtıcı', i: '♨️', s: 3, d: 'Yakınını ısıtır. 6⚡ harcar.', deploy: 'heater' },
  electric_furnace: { n: 'Elektrikli Fırın', i: '🧱', s: 1, d: 'Odunsuz cevher eritir. 12⚡ harcar.', deploy: 'electric_furnace' },
  water_purifier: { n: 'Su Arıtıcı', i: '💧', s: 1, d: 'Elektrikle temiz su üretir (45 sn\'de 1 şişe). 4⚡ harcar.', deploy: 'water_purifier' },
  elec_switch: { n: 'Elektrik Anahtarı', i: '🎚️', s: 5, d: 'Şebekeye koy; kapatınca o şebekedeki tüm tüketiciler söner.', deploy: 'elec_switch' },
  // --- Diğer ---
  refinery: { n: 'Küçük Rafineri', i: '🛢️', s: 1, d: 'Odunla yakılır, Ham Petrolü Düşük Kalite Yakıta çevirir (1 → 3).', deploy: 'refinery' },
  crude_oil: { n: 'Ham Petrol', i: '🛢️', s: 500, d: 'Rafineride yakıta dönüşür. Petrol varillerinden ve platformdan çıkar.' },
  flame_turret: { n: 'Alev Tareti', i: '🔥', s: 1, d: '5 m içine gelen düşmanı yakar. Düşük Kalite Yakıt koy.', deploy: 'flame_turret' },
  research_table: { n: 'Araştırma Masası', i: '🔬', s: 1, d: 'Bir eşyayı ve hurda vererek tarifini öğrenirsin.', deploy: 'research_table' },
  blueprint: { n: 'Plan', i: '📘', s: 10, d: 'Kullanınca henüz bilmediğin rastgele bir tarifi öğrenirsin.', bp: 1, food: { f: 0, w: 0, h: 0 }, med: 1 },
  syringe: { n: 'Tıbbi Şırınga', i: '💉', s: 5, d: 'Anında 35 sağlık yeniler.', food: { f: 0, w: 0, h: 35 }, med: 1 },
  double_barrel: { n: 'Çifte', i: '🔫', s: 1, dur: 200, d: 'İki namlulu av tüfeği. Yakında çok yıkıcı. Saçma fişeği.', gun: { dmg: 15, pellets: 12, cd: 0.25, mag: 2, reload: 3.2, speed: 110, ammo: 'ammo_shell', spread: 0.09, recoil: 0.12 } },
  semi_rifle: { n: 'Yarı Otomatik Tüfek', i: '🔫', s: 1, dur: 400, d: 'Her basışta bir atış, 16 mermi. Tüfek mermisi. (Tezgâh 2)', gun: { dmg: 40, cd: 0.22, mag: 16, reload: 2.8, speed: 240, ammo: 'ammo_rifle', spread: 0.008, recoil: 0.03 } },
  thompson: { n: 'Kesatura', i: '🔫', s: 1, dur: 400, d: 'Tam otomatik, isabetli. Tabanca mermisi, 20 atım. (Tezgâh 2)', gun: { dmg: 28, cd: 0.12, mag: 20, reload: 2.6, speed: 170, ammo: 'ammo_pistol', spread: 0.02, recoil: 0.014 } },
  python: { n: 'Büyük Altıpatlar', i: '🔫', s: 1, dur: 300, d: 'Çok güçlü altı atımlık. Tabanca mermisi. (Tezgâh 2)', gun: { dmg: 55, cd: 0.4, mag: 6, reload: 2.6, speed: 170, ammo: 'ammo_pistol', spread: 0.008, recoil: 0.06 } },
  lmg: { n: 'Ağır Makineli', i: '🔫', s: 1, dur: 600, d: '100 mermilik dev şarjör. Tüfek mermisi. (Tezgâh 3)', gun: { dmg: 38, cd: 0.11, mag: 100, reload: 5, speed: 240, ammo: 'ammo_rifle', spread: 0.03, recoil: 0.018 } },
  molotov: { n: 'Molotof', i: '🍾', s: 10, d: 'At, çarptığı yerde patlar ve 9 saniye boyunca yakar.', throw: { fuse: 4, r: 3, dmg: 45, build: 20, impact: 1, grav: 1, fire: [2.8, 9, 12] } },
  saddle: { n: 'Eyer', i: '🐴', s: 1, d: 'Yabani bir ata yaklaş ve Etkileşim ile eyerle. Sonra binebilirsin.' },
  horse_dung: { n: 'At Gübresi', i: '💩', s: 100, d: 'Saksıya koyunca bitkiler iki kat hızlı büyür (elinde tutup saksıya Etkileşim).' },
  car: { n: 'Araba', i: '🚗', s: 1, d: 'Yere koy, Etkileşim ile bin. Düşük Kalite Yakıtla çalışır. Eğilip Etkileşim: bagaj/yakıt.', deploy: 'car' },
  seed_berry: { n: 'Böğürtlen Tohumu', i: '🫐', s: 50, d: 'Saksıya ekilir. Böğürtlen verir.', seed: { give: 'berry', n: 6, t: 240 } },
  berry: { n: 'Böğürtlen', i: '🫐', s: 20, d: 'Hafif atıştırmalık; biraz su da verir.', food: { f: 8, w: 6, h: 3 } },
  fish_trap: { n: 'Balık Kapanı', i: '🪤', s: 3, d: 'Suya koy, içine yem (et, mantar) bırak; zamanla balık yakalar.', deploy: 'fish_trap' },
  // --- v0.16: inşa / üs ---
  gate_high_wood: { n: 'Yüksek Ahşap Kapı', i: '🚪', s: 1, d: 'Yüksek dış duvar boyunda (4 m) büyük kapı. Etkileşim ile aç/kapat.', deploy: 'gate_high_wood' },
  gate_high_stone: { n: 'Yüksek Taş Kapı', i: '🚪', s: 1, d: 'Sağlam taş çerçeveli büyük kapı. Etkileşim ile aç/kapat.', deploy: 'gate_high_stone' },
  stash: { n: 'Zula', i: '📦', s: 5, d: 'Yere gömülen küçük gizli depo (6 yuva). Sadece çok yakından görünür.', deploy: 'stash' },
  sign: { n: 'Tabela', i: '🪧', s: 5, d: 'Üzerine yazı yazabileceğin tahta tabela. Etkileşim → Yaz.', deploy: 'sign' },
  shelf: { n: 'Raf', i: '🗄️', s: 2, d: '24 yuvalı büyük ahşap raf.', deploy: 'shelf' },
  torch_holder: { n: 'Meşale Tutucu', i: '🔥', s: 5, d: 'Duvar dibine konan yakıtsız meşale. Etkileşim ile yak/söndür. Yanında konfor verir.', deploy: 'torch_holder' },
  // --- v0.16: savaş ---
  att_silencer: { n: 'Susturucu', i: '🔇', s: 1, d: 'Silaha takılır (Envanter → silahı seç → Tak). Sesi ve namlu alevini gizler, hasar %10 düşer.', att: 'silencer' },
  att_scope: { n: 'Dürbün Eki', i: '🔭', s: 1, d: 'Silaha takılır. Yapı/Nişan tuşu ile yakınlaştırma.', att: 'scope' },
  att_flash: { n: 'Silah Feneri', i: '🔦', s: 1, d: 'Silaha takılır. Silah elindeyken önünü aydınlatır.', att: 'flash' },
  att_laser: { n: 'Lazer Nişangâh', i: '🎯', s: 1, d: 'Silaha takılır. Saçılmayı yarıya, tepmeyi %20 azaltır.', att: 'laser' },
  bucket_helmet: { n: 'Kova Kask', i: '🪖', s: 1, d: 'Ucuz baş koruması. Yakın dövüşe karşı ekstra iyi.', wear: { slot: 'head', prot: 0.08, warm: 0, mel: 0.12 } },
  kevlar_vest: { n: 'Çelik Yelek', i: '🦺', s: 1, d: 'Mermiye karşı çok iyi, patlamaya karşı iyi koruma. (Tezgâh 2)', wear: { slot: 'body', prot: 0.12, warm: 1, bul: 0.25, exp: 0.12 } },
  bomb_suit: { n: 'Patlama Tulumu', i: '🧯', s: 1, d: 'Ağır bacak koruması; patlamaların etkisini büyük ölçüde azaltır. (Tezgâh 2)', wear: { slot: 'legs', prot: 0.1, warm: 3, exp: 0.3 } },
  // --- v0.16: deniz ---
  dive_tank: { n: 'Oksijen Tüpü', i: '🫧', s: 1, o2: 300, d: 'Envanterindeyken su altında 5 dakika nefes verir. Boşalınca biter.' },
  diving_fins: { n: 'Palet', i: '🩴', s: 1, d: 'Su altında çok hızlı yüzersin; karada biraz yavaşlatır.', wear: { slot: 'feet', prot: 0.02, warm: 0, swim: 1.8 } },
  diving_mask: { n: 'Dalış Maskesi', i: '🥽', s: 1, d: 'Su altında çok daha uzağı görürsün.', wear: { slot: 'head', prot: 0.02, warm: 0, mask: 1 } },
  rhib: { n: 'Motorlu Bot', i: '🚤', s: 1, d: 'Suya koy, Etkileşim ile bin. Düşük Kalite Yakıtla çok hızlı gider; 12 yuvalık depo. Eğilip Etkileşim: yakıt/depo.', deploy: 'rhib' },
  submarine: { n: 'Denizaltı', i: '🟡', s: 1, d: 'Suya koy ve bin. Zıpla: yüzeye çık, Eğil: dal. Düşük Kalite Yakıtla çalışır; içindeyken nefesin tükenmez.', deploy: 'submarine' },
  shark_fin: { n: 'Köpek Balığı Yüzgeci', i: '🦈', s: 20, d: 'Köpek balığından çıkar. Değerli: Güvenli Kasabadaki tüccarlar iyi hurda verir.' },
  // --- v0.16: dünya ---
  fuse: { n: 'Sigorta', i: '🔌', s: 5, d: 'Askerî sığınaktaki sigorta kutusuna takılır; kart okuyucuya güç verir.' },
  quarry: { n: 'Taş Ocağı Makinesi', i: '⛏️', s: 1, d: 'Düşük Kalite Yakıtla çalışır, kendiliğinden taş ve cevher çıkarır. (Tezgâh 2)', deploy: 'quarry' },
  pumpjack: { n: 'Petrol Pompası', i: '🛢️', s: 1, d: 'Düşük Kalite Yakıtla çalışır, yerden Ham Petrol çıkarır. (Tezgâh 2)', deploy: 'pumpjack' },
  // --- v0.16: hava araçları ---
  scrap_heli: { n: 'Nakliye Helikopteri', i: '🚁', s: 1, d: 'Büyük, 12 yuvalı depolu helikopter. Düşük Kalite Yakıt yakar. Zıpla: yüksel, Eğil: alçal.', deploy: 'scrap_heli' },
  balloon: { n: 'Sıcak Hava Balonu', i: '🎈', s: 1, d: 'Bin ve Zıpla tuşuyla brülörü yak: yükselir. Eğil: havayı boşalt. Rüzgârla sürüklenir. Düşük Kalite Yakıt.', deploy: 'balloon' },
  // --- v0.16: tarım ---
  composter: { n: 'Kompost Kutusu', i: '🪣', s: 1, d: 'İçine yiyecek artığı ve at gübresi koy; zamanla Gübreye dönüşür.', deploy: 'composter' },
  fertilizer: { n: 'Gübre', i: '🧪', s: 100, d: 'Saksıya ver (elinde tutup Etkileşim): 10 dk 2 kat hızlı büyüme ve daha kaliteli tohum.' },
  mixing_table: { n: 'Karışım Masası', i: '⚗️', s: 1, d: 'Böğürtlen ve sebzelerden etkili çaylar hazırlarsın.', deploy: 'mixing_table' },
  tea_ore: { n: 'Madenci Çayı', i: '🍵', s: 5, d: '10 dk boyunca %50 daha fazla taş ve cevher.', food: { f: 2, w: 15, h: 0 }, buff: { k: 'ore', t: 600 } },
  tea_wood: { n: 'Oduncu Çayı', i: '🍵', s: 5, d: '10 dk boyunca %50 daha fazla odun.', food: { f: 2, w: 15, h: 0 }, buff: { k: 'wood', t: 600 } },
  tea_warm: { n: 'Sıcak Tutan Çay', i: '🍵', s: 5, d: '10 dk boyunca +12°C vücut ısısı.', food: { f: 2, w: 15, h: 0 }, buff: { k: 'warm', t: 600 } },
  tea_heal: { n: 'Şifa Çayı', i: '🍵', s: 5, d: 'Anında 10 sağlık, 5 dk boyunca hızlı iyileşme.', food: { f: 2, w: 15, h: 10 }, buff: { k: 'heal', t: 300 } },
  tea_scrap: { n: 'Hurdacı Çayı', i: '🍵', s: 5, d: '10 dk boyunca variller ve sandıklardan 2 kat hurda.', food: { f: 2, w: 15, h: 0 }, buff: { k: 'scrap', t: 600 } },
  horse_armor: { n: 'At Zırhı', i: '🐴', s: 1, d: 'Atın heybesine koy: binerken aldığın hasar %30 azalır.' },
  horse_shoes: { n: 'Nal', i: '🐴', s: 1, d: 'Atın heybesine koy: at %25 daha hızlı koşar.' },
  // --- v0.17: yüksek kaliteli metal ve onarım ---
  hq_ore: { n: 'Yüksek Kaliteli Cevher', i: '💎', s: 100, d: 'Metal kayaları tükenince az miktarda çıkar. Fırında eritilir.' },
  hqm: { n: 'Yüksek Kaliteli Metal', i: '💠', s: 100, d: 'Zırhlı yapı kademesi, zırhlı kapı ve en iyi zırhlar için gerekir. Fırında eritilir ya da askerî sandıklardan çıkar.' },
  door_armored: { n: 'Zırhlı Kapı', i: '🚪', s: 2, d: 'En sağlam kapı. Kapı çerçevesine takılır. (Tezgâh 3)', deploy: 'door' },
  repair_bench: { n: 'Tamir Tezgâhı', i: '🔧', s: 1, d: 'Yıpranan alet, silah ve zırhları malzeme karşılığı onarır; silah ve giysilere kaplama uygular.', deploy: 'repair_bench' },
  hqm_mask: { n: 'Zırhlı Maske', i: '🪖', s: 1, d: 'En iyi baş koruması. Kafa vuruşlarının etkisini de azaltır. (Tezgâh 3)', wear: { slot: 'head', prot: 0.32, warm: -1, bul: 0.14, hs: 0.35 } },
  hqm_plate: { n: 'Zırhlı Göğüslük', i: '🛡️', s: 1, d: 'En iyi gövde koruması. (Tezgâh 3)', wear: { slot: 'body', prot: 0.38, warm: -2, bul: 0.16, exp: 0.1 } },
  // --- v0.17: özel mühimmat ---
  ammo_pistol_hv: { n: 'Delici Tabanca Mermisi', i: '•', s: 128, d: 'Daha hızlı gider, zırhın yarısını yok sayar.', av: { for: 'ammo_pistol', t: 'Delici', sp: 1.35, pierce: 1 } },
  ammo_pistol_inc: { n: 'Yangın Tabanca Mermisi', i: '•', s: 128, d: 'Vurduğunu tutuşturur.', av: { for: 'ammo_pistol', t: 'Yangın', sp: 0.9, dmg: 0.85, fire: 1 } },
  ammo_rifle_hv: { n: 'Delici Tüfek Mermisi', i: '▪', s: 128, d: 'Çok hızlı; zırhı deler, bir hedefin arkasına geçer. Tank ve helikoptere daha etkili.', av: { for: 'ammo_rifle', t: 'Delici', sp: 1.35, pierce: 1 } },
  ammo_rifle_inc: { n: 'Yangın Tüfek Mermisi', i: '▪', s: 128, d: 'Vurduğunu tutuşturur, bazen yeri de yakar.', av: { for: 'ammo_rifle', t: 'Yangın', sp: 0.9, dmg: 0.85, fire: 1 } },
  ammo_rifle_exp: { n: 'Patlayıcı Tüfek Mermisi', i: '▪', s: 128, d: 'Çarptığı yerde küçük patlama: yapılara ve kapılara hasar verir. Silahı iki kat yıpratır. (Tezgâh 3)', av: { for: 'ammo_rifle', t: 'Patlayıcı', sp: 0.85, exp: { r: 1.6, dmg: 14, build: 12 }, wear: 2 } },
  ammo_shell_slug: { n: 'Tek Kurşun Fişeği', i: '🧨', s: 64, d: 'Saçma yerine tek ağır kurşun: uzun menzil, isabetli.', av: { for: 'ammo_shell', t: 'Tek Kurşun', slug: 1, sp: 1.3 } },
  ammo_shell_inc: { n: 'Yangın Fişeği', i: '🧨', s: 64, d: 'Yakın mesafede hedefi ve yeri tutuşturur.', av: { for: 'ammo_shell', t: 'Yangın', dmg: 0.75, fire: 1 } },
  arrow_hv: { n: 'Hızlı Ok', i: '➶', s: 64, d: 'Metal uçlu hafif ok: çok daha hızlı ve uzağa gider.', av: { for: 'arrow', t: 'Hızlı', sp: 1.45, dmg: 0.8 } },
  arrow_fire: { n: 'Ateşli Ok', i: '➶', s: 64, d: 'Vurduğu hedefi ve yeri tutuşturur.', av: { for: 'arrow', t: 'Ateşli', sp: 0.9, dmg: 0.85, fire: 1 } },
  rocket_hv: { n: 'Hızlı Roket', i: '🚀', s: 3, d: 'Çok hızlı ve düz gider; helikopter ve tanka karşı ideal. Yapılara daha az zarar.', av: { for: 'rocket', t: 'Hızlı', sp: 2.4 }, proj: { fuse: 5, r: 3.5, dmg: 95, build: 160, impact: 1, grav: 0.03 } },
  rocket_inc: { n: 'Yangın Roketi', i: '🚀', s: 3, d: 'Çarptığı yeri 14 saniye boyunca yakar.', av: { for: 'rocket', t: 'Yangın' }, proj: { fuse: 6, r: 3.5, dmg: 45, build: 60, impact: 1, grav: 0.12, fire: [3.6, 14, 14] } },
  // --- v0.17: taktik ekipman ---
  smoke_grenade: { n: 'Sis Bombası', i: '🌫️', s: 10, d: 'At; 25 saniye yoğun duman çıkarır. Duman arkasını kimse göremez, haydut ve taretler nişan alamaz.', throw: { fuse: 1.6, r: 4.5, dmg: 0, build: 0, smoke: 25 } },
  flashbang: { n: 'Flaş Bombası', i: '💥', s: 10, d: 'Yakındakileri kör edip sersemletir. Sen de bakma!', throw: { fuse: 1.8, r: 16, dmg: 0, build: 0, flash: 5 } },
  nvg: { n: 'Gece Görüş Gözlüğü', i: '🥽', s: 1, dur: 900, d: 'Başa tak: 👁️ tuşu ile gece görüşünü aç/kapat. Açıkken pili tükenir (15 dk); tamir tezgâhında yenilenir. (Tezgâh 2)', wear: { slot: 'head', prot: 0.04, warm: 0, nv: 1 } },
  binoculars: { n: 'El Dürbünü', i: '🔭', s: 1, d: 'Vur tuşu ile bak. Uzaklığı gösterir; Yapı tuşu ile baktığın yeri haritada işaretlersin.', bino: 1 },
};
for (const k of ['bandage', 'medkit', 'rad_pills']) ITEMS[k].med = 1;
// Fırında eriyenler
export const SMELT = [['metal_ore', 'metal_frag'], ['sulfur_ore', 'sulfur'], ['hq_ore', 'hqm']];
// Bir silahın kabul ettiği mühimmatlar (ilki standart)
export function ammoKinds(base) { return [base].concat(Object.keys(ITEMS).filter((k) => ITEMS[k].av && ITEMS[k].av.for === base)); }
// Silahta seçili mühimmat türü
export function ammoOf(it, base) { return it && it.at && ITEMS[it.at] && ITEMS[it.at].av && ITEMS[it.at].av.for === base ? it.at : base; }

// Emoji yerine özel çizilmiş SVG ikonlar
for (const k in ITEMS) ITEMS[k].i = itemIcon(k);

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
  { id: 'planter', cost: { wood: 100 }, t: 3, cat: 'Eşyalar' },
  { id: 'fishing_rod', cost: { wood: 80, cloth: 10 }, t: 4, cat: 'Aletler' },
  { id: 'codelock', cost: { metal_frag: 100 }, t: 4, cat: 'İnşa' },
  { id: 'boat', cost: { wood: 400, rope: 1, tarp: 1 }, t: 10, cat: 'Araçlar' },
  { id: 'bomb_can', cost: { metal_frag: 20, gunpowder: 60 }, t: 5, cat: 'Patlayıcı', wb: 1 },
  { id: 'satchel', cost: { bomb_can: 4, cloth: 10, rope: 1 }, t: 6, cat: 'Patlayıcı', wb: 1 },
  { id: 'c4', cost: { gunpowder: 300, metal_frag: 100, gears: 2, spring: 1 }, t: 12, cat: 'Patlayıcı', wb: 3 },
  { id: 'grenade', cost: { metal_frag: 30, gunpowder: 40 }, t: 5, cat: 'Patlayıcı', wb: 2 },
  { id: 'rocket', cost: { metal_frag: 60, gunpowder: 150, pipe: 1 }, t: 10, cat: 'Patlayıcı', wb: 3 },
  { id: 'landmine', cost: { metal_frag: 50, gunpowder: 60 }, t: 6, cat: 'Patlayıcı', wb: 2 },
  { id: 'watercatch', cost: { wood: 150, tarp: 1 }, t: 5, cat: 'Eşyalar' },
  { id: 'cupboard', cost: { wood: 500 }, t: 6, cat: 'İnşa' },
  { id: 'bandage', cost: { cloth: 4 }, t: 2, cat: 'Tıbbi' },
  { id: 'medkit', cost: { cloth: 30, bandage: 2, sewing: 1 }, t: 6, cat: 'Tıbbi', wb: 1 },
  { id: 'furnace', cost: { stone: 200, wood: 100, cloth: 30 }, t: 6, cat: 'Eşyalar' },
  { id: 'workbench', cost: { wood: 500, metal_frag: 100, scrap: 50 }, t: 10, cat: 'Eşyalar' },
  { id: 'box_large', cost: { wood: 250, metal_frag: 50 }, t: 6, cat: 'Eşyalar', wb: 1 },
  { id: 'lowgrade', cost: { animal_fat: 3, cloth: 1 }, t: 1, cat: 'Kaynaklar', out: 4 },
  { id: 'minicopter', cost: { metal_frag: 750, gears: 4, pipe: 3, tarp: 2, scrap: 400 }, t: 30, cat: 'Araçlar', wb: 2 },
  { id: 'hazmat', cost: { cloth: 80, tarp: 2, sewing: 2, scrap: 75 }, t: 10, cat: 'Giyim', wb: 2 },
  { id: 'rad_pills', cost: { scrap: 15, cloth: 5 }, t: 3, cat: 'Tıbbi', wb: 1, out: 2 },
  { id: 'workbench2', cost: { metal_frag: 500, scrap: 300, gears: 3 }, t: 15, cat: 'Eşyalar', wb: 1 },
  { id: 'workbench3', cost: { metal_frag: 1000, scrap: 800, gears: 5, pipe: 3 }, t: 20, cat: 'Eşyalar', wb: 2 },
  { id: 'beartrap', cost: { metal_frag: 100, spring: 1 }, t: 5, cat: 'Savunma', wb: 1 },
  { id: 'shotgun_trap', cost: { wood: 250, rope: 1, pipe: 1 }, t: 8, cat: 'Savunma', wb: 1 },
  { id: 'sam_site', cost: { metal_frag: 800, gears: 4, pipe: 4, scrap: 300 }, t: 25, cat: 'Savunma', wb: 3 },
  { id: 'sam_ammo', cost: { metal_frag: 30, gunpowder: 60 }, t: 4, cat: 'Savunma', wb: 2, out: 2 },
  { id: 'large_furnace', cost: { stone: 500, wood: 500, cloth: 75 }, t: 12, cat: 'Eşyalar', wb: 1 },
  { id: 'bbq', cost: { metal_frag: 50, wood: 50 }, t: 4, cat: 'Eşyalar' },
  { id: 'lantern', cost: { metal_frag: 20, cloth: 10 }, t: 3, cat: 'Eşyalar' },
  { id: 'bed', cost: { cloth: 60, wood: 100, sewing: 1 }, t: 6, cat: 'Mobilya' },
  { id: 'table', cost: { wood: 100 }, t: 3, cat: 'Mobilya' },
  { id: 'chair', cost: { wood: 60 }, t: 2, cat: 'Mobilya' },
  { id: 'rug', cost: { cloth: 30 }, t: 2, cat: 'Mobilya' },
  { id: 'locker', cost: { metal_frag: 100, wood: 50 }, t: 5, cat: 'Mobilya', wb: 1 },
  { id: 'fridge', cost: { metal_frag: 120, gears: 1 }, t: 6, cat: 'Mobilya', wb: 1 },
  { id: 'barricade', cost: { wood: 300 }, t: 5, cat: 'Savunma' },
  { id: 'wall_high_wood', cost: { wood: 1000 }, t: 8, cat: 'Savunma' },
  { id: 'wall_high_stone', cost: { stone: 1000 }, t: 8, cat: 'Savunma', wb: 1 },
  { id: 'ladder', cost: { wood: 300, rope: 2 }, t: 5, cat: 'İnşa' },
  { id: 'autoturret', cost: { metal_frag: 800, gears: 4, pipe: 2, scrap: 200 }, t: 25, cat: 'Savunma', wb: 2 },
  { id: 'door_metal', cost: { metal_frag: 150, gears: 1 }, t: 8, cat: 'İnşa', wb: 1 },
  { id: 'garage_door', cost: { metal_frag: 300, gears: 2 }, t: 12, cat: 'İnşa', wb: 2 },
  { id: 'shutter', cost: { wood: 100 }, t: 3, cat: 'İnşa' },
  { id: 'double_door', cost: { wood: 500 }, t: 8, cat: 'İnşa' },
  { id: 'double_door_metal', cost: { metal_frag: 250, gears: 1 }, t: 12, cat: 'İnşa', wb: 1 },
  { id: 'window_bars', cost: { metal_frag: 50 }, t: 4, cat: 'İnşa', wb: 1 },
  { id: 'hatchet_metal', cost: { wood: 100, metal_frag: 75 }, t: 8, cat: 'Aletler', wb: 1 },
  { id: 'pickaxe_metal', cost: { wood: 100, metal_frag: 125 }, t: 8, cat: 'Aletler', wb: 1 },
  { id: 'machete', cost: { metal_frag: 50, blade: 1, wood: 25 }, t: 6, cat: 'Silahlar', wb: 1 },
  { id: 'pistol', cost: { metal_frag: 75, pipe: 1, spring: 1 }, t: 12, cat: 'Silahlar', wb: 1 },
  { id: 'shotgun', cost: { metal_frag: 100, pipe: 2, wood: 75 }, t: 14, cat: 'Silahlar', wb: 1 },
  { id: 'rifle', cost: { metal_frag: 150, pipe: 1, spring: 1, gears: 1, wood: 50 }, t: 18, cat: 'Silahlar', wb: 2 },
  { id: 'crossbow', cost: { wood: 200, metal_frag: 75, rope: 2 }, t: 10, cat: 'Silahlar', wb: 1 },
  { id: 'revolver', cost: { metal_frag: 125, pipe: 1, spring: 1, cloth: 25 }, t: 12, cat: 'Silahlar', wb: 1 },
  { id: 'smg', cost: { metal_frag: 300, pipe: 2, spring: 2, gears: 1 }, t: 20, cat: 'Silahlar', wb: 2 },
  { id: 'ak', cost: { metal_frag: 500, pipe: 3, spring: 2, gears: 2, wood: 50 }, t: 30, cat: 'Silahlar', wb: 3 },
  { id: 'sniper', cost: { metal_frag: 400, pipe: 2, spring: 1, gears: 2 }, t: 30, cat: 'Silahlar', wb: 3 },
  { id: 'rocket_launcher', cost: { metal_frag: 600, pipe: 4, spring: 2 }, t: 30, cat: 'Silahlar', wb: 3 },
  { id: 'ammo_pistol', cost: { metal_frag: 10, gunpowder: 5 }, t: 2, cat: 'Silahlar', wb: 1, out: 4 },
  { id: 'ammo_shell', cost: { metal_frag: 5, gunpowder: 5 }, t: 2, cat: 'Silahlar', wb: 1, out: 2 },
  { id: 'ammo_rifle', cost: { metal_frag: 10, gunpowder: 10 }, t: 3, cat: 'Silahlar', wb: 1, out: 3 },
  { id: 'gunpowder', cost: { charcoal: 30, sulfur: 20 }, t: 3, cat: 'Kaynaklar', wb: 1, out: 10 },
  { id: 'burlap_shirt', cost: { cloth: 30 }, t: 3, cat: 'Giyim' },
  { id: 'burlap_pants', cost: { cloth: 30 }, t: 3, cat: 'Giyim' },
  { id: 'burlap_shoes', cost: { cloth: 15, leather: 5 }, t: 3, cat: 'Giyim' },
  { id: 'hide_hood', cost: { leather: 20, cloth: 5 }, t: 3, cat: 'Giyim' },
  { id: 'hide_vest', cost: { leather: 40, cloth: 10 }, t: 4, cat: 'Giyim' },
  { id: 'hide_pants', cost: { leather: 30, cloth: 5 }, t: 4, cat: 'Giyim' },
  { id: 'hide_boots', cost: { leather: 15 }, t: 3, cat: 'Giyim' },
  { id: 'metal_mask', cost: { metal_frag: 60, leather: 10, sewing: 1 }, t: 8, cat: 'Giyim', wb: 1 },
  { id: 'solar_panel', cost: { metal_frag: 150, gears: 1, scrap: 50 }, t: 10, cat: 'Elektrik', wb: 1 },
  { id: 'wind_turbine', cost: { metal_frag: 400, gears: 3, scrap: 150, tarp: 1 }, t: 20, cat: 'Elektrik', wb: 2 },
  { id: 'generator', cost: { metal_frag: 250, gears: 2, pipe: 1 }, t: 15, cat: 'Elektrik', wb: 1 },
  { id: 'battery_small', cost: { metal_frag: 75, scrap: 25 }, t: 6, cat: 'Elektrik', wb: 1 },
  { id: 'battery', cost: { metal_frag: 300, scrap: 120, gears: 1 }, t: 15, cat: 'Elektrik', wb: 2 },
  { id: 'elamp', cost: { metal_frag: 25, scrap: 5 }, t: 3, cat: 'Elektrik', wb: 1 },
  { id: 'searchlight', cost: { metal_frag: 60, scrap: 15 }, t: 4, cat: 'Elektrik', wb: 1 },
  { id: 'heater', cost: { metal_frag: 75, scrap: 15 }, t: 4, cat: 'Elektrik', wb: 1 },
  { id: 'elec_switch', cost: { metal_frag: 15, scrap: 5 }, t: 2, cat: 'Elektrik', wb: 1 },
  { id: 'electric_furnace', cost: { metal_frag: 300, gears: 2, scrap: 100 }, t: 15, cat: 'Elektrik', wb: 2 },
  { id: 'water_purifier', cost: { metal_frag: 150, pipe: 2, scrap: 40 }, t: 10, cat: 'Elektrik', wb: 1 },
  { id: 'refinery', cost: { metal_frag: 200, wood: 200, pipe: 2 }, t: 12, cat: 'Eşyalar', wb: 1 },
  { id: 'flame_turret', cost: { metal_frag: 300, pipe: 2, gears: 1 }, t: 15, cat: 'Savunma', wb: 2 },
  { id: 'research_table', cost: { metal_frag: 100, scrap: 50 }, t: 8, cat: 'Eşyalar' },
  { id: 'syringe', cost: { metal_frag: 10, cloth: 15, scrap: 5 }, t: 3, cat: 'Tıbbi', wb: 1 },
  { id: 'double_barrel', cost: { metal_frag: 150, pipe: 2, wood: 100 }, t: 12, cat: 'Silahlar', wb: 1 },
  { id: 'semi_rifle', cost: { metal_frag: 300, pipe: 1, spring: 2, gears: 1 }, t: 20, cat: 'Silahlar', wb: 2 },
  { id: 'thompson', cost: { metal_frag: 300, pipe: 1, spring: 1, wood: 100 }, t: 20, cat: 'Silahlar', wb: 2 },
  { id: 'python', cost: { metal_frag: 200, pipe: 1, spring: 1 }, t: 15, cat: 'Silahlar', wb: 2 },
  { id: 'lmg', cost: { metal_frag: 700, pipe: 4, spring: 3, gears: 3 }, t: 35, cat: 'Silahlar', wb: 3 },
  { id: 'molotov', cost: { lowgrade: 15, cloth: 5 }, t: 3, cat: 'Patlayıcı' },
  { id: 'saddle', cost: { leather: 60, cloth: 30, rope: 1 }, t: 8, cat: 'Araçlar' },
  { id: 'car', cost: { metal_frag: 900, gears: 5, pipe: 3, scrap: 300, tarp: 2 }, t: 40, cat: 'Araçlar', wb: 2 },
  { id: 'fish_trap', cost: { wood: 200, rope: 1 }, t: 5, cat: 'Eşyalar' },
  { id: 'metal_plate', cost: { metal_frag: 150, leather: 20, sewing: 2 }, t: 10, cat: 'Giyim', wb: 2 },
  { id: 'gate_high_wood', cost: { wood: 1600 }, t: 10, cat: 'Savunma' },
  { id: 'gate_high_stone', cost: { stone: 1600, metal_frag: 100 }, t: 10, cat: 'Savunma', wb: 1 },
  { id: 'stash', cost: { cloth: 10 }, t: 2, cat: 'Eşyalar' },
  { id: 'sign', cost: { wood: 100 }, t: 2, cat: 'Mobilya' },
  { id: 'shelf', cost: { wood: 300, metal_frag: 30 }, t: 5, cat: 'Mobilya', wb: 1 },
  { id: 'torch_holder', cost: { wood: 50, metal_frag: 10, cloth: 5 }, t: 2, cat: 'Mobilya' },
  { id: 'att_silencer', cost: { metal_frag: 50, pipe: 1 }, t: 6, cat: 'Silahlar', wb: 1 },
  { id: 'att_flash', cost: { metal_frag: 25, scrap: 10 }, t: 4, cat: 'Silahlar', wb: 1 },
  { id: 'att_laser', cost: { metal_frag: 40, scrap: 30 }, t: 6, cat: 'Silahlar', wb: 2 },
  { id: 'att_scope', cost: { metal_frag: 75, gears: 1, scrap: 40 }, t: 8, cat: 'Silahlar', wb: 2 },
  { id: 'bucket_helmet', cost: { metal_frag: 20 }, t: 3, cat: 'Giyim' },
  { id: 'kevlar_vest', cost: { metal_frag: 200, cloth: 40, sewing: 2 }, t: 12, cat: 'Giyim', wb: 2 },
  { id: 'bomb_suit', cost: { metal_frag: 120, cloth: 60, tarp: 1 }, t: 10, cat: 'Giyim', wb: 2 },
  { id: 'diving_mask', cost: { cloth: 20, metal_frag: 15 }, t: 4, cat: 'Giyim', wb: 1 },
  { id: 'diving_fins', cost: { cloth: 30, leather: 10 }, t: 4, cat: 'Giyim', wb: 1 },
  { id: 'dive_tank', cost: { metal_frag: 80, pipe: 1 }, t: 6, cat: 'Araçlar', wb: 1 },
  { id: 'rhib', cost: { metal_frag: 400, tarp: 3, gears: 2, pipe: 1 }, t: 25, cat: 'Araçlar', wb: 2 },
  { id: 'submarine', cost: { metal_frag: 900, gears: 4, pipe: 4, tarp: 1, scrap: 300 }, t: 40, cat: 'Araçlar', wb: 3 },
  { id: 'quarry', cost: { metal_frag: 500, gears: 3, pipe: 2 }, t: 25, cat: 'Eşyalar', wb: 2 },
  { id: 'pumpjack', cost: { metal_frag: 400, pipe: 4, gears: 2 }, t: 25, cat: 'Eşyalar', wb: 2 },
  { id: 'scrap_heli', cost: { metal_frag: 1500, gears: 8, pipe: 6, tarp: 4, scrap: 900 }, t: 60, cat: 'Araçlar', wb: 3 },
  { id: 'balloon', cost: { cloth: 300, tarp: 4, rope: 3, metal_frag: 100 }, t: 30, cat: 'Araçlar', wb: 1 },
  { id: 'composter', cost: { wood: 300 }, t: 4, cat: 'Eşyalar' },
  { id: 'mixing_table', cost: { wood: 200, metal_frag: 75 }, t: 6, cat: 'Eşyalar', wb: 1 },
  { id: 'horse_armor', cost: { wood: 200, leather: 40, metal_frag: 100 }, t: 8, cat: 'Araçlar', wb: 1 },
  { id: 'horse_shoes', cost: { metal_frag: 50 }, t: 4, cat: 'Araçlar', wb: 1 },
  { id: 'repair_bench', cost: { metal_frag: 125 }, t: 6, cat: 'Eşyalar' },
  { id: 'door_armored', cost: { hqm: 20, gears: 5 }, t: 14, cat: 'İnşa', wb: 3 },
  { id: 'hqm_mask', cost: { hqm: 15, leather: 50, sewing: 3 }, t: 12, cat: 'Giyim', wb: 3 },
  { id: 'hqm_plate', cost: { hqm: 25, leather: 50, sewing: 4 }, t: 15, cat: 'Giyim', wb: 3 },
  { id: 'nvg', cost: { metal_frag: 100, scrap: 60, hqm: 3 }, t: 10, cat: 'Giyim', wb: 2 },
  { id: 'binoculars', cost: { metal_frag: 50, scrap: 15 }, t: 5, cat: 'Aletler', wb: 1 },
  { id: 'ammo_pistol_hv', cost: { metal_frag: 10, gunpowder: 15 }, t: 2, cat: 'Silahlar', wb: 1, out: 4 },
  { id: 'ammo_pistol_inc', cost: { metal_frag: 10, gunpowder: 8, sulfur: 5 }, t: 2, cat: 'Silahlar', wb: 1, out: 4 },
  { id: 'ammo_rifle_hv', cost: { metal_frag: 10, gunpowder: 20 }, t: 3, cat: 'Silahlar', wb: 2, out: 3 },
  { id: 'ammo_rifle_inc', cost: { metal_frag: 10, gunpowder: 15, sulfur: 5 }, t: 3, cat: 'Silahlar', wb: 2, out: 3 },
  { id: 'ammo_rifle_exp', cost: { metal_frag: 10, gunpowder: 25, sulfur: 10 }, t: 3, cat: 'Silahlar', wb: 3, out: 2 },
  { id: 'ammo_shell_slug', cost: { metal_frag: 8, gunpowder: 5 }, t: 2, cat: 'Silahlar', wb: 1, out: 2 },
  { id: 'ammo_shell_inc', cost: { metal_frag: 5, gunpowder: 8, sulfur: 5 }, t: 2, cat: 'Silahlar', wb: 1, out: 2 },
  { id: 'arrow_hv', cost: { wood: 25, metal_frag: 6 }, t: 1.5, cat: 'Silahlar', out: 3 },
  { id: 'arrow_fire', cost: { arrow: 2, cloth: 2, lowgrade: 2 }, t: 1.5, cat: 'Silahlar', out: 2 },
  { id: 'rocket_hv', cost: { metal_frag: 40, gunpowder: 100, pipe: 1 }, t: 10, cat: 'Patlayıcı', wb: 3 },
  { id: 'rocket_inc', cost: { metal_frag: 40, gunpowder: 100, lowgrade: 50, pipe: 1 }, t: 10, cat: 'Patlayıcı', wb: 3 },
  { id: 'smoke_grenade', cost: { metal_frag: 15, gunpowder: 20 }, t: 5, cat: 'Patlayıcı', wb: 1 },
  { id: 'flashbang', cost: { metal_frag: 20, gunpowder: 30 }, t: 5, cat: 'Patlayıcı', wb: 2 },
];
// Karışım masası tarifleri (çaylar)
export const TEAS = [
  { id: 'tea_ore', cost: { berry: 4, mushroom: 2 } },
  { id: 'tea_wood', cost: { berry: 4, corn: 2 } },
  { id: 'tea_warm', cost: { berry: 3, pumpkin: 1 } },
  { id: 'tea_heal', cost: { berry: 5, mushroom: 1 } },
  { id: 'tea_scrap', cost: { berry: 6, pumpkin: 1, corn: 2 } },
];

export class Inventory {
  constructor(size, hotbar = 0) {
    this.size = size; this.hotbar = hotbar;
    this.s = new Array(size).fill(null);
  }
  static make(id, n) {
    const it = { id, n };
    if (ITEMS[id].dur) it.dur = ITEMS[id].dur;
    if (ITEMS[id].o2) it.o2 = ITEMS[id].o2;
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
    const toolish = d.tool || d.bow || d.gun || d.plan || d.hammer || d.deploy || (d.food && !d.cook);
    return toolish ? hot.concat(main) : main.concat(hot);
  }
  // kalan miktarı döndürür
  add(id, n, proto) {
    const max = ITEMS[id].s || 1;
    const q = (proto && proto.q) || 0; // tohum kalitesi (gen)
    if (max > 1) {
      for (const x of this.s) {
        if (n <= 0) break;
        if (x && x.id === id && (x.q || 0) === q && x.n < max) { const t = Math.min(n, max - x.n); x.n += t; n -= t; }
      }
    }
    for (const i of this.order(id)) {
      if (n <= 0) break;
      if (!this.s[i]) {
        const t = Math.min(n, max);
        // tekil eşyalar (silah vb.) tüm alanlarını korur: mermi, ekler, dayanıklılık, oksijen
        const it = max === 1 && proto ? Object.assign({}, proto, { id, n: t }) : Inventory.make(id, t);
        if (proto && proto.dur != null) it.dur = proto.dur;
        if (q) it.q = q;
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

export const WEAR_SLOTS = ['head', 'body', 'legs', 'feet'];
function fits(inv, i, it) { return !it || !inv.wear || (ITEMS[it.id].wear && ITEMS[it.id].wear.slot === WEAR_SLOTS[i]); }

export function moveSlot(aInv, ai, bInv, bi) {
  const A = aInv.s[ai], B = bInv.s[bi];
  if (!A || (aInv === bInv && ai === bi)) return false;
  if (!fits(bInv, bi, A) || !fits(aInv, ai, B)) return false;
  if (B && B.id === A.id && (ITEMS[A.id].s || 1) > 1 && (A.q || 0) === (B.q || 0)) {
    const max = ITEMS[A.id].s;
    const t = Math.min(A.n, max - B.n);
    B.n += t; A.n -= t;
    if (A.n <= 0) aInv.s[ai] = null;
    else if (t === 0) { aInv.s[ai] = B; bInv.s[bi] = A; }
  } else { aInv.s[ai] = B; bInv.s[bi] = A; }
  return true;
}

export function costText(cost, inv) {
  return Object.keys(cost).map((k) => {
    const ok = !inv || inv.count(k) >= cost[k];
    return `<span class="${ok ? 'ok' : 'no'}">${ITEMS[k].i} ${cost[k]} ${ITEMS[k].n}</span>`;
  }).join(' ');
}
