// video-maker : petites images rendues avec le moteur Remotion de l'usine (sans voix, sans crédits).
//   node remotion.mjs <dossier usine> planche <slug> <dossier de sortie>
//      → une image JPEG par plan de public/rendu/<slug>/video.json (même choix d'image que la planche de contrôle)
//   node remotion.mjs <dossier usine> personnage <id> <dossier de sortie> [appli]
//      → une image du personnage seul, qui salue
// Les modules Remotion sont ceux de usine/node_modules (rien à installer en plus).
// Lignes lisibles par video-maker : « ETAPE … », « PROGRESSION i/n », « IMAGE fichier », « RESULTAT {json} ».
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const [usine, mode, cible, sortie, appliArg] = process.argv.slice(2);
if (!usine || !mode || !cible || !sortie) {
  console.error("Usage : node remotion.mjs <usine> planche <slug> <sortie> | personnage <id> <sortie> [appli]");
  process.exit(1);
}
const exiger = createRequire(path.join(usine, "package.json"));
const charger = async (nom) => {
  const m = await import(pathToFileURL(exiger.resolve(nom)).href);
  return m.bundle || m.renderStill ? m : m.default ?? m;
};
const { bundle } = await charger("@remotion/bundler");
const { renderStill, selectComposition } = await charger("@remotion/renderer");
const browserExecutable = process.env.REMOTION_CHROME || null;

const preparer = async () => {
  console.log("ETAPE Préparation du moteur Remotion…");
  return bundle({ entryPoint: path.join(usine, "src", "index.ts"), publicDir: path.join(usine, "public") });
};

fs.mkdirSync(sortie, { recursive: true });

if (mode === "planche") {
  const fichier = path.join(usine, "public", "rendu", cible, "video.json");
  if (!fs.existsSync(fichier)) throw new Error(`Vidéo non préparée : ${fichier} introuvable`);
  const video = JSON.parse(fs.readFileSync(fichier, "utf8"));
  const serveUrl = await preparer();
  const inputProps = { video };
  const comp = await selectComposition({ serveUrl, id: "Video-9x16", inputProps, browserExecutable });
  const plans = video.plans.filter((p) => p.f - p.d > 0.4);
  for (const f of fs.readdirSync(sortie)) if (/\.jpe?g$/i.test(f)) fs.rmSync(path.join(sortie, f));
  const images = [];
  console.log(`ETAPE Rendu de ${plans.length} image(s)`);
  for (let i = 0; i < plans.length; i++) {
    const p = plans[i];
    const frame = Math.min(comp.durationInFrames - 1, Math.round(((p.d + p.f) / 2 + 0.6) * video.fps));
    const nom = `p${String(i).padStart(2, "0")}.jpeg`;
    await renderStill({ serveUrl, composition: comp, inputProps, frame, output: path.join(sortie, nom), browserExecutable, scale: 0.3, imageFormat: "jpeg" });
    images.push({ fichier: nom, d: p.d, f: p.f, bloc: p.bloc ?? null, titre: p.titre ?? null, repliques: p.repliques });
    console.log(`PROGRESSION ${i + 1}/${plans.length}`);
    console.log(`IMAGE ${nom}`);
  }
  fs.writeFileSync(path.join(sortie, "planche.json"), JSON.stringify({ slug: cible, cree: Date.now(), duree: video.duree, synthetique: video.repliques.every((r) => r.synth), images }, null, 1));
  console.log("RESULTAT " + JSON.stringify({ images: images.length }));
} else if (mode === "personnage") {
  // une vidéo d'une seconde et demie : le personnage seul, qui salue en souriant
  const projets = path.join(usine, "..", "projets");
  const appli = appliArg || fs.readdirSync(projets).find((d) => fs.existsSync(path.join(projets, d, "marque.json")));
  const marque = JSON.parse(fs.readFileSync(path.join(projets, appli, "marque.json"), "utf8"));
  const pub = path.join(usine, "public", "projets", appli);
  fs.mkdirSync(pub, { recursive: true });
  const logo = path.join(projets, appli, marque.logo);
  if (fs.existsSync(logo) && !fs.existsSync(path.join(pub, marque.logo))) fs.copyFileSync(logo, path.join(pub, marque.logo));
  const fps = 30, duree = 2;
  const video = {
    version: 1, slug: `personnage-${cible}`, titre: cible, appli, fps, duree,
    personnages: { droite: cible },
    marque: { id: appli, ...marque, logo: `projets/${appli}/${marque.logo}` },
    repliques: [{ qui: cible, pose: "salut", expr: "sourire", texte: "Bonjour !", d: 0.2, f: 1.8, mots: [{ t: "Bonjour", d: 0.2, f: 1.0 }, { t: "!", d: 1.0, f: 1.8 }] }],
    plans: [{ d: 0, f: duree, repliques: [0] }],
    bouche: new Array(duree * fps).fill(0),
    audio: {},
    medias: `projets/${appli}`,
    meta: {},
  };
  const serveUrl = await preparer();
  const inputProps = { video };
  const comp = await selectComposition({ serveUrl, id: "Video-9x16", inputProps, browserExecutable });
  const nom = `${cible}.jpeg`;
  await renderStill({ serveUrl, composition: comp, inputProps, frame: 40, output: path.join(sortie, nom), browserExecutable, scale: 0.4, imageFormat: "jpeg" });
  console.log("PROGRESSION 1/1");
  console.log("RESULTAT " + JSON.stringify({ image: nom }));
} else {
  console.error(`Mode inconnu : ${mode}`);
  process.exit(1);
}
