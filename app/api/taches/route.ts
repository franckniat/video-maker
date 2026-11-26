import { gerer, json } from "@/lib/api";
import { listerTaches } from "@/lib/taches";
import { lancerApercu, lancerLot, lancerPersonnage, lancerRendu, lancerVoix, type Moteur } from "@/lib/actions";
import type { DossierScript } from "@/lib/scripts";

export const dynamic = "force-dynamic";

export const GET = gerer(async () => json({ taches: listerTaches().map(({ journal, ...t }) => ({ ...t, derniere: journal[journal.length - 1] ?? "" })) }));

/** Ajoute une tâche à la file : { action: apercu | voix | rendu | lot | personnage, … } */
export const POST = gerer(async (req: Request) => {
  const b = await req.json();
  const d = b.dossier as DossierScript;
  const moteur = (b.moteur || "defaut") as Moteur;
  const formats: string[] = Array.isArray(b.formats) ? b.formats : ["9x16", "1x1", "16x9"];
  let t;
  switch (b.action) {
    case "apercu": t = lancerApercu(d, b.nom); break;
    case "voix": t = lancerVoix(d, b.nom, moteur); break;
    case "rendu": t = lancerRendu(d, b.nom, formats, moteur, b.ranger !== false); break;
    case "lot": t = lancerLot(formats, moteur); break;
    case "personnage": t = lancerPersonnage(String(b.id)); break;
    default: throw new Error(`Action inconnue : ${b.action}`);
  }
  return json({ ok: true, tache: t.id });
});
