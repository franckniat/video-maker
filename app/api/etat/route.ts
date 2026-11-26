import fs from "node:fs";
import { gerer, json } from "@/lib/api";
import { chemins, lireConfig, verifierDossier } from "@/lib/config";
import { listerApplis } from "@/lib/usine";
import { listerScripts } from "@/lib/scripts";
import { listerExports } from "@/lib/exports";
import { listerTaches, tacheCourante } from "@/lib/taches";
import { etatStudio } from "@/lib/studio";

export const dynamic = "force-dynamic";

export const GET = gerer(async () => {
  const c = lireConfig();
  const v = verifierDossier(c.dossierMontages);
  if (!v.ok) return json({ configure: false, verification: v, dossier: c.dossierMontages });
  const scripts = listerScripts();
  const exportsListe = listerExports();
  return json({
    configure: true,
    dossier: c.dossierMontages,
    applis: listerApplis().map((a) => ({ id: a.id, nom: a.marque.nom, accent: a.marque.accent, logo: a.marque.logo })),
    scripts: { aFaire: scripts["a-faire"].length, faits: scripts.faits.length, exemples: scripts.exemples.length, aFaireListe: scripts["a-faire"].slice(0, 8) },
    exports: { total: exportsListe.length, recents: exportsListe.slice(0, 8).map(({ post, ...e }) => ({ ...e, aPost: !!post })) },
    tache: tacheCourante(),
    dernieres: listerTaches().slice(0, 5).map(({ journal, ...t }) => t),
    studio: etatStudio(),
    cacheVoix: fs.existsSync(chemins(c).cacheVoix) ? fs.readdirSync(chemins(c).cacheVoix).length : 0,
  });
});
