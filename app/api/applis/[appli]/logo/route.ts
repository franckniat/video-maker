import fs from "node:fs";
import path from "node:path";
import { gerer, json, type Ctx } from "@/lib/api";
import { chemins, dans } from "@/lib/config";
import { lireMarque } from "@/lib/usine";

export const POST = gerer(async (req: Request, ctx: Ctx<{ appli: string }>) => {
  const { appli } = await ctx.params;
  const form = await req.formData();
  const fichier = form.get("fichier");
  if (!(fichier instanceof File)) throw new Error("Aucun fichier reçu");
  const ext = path.extname(fichier.name).toLowerCase();
  if (![".svg", ".png"].includes(ext)) throw new Error("Logo : SVG ou PNG seulement");
  const dossier = dans(chemins().projets, appli);
  const nom = `logo${ext}`;
  fs.writeFileSync(path.join(dossier, nom), Buffer.from(await fichier.arrayBuffer()));
  const m = lireMarque(appli);
  m.logo = nom;
  fs.writeFileSync(path.join(dossier, "marque.json"), JSON.stringify(m, null, 2) + "\n");
  return json({ ok: true, logo: nom });
});
