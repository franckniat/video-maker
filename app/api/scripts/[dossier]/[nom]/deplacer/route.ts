import fs from "node:fs";
import path from "node:path";
import { gerer, json, type Ctx } from "@/lib/api";
import { dossierScript, fichierScript, nomLibre, type DossierScript } from "@/lib/scripts";

export const POST = gerer(async (req: Request, ctx: Ctx<{ dossier: string; nom: string }>) => {
  const { dossier, nom } = await ctx.params;
  const { vers } = await req.json();
  const src = fichierScript(dossier, decodeURIComponent(nom));
  if (!fs.existsSync(src)) throw new Error("Script introuvable");
  const dest = nomLibre(vers as DossierScript, path.basename(src));
  fs.mkdirSync(dossierScript(vers), { recursive: true });
  fs.renameSync(src, path.join(dossierScript(vers), dest));
  return json({ ok: true, dossier: vers, nom: dest });
});
