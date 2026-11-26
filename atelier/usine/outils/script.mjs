// Lecture des scripts texte (.md) : en-tête + lignes [bloc] + répliques « Nom (pose): texte ».
import fs from "node:fs";

export const BLOCS = ["etiquette", "texte", "liste", "prix", "calcul", "jauge", "comparaison", "calendrier", "photo", "telephone", "ecran", "notification", "citation", "carte", "fin"];
export const POSES = ["repos", "explique", "pointe", "pouce", "salut", "reflechit"];
export const EXPRESSIONS = ["neutre", "sourire", "surpris", "serieux"];
const ALIAS = { réfléchit: "reflechit", reflechi: "reflechit", sérieux: "serieux", explication: "explique", montre: "pointe", content: "sourire", choque: "surpris", choqué: "surpris", étiquette: "etiquette", téléphone: "telephone", écran: "ecran", ordinateur: "ecran" };
const sansAccent = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** « {1 500 F|mille cinq cents francs} » → segments affichés / prononcés. */
export const segments = (texte) => {
  const res = [];
  const re = /\{([^|}]*)\|([^}]*)\}/g;
  let i = 0, m;
  while ((m = re.exec(texte))) {
    if (m.index > i) res.push({ aff: texte.slice(i, m.index), dit: texte.slice(i, m.index) });
    res.push({ aff: m[1], dit: m[2] });
    i = m.index + m[0].length;
  }
  if (i < texte.length) res.push({ aff: texte.slice(i), dit: texte.slice(i) });
  return res;
};

export const lireScript = (fichier) => {
  const brut = fs.readFileSync(fichier, "utf8").replace(/^﻿/, "");
  const erreurs = [];
  const meta = {};
  let corps = brut;
  const fm = brut.match(/^---\s*\n([\s\S]*?)\n---\s*\n?/);
  if (fm) {
    for (const l of fm[1].split(/\r?\n/)) {
      const m = l.match(/^\s*([a-zA-Zéè_]+)\s*:\s*(.*)$/);
      if (m) meta[sansAccent(m[1])] = m[2].trim();
    }
    corps = brut.slice(fm[0].length);
  } else erreurs.push("En-tête manquant (bloc entre --- au début : appli, titre…)");
  const elements = [];
  corps.split(/\r?\n/).forEach((l, n) => {
    const ligne = n + 1 + (fm ? fm[0].split("\n").length - 1 : 0);
    const s = l.trim();
    if (!s || s.startsWith("#") || s.startsWith("//")) return;
    const b = s.match(/^\[([^\]]+)\]\s*(.*)$/);
    if (b) {
      let type = sansAccent(b[1].trim());
      type = ALIAS[type] ?? type;
      if (!BLOCS.includes(type)) erreurs.push(`Ligne ${ligne} : bloc inconnu [${b[1]}] (connus : ${BLOCS.join(", ")})`);
      elements.push({ type: "bloc", bloc: type, arg: b[2].trim(), ligne });
      return;
    }
    const r = s.match(/^([A-Za-zÀ-ÿ][\wÀ-ÿ-]*)\s*(?:\(([^)]*)\))?\s*:\s*(.+)$/);
    if (r) {
      const qui = sansAccent(r[1]);
      let pose = "explique", expr = "neutre";
      for (const mot of (r[2] ?? "").split(/[,\s]+/).filter(Boolean)) {
        const k = ALIAS[sansAccent(mot)] ?? sansAccent(mot);
        if (POSES.includes(k)) pose = k;
        else if (EXPRESSIONS.includes(k)) expr = k;
        else erreurs.push(`Ligne ${ligne} : « ${mot} » n'est ni une pose (${POSES.join(", ")}) ni une expression (${EXPRESSIONS.join(", ")})`);
      }
      const segs = segments(r[3].trim());
      const affiche = segs.map((x) => x.aff).join("").replace(/\s+/g, " ").trim();
      const dit = segs.map((x) => x.dit).join("").replace(/\s+/g, " ").trim();
      if (dit.length > 260) erreurs.push(`Ligne ${ligne} : réplique trop longue (${dit.length} caractères, 260 max) — coupe-la en deux`);
      elements.push({ type: "replique", qui, pose, expr, texte: affiche, dit, segments: segs, ligne });
      return;
    }
    erreurs.push(`Ligne ${ligne} : je ne comprends pas « ${s.slice(0, 60)} » (attendu [bloc] … ou Nom (pose): texte)`);
  });
  if (!meta.appli) erreurs.push("En-tête : « appli: … » manquant (ex. appli: ma-tontine)");
  if (!elements.some((e) => e.type === "replique")) erreurs.push("Aucune réplique : il faut au moins une ligne « Franck (explique): … »");
  return { meta, elements, erreurs };
};
