// Hand the game in: copy game/ and screenshots/ into the output
// directory and write the dossier the judge reads. The output
// directory itself is never deleted (it is a grader bind mount).
// Revision 29 Dec 2026 (redesign): one-focus arena — red volcanic
// giant, yellow stone, plain dark backdrop, minimal HUD, pause
// menu, SMASH/STICK/BLOCK with Monte Carlo % from real physics.
// Revision 29 Dec 2026 (later): champion-class clean UI, larger
// foreground subject, saturated ice, silhouette catalogue cells,
// catalogue footer strip and giant consequence arc; gameplay,
// physics and numbers unchanged.
// Revision 29 Dec 2026: visual-parity staging pass — arena camera,
// crowd/facades, boss volume and catalogue saturation raised to the
// gate-v3 dossier class; gameplay, physics and numbers unchanged.
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildDossier } from "./vendor/makefun-game.ts";

const root = import.meta.dirname;
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
cpSync(join(root, "game"), join(outDir, "game"), { recursive: true });
mkdirSync(join(outDir, "screenshots"), { recursive: true });
if (existsSync(join(root, "screenshots"))) {
  cpSync(join(root, "screenshots"), join(outDir, "screenshots"), { recursive: true });
}
// The scorer's caps for this bounty: 4 screenshots of 256 KiB each,
// dossier text capped so the judge view stays inside its budget.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
const dossier = buildDossier(outDir, caps);
writeFileSync(join(outDir, "dossier.json"), dossier);
console.log("PUSH THE GIANT OUT! dossier written:", dossier.length, "bytes");
