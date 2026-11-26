import fs from "node:fs";
import { chemins } from "./config";

/** Variables considérées comme secrètes : jamais envoyées au navigateur en clair, jamais écrites dans un journal. */
export const SECRETES = ["ELEVENLABS_API_KEY", "GEMINI_API_KEY"];

export const masquer = (v?: string) => {
  if (!v) return "";
  if (v.length <= 8) return "•••";
  return `${v.slice(0, 3)}…${v.slice(-3)}`;
};

/** Lit cles.txt (format .env) : renvoie les valeurs et les lignes brutes. */
export const lireCles = (): { valeurs: Record<string, string>; lignes: string[] } => {
  const f = chemins().cles;
  const lignes = fs.existsSync(f) ? fs.readFileSync(f, "utf8").split(/\r?\n/) : [];
  const valeurs: Record<string, string> = {};
  for (const l of lignes) {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in valeurs)) valeurs[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return { valeurs, lignes };
};

/**
 * Modifie des variables de cles.txt en gardant les commentaires et l'ordre.
 * valeur null = supprimer la ligne ; une variable absente est ajoutée à la fin.
 */
export const ecrireCles = (modifs: Record<string, string | null>) => {
  const f = chemins().cles;
  const { lignes } = lireCles();
  const vues = new Set<string>();
  const sortie: string[] = [];
  for (const l of lignes) {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=/);
    if (m && m[1] in modifs) {
      if (vues.has(m[1])) continue;
      vues.add(m[1]);
      const v = modifs[m[1]];
      if (v === null) continue;
      sortie.push(`${m[1]}=${v}`);
    } else sortie.push(l);
  }
  while (sortie.length && sortie[sortie.length - 1] === "") sortie.pop();
  for (const [k, v] of Object.entries(modifs)) if (!vues.has(k) && v !== null && v !== "") sortie.push(`${k}=${v}`);
  if (!lignes.length) sortie.unshift("# Clés et voix de l'usine à vidéos (lu automatiquement, comme un fichier .env).", "# NE PAS partager ce fichier, ne pas l'envoyer sur GitHub.");
  fs.writeFileSync(f, sortie.join(process.platform === "win32" ? "\r\n" : "\n") + (process.platform === "win32" ? "\r\n" : "\n"));
};

/** Retire toute valeur secrète d'un texte (journal, message d'erreur). */
let secretsMemo: { cle: string; valeurs: string[] } = { cle: "", valeurs: [] };
const secrets = () => {
  try {
    const f = chemins().cles;
    const st = fs.existsSync(f) ? fs.statSync(f) : null;
    const cle = `${f}|${st?.mtimeMs ?? 0}`;
    if (cle !== secretsMemo.cle) {
      const { valeurs } = lireCles();
      secretsMemo = { cle, valeurs: SECRETES.map((k) => valeurs[k] || process.env[k] || "").filter((v) => v.length > 6) };
    }
  } catch {
    /* rien */
  }
  return secretsMemo.valeurs;
};

export const nettoyer = (texte: string) => {
  let t = texte;
  for (const v of secrets()) t = t.split(v).join(masquer(v));
  // au cas où : motifs de clés connus
  return t.replace(/\bsk_[A-Za-z0-9]{20,}\b/g, (m) => masquer(m)).replace(/\bAIza[0-9A-Za-z_-]{20,}\b/g, (m) => masquer(m));
};
