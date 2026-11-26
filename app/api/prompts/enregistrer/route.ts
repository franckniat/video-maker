import fs from "node:fs";
import path from "node:path";
import { gerer, json } from "@/lib/api";
import { nomSur } from "@/lib/config";
import { dossierScript, nomLibre } from "@/lib/scripts";

/** Enregistre les scripts choisis dans scripts/a-faire (jamais d'écrasement : -2, -3… si besoin). */
export const POST = gerer(async (req: Request) => {
  const { scripts } = await req.json();
  if (!Array.isArray(scripts) || !scripts.length) throw new Error("Aucun script à enregistrer");
  fs.mkdirSync(dossierScript("a-faire"), { recursive: true });
  const faits: string[] = [];
  for (const s of scripts) {
    let nom = nomSur(String(s.nom || "script.md"));
    if (!/\.(md|txt)$/i.test(nom)) nom += ".md";
    nom = nomLibre("a-faire", nom);
    fs.writeFileSync(path.join(dossierScript("a-faire"), nom), String(s.texte || ""));
    faits.push(nom);
  }
  return json({ ok: true, enregistres: faits });
});
