import fs from "node:fs";
import path from "node:path";
import { commandeNode, lancerProgramme } from "./processus";
import { DONNEES, RACINE_APPLI, chemins, envSupplementaires, lireConfig } from "./config";
import { ajouterTache, envOutils, journalTache, type Etape } from "./taches";
import { dossierScript, fichierScript, infoScript, nomLibre, type DossierScript } from "./scripts";
import { nettoyer } from "./cles";

export type Moteur = "defaut" | "elevenlabs" | "gemini" | "hors-ligne";
const drapeau = (m: Moteur) => (m === "elevenlabs" ? ["--elevenlabs"] : m === "gemini" ? ["--gemini"] : m === "hors-ligne" ? ["--hors-ligne"] : []);
const FORMATS = ["9x16", "1x1", "16x9"];

const outil = (nom: string) => path.join(chemins().outils, nom);
const aide = (nom: string) => path.join(RACINE_APPLI, "outils-usine", nom);
export const dossierApercu = (slug: string) => path.join(DONNEES, "apercus", path.basename(slug));
export const dossierPersonnages = () => path.join(DONNEES, "personnages");

const nbRepliques = (f: string) =>
  fs.readFileSync(f, "utf8").split(/\r?\n/).filter((l) => /^\s*[A-Za-zÀ-ÿ][\wÀ-ÿ-]*\s*(\([^)]*\))?\s*:\s*\S/.test(l) && !/^\s*(appli|titre|invite|hote|musique|langue|slug)\s*:/i.test(l)).length;

const infos = (dossier: DossierScript, nom: string) => {
  const f = fichierScript(dossier, nom);
  if (!fs.existsSync(f)) throw new Error(`Script introuvable : ${nom}`);
  const i = infoScript(dossier, nom);
  return { f, i, script: { dossier, nom, slug: i.slug, appli: i.appli } };
};

/** Aperçu sans crédits : vidéo préparée hors ligne, puis une image par plan. */
export const lancerApercu = (dossier: DossierScript, nom: string) => {
  const { f, i, script } = infos(dossier, nom);
  const etapes: Etape[] = [
    { libelle: "Préparation sans voix (hors ligne)", args: [outil("video.mjs"), f, "--sans-rendu", "--hors-ligne"], cwd: chemins().usine, analyse: "video", sansRendu: true, totalRepliques: [nbRepliques(f)], poids: 1 },
    { libelle: "Planche d'images", args: [aide("remotion.mjs"), chemins().usine, "planche", i.slug, dossierApercu(i.slug)], cwd: chemins().usine, analyse: "remotion", poids: 4 },
  ];
  return ajouterTache({ type: "apercu", titre: `Aperçu — ${i.titre}`, script, etapes });
};

/** Voix seulement (ElevenLabs / Gemini) : les répliques déjà en cache ne coûtent rien. */
export const lancerVoix = (dossier: DossierScript, nom: string, moteur: Moteur) => {
  const { f, i, script } = infos(dossier, nom);
  const etapes: Etape[] = [
    { libelle: "Génération des voix", args: [outil("video.mjs"), f, "--sans-rendu", ...drapeau(moteur)], cwd: chemins().usine, analyse: "video", sansRendu: true, totalRepliques: [nbRepliques(f)] },
  ];
  return ajouterTache({ type: "voix", titre: `Voix — ${i.titre}`, script, etapes });
};

/** Rendu des MP4 (+ miniature, planche de contrôle, post.txt). */
export const lancerRendu = (dossier: DossierScript, nom: string, formats: string[], moteur: Moteur, ranger: boolean) => {
  const { f, i, script } = infos(dossier, nom);
  const fm = formats.filter((x) => FORMATS.includes(x));
  if (!fm.length) throw new Error("Choisis au moins un format");
  const etapes: Etape[] = [
    { libelle: `Rendu ${fm.join(", ")}`, args: [outil("video.mjs"), f, "--formats", fm.join(","), ...drapeau(moteur)], cwd: chemins().usine, analyse: "video", formats: fm, totalRepliques: [nbRepliques(f)], poids: 20 },
  ];
  if (ranger && dossier === "a-faire" && moteur !== "hors-ligne")
    etapes.push({
      libelle: "Rangement du script dans faits/",
      poids: 0.01,
      fonction: (t) => {
        const dest = nomLibre("faits", nom);
        fs.renameSync(f, path.join(dossierScript("faits"), dest));
        if (t.script) { t.script.dossier = "faits"; t.script.nom = dest; }
        journalTache(t, `Script rangé : scripts/faits/${dest}`);
      },
    });
  return ajouterTache({ type: "rendu", titre: `Rendu — ${i.titre}`, script, etapes });
};

