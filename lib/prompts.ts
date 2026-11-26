import fs from "node:fs";
import path from "node:path";
import { chemins, lireConfig, slugifier } from "./config";
import { ROLES_DEFAUT, listerApplis, listerCaptures, lireMarque, personnages } from "./usine";
import { prochainNumero } from "./scripts";

/* Fabrique des prompts complets à coller dans claude.ai (aucune API). Base : PROMPT-SCRIPTS.md + marque.json. */

type Sections = { intro: string; format: string; visuels: string; images: Record<string, string>; contextes: { titre: string; texte: string }[]; rendu: string };

const lireSections = (): Sections => {
  const f = chemins().promptScripts;
  const brut = fs.existsSync(f) ? fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n") : "";
  const corps = brut.includes("\n=====") ? brut.split(/\n=====\s*\n/)[1] ?? brut : brut;
  const section = (titre: RegExp) => {
    const m = corps.match(new RegExp(`(^|\\n)(## ${titre.source}[^\\n]*\\n[\\s\\S]*?)(?=\\n## |$)`));
    return m ? m[2].trim() : "";
  };
  const intro = corps.split(/\n## /)[0].trim();
  const format = section(/Format exact/);
  const visuelsComplet = section(/Visuels disponibles/);
  const [visuels, imagesBloc = ""] = visuelsComplet.split(/\nImages disponibles[^\n]*\n/);
  const images: Record<string, string> = {};
  for (const l of imagesBloc.split("\n")) {
    const m = l.match(/^- ([a-z0-9-]+)\s*(?:\(([^)]*)\))?\s*:\s*(.*)$/);
    if (m) images[m[1]] = (m[2] ? `(${m[2]}) ` : "") + m[3];
  }
  const ctx = section(/Contexte des applis/);
  const contextes = ctx
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.startsWith("**"))
    .map((p) => ({ titre: p.match(/^\*\*([^*]+)\*\*/)?.[1] ?? "", texte: p }));
  const rendu = section(/Ce que tu dois rendre/).replace(/\n*Ma demande[^\n]*$/s, "").trim();
  return { intro, format, visuels: visuels.trim(), images, contextes, rendu };
};

const CONSIGNES = `## Consignes de fond (obligatoires)
- Contexte camerounais et d'Afrique francophone : quartiers (Akwa, Bonamoussadi, Bastos, Mvog-Mbi…), taxi à 350 F, bendskin, beignets-haricots, crédit MTN / Orange, frais Mobile Money, tontine, loyer, « ma sœur », « mon frère ». Montants en FCFA réalistes.
- Vocabulaire simple, phrases courtes, comme on parle à un ami. Pas de jargon technique.
- N'invente AUCUNE fonctionnalité, aucun prix, aucun chiffre officiel douteux : utilise seulement le contexte de l'appli fourni dans ce message ; préfère des calculs de la vie courante.
- Un mot affiché dans un bloc [liste] ou [telephone] doit être prononcé tel quel dans la réplique qui suit (sinon il apparaît en retard).
- N'utilise que les images listées pour l'appli (noms de fichiers exacts) ; sinon, utilise des blocs sans image (texte, liste, calcul, prix, jauge…).`;

const blocPersonnages = () => {
  const roles = { ...ROLES_DEFAUT, ...(lireConfig().roles ?? {}) };
  const liste = personnages();
  const ids = liste.length ? liste.map((p) => p.id) : Object.keys(roles);
  return `## Personnages disponibles (en-tête hote: / invite:, noms en minuscules)\n${ids.map((id) => `- ${id} : ${roles[id] ?? "personnage du catalogue"}`).join("\n")}\nDeux personnages maximum par vidéo : l'hôte (à droite, franck par défaut) et un invité (à gauche). Sans invité, l'hôte est seul au centre.`;
};

const blocAppli = (appli: string, s: Sections) => {
  const m = lireMarque(appli);
  const caps = listerCaptures(appli);
  const desc = s.images[appli];
  const contexteMd = s.contextes.find((c) => c.titre.toLowerCase().replace(/\s+/g, "") === String(m.nom).toLowerCase().replace(/\s+/g, ""))?.texte;
  const contexte = m.contexte || contexteMd || "(pas de contexte : demande-moi les fonctionnalités avant d'écrire)";
  return [
    `## L'appli : ${m.nom} (appli: ${appli})`,
    `Lien : ${m.url}${m.musique ? ` — musique conseillée : ${m.musique}` : ""}`,
    "",
    `Contexte (fonctionnalités réelles, à ne pas dépasser) : ${contexte}`,
    "",
    `Images disponibles pour ${m.nom} (dossier captures/) : ${caps.length ? caps.map((c) => c.nom).join(", ") : "aucune pour l'instant"}`,
    ...(desc ? [`Description des images : ${desc}`] : []),
  ].join("\n");
};

