// Fonctions partagées par les outils (chemins, .env, WAV, marque).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const USINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const RACINE = path.resolve(USINE, ".."); // dossier « Montages videos »
export const DOSSIERS = {
  aFaire: path.join(RACINE, "scripts", "a-faire"),
  faits: path.join(RACINE, "scripts", "faits"),
  projets: path.join(RACINE, "projets"),
  exports: path.join(RACINE, "exports"),
  public: path.join(USINE, "public"),
  cache: path.join(USINE, ".cache"),
};

export const chargerEnv = () => {
  for (const f of [path.join(RACINE, ".env"), path.join(RACINE, "cles.txt"), path.join(USINE, ".env")]) {
    if (!fs.existsSync(f)) continue;
    for (const ligne of fs.readFileSync(f, "utf8").split(/\r?\n/)) {
      const m = ligne.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
};

export const slugifier = (s) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

export const lireMarque = (appli) => {
  const dossier = path.join(DOSSIERS.projets, appli);
  const f = path.join(dossier, "marque.json");
  if (!fs.existsSync(f)) throw new Error(`Appli « ${appli} » inconnue : il manque ${f}`);
  const m = JSON.parse(fs.readFileSync(f, "utf8"));
  return { dossier, marque: m };
};

/** Copie le logo et les captures d'une appli dans public/ (seulement ce qui a changé). */
export const synchroniserMedias = (appli) => {
  const { dossier, marque } = lireMarque(appli);
  const dest = path.join(DOSSIERS.public, "projets", appli);
  fs.mkdirSync(dest, { recursive: true });
  const copier = (src, dst) => {
    if (!fs.existsSync(src)) return;
    const a = fs.statSync(src);
    if (fs.existsSync(dst) && fs.statSync(dst).mtimeMs >= a.mtimeMs && fs.statSync(dst).size === a.size) return;
    fs.copyFileSync(src, dst);
  };
  copier(path.join(dossier, marque.logo), path.join(dest, marque.logo));
  for (const sous of ["captures", "photos"]) {
    const d = path.join(dossier, sous);
    if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d)) copier(path.join(d, f), path.join(dest, f));
  }
  return { marque, medias: `projets/${appli}` };
};

/* ── WAV mono 16 bits ── */
export const ecrireWav = (fichier, echantillons, sr) => {
  const n = echantillons.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write("WAVE", 8); buf.write("fmt ", 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(sr, 24);
  buf.writeUInt32LE(sr * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(echantillons[i] * 32767))), 44 + i * 2);
  fs.mkdirSync(path.dirname(fichier), { recursive: true });
  fs.writeFileSync(fichier, buf);
};

export const lireWav = (fichier) => {
  const b = fs.readFileSync(fichier);
  let o = 12, sr = 22050, ch = 1, bits = 16, data = null;
  while (o < b.length - 8) {
    const id = b.toString("ascii", o, o + 4), taille = b.readUInt32LE(o + 4);
    if (id === "fmt ") { ch = b.readUInt16LE(o + 10); sr = b.readUInt32LE(o + 12); bits = b.readUInt16LE(o + 22); }
    if (id === "data") data = b.subarray(o + 8, o + 8 + taille);
    o += 8 + taille + (taille % 2);
  }
  if (!data || bits !== 16) throw new Error(`WAV non pris en charge : ${fichier}`);
  const n = data.length / 2 / ch, x = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let c = 0; c < ch; c++) s += data.readInt16LE((i * ch + c) * 2); x[i] = s / ch / 32768; }
  return { x, sr };
};

export const reechantillonner = (x, de, vers) => {
  if (de === vers) return x;
  const n = Math.floor((x.length * vers) / de), y = new Float32Array(n);
  for (let i = 0; i < n; i++) { const p = (i * de) / vers, k = Math.floor(p), t = p - k; y[i] = (x[k] ?? 0) * (1 - t) + (x[k + 1] ?? 0) * t; }
  return y;
};

export const log = (...a) => console.log("•", ...a);
