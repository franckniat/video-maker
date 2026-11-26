// Vérifie les scripts avant de dépenser des crédits ElevenLabs.
//   npm run verifier            (tous les scripts de scripts/a-faire/)
//   npm run verifier -- mon-script.md
import fs from "node:fs";
import path from "node:path";
import { DOSSIERS, chargerEnv, lireMarque } from "./commun.mjs";
import { lireScript } from "./script.mjs";

chargerEnv();
const args = process.argv.slice(2);
const fichiers = args.length
  ? args.map((a) => path.resolve(process.cwd(), a))
  : fs.existsSync(DOSSIERS.aFaire) ? fs.readdirSync(DOSSIERS.aFaire).filter((f) => /\.(md|txt)$/i.test(f)).map((f) => path.join(DOSSIERS.aFaire, f)) : [];
let ko = 0, caracteres = 0;
for (const f of fichiers) {
  const { meta, elements, erreurs } = lireScript(f);
  const pb = [...erreurs];
  if (meta.appli) {
    try {
      const { dossier } = lireMarque(meta.appli.toLowerCase());
      for (const e of elements.filter((x) => x.type === "bloc" && ["photo", "telephone", "ecran"].includes(x.bloc))) {
        for (const mot of e.arg.split(/[\s|]+/).map((m) => m.split("#")[0])) {
          if (/\.(png|jpe?g|webp)$/i.test(mot) && !["captures", "photos"].some((s) => fs.existsSync(path.join(dossier, s, mot)))) pb.push(`Ligne ${e.ligne} : image introuvable « ${mot} » (à mettre dans projets/${meta.appli}/captures/)`);
        }
      }
    } catch (e) { pb.push(e.message); }
  }
  const avecGemini = (process.env.MOTEUR_VOIX || "").toLowerCase() === "gemini";
  if (avecGemini && !process.env.GEMINI_API_KEY) pb.push("GEMINI_API_KEY manquante dans .env (MOTEUR_VOIX=gemini)");
  for (const qui of new Set(elements.filter((e) => e.type === "replique").map((e) => e.qui))) {
    if (!avecGemini && !process.env[`VOIX_${qui.toUpperCase()}`]) pb.push(`Voix manquante : ajoute VOIX_${qui.toUpperCase()}=… dans .env (ou rends avec --hors-ligne)`);
  }
  const n = elements.filter((e) => e.type === "replique").reduce((s, e) => s + e.dit.length, 0);
  caracteres += n;
  const nom = path.basename(f);
  if (pb.length) { ko++; console.log(`✗ ${nom}\n  - ${pb.join("\n  - ")}`); }
  else console.log(`✓ ${nom} — ${elements.filter((e) => e.type === "replique").length} répliques, ${n} caractères (≈ ${Math.round(n / 14)} s)`);
}
console.log(`\n${fichiers.length} script(s), ${ko} à corriger, ${caracteres} caractères ElevenLabs au total.`);
process.exit(ko ? 1 : 0);
