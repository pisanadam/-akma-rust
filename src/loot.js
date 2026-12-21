// Varil ve sandık ganimet tabloları
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

const BARREL = [
  [5, 'scrap', 2, 5], [3, 'metal_frag', 10, 25], [2, 'cloth', 5, 15], [2, 'rope', 1, 1], [1, 'tarp', 1, 1],
  [1.2, 'gears', 1, 1], [1, 'sewing', 1, 1], [1, 'pipe', 1, 1], [0.7, 'spring', 1, 1], [1, 'blade', 1, 1],
  [1, 'charcoal', 10, 30], [1.2, 'lowgrade', 5, 15], [0.6, 'can_beans', 1, 1], [0.8, 'seed_corn', 2, 4], [0.6, 'seed_pumpkin', 1, 3], [0.6, 'seed_berry', 2, 4], [1.5, 'crude_oil', 5, 15], [0.3, 'blueprint', 1, 1],
  [0.4, 'fuse', 1, 1], [0.3, 'fertilizer', 2, 6],
];
const CRATE = [
  [4, 'scrap', 5, 12], [3, 'metal_frag', 20, 50], [2, 'bandage', 1, 2], [2, 'arrow', 5, 12], [2, 'can_beans', 1, 2],
  [2, 'water_bottle', 1, 1], [1.5, 'gears', 1, 2], [1.5, 'pipe', 1, 2], [1.2, 'spring', 1, 1], [1.2, 'sewing', 1, 2],
  [1, 'blade', 1, 1], [1, 'rope', 1, 2], [0.8, 'seed_corn', 3, 6], [0.6, 'seed_pumpkin', 2, 4], [1, 'tarp', 1, 1], [0.8, 'gunpowder', 10, 30], [0.6, 'medkit', 1, 1],
  [0.5, 'hatchet_metal', 1, 1], [0.5, 'pickaxe_metal', 1, 1], [0.6, 'bow', 1, 1], [0.5, 'machete', 1, 1],
  [0.5, 'hide_vest', 1, 1], [0.4, 'metal_mask', 1, 1], [0.35, 'pistol', 1, 1], [0.8, 'ammo_pistol', 6, 16], [0.2, 'shotgun', 1, 1], [0.5, 'ammo_shell', 4, 8], [0.12, 'rifle', 1, 1], [0.3, 'bomb_can', 1, 2], [0.1, 'satchel', 1, 1], [0.03, 'c4', 1, 1], [0.4, 'ammo_rifle', 3, 8],
  [0.3, 'revolver', 1, 1], [0.3, 'crossbow', 1, 1], [0.12, 'smg', 1, 1], [0.05, 'ak', 1, 1], [0.04, 'sniper', 1, 1], [0.03, 'rocket_launcher', 1, 1], [0.06, 'rocket', 1, 2], [0.3, 'grenade', 1, 2], [0.2, 'beartrap', 1, 1], [0.15, 'landmine', 1, 2],
  [0.5, 'keycard', 1, 1], [0.6, 'lowgrade', 10, 30], [0.4, 'rad_pills', 1, 2], [0.12, 'hazmat', 1, 1],
  [1.4, 'blueprint', 1, 1], [0.6, 'syringe', 1, 2], [0.4, 'molotov', 1, 2], [0.2, 'double_barrel', 1, 1], [0.1, 'semi_rifle', 1, 1], [0.1, 'thompson', 1, 1], [0.12, 'python', 1, 1], [0.03, 'lmg', 1, 1], [0.4, 'crude_oil', 10, 25], [0.4, 'seed_berry', 2, 5], [0.15, 'solar_panel', 1, 1], [0.15, 'battery_small', 1, 1],
  [0.6, 'fuse', 1, 1], [0.25, 'att_silencer', 1, 1], [0.3, 'att_flash', 1, 1], [0.2, 'att_laser', 1, 1], [0.12, 'att_scope', 1, 1], [0.3, 'bucket_helmet', 1, 1], [0.12, 'kevlar_vest', 1, 1], [0.08, 'bomb_suit', 1, 1],
  [0.15, 'dive_tank', 1, 1], [0.12, 'diving_mask', 1, 1], [0.12, 'diving_fins', 1, 1], [0.2, 'horse_shoes', 1, 1],
  [0.5, 'smoke_grenade', 1, 2], [0.3, 'flashbang', 1, 2], [0.15, 'nvg', 1, 1], [0.25, 'binoculars', 1, 1], [0.35, 'ammo_pistol_hv', 6, 14], [0.3, 'ammo_pistol_inc', 6, 14], [0.25, 'ammo_rifle_hv', 4, 10], [0.2, 'ammo_rifle_inc', 4, 10], [0.08, 'ammo_rifle_exp', 3, 6], [0.3, 'ammo_shell_slug', 3, 8], [0.04, 'rocket_hv', 1, 1], [0.3, 'arrow_hv', 5, 10],
];
// batık sandıklar
const UW = [
  [4, 'scrap', 10, 25], [2, 'metal_frag', 30, 60], [1.5, 'dive_tank', 1, 1], [1, 'diving_fins', 1, 1], [1, 'diving_mask', 1, 1], [1.2, 'fuse', 1, 1],
  [1, 'keycard', 1, 1], [1.2, 'blueprint', 1, 1], [1, 'gears', 1, 2], [1, 'pipe', 1, 2], [0.6, 'att_silencer', 1, 1], [0.5, 'att_laser', 1, 1], [0.4, 'att_scope', 1, 1],
  [0.6, 'medkit', 1, 1], [0.6, 'ammo_rifle', 8, 20], [0.3, 'smg', 1, 1], [0.2, 'semi_rifle', 1, 1], [0.1, 'ak', 1, 1], [0.4, 'kevlar_vest', 1, 1], [0.8, 'lowgrade', 20, 40],
];
// elit sandıklar: ek olarak yüksek kaliteli metal
const ELITE = CRATE.concat([[3, 'hqm', 4, 12], [0.12, 'hqm_mask', 1, 1], [0.1, 'hqm_plate', 1, 1], [0.6, 'ammo_rifle_hv', 6, 16], [0.4, 'ammo_rifle_exp', 4, 10]]);
const BANDIT = [
  [3, 'ammo_pistol', 4, 10], [3, 'scrap', 5, 10], [2, 'metal_frag', 15, 30], [2, 'can_beans', 1, 1], [2, 'bandage', 1, 2],
  [1.5, 'cloth', 10, 20], [0.5, 'medkit', 1, 1], [0.3, 'keycard', 1, 1], [1, 'lowgrade', 5, 15], [0.3, 'pistol', 1, 1], [0.6, 'ammo_shell', 2, 6], [0.5, 'water_bottle', 1, 1], [0.4, 'blueprint', 1, 1], [0.4, 'syringe', 1, 1],
];
export const RECYCLE = {
  rope: { cloth: 15 }, tarp: { cloth: 50 }, gears: { scrap: 10, metal_frag: 13 }, blade: { scrap: 2, metal_frag: 15 },
  pipe: { scrap: 5, metal_frag: 5 }, spring: { scrap: 10, metal_frag: 10 }, sewing: { cloth: 10, rope: 1 },
  hatchet_metal: { metal_frag: 35 }, pickaxe_metal: { metal_frag: 60 }, machete: { metal_frag: 25, scrap: 2 },
  pistol: { metal_frag: 35, pipe: 1 }, shotgun: { metal_frag: 50, pipe: 1 }, rifle: { metal_frag: 75, gears: 1 },
  revolver: { metal_frag: 50, pipe: 1 }, smg: { metal_frag: 120, spring: 1 }, ak: { metal_frag: 200, gears: 1, spring: 1 }, sniper: { metal_frag: 160, gears: 1 }, rocket_launcher: { metal_frag: 250, pipe: 2 }, crossbow: { metal_frag: 30, rope: 1 },
  double_barrel: { metal_frag: 60, pipe: 1 }, semi_rifle: { metal_frag: 120, spring: 1 }, thompson: { metal_frag: 120, spring: 1 }, python: { metal_frag: 80, pipe: 1 }, lmg: { metal_frag: 300, gears: 2, spring: 1 }, blueprint: { scrap: 20 },
  metal_mask: { metal_frag: 30 }, metal_plate: { metal_frag: 75 }, door_metal: { metal_frag: 75 },
  att_silencer: { metal_frag: 25, scrap: 5 }, att_flash: { metal_frag: 12, scrap: 5 }, att_laser: { metal_frag: 20, scrap: 15 }, att_scope: { metal_frag: 35, gears: 1 },
  kevlar_vest: { metal_frag: 100, cloth: 20 }, bucket_helmet: { metal_frag: 10 }, bomb_suit: { metal_frag: 60, cloth: 30 }, hqm_mask: { hqm: 7 }, hqm_plate: { hqm: 12 }, door_armored: { hqm: 10 }, nvg: { metal_frag: 50, scrap: 25 }, binoculars: { metal_frag: 25, scrap: 5 }, repair_bench: { metal_frag: 60 },
  dive_tank: { metal_frag: 40, pipe: 1 }, fuse: { scrap: 10, metal_frag: 5 }, shark_fin: { scrap: 15, cloth: 5 },
};
const SCIENTIST = [
  [3, 'ammo_rifle', 6, 16], [2, 'ammo_pistol', 8, 20], [3, 'scrap', 10, 25], [2, 'syringe', 1, 2], [1.5, 'medkit', 1, 1], [1, 'keycard', 1, 1],
  [1, 'blueprint', 1, 1], [0.6, 'smg', 1, 1], [0.4, 'semi_rifle', 1, 1], [0.15, 'ak', 1, 1], [0.8, 'hazmat', 1, 1], [1, 'rad_pills', 1, 2], [1, 'can_beans', 1, 2], [0.8, 'hqm', 1, 4], [0.4, 'smoke_grenade', 1, 1], [0.4, 'flashbang', 1, 1], [0.8, 'ammo_rifle_hv', 4, 10], [0.15, 'nvg', 1, 1],
];
export const LOOT = { scientist: [SCIENTIST, 2, 4], bandit: [BANDIT, 2, 3], barrel: [BARREL, 2, 3], crate: [CRATE, 2, 4], elite: [ELITE, 4, 6], uw: [UW, 3, 5] };

export function rollLoot(kind) {
  const [table, a, b] = LOOT[kind];
  const out = [];
  const tot = table.reduce((s, r) => s + r[0], 0);
  const n = R(a, b);
  for (let k = 0; k < n; k++) {
    let x = Math.random() * tot;
    for (const r of table) { x -= r[0]; if (x <= 0) { out.push([r[1], R(r[2], r[3])]); break; } }
  }
  if (kind === 'barrel') out.push(['scrap', R(1, 3)]);
  return out;
}
