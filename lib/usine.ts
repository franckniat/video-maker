import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { pathToFileURL } from "node:url";
import { DONNEES, chemins, dans } from "./config";
import { lireCles } from "./cles";

// import ESM « à l'exécution » (le bundler de Next ne doit pas essayer de suivre ce chemin)
const importer = new Function("u", "return import(u)") as (u: string) => Promise<Record<string, unknown>>;

type ElementScript =
  | { type: "bloc"; bloc: string; arg: string; ligne: number }
  | { type: "replique"; qui: string; pose: string; expr: string; texte: string; dit: string; ligne: number };
type Lecture = { meta: Record<string, string>; elements: ElementScript[]; erreurs: string[] };

/** Module outils/script.mjs de l'usine (rechargé s'il a changé). */
export const moduleScript = async () => {
  const f = path.join(chemins().outils, "script.mjs");
  if (!fs.existsSync(f)) throw new Error(`Usine introuvable : ${f} (vérifie le réglage « dossier de l’atelier »)`);
  const m = await importer(`${pathToFileURL(f).href}?v=${fs.statSync(f).mtimeMs}`);
  return m as unknown as {
    BLOCS: string[];
    POSES: string[];
    EXPRESSIONS: string[];
    lireScript: (f: string) => Lecture;
  };
};

/** Lit un texte de script avec le parseur de l'usine (via un fichier temporaire). */
export const lireTexte = async (texte: string): Promise<Lecture> => {
  const m = await moduleScript();
  const tmp = path.join(DONNEES, "tmp");
  fs.mkdirSync(tmp, { recursive: true });
  const f = path.join(tmp, `validation-${crypto.randomBytes(6).toString("hex")}.md`);
  fs.writeFileSync(f, texte);
  try {
    return m.lireScript(f);
  } finally {
    fs.rmSync(f, { force: true });
  }
};

/* ── Personnages (lus dans usine/src/personnages/catalogue.ts) ── */
export type Personnage = { id: string; nom: string; haut?: string; peau?: string; bas?: string; coiffure?: string; couleurCoiffure?: string; robe?: boolean; lunettes?: boolean };

export const personnages = (): Personnage[] => {
  const f = chemins().catalogue;
  if (!fs.existsSync(f)) return [];
  const src = fs.readFileSync(f, "utf8");
  const res: Personnage[] = [];
  const re = /^\s{2}([a-z0-9_]+)\s*:\s*\{\s*\n\s*nom\s*:\s*"([^"]+)"/gm;
  const pos: { id: string; nom: string; i: number }[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) pos.push({ id: m[1], nom: m[2], i: m.index });
  pos.forEach((p, k) => {
    const bloc = src.slice(p.i, pos[k + 1]?.i ?? src.length);
    const val = (cle: string) => bloc.match(new RegExp(`\\b${cle}\\s*:\\s*"([^"]+)"`))?.[1];
    const bool = (cle: string) => new RegExp(`\\b${cle}\\s*:\\s*true`).test(bloc);
    res.push({ id: p.id, nom: p.nom, haut: val("haut"), peau: val("peau"), bas: val("bas"), coiffure: val("coiffure"), couleurCoiffure: val("couleurCoiffure"), robe: bool("robe"), lunettes: bool("lunettes") });
  });
  return res;
};

export const ROLES_DEFAUT: Record<string, string> = {
  franck: "hôte par défaut (à droite) : le créateur de l'appli, explique et rassure",
  awa: "invitée (à gauche) : jeune femme spontanée, pose les questions du spectateur",
  junior: "invité (à gauche) : jeune homme, étudiant ou débrouillard, curieux",
  grace: "invitée (à gauche) : jeune femme posée, pratique",
  manuel: "hôte possible (hote: manuel) : animateur dynamique",
  kimora: "invitée (à gauche) : joyeuse et spontanée",
  abdel: "hôte possible (hote: abdel) : chaleureux, homme de terrain",
  leandra: "invitée (à gauche) : pressée, va droit au but",
};

/* ── Applis (projets/*) ── */
export type Marque = {
  nom: string;
  url: string;
  accent: string;
  accent2: string;
  encre: string;
  papier: string;
  papierMotif: string;
  logo: string;
  stores: { appstore: boolean; playstore: boolean };
  mrz: string;
  hashtags: string[];
  hashtags_en?: string[];
  musique?: string;
  contexte?: string;
  [k: string]: unknown;
};

const IMAGES = /\.(png|jpe?g|webp|gif|svg)$/i;

export const listerApplis = () => {
  const c = chemins();
  if (!fs.existsSync(c.projets)) return [];
  return fs
    .readdirSync(c.projets, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(c.projets, d.name, "marque.json")))
    .map((d) => {
      const dossier = path.join(c.projets, d.name);
      let marque: Partial<Marque> = {};
      let erreur: string | undefined;
      try {
        marque = JSON.parse(fs.readFileSync(path.join(dossier, "marque.json"), "utf8"));
      } catch (e) {
        erreur = `marque.json illisible : ${(e as Error).message}`;
      }
      return { id: d.name, marque, erreur, captures: listerCaptures(d.name).length, logoExiste: !!marque.logo && fs.existsSync(path.join(dossier, String(marque.logo))) };
    });
};

export const lireMarque = (appli: string): Marque => {
  const f = dans(chemins().projets, appli, "marque.json");
  return JSON.parse(fs.readFileSync(f, "utf8"));
};

