// Fabrique une vidéo complète à partir d'un script texte.
//   npm run video -- ../scripts/a-faire/exemple-001-la-tontine.md
//   options : --formats 9x16,1x1,16x9   --hors-ligne (sans voix, gratuit)   --sans-musique
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { DOSSIERS, RACINE, USINE, chargerEnv, ecrireWav, log } from "./commun.mjs";
import { preparerVideo, utiliserDossierVoix } from "./voix.mjs";
import { effets, musique } from "./musique.mjs";

const FORMATS = { "9x16": "Video-9x16", "1x1": "Video-1x1", "16x9": "Video-16x9" };

export const options = (argv) => {
  chargerEnv();
  // moteur par défaut : MOTEUR_VOIX dans .env (elevenlabs ou gemini)
  const o = { fichiers: [], formats: ["9x16", "1x1", "16x9"], moteur: (process.env.MOTEUR_VOIX || "elevenlabs").toLowerCase(), musique: true };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--formats") o.formats = argv[++i].split(",").map((s) => s.trim());
    else if (a === "--hors-ligne") o.moteur = "hors-ligne";
    else if (a === "--piper") o.moteur = "piper";
    else if (a === "--gemini") o.moteur = "gemini";
    else if (a === "--elevenlabs") o.moteur = "elevenlabs";
    else if (a === "--voix-dossier") { o.moteur = "fichiers"; o.voixDossier = path.resolve(process.cwd(), argv[++i]); }
    else if (a === "--sans-musique") o.musique = false;
    else if (a === "--sans-rendu") o.sansRendu = true;
    else {
      // accepte un chemin, ou juste le nom d'un script de scripts/a-faire/
      let f = path.resolve(process.cwd(), a);
      if (!fs.existsSync(f)) for (const c of [a, `${a}.md`]) if (fs.existsSync(path.join(DOSSIERS.aFaire, c))) f = path.join(DOSSIERS.aFaire, c);
      o.fichiers.push(f);
    }
  }
  return o;
};

let serveUrl = null;
const paquet = async () => {
  if (!serveUrl) {
    log("préparation du moteur (une fois)…");
    serveUrl = await bundle({ entryPoint: path.join(USINE, "src", "index.ts"), publicDir: DOSSIERS.public });
  }
  return serveUrl;
};

const postTexte = (video) => {
  const accroche = video.repliques[0]?.texte ?? "";
  const en = video.meta?.langue === "en";
  const tags = ((en && video.marque.hashtags_en) || video.marque.hashtags || []).join(" ");
  return [
    `${video.titre}`,
    "",
    accroche,
    "",
    `👉 ${video.marque.url}`,
    "",
    tags,
    "",
    en ? "— LinkedIn / X version —" : "— Variante LinkedIn / X —",
    `${accroche} ${video.repliques.slice(1, 3).map((r) => r.texte).join(" ")}`,
    en ? `I built it for exactly this: ${video.marque.nom}, at ${video.marque.url}` : `Je l'ai construit pour ça : ${video.marque.nom}, sur ${video.marque.url}`,
  ].join("\n");
};