const tronc = (s: Sections) => [s.intro, s.format, s.visuels].filter(Boolean).join("\n\n");

const sortieScripts = (s: Sections) =>
  s.rendu || "## Ce que tu dois rendre\n\nPour chaque script : une ligne `Nom du fichier : <appli>-<numéro>-<mot-clé>.md`, puis le script complet dans un bloc de code, sans commentaire autour.";

export type TypePrompt = "nouveau-projet" | "idees" | "scripts" | "corriger" | "traduire";

export const fabriquerPrompt = (o: { type: TypePrompt; appli?: string; url?: string; nombre?: number; theme?: string; script?: string; nomScript?: string; erreurs?: string[] }) => {
  const s = lireSections();
  const exemple = (() => {
    const a = listerApplis()[0];
    if (!a) return "";
    const m = { ...a.marque };
    return JSON.stringify(m, null, 2);
  })();
  switch (o.type) {
    case "nouveau-projet": {
      const url = (o.url || "").trim() || "<lien du site>";
      return [
        `Nouveau projet vidéo : ${url}`,
        "",
        "Visite ce site (et ses pages principales) puis prépare tout ce qu'il faut pour mon usine à vidéos explicatives. Réponds en français.",
        "",
        "1. Analyse : promesse, fonctionnalités réelles (seulement ce que le site dit), cible, ton (tu / vous), couleurs principales (codes hex), logo.",
        "2. Propose le fichier `marque.json` complet dans un bloc de code json, avec exactement ces clés (exemple d'une autre appli) :",
        "```json",
        exemple,
        "```",
        "   - `contexte` : les fonctionnalités réelles en 5 à 8 phrases (ce qui servira à écrire les scripts) ;",
        "   - `mrz` : deux lignes façon passeport (lettres majuscules, chiffres et <, 44 caractères par ligne) ;",
        "   - `musique` : calme, energie ou aucune ; `stores` : true seulement si l'appli est vraiment téléchargeable.",
        "3. Propose un identifiant court pour le dossier (minuscules, tirets, ex. « mon-appli ») et la liste des captures d'écran à faire (noms de fichiers parlants en minuscules, ce qu'elles doivent montrer).",
        "4. Propose 10 à 15 idées de vidéos en 2 ou 3 séries (titre + accroche chiffrée).",
        "5. Écris 2 scripts complets au format ci-dessous (avec seulement des blocs sans image, ou les noms de captures proposés au point 3).",
        "",
        tronc(s),
        "",
        blocPersonnages(),
        "",
        CONSIGNES,
        "",
        sortieScripts(s),
      ].join("\n");
    }
    case "idees": {
      if (!o.appli) throw new Error("Choisis une appli");
      return [
        `Propose 10 idées de vidéos explicatives courtes (45 à 75 secondes, TikTok / Reels / statuts WhatsApp) pour l'appli ${lireMarque(o.appli).nom}. Réponds en français.`,
        "",
        "Pour chaque idée : un titre, une accroche chiffrée ou une question (les 3 premières secondes), 3 informations utiles et concrètes, le bloc visuel principal (parmi la liste ci-dessous) et le personnage invité conseillé. Regroupe les idées en 2 ou 3 séries. Chaque vidéo apporte d'abord une information utile ; l'appli n'arrive qu'à la fin, comme solution.",
        "",
        blocAppli(o.appli, s),
        "",
        s.visuels,
        "",
        blocPersonnages(),
        "",
        CONSIGNES,
      ].join("\n");
    }
    case "scripts": {
      if (!o.appli) throw new Error("Choisis une appli");
      const n = Math.max(1, Math.min(20, Number(o.nombre) || 3));
      const num = prochainNumero(o.appli);
      return [
        tronc(s),
        "",
        blocAppli(o.appli, s),
        "",
        blocPersonnages(),
        "",
        CONSIGNES,
        "",
        sortieScripts(s),
        `Numérote les fichiers à partir de ${o.appli}-${num} (puis +1 pour chaque script).`,
        "",
        `Ma demande : ${n} script${n > 1 ? "s" : ""} ${lireMarque(o.appli).nom}${o.theme?.trim() ? ` sur le thème « ${o.theme.trim()} »` : ""}, un sujet différent par script.`,
      ].join("\n");
    }
    case "corriger": {
      const appli = o.appli || (o.script?.match(/^\s*appli\s*:\s*(\S+)/m)?.[1] ?? "");
      const erreurs = (o.erreurs ?? []).filter(Boolean);
      return [
        "Corrige ce script de vidéo explicative pour qu'il respecte exactement le format ci-dessous. Garde le sens, le ton et les personnages ; change le moins de choses possible.",
        "",
        erreurs.length ? `Erreurs signalées par le vérificateur :\n${erreurs.map((e) => `- ${e}`).join("\n")}` : "Le vérificateur ne signale pas d'erreur : améliore seulement ce qui ne respecte pas les règles (longueur des répliques, nombres avec {affiché|prononcé}, visuels).",
        "",
        tronc(s),
        "",
        ...(appli && fs.existsSync(path.join(chemins().projets, appli, "marque.json")) ? [blocAppli(appli, s), ""] : []),
        blocPersonnages(),
        "",
        CONSIGNES,
        "",
        "## Ce que tu dois rendre",
        `Une ligne \`Nom du fichier : ${o.nomScript || "<même nom>"}\`, puis le script corrigé complet dans un bloc de code, sans commentaire autour.`,
        "",
        "## Le script à corriger",
        "```",
        (o.script || "").trim(),
        "```",
      ].join("\n");
    }
    case "traduire": {
      const base = (o.nomScript || "script.md").replace(/\.(md|txt)$/i, "");
      return [
        "Traduis ce script de vidéo explicative en anglais, pour un public anglophone d'Afrique (Cameroun anglophone, Nigeria, Ghana…).",
        "",
        "Règles de traduction :",
        "- Ajoute `langue: en` dans l'en-tête ; garde `appli`, `invite`, `hote`, `musique` tels quels ; traduis `titre`.",
        "- Garde exactement les mêmes blocs, dans le même ordre, et les mêmes noms d'images ; traduis seulement leurs textes.",
        "- Garde les noms des personnages, les poses et les expressions en français (ce sont des mots-clés : explique, pointe, pouce, salut, reflechit, repos ; neutre, sourire, surpris, serieux).",
        "- Nombres : `{ce qui s'affiche|ce qui se prononce en anglais}`, ex. `{26,000 F|twenty-six thousand francs}`.",
        "- Anglais simple et naturel, phrases courtes ; garde les exemples locaux (FCFA, Douala, taxi…).",
        "",
        tronc(s),
        "",
        "## Ce que tu dois rendre",
        `Une ligne \`Nom du fichier : ${base}-en.md\`, puis le script traduit complet dans un bloc de code, sans commentaire autour.`,
        "",
        "## Le script à traduire",
        "```",
        (o.script || "").trim(),
        "```",
      ].join("\n");
    }
  }
};

