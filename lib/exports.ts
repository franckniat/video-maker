import fs from "node:fs";
import path from "node:path";
import { chemins } from "./config";

export type ExportVideo = {
  appli: string;
  slug: string;
  formats: { format: string; fichier: string; taille: number }[];
  miniature?: string;
  controle?: string;
  post?: string;
  modifie: number;
};

export const listerExports = (appliFiltre?: string): ExportVideo[] => {
  const c = chemins();
  if (!fs.existsSync(c.exports)) return [];
  const res: ExportVideo[] = [];
  for (const appli of fs.readdirSync(c.exports)) {
    if (appliFiltre && appli !== appliFiltre) continue;
    const da = path.join(c.exports, appli);
    if (!fs.statSync(da).isDirectory()) continue;
    for (const slug of fs.readdirSync(da)) {
      const d = path.join(da, slug);
      if (!fs.statSync(d).isDirectory()) continue;
      const fichiers = fs.readdirSync(d);
      const formats = ["9x16", "1x1", "16x9"]
        .map((f) => ({ format: f, fichier: fichiers.find((x) => x.endsWith(`-${f}.mp4`)) }))
        .filter((x): x is { format: string; fichier: string } => !!x.fichier)
        .map((x) => ({ ...x, taille: fs.statSync(path.join(d, x.fichier)).size }));
      if (!formats.length && !fichiers.includes("post.txt")) continue;
      const modifie = Math.max(0, ...fichiers.map((f) => fs.statSync(path.join(d, f)).mtimeMs));
      res.push({
        appli,
        slug,
        formats,
        miniature: fichiers.includes("miniature.png") ? `${appli}/${slug}/miniature.png` : undefined,
        controle: fichiers.includes("controle.jpg") ? `${appli}/${slug}/controle.jpg` : undefined,
        post: fichiers.includes("post.txt") ? fs.readFileSync(path.join(d, "post.txt"), "utf8") : undefined,
        modifie,
      });
    }
  }
  return res.sort((a, b) => b.modifie - a.modifie);
};
