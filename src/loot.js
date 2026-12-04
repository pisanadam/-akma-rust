// Varil ve sandık ganimet tabloları
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

const BARREL = [
  [5, 'scrap', 2, 5], [3, 'metal_frag', 10, 25], [2, 'cloth', 5, 15], [2, 'rope', 1, 1], [1, 'tarp', 1, 1],
  [1.2, 'gears', 1, 1], [1, 'sewing', 1, 1], [1, 'pipe', 1, 1], [0.7, 'spring', 1, 1], [1, 'blade', 1, 1],
  [1, 'charcoal', 10, 30], [0.6, 'can_beans', 1, 1],
];
const CRATE = [
  [4, 'scrap', 5, 12], [3, 'metal_frag', 20, 50], [2, 'bandage', 1, 2], [2, 'arrow', 5, 12], [2, 'can_beans', 1, 2],
  [2, 'water_bottle', 1, 1], [1.5, 'gears', 1, 2], [1.5, 'pipe', 1, 2], [1.2, 'spring', 1, 1], [1.2, 'sewing', 1, 2],
  [1, 'blade', 1, 1], [1, 'rope', 1, 2], [1, 'tarp', 1, 1], [0.8, 'gunpowder', 10, 30], [0.6, 'medkit', 1, 1],
  [0.5, 'hatchet_metal', 1, 1], [0.5, 'pickaxe_metal', 1, 1], [0.6, 'bow', 1, 1], [0.5, 'machete', 1, 1],
  [0.5, 'hide_vest', 1, 1], [0.4, 'metal_mask', 1, 1], [0.35, 'pistol', 1, 1], [0.8, 'ammo_pistol', 6, 16], [0.2, 'shotgun', 1, 1], [0.5, 'ammo_shell', 4, 8], [0.12, 'rifle', 1, 1], [0.4, 'ammo_rifle', 3, 8],
];
export const LOOT = { barrel: [BARREL, 2, 3], crate: [CRATE, 2, 4], elite: [CRATE, 4, 6] };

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