export const listerCaptures = (appli: string) => {
  const out: { nom: string; dossier: string; taille: number; modifie: number }[] = [];
  for (const sous of ["captures", "photos"]) {
    const d = dans(chemins().projets, appli, sous);
    if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d)) {
      if (!IMAGES.test(f)) continue;
      const st = fs.statSync(path.join(d, f));
      out.push({ nom: f, dossier: sous, taille: st.size, modifie: st.mtimeMs });
    }
  }
  return out.sort((a, b) => a.nom.localeCompare(b.nom));
};

/* ── Validation complète d'un script (équivalent de verifier.mjs, en plus détaillé) ── */
export type Probleme = { ligne?: number; message: string };
export type Validation = {
  ok: boolean;
  erreurs: Probleme[];
  avertissements: Probleme[];
  meta: Record<string, string>;
  repliques: number;
  visuels: number;
  caracteres: number;
  dureeEstimee: number;
  parleurs: string[];
  detail: { ligne: number; qui: string; pose: string; expr: string; texte: string; dit: string; caracteres: number }[];
};

const versProbleme = (m: string): Probleme => {
  const x = m.match(/^Ligne (\d+) : (.*)$/s);
  return x ? { ligne: Number(x[1]), message: x[2] } : { message: m };
};

export const valider = async (texte: string): Promise<Validation> => {
  const { meta, elements, erreurs } = await lireTexte(texte);
  const pb: Probleme[] = erreurs.map(versProbleme);
  const av: Probleme[] = [];
  const reps = elements.filter((e): e is Extract<ElementScript, { type: "replique" }> => e.type === "replique");
  const blocs = elements.filter((e): e is Extract<ElementScript, { type: "bloc" }> => e.type === "bloc");
  const appli = (meta.appli || "").toLowerCase();
  const c = chemins();
  if (appli) {
    const dossier = path.join(c.projets, appli);
    if (!fs.existsSync(path.join(dossier, "marque.json"))) pb.push({ message: `Appli « ${appli} » inconnue : il manque projets/${appli}/marque.json` });
    else
      for (const b of blocs.filter((x) => ["photo", "telephone", "ecran"].includes(x.bloc)))
        for (const mot of b.arg.split(/[\s|]+/).map((m) => m.split("#")[0]))
          if (/\.(png|jpe?g|webp)$/i.test(mot) && !["captures", "photos"].some((s) => fs.existsSync(path.join(dossier, s, mot))))
            pb.push({ ligne: b.ligne, message: `image introuvable « ${mot} » (à mettre dans projets/${appli}/captures/)` });
  }
  // personnages
  const cat = new Set(personnages().map((p) => p.id));
  const hote = (meta.hote || "franck").toLowerCase();
  const parleurs = [...new Set(reps.map((r) => r.qui))];
  const invite = (meta.invite || parleurs.find((p) => p !== hote) || "").toLowerCase();
  const intrus = parleurs.filter((p) => p !== hote && p !== invite);
  if (intrus.length) pb.push({ message: `Deux personnages maximum à l'écran (${hote} + ${invite}) ; en trop : ${intrus.join(", ")}` });
  for (const p of new Set([hote, invite, ...parleurs].filter(Boolean)))
    if (cat.size && !cat.has(p)) av.push({ message: `« ${p} » n'est pas dans le catalogue des personnages : il aura le style de Franck` });
  // voix
  const { valeurs } = lireCles();
  const moteur = (valeurs.MOTEUR_VOIX || "elevenlabs").toLowerCase();
  if (moteur === "gemini" && !valeurs.GEMINI_API_KEY) pb.push({ message: "GEMINI_API_KEY manquante dans cles.txt (MOTEUR_VOIX=gemini)" });
  if (moteur !== "gemini")
    for (const qui of parleurs) if (!valeurs[`VOIX_${qui.toUpperCase()}`]) av.push({ message: `Voix manquante : VOIX_${qui.toUpperCase()} (page Personnages) — l'aperçu hors ligne reste possible` });
  for (const r of reps) if (r.dit.length > 200 && r.dit.length <= 260) av.push({ ligne: r.ligne, message: `réplique longue (${r.dit.length} caractères, 200 conseillés)` });
  if (!meta.titre) av.push({ message: "En-tête : « titre: … » conseillé (il sert au post et à la miniature)" });
  if (meta.musique && !["calme", "energie", "aucune"].includes(meta.musique)) av.push({ message: `musique « ${meta.musique} » inconnue (calme, energie, aucune)` });
  if (!blocs.some((b) => b.bloc === "fin")) av.push({ message: "Pas de [fin] : la vidéo se termine sans logo ni lien" });
  // durée estimée (même minutage que l'aperçu hors ligne)
  let t = 0.5, nouvellePause = false, attente = false, premier = true, nb = 0;
  for (const e of elements) {
    if (e.type === "bloc") { nouvellePause = true; attente = true; continue; }
    if ((attente || premier) && nouvellePause && nb) t += 0.18;
    attente = false; premier = false; nouvellePause = false;
    t += 0.35 + e.dit.length / 14 + 0.28;
    nb++;
  }
  if (attente && blocs.length && elements[elements.length - 1]?.type === "bloc") t += 3;
  t += 1.8;
  const caracteres = reps.reduce((s, r) => s + r.dit.length, 0);
  return {
    ok: pb.length === 0,
    erreurs: pb,
    avertissements: av,
    meta,
    repliques: reps.length,
    visuels: blocs.length,
    caracteres,
    dureeEstimee: Math.round(t * 10) / 10,
    parleurs,
    detail: reps.map((r) => ({ ligne: r.ligne, qui: r.qui, pose: r.pose, expr: r.expr, texte: r.texte, dit: r.dit, caracteres: r.dit.length })),
  };
};
