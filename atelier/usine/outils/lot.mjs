// Fabrique toutes les vidéos de scripts/a-faire/, puis range chaque script dans scripts/faits/.
//   npm run lot            (options identiques à npm run video : --formats, --hors-ligne…)
import fs from "node:fs";
import path from "node:path";
import { DOSSIERS, log } from "./commun.mjs";
import { fabriquer, options } from "./video.mjs";

const o = options(process.argv.slice(2));
const scripts = fs.existsSync(DOSSIERS.aFaire) ? fs.readdirSync(DOSSIERS.aFaire).filter((f) => /\.(md|txt)$/i.test(f)).sort() : [];
if (!scripts.length) {
  log("Rien à faire : dépose des scripts dans scripts/a-faire/");
  process.exit(0);
}
log(`${scripts.length} script(s) à fabriquer`);
fs.mkdirSync(DOSSIERS.faits, { recursive: true });
const ratees = [];
for (const s of scripts) {
  const f = path.join(DOSSIERS.aFaire, s);
  try {
    await fabriquer(f, o);
    if (o.moteur !== "hors-ligne") fs.renameSync(f, path.join(DOSSIERS.faits, s));
  } catch (e) {
    ratees.push(s);
    console.error(`✗ ${s} : ${e.message}`);
  }
}
log(ratees.length ? `Terminé avec ${ratees.length} échec(s) : ${ratees.join(", ")}` : "Tout est fabriqué.");
