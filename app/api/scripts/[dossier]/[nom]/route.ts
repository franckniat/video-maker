import fs from "node:fs";
import { gerer, json, type Ctx } from "@/lib/api";
import { fichierScript, infoScript, type DossierScript } from "@/lib/scripts";

export const dynamic = "force-dynamic";
type P = { dossier: string; nom: string };
const dec = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };

export const GET = gerer(async (_req: Request, ctx: Ctx<P>) => {
  const { dossier, nom } = await ctx.params;
  const f = fichierScript(dossier, dec(nom));
  if (!fs.existsSync(f)) return json({ erreur: "Script introuvable" }, 404);
  return json({ texte: fs.readFileSync(f, "utf8"), info: infoScript(dossier as DossierScript, dec(nom)) });
});

export const PUT = gerer(async (req: Request, ctx: Ctx<P>) => {
  const { dossier, nom } = await ctx.params;
  const { texte } = await req.json();
  if (typeof texte !== "string") throw new Error("Texte manquant");
  const f = fichierScript(dossier, dec(nom));
  fs.writeFileSync(f, texte);
  return json({ ok: true, info: infoScript(dossier as DossierScript, dec(nom)) });
});

export const DELETE = gerer(async (_req: Request, ctx: Ctx<P>) => {
  const { dossier, nom } = await ctx.params;
  fs.rmSync(fichierScript(dossier, dec(nom)));
  return json({ ok: true });
});
