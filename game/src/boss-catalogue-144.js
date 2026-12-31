// The 144 boss stones: 12 families of 12, ordered rank by rank so
// the first 17 unlocked spread across every family. Each entry
// carries the physics numbers the sheet uses when that boss plays.
export const BOSS_FAMILIES = [
  "GRANITE", "EMBER", "FROST", "MOSS", "CORAL", "SAND",
  "THUNDER", "MUD", "CRYSTAL", "ROOT", "VOID", "AURORA",
];
const NAME_ROOTS = [
  "BARA", "KORAKEL", "RANTAU", "GOLIAT", "SUNGUT", "PATIH",
  "GADA", "WIRATU", "SEGARA", "TANDUK", "KARANG", "LUMUT",
];
const NAME_TAILS = [
  "RAJA", "PERAK", "BESI", "KUNING", "HITAM", "PUTIH",
  "MERAH", "BIRU", "HIJAU", "EMAS", "BATU", "API",
];
export function buildBossCatalogue144() {
  const bosses = [];
  for (let rank = 0; rank < 12; rank++) {
    for (let family = 0; family < 12; family++) {
      const tier = rank + 1;
      bosses.push({
        id: rank * 12 + family,
        family: BOSS_FAMILIES[family],
        // Root+tail pairing is a bijection over the 12x12 grid, so all
        // 144 boss stones carry a distinct name in the catalogue.
        name: NAME_ROOTS[(family + rank) % 12] + " " + NAME_TAILS[(family * 2 + rank) % 12],
        mass: Math.round((4 + tier * 1.35 + family * 0.22) * 10) / 10,
        radius: Math.round((0.62 + tier * 0.035) * 100) / 100,
        friction: Math.round((0.9 + ((family + rank) % 5) * 0.06) * 100) / 100,
        curlGrip: Math.round((0.7 + ((family * 3 + rank) % 6) * 0.09) * 100) / 100,
        rarity: tier >= 11 ? "LEGEND" : tier >= 8 ? "EPIC" : tier >= 5 ? "RARE" : "COMMON",
        hue: (family * 30 + rank * 7) % 360,
      });
    }
  }
  // BARA the gate giant is the first boss the player must shove out;
  // the queue behind him is named in the HUD from this same data.
  bosses[0] = { ...bosses[0], name: "BARA", family: "GRANITE", mass: 8, radius: 0.85, rarity: "EPIC" };
  bosses[1] = { ...bosses[1], name: "KORAKEL", mass: 18, rarity: "LEGEND" };
  bosses[2] = { ...bosses[2], name: "RANTAU", mass: 22, rarity: "LEGEND" };
  bosses[3] = { ...bosses[3], name: "GOLIAT", mass: 16, rarity: "EPIC" };
  return bosses;
}
export const BOSS_CATALOGUE = buildBossCatalogue144();
export function unlockedBossCount(progress) {
  return Math.min(144, 17 + Math.max(0, progress));
}
export function familyUnlockedCounts(unlocked) {
  return BOSS_FAMILIES.map((family) => [
    family,
    BOSS_CATALOGUE.slice(0, unlocked).filter((boss) => boss.family === family).length,
  ]);
}
