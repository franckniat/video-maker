import { gerer, json, type Ctx } from "@/lib/api";
import { annulerTache, journalComplet, tache } from "@/lib/taches";

export const dynamic = "force-dynamic";

export const GET = gerer(async (req: Request, ctx: Ctx<{ id: string }>) => {
  const { id } = await ctx.params;
  const t = tache(id);
  if (!t) return json({ erreur: "Tâche inconnue" }, 404);
  const complet = new URL(req.url).searchParams.get("complet") === "1";
  return json({ ...t, journal: complet ? journalComplet(id).split("\n") : t.journal.slice(-200) });
});

/** Annuler (tue le processus et ses enfants). */
export const DELETE = gerer(async (_req: Request, ctx: Ctx<{ id: string }>) => {
  const { id } = await ctx.params;
  return json({ ok: annulerTache(id) });
});