/* ── Lecture de la réponse de Claude ── */
export type ScriptDetecte = { nom: string; texte: string; nomPropose: boolean };

export const detecterScripts = (reponse: string): ScriptDetecte[] => {
  const t = reponse.replace(/\r\n/g, "\n");
  const res: ScriptDetecte[] = [];
  const reBloc = /```[a-zA-Z]*\n([\s\S]*?)```/g;
  const reNom = /(?:nom du fichier|fichier|file ?name)\s*:?\s*\**\s*:?\s*`?([\w.-]+\.(?:md|txt))`?/gi;
  let dernier = 0;
  let m: RegExpExecArray | null;
  const blocs: { texte: string; debut: number; fin: number }[] = [];
  while ((m = reBloc.exec(t))) blocs.push({ texte: m[1], debut: m.index, fin: m.index + m[0].length });
  if (!blocs.length && /^\s*---\s*\n[\s\S]*?appli\s*:/m.test(t)) blocs.push({ texte: t.slice(t.indexOf("---")), debut: t.indexOf("---"), fin: t.length });
  for (const b of blocs) {
    if (!/^\s*---\s*\n[\s\S]*?\n---/m.test(b.texte) || !/appli\s*:/i.test(b.texte)) { dernier = b.fin; continue; }
    const avant = t.slice(dernier, b.debut);
    let nom = "";
    reNom.lastIndex = 0;
    let n: RegExpExecArray | null;
    while ((n = reNom.exec(avant))) nom = n[1];
    let propose = true;
    if (!nom) {
      propose = false;
      const appli = b.texte.match(/^\s*appli\s*:\s*(\S+)/m)?.[1]?.toLowerCase() ?? "script";
      const titre = b.texte.match(/^\s*titre\s*:\s*(.+)$/m)?.[1] ?? "sans-titre";
      nom = `${appli}-XXX-${slugifier(titre).split("-").slice(0, 4).join("-")}.md`;
    }
    res.push({ nom: path.basename(nom), texte: b.texte.trim() + "\n", nomPropose: propose });
    dernier = b.fin;
  }
  return res;
};
