import fs from "node:fs";
import path from "node:path";
import { chemins, dans, nomSur, slugifier } from "./config";

export const DOSSIERS_SCRIPTS = ["a-faire", "faits", "exemples"] as const;
export type DossierScript = (typeof DOSSIERS_SCRIPTS)[number];

export const dossierScript = (d: string) => {
  if (!DOSSIERS_SCRIPTS.includes(d as DossierScript)) throw new Error(`Dossier de scripts inconnu : ${d}`);
  return path.join(chemins().scripts, d);
};

export const fichierScript = (dossier: string, nom: string) => dans(dossierScript(dossier), nomSur(nom));

/** En-tête rapide (sans le parseur complet). */
export const enTete = (texte: string) => {
  const meta: Record<string, string> = {};
  const fm = texte.replace(/^﻿/, "").match(/^---\s*\n([\s\S]*?)\n---/);
  if (fm) for (const l of fm[1].split(/\r?\n/)) {
    const m = l.match(/^\s*([a-zA-Zéè_]+)\s*:\s*(.*)$/);
    if (m) meta[m[1].normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()] = m[2].trim();
  }
  return meta;
};

/** Même règle que l'usine (voix.mjs) : meta.slug, sinon le nom du fichier. */
export const slugDe = (nom: string, meta: Record<string, string>) => slugifier(meta.slug || path.basename(nom, path.extname(nom)));

export type InfoScript = {
  dossier: DossierScript;
  nom: string;
  slug: string;
  appli: string;
  titre: string;
  langue: string;
  repliques: number;
  modifie: number;
  prepare: boolean; // public/rendu/<slug>/video.json existe
  voix: boolean; // voix réelles préparées (voix.wav)
  exporte: string[]; // formats déjà exportés
};

export const infoScript = (dossier: DossierScript, nom: string): InfoScript => {
  const c = chemins();
  const f = path.join(dossierScript(dossier), nom);
  const texte = fs.readFileSync(f, "utf8");
  const meta = enTete(texte);
  const slug = slugDe(nom, meta);
  const appli = (meta.appli || "").toLowerCase();
  const sortie = appli ? path.join(c.exports, appli, slug) : "";
  const exporte = sortie && fs.existsSync(sortie) ? ["9x16", "1x1", "16x9"].filter((fm) => fs.existsSync(path.join(sortie, `${slug}-${fm}.mp4`))) : [];
  return {
    dossier,
    nom,
    slug,
    appli,
    titre: meta.titre || slug,
    langue: meta.langue || "fr",
    repliques: texte.split(/\r?\n/).filter((l) => /^\s*[A-Za-zÀ-ÿ][\wÀ-ÿ-]*\s*(\([^)]*\))?\s*:\s*\S/.test(l) && !/^\s*(appli|titre|invite|hote|musique|langue|slug)\s*:/i.test(l)).length,
    modifie: fs.statSync(f).mtimeMs,
    prepare: fs.existsSync(path.join(c.rendu, slug, "video.json")),
    voix: fs.existsSync(path.join(c.rendu, slug, "voix.wav")),
    exporte,
  };
};

export const listerScripts = () => {
  const res: Record<DossierScript, InfoScript[]> = { "a-faire": [], faits: [], exemples: [] };
  for (const d of DOSSIERS_SCRIPTS) {
    const dir = dossierScript(d);
    if (!fs.existsSync(dir)) continue;
    res[d] = fs
      .readdirSync(dir)
      .filter((f) => /\.(md|txt)$/i.test(f))
      .sort()
      .map((f) => {
        try {
          return infoScript(d, f);
        } catch {
          return null;
        }
      })
      .filter((x): x is InfoScript => !!x);
  }
  return res;
};

/** Numéro suivant pour une appli (ma-tontine-014-…) en regardant tous les dossiers de scripts. */
export const prochainNumero = (appli: string) => {
  let max = 0;
  for (const d of DOSSIERS_SCRIPTS) {
    const dir = dossierScript(d);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) {
      const m = f.match(new RegExp(`^${appli.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}-(\\d+)`));
      if (m) max = Math.max(max, Number(m[1]));
    }
  }
  return String(max + 1).padStart(3, "0");
};

/** Nom libre dans a-faire (ajoute -2, -3… si le fichier existe déjà). */
export const nomLibre = (dossier: DossierScript, nom: string) => {
  const base = nomSur(nom.endsWith(".md") || nom.endsWith(".txt") ? nom : `${nom}.md`);
  const ext = path.extname(base), racine = base.slice(0, -ext.length);
  let n = base, i = 2;
  while (fs.existsSync(path.join(dossierScript(dossier), n))) n = `${racine}-${i++}${ext}`;
  return n;
};

export const modeleScript = (o: { appli: string; titre: string; invite?: string; hote?: string; musique?: string; langue?: string }) => {
  const en = o.langue === "en";
  const hote = (o.hote || "franck").toLowerCase();
  const Hote = hote.charAt(0).toUpperCase() + hote.slice(1);
  const inv = (o.invite || "").toLowerCase();
  const Inv = inv ? inv.charAt(0).toUpperCase() + inv.slice(1) : "";
  const lignes = [
    "---",
    `appli: ${o.appli}`,
    `titre: ${o.titre}`,
    ...(inv ? [`invite: ${inv}`] : []),
    ...(hote !== "franck" ? [`hote: ${hote}`] : []),
    `musique: ${o.musique || "calme"}`,
    ...(en ? ["langue: en"] : []),
    "---",
    "",
    `[etiquette] ${o.titre}`,
    en ? "[texte] A strong opening line — a small note" : "[texte] Une phrase forte — une petite note",
    inv
      ? `${Inv} (reflechit): ${en ? "Ask the question the viewer is asking." : "Pose ici la question que se pose le spectateur."}`
      : `${Hote} (explique, sourire): ${en ? "Start with a figure or a question." : "Commence par un chiffre ou une question."}`,
    `${Hote} (explique): ${en ? "Give a first useful piece of information." : "Donne une première information utile."}`,
    "",
    en ? "[liste] ✓ Point 1 | ✓ Point 2 | ✗ Point 3" : "[liste] ✓ Point 1 | ✓ Point 2 | ✗ Point 3",
    `${Hote} (pointe): ${en ? "Point 1, point 2, and never point 3." : "Point 1, point 2, et jamais point 3."}`,
    "",
    en ? "[fin] Send this to a friend who needs it." : "[fin] Envoie ça à ton pote qui en a besoin.",
    `${Hote} (salut, sourire): ${en ? "It's free, the link is on screen." : "C'est gratuit, le lien est à l'écran."}`,
    "",
  ];
  return lignes.join("\n");
};
