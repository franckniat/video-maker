// video-maker : indique, pour chaque réplique d'un script, si la voix est déjà dans le cache de l'usine
// (donc gratuite) ou si elle partira chez ElevenLabs / Gemini.
//   node cache.mjs <dossier usine> <script.md> [elevenlabs|gemini]
// Dernière ligne de sortie : « RESULTAT {json} ». N'appelle aucune API.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [usine, script, moteurArg] = process.argv.slice(2);
const imp = (f) => import(pathToFileURL(path.join(usine, "outils", f)).href);
const { chargerEnv, lireMarque } = await imp("commun.mjs");
const { lireScript } = await imp("script.mjs");
const crypto = await import("node:crypto");
const v = await imp("voix.mjs");
const { DOSSIERS } = await imp("commun.mjs");

// voix.mjs exporte ces fonctions depuis la version livrée avec video-maker ;
// sinon (ancienne usine), même calcul recopié ici.
const EL_EMOTION = { sourire: "smiling", surpris: "surprised", serieux: "sincere, calm", neutre: "", reflechit: "thoughtful", pouce: "enthusiastic", salut: "warm", explique: "explaining, friendly", pointe: "explaining", repos: "" };
const voix = {
  MODELE: v.MODELE ?? (() => process.env.ELEVENLABS_MODELE || "eleven_multilingual_v2"),
  avecBalises: v.avecBalises ?? (() => /v3|v4/.test(process.env.ELEVENLABS_MODELE || "eleven_multilingual_v2")),
  baliseEL: v.baliseEL ?? ((pose, expr) => `[${[...new Set([EL_EMOTION[pose], EL_EMOTION[expr], "warm"].filter(Boolean).join(", ").split(", "))].join(", ")}]`),
  cheminCache: v.cheminCache ?? ((moteur, texte, ligne) => {
    const modele = moteur === "gemini" ? process.env.GEMINI_MODELE || "gemini-3.8-flash-tts" : process.env.ELEVENLABS_MODELE || "eleven_multilingual_v2";
    const cle = crypto.createHash("sha1").update([moteur, ligne, modele, texte].join("|")).digest("hex").slice(0, 16);
    return path.join(DOSSIERS.cache, "voix", `${cle}.json`);
  }),
};

chargerEnv();
const moteur = (moteurArg || process.env.MOTEUR_VOIX || "elevenlabs").toLowerCase();
const { meta, elements, erreurs } = lireScript(script);
const res = { moteur, modele: moteur === "gemini" ? process.env.GEMINI_MODELE || "gemini-3.8-flash-tts" : voix.MODELE(), erreurs, repliques: [] };
let marque = {};
try { if (meta.appli) marque = lireMarque(meta.appli.toLowerCase()).marque; } catch (e) { res.erreurs.push(e.message); }
let n = 0;
for (const el of elements) {
  if (el.type !== "replique") continue;
  n++;
  let ligne = null, manque = null;
  if (moteur === "gemini") ligne = `gemini:${el.qui}:${el.expr}:${el.pose}`;
  else {
    const v = process.env[`VOIX_${el.qui.toUpperCase()}`] || marque.voix?.[el.qui];
    if (!v) manque = `VOIX_${el.qui.toUpperCase()}`;
    else ligne = voix.avecBalises() ? `${v}|${voix.baliseEL(el.pose, el.expr)}` : v;
  }
  const enCache = ligne ? fs.existsSync(voix.cheminCache(moteur, el.dit, ligne)) : false;
  res.repliques.push({ n, ligne: el.ligne, qui: el.qui, dit: el.dit, caracteres: el.dit.length, enCache, voixManquante: manque });
}
res.total = res.repliques.length;
res.enCache = res.repliques.filter((r) => r.enCache).length;
res.caracteresAGenerer = res.repliques.filter((r) => !r.enCache).reduce((s, r) => s + r.caracteres, 0);
console.log("RESULTAT " + JSON.stringify(res));
