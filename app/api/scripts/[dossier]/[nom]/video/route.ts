import fs from "node:fs";
import path from "node:path";
import { gerer, json, type Ctx } from "@/lib/api";
import { chemins } from "@/lib/config";
import { fichierScript, infoScript, type DossierScript } from "@/lib/scripts";
import { dossierApercu } from "@/lib/actions";
import { lireTexte } from "@/lib/usine";

export const dynamic = "force-dynamic";

/** Vidéo compilée (public/rendu/<slug>/video.json) + planche d'aperçu, pour les onglets Aperçu et Voix. */
export const GET = gerer(async (_req: Request, ctx: Ctx<{ dossier: string; nom: string }>) => {
  const { dossier, nom } = await ctx.params;
  const n = decodeURIComponent(nom);
  const info = infoScript(dossier as DossierScript, n);
  const d = path.join(chemins().rendu, info.slug);
  const fv = path.join(d, "video.json");
  let video: Record<string, unknown> | null = null;
  if (fs.existsSync(fv)) {
    const v = JSON.parse(fs.readFileSync(fv, "utf8"));
    const lecture = await lireTexte(fs.readFileSync(fichierScript(dossier, n), "utf8"));
    const dits = lecture.elements.filter((e) => e.type === "replique").map((e) => (e as { dit: string }).dit);
    video = {
      titre: v.titre,
      duree: v.duree,
      prepare: fs.statSync(fv).mtimeMs,
      synthetique: v.repliques.every((r: { synth?: boolean }) => r.synth),
      plans: v.plans.length,
      repliques: v.repliques.map((r: { qui: string; pose: string; expr: string; texte: string; d: number; f: number; synth?: boolean }, i: number) => ({
        qui: r.qui, pose: r.pose, expr: r.expr, texte: r.texte, d: r.d, f: r.f, duree: +(r.f - r.d).toFixed(2),
        caracteres: (dits[i] ?? r.texte).length,
        vitesse: +((dits[i] ?? r.texte).length / Math.max(0.1, r.f - r.d)).toFixed(1),
      })),
      voixWav: fs.existsSync(path.join(d, "voix.wav")) ? fs.statSync(path.join(d, "voix.wav")).mtimeMs : null,
    };
  }
  const fp = path.join(dossierApercu(info.slug), "planche.json");
  const planche = fs.existsSync(fp) ? JSON.parse(fs.readFileSync(fp, "utf8")) : null;
  return json({ info, video, planche });
});