/** Tout le lot (lot.mjs) : tous les scripts de a-faire, rangés ensuite dans faits/ par l'usine. */
export const lancerLot = (formats: string[], moteur: Moteur) => {
  const dir = dossierScript("a-faire");
  const scripts = fs.existsSync(dir) ? fs.readdirSync(dir).filter((x) => /\.(md|txt)$/i.test(x)).sort() : [];
  if (!scripts.length) throw new Error("Aucun script dans scripts/a-faire/");
  const fm = formats.filter((x) => FORMATS.includes(x));
  const args = [outil("lot.mjs"), ...(fm.length && fm.length < 3 ? ["--formats", fm.join(",")] : []), ...drapeau(moteur)];
  const etapes: Etape[] = [
    { libelle: `Lot de ${scripts.length} script(s)`, args, cwd: chemins().usine, analyse: "lot", formats: fm.length ? fm : FORMATS, totalRepliques: scripts.map((s) => nbRepliques(path.join(dir, s))) },
  ];
  return ajouterTache({ type: "lot", titre: `Lot — ${scripts.length} vidéo(s)`, etapes });
};

/** Image d'un personnage (Remotion, sans voix). */
export const lancerPersonnage = (id: string) => {
  const etapes: Etape[] = [
    { libelle: `Image de ${id}`, args: [aide("remotion.mjs"), chemins().usine, "personnage", id.replace(/[^a-z0-9_]/gi, ""), dossierPersonnages()], cwd: chemins().usine, analyse: "remotion" },
  ];
  return ajouterTache({ type: "personnage", titre: `Personnage — ${id}`, etapes });
};

/** État du cache des voix pour un script (aucun appel réseau). */
export const etatCache = (fichier: string, moteur: Moteur) =>
  new Promise<unknown>((ok, ko) => {
    const c = lireConfig();
    const m = moteur === "gemini" ? "gemini" : moteur === "elevenlabs" ? "elevenlabs" : "";
    const p = lancerProgramme(commandeNode(c.node), [aide("cache.mjs"), chemins(c).usine, fichier, ...(m ? [m] : [])], { cwd: chemins(c).usine, env: envOutils(), windowsHide: true });
    let out = "", err = "";
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    p.on("error", (e) => ko(e));
    p.on("close", () => {
      const l = out.split(/\r?\n/).find((x) => x.startsWith("RESULTAT "));
      if (l) ok(JSON.parse(l.slice(9)));
      else ko(new Error(nettoyer(err.trim().split(/\r?\n/).slice(-3).join(" ")) || "Vérification du cache impossible"));
    });
  });

/** Ouvre un dossier dans l'Explorateur Windows (ignoré ailleurs). */
export const ouvrirDossier = (dossier: string) => {
  if (process.platform !== "win32") return false;
  if (!fs.existsSync(dossier)) throw new Error("Dossier introuvable");
  lancerProgramme("explorer.exe", [dossier], { detached: true, stdio: "ignore", windowsHide: false }).unref();
  return true;
};

/** Teste la commande node configurée. */
export const versionNode = () =>
  new Promise<string>((ok) => {
    const c = lireConfig();
    const p = lancerProgramme(commandeNode(c.node), ["--version"], { env: { ...process.env, ...envSupplementaires(c) } as NodeJS.ProcessEnv, windowsHide: true });
    let out = "";
    p.stdout.on("data", (d) => (out += d));
    p.on("error", () => ok(""));
    p.on("close", () => ok(out.trim()));
  });
