import { gerer, json, type Ctx } from "@/lib/api";
import { fichierScript } from "@/lib/scripts";
import { etatCache, type Moteur } from "@/lib/actions";

export const dynamic = "force-dynamic";

/** Quelles répliques sont déjà dans le cache des voix (gratuites) ? Aucun appel réseau. */
export const GET = gerer(async (req: Request, ctx: Ctx<{ dossier: string; nom: string }>) => {
  const { dossier, nom } = await ctx.params;
  const moteur = (new URL(req.url).searchParams.get("moteur") || "defaut") as Moteur;
  return json(await etatCache(fichierScript(dossier, decodeURIComponent(nom)), moteur));
});
