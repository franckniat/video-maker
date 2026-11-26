import { gerer, json, type Ctx } from "@/lib/api";
import { lancerPersonnage } from "@/lib/actions";

export const POST = gerer(async (_req: Request, ctx: Ctx<{ id: string }>) => {
  const { id } = await ctx.params;
  const t = lancerPersonnage(id);
  return json({ ok: true, tache: t.id });
});
