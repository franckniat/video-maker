import fs from "node:fs";
import path from "node:path";

/** Réglages de video-maker (fichier video-maker.config.json à la racine de l'appli). */
export type Config = {
  /** Dossier de l'atelier (contient usine/, projets/, scripts/, exports/). Vide = le dossier « atelier » livré avec video-maker. */
  dossierMontages: string;
  /** Commande ou chemin de node.exe. */
  node: string;
  /** Lignes NOM=valeur ajoutées à l'environnement des outils de l'usine. */
  envSupplementaires: string;
  /** Port souhaité pour Remotion Studio. */
  portStudio: number;
  /** Rôle de chaque personnage (repris dans les prompts). */
  roles?: Record<string, string>;
};

export const RACINE_APPLI = process.cwd();
export const FICHIER_CONFIG = path.join(RACINE_APPLI, "video-maker.config.json");
export const DONNEES = path.join(RACINE_APPLI, ".donnees");
export const ATELIER_DEFAUT = path.join(RACINE_APPLI, "atelier");

const DEFAUT: Config = {
  dossierMontages: "",
  node: "node",
  envSupplementaires: "",
  portStudio: 3000,
};

export const lireConfig = (): Config => {
  let c: Partial<Config> = {};
  const exemple = path.join(RACINE_APPLI, "video-maker.config.example.json");
  try {
    if (fs.existsSync(FICHIER_CONFIG)) c = JSON.parse(fs.readFileSync(FICHIER_CONFIG, "utf8"));
    else if (fs.existsSync(exemple)) {
      c = JSON.parse(fs.readFileSync(exemple, "utf8"));
      fs.writeFileSync(FICHIER_CONFIG, JSON.stringify({ ...DEFAUT, ...c }, null, 2));
    }
  } catch {
    c = {};
  }
  const r = { ...DEFAUT, ...c };
  // vide = l'atelier livré à côté de l'appli
  if (!r.dossierMontages || !r.dossierMontages.trim()) r.dossierMontages = ATELIER_DEFAUT;
  return r;
};

export const ecrireConfig = (modifs: Partial<Config>): Config => {
  const c = { ...lireConfig(), ...modifs };
  fs.writeFileSync(FICHIER_CONFIG, JSON.stringify(c, null, 2));
  return c;
};

/** Environnement supplémentaire (« NOM=valeur » par ligne, # = commentaire). */
export const envSupplementaires = (c = lireConfig()): Record<string, string> => {
  const env: Record<string, string> = {};
  for (const l of (c.envSupplementaires || "").split(/\r?\n/)) {
    const m = l.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m && !l.trim().startsWith("#")) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return env;
};

/** Tous les chemins de l'usine, calculés depuis le réglage. */
export const chemins = (c = lireConfig()) => {
  const racine = c.dossierMontages;
  const usine = path.join(racine, "usine");
  return {
    racine,
    usine,
    outils: path.join(usine, "outils"),
    projets: path.join(racine, "projets"),
    scripts: path.join(racine, "scripts"),
    aFaire: path.join(racine, "scripts", "a-faire"),
    faits: path.join(racine, "scripts", "faits"),
    exemples: path.join(racine, "scripts", "exemples"),
    exports: path.join(racine, "exports"),
    voix: path.join(racine, "voix"),
    rendu: path.join(usine, "public", "rendu"),
    cacheVoix: path.join(usine, ".cache", "voix"),
    cles: path.join(racine, "cles.txt"),
    promptScripts: path.join(racine, "PROMPT-SCRIPTS.md"),
    catalogue: path.join(usine, "src", "personnages", "catalogue.ts"),
  };
};

/** Vérifie que le dossier ressemble bien à un atelier (usine/, projets/, scripts/). */
export const verifierDossier = (dossier: string) => {
  const p = (...x: string[]) => path.join(dossier, ...x);
  const points = [
    { nom: "Dossier existant", ok: !!dossier && fs.existsSync(dossier) },
    { nom: "usine/outils/video.mjs", ok: fs.existsSync(p("usine", "outils", "video.mjs")) },
    { nom: "usine/node_modules (npm install fait)", ok: fs.existsSync(p("usine", "node_modules", "@remotion", "renderer")) },
    { nom: "projets/", ok: fs.existsSync(p("projets")) },
    { nom: "scripts/", ok: fs.existsSync(p("scripts")) },
    { nom: "cles.txt", ok: fs.existsSync(p("cles.txt")) },
  ];
  return { ok: points.slice(0, 3).every((x) => x.ok), points };
};

/** Joint un nom de fichier à un dossier en refusant toute sortie du dossier. */
export const dans = (dossier: string, ...parties: string[]) => {
  const f = path.resolve(dossier, ...parties);
  const base = path.resolve(dossier);
  if (f !== base && !f.startsWith(base + path.sep)) throw new Error("Chemin refusé");
  return f;
};

/** Nom de fichier simple (pas de dossier, pas de caractères interdits sous Windows). */
export const nomSur = (nom: string) => {
  const n = path.basename(String(nom || "")).replace(/[<>:"/\\|?*\x00-\x1f]/g, "").trim();
  if (!n || n === "." || n === "..") throw new Error("Nom de fichier invalide");
  return n;
};

export const slugifier = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