export const fabriquer = async (fichier, o) => {
  chargerEnv();
  const debut = Date.now();
  if (o.voixDossier) utiliserDossierVoix(o.voixDossier);
  const { video, slug, dossierRendu } = await preparerVideo(fichier, { moteur: o.moteur });
  log(`« ${video.titre} » : ${video.duree.toFixed(1)} s, ${video.repliques.length} répliques, ${video.plans.length} plans`);

  // musique + effets
  const style = video.meta?.musique || video.marque.musique || "calme";
  if (o.musique && style !== "aucune") {
    const parle = (t) => video.repliques.some((r) => t >= r.d && t <= r.f);
    const m = musique(video.duree, { style, voixActive: parle, graine: slug.length });
    ecrireWav(path.join(dossierRendu, "musique.wav"), m.x, m.sr);
    video.audio.musique = `rendu/${slug}/musique.wav`;
  }
  const changements = video.plans.filter((p) => p.bloc).map((p) => p.d + 0.25).filter((t) => t > 0.4);
  const s = effets(video.duree, changements);
  ecrireWav(path.join(dossierRendu, "sfx.wav"), s.x, s.sr);
  video.audio.sfx = `rendu/${slug}/sfx.wav`;

  fs.writeFileSync(path.join(dossierRendu, "video.json"), JSON.stringify(video));
  fs.writeFileSync(path.join(USINE, "src", "apercu.json"), JSON.stringify(video));
  if (o.sansRendu) {
    log("vidéo préparée (aperçu dans le Studio : npm run studio)");
    return null;
  }

  const sortie = path.join(DOSSIERS.exports, video.appli, slug);
  fs.mkdirSync(sortie, { recursive: true });
  const url = await paquet();
  const browserExecutable = process.env.REMOTION_CHROME || null;
  const inputProps = { video };

  for (const f of o.formats) {
    const id = FORMATS[f];
    if (!id) throw new Error(`Format inconnu : ${f} (9x16, 1x1, 16x9)`);
    const composition = await selectComposition({ serveUrl: url, id, inputProps, browserExecutable });
    const out = path.join(sortie, `${slug}-${f}.mp4`);
    let dernier = -10;
    await renderMedia({
      serveUrl: url, composition, inputProps, browserExecutable, codec: "h264", crf: 20, outputLocation: out, audioBitrate: "192k",
      onProgress: ({ progress }) => { const p = Math.round(progress * 100); if (p >= dernier + 10) { dernier = p; process.stdout.write(`  ${f} ${p} %\r`); } },
    });
    log(`${f} → ${path.relative(RACINE, out)}`);
  }

  // miniature + planche de contrôle (une image par plan) à partir du 9:16 — un échec ici ne gâche pas les MP4
  try {
  const comp = await selectComposition({ serveUrl: url, id: "Video-9x16", inputProps, browserExecutable });
  const plans = video.plans.filter((p) => p.f - p.d > 0.4);
  const imgDossier = path.join(dossierRendu, "planche");
  fs.rmSync(imgDossier, { recursive: true, force: true });
  fs.mkdirSync(imgDossier, { recursive: true });
  const images = [];
  for (let i = 0; i < plans.length; i++) {
    const frame = Math.min(comp.durationInFrames - 1, Math.round(((plans[i].d + plans[i].f) / 2 + 0.6) * video.fps));
    const nom = `p${String(i).padStart(2, "0")}.jpeg`;
    await renderStill({ serveUrl: url, composition: comp, inputProps, frame, output: path.join(imgDossier, nom), browserExecutable, scale: 0.3, imageFormat: "jpeg" });
    images.push(`rendu/${slug}/planche/${nom}`);
    if (i === Math.min(1, plans.length - 1)) await renderStill({ serveUrl: url, composition: comp, inputProps, frame, output: path.join(sortie, "miniature.png"), browserExecutable });
  }
  // les images de la planche viennent d'être créées : il faut un paquet qui les contient
  const urlPlanche = await bundle({ entryPoint: path.join(USINE, "src", "index.ts"), publicDir: DOSSIERS.public });
  const planche = await selectComposition({ serveUrl: urlPlanche, id: "Planche", inputProps: { images, colonnes: 6 }, browserExecutable });
  await renderStill({ serveUrl: urlPlanche, composition: planche, inputProps: { images, colonnes: 6 }, output: path.join(sortie, "controle.jpg"), browserExecutable, imageFormat: "jpeg" });
  } catch (e) {
    console.error(`(miniature / planche non générées : ${e.message.split("\n")[0]})`);
  }
  fs.writeFileSync(path.join(sortie, "post.txt"), postTexte(video));
  log(`terminé en ${Math.round((Date.now() - debut) / 1000)} s → ${path.relative(RACINE, sortie)}`);
  return sortie;
};

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("video.mjs")) {
  const o = options(process.argv.slice(2));
  if (!o.fichiers.length) {
    console.log("Usage : npm run video -- <script.md> [--formats 9x16] [--hors-ligne]");
    process.exit(1);
  }
  for (const f of o.fichiers) await fabriquer(f, o);
}
