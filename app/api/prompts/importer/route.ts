import fs from "node:fs";
import path from "node:path";
import { gerer, json } from "@/lib/api";
import { detecterScripts } from "@/lib/prompts";
import { dossierScript, prochainNumero } from "@/lib/scripts";
import { valider } from "@/lib/usine";

/** Détecte les scripts dans une réponse collée et les valide (rien n'est encore enregistré). */
export const POST = gerer(async (req: Request) => {
  const { reponse } = await req.json();
  const trouves = detecterScripts(String(reponse || ""));
  const numeros: Record<string, number> = {};
  const res = [];
  for (const s of trouves) {
    let nom = s.nom;
    if (nom.includes("-XXX-")) {
      const appli = nom.split("-XXX-")[0];
      numeros[appli] ??= Number(prochainNumero(appli));
      nom = nom.replace("-XXX-", `-${String(numeros[appli]++).padStart(3, "0")}-`);
    }
    const existe = fs.existsSync(path.join(dossierScript("a-faire"), nom));
    res.push({ ...s, nom, existe, validation: await valider(s.texte) });
  }
  return json({ scripts: res });
});
