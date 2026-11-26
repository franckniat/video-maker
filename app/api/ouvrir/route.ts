import path from "node:path";
import { gerer, json } from "@/lib/api";
import { chemins, dans } from "@/lib/config";
import { ouvrirDossier } from "@/lib/actions";

/** « Ouvrir le dossier » : Explorateur Windows (rien ailleurs). */
export const POST = gerer(async (req: Request) => {
  const b = await req.json();
  const c = chemins();
  const racines: Record<string, string> = { racine: c.racine, exports: c.exports, projets: c.projets, scripts: c.scripts };
  const base = racines[b.racine];
  if (!base) throw new Error("Dossier inconnu");
  const cible = b.chemin ? dans(base, b.chemin) : base;
  const ok = ouvrirDossier(cible);
  return json({ ok, chemin: path.normalize(cible), message: ok ? "Dossier ouvert" : "Ouverture du dossier disponible seulement sous Windows" });
});
