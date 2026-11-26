import fs from "node:fs";
import path from "node:path";
import { gerer, json } from "@/lib/api";
import { slugifier } from "@/lib/config";
import { dossierScript, fichierScript, listerScripts, modeleScript, nomLibre, prochainNumero } from "@/lib/scripts";
import { listerApplis, listerCaptures, moduleScript, personnages } from "@/lib/usine";

export const dynamic = "force-dynamic";

export const GET = gerer(async () => {
  const m = await moduleScript();
  return json({
    scripts: listerScripts(),
    applis: listerApplis().map((a) => ({ id: a.id, nom: a.marque.nom, accent: a.marque.accent, captures: listerCaptures(a.id).map((c) => c.nom) })),
    personnages: personnages().map((p) => ({ id: p.id, nom: p.nom, haut: p.haut })),
    blocs: m.BLOCS,
    poses: m.POSES,
    expressions: m.EXPRESSIONS,
  });
});

/** Nouveau script dans a-faire (modèle simple, ou copie d'un script existant). */
export const POST = gerer(async (req: Request) => {
  const b = await req.json();
  const appli = String(b.appli || "").toLowerCase();
  if (!appli) throw new Error("Choisis une appli");
  const titre = String(b.titre || "Nouvelle vidéo").trim();
  let texte: string;
  if (b.depuis?.dossier && b.depuis?.nom) {
    texte = fs.readFileSync(fichierScript(b.depuis.dossier, b.depuis.nom), "utf8");
    texte = texte.replace(/^(\s*appli\s*:).*$/m, `$1 ${appli}`).replace(/^(\s*titre\s*:).*$/m, `$1 ${titre}`);
  } else if (typeof b.texte === "string" && b.texte.trim()) texte = b.texte;
  else texte = modeleScript({ appli, titre, invite: b.invite, hote: b.hote, musique: b.musique, langue: b.langue });
  const nom = nomLibre("a-faire", b.nom ? String(b.nom) : `${appli}-${prochainNumero(appli)}-${slugifier(titre).split("-").slice(0, 4).join("-") || "video"}.md`);
  fs.mkdirSync(dossierScript("a-faire"), { recursive: true });
  fs.writeFileSync(path.join(dossierScript("a-faire"), nom), texte);
  return json({ ok: true, dossier: "a-faire", nom });
});
