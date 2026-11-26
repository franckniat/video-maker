import fs from "node:fs";
import { gerer, json, type Ctx } from "@/lib/api";
import { chemins, dans } from "@/lib/config";
import { listerCaptures, lireMarque } from "@/lib/usine";

export const dynamic = "force-dynamic";

export const GET = gerer(async (_req: Request, ctx: Ctx<{ appli: string }>) => {
  const { appli } = await ctx.params;
  return json({ id: appli, marque: lireMarque(appli), captures: listerCaptures(appli) });
});

/** Enregistre marque.json (les clés inconnues du formulaire, ex. « voix », sont gardées). */
export const PUT = gerer(async (req: Request, ctx: Ctx<{ appli: string }>) => {
  const { appli } = await ctx.params;
  const f = dans(chemins().projets, appli, "marque.json");
  const actuelle = lireMarque(appli);
  const b = await req.json();
  const m = { ...actuelle, ...b.marque };
  for (const k of ["accent", "accent2", "encre", "papier", "papierMotif"]) if (m[k] && !/^#[0-9a-f]{3,8}$/i.test(m[k])) throw new Error(`Couleur invalide pour ${k} : ${m[k]}`);
  if (!["calme", "energie", "aucune"].includes(m.musique)) delete m.musique;
  if (Array.isArray(m.hashtags_en) && !m.hashtags_en.length) delete m.hashtags_en;
  fs.writeFileSync(f, JSON.stringify(m, null, 2) + "\n");
  return json({ ok: true, marque: m });
});
