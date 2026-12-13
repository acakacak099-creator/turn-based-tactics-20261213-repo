// Hand-in program: copy game/ and screenshots/ to the output directory and
// write dossier.json with the kit's buildDossier, byte for byte.
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repo = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(out, { recursive: true });
for (const entry of readdirSync(out)) {
  rmSync(join(out, entry), { recursive: true, force: true });
}
cpSync(join(repo, "game"), join(out, "game"), { recursive: true });
cpSync(join(repo, "screenshots"), join(out, "screenshots"), { recursive: true });
const dossier = buildDossier(out, { text_max_bytes: 163840 });
writeFileSync(join(out, "dossier.json"), dossier);
console.log("handed in Ashen Banner:", dossier.length, "byte dossier");
