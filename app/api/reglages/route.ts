import { gerer, json } from "@/lib/api";
import { ecrireConfig, lireConfig, verifierDossier } from "@/lib/config";
import { ecrireCles, lireCles, masquer, SECRETES } from "@/lib/cles";
import { versionNode } from "@/lib/actions";

export const dynamic = "force-dynamic";

const CLES_CONNUES = ["ELEVENLABS_API_KEY", "ELEVENLABS_MODELE", "MOTEUR_VOIX", "GEMINI_API_KEY", "GEMINI_MODELE", "ELEVENLABS_STABILITE", "ELEVENLABS_STYLE"];

export const GET = gerer(async () => {
  const c = lireConfig();
  const v = verifierDossier(c.dossierMontages);
  let cles: Record<string, string> = {};
  let autres: string[] = [];
  if (v.ok) {
    const { valeurs } = lireCles();
    for (const k of CLES_CONNUES) cles[k] = SECRETES.includes(k) ? masquer(valeurs[k]) : valeurs[k] ?? "";
    autres = Object.keys(valeurs).filter((k) => !CLES_CONNUES.includes(k) && !k.startsWith("VOIX_"));
  }
  return json({ config: c, verification: v, cles, autres, plateforme: process.platform, node: await versionNode() });
});

export const PUT = gerer(async (req: Request) => {
  const b = await req.json();
  const modifs: Record<string, unknown> = {};
  for (const k of ["dossierMontages", "node", "envSupplementaires"]) if (typeof b[k] === "string") modifs[k] = k === "envSupplementaires" ? b[k] : b[k].trim();
  if (b.portStudio) modifs.portStudio = Number(b.portStudio) || 3000;
  const c = ecrireConfig(modifs);
  if (b.cles && typeof b.cles === "object" && verifierDossier(c.dossierMontages).ok) {
    const m: Record<string, string | null> = {};
    for (const [k, v] of Object.entries(b.cles as Record<string, string>)) {
      if (!CLES_CONNUES.includes(k)) continue;
      if (SECRETES.includes(k)) {
        // une clé masquée renvoyée telle quelle = inchangée ; vide = supprimée seulement si demandé
        if (v === undefined || v === null || !String(v).trim() || String(v).includes("…") || String(v).includes("•")) continue;
      }
      m[k] = String(v).trim() === "" ? null : String(v).trim();
    }
    if (Object.keys(m).length) ecrireCles(m);
  }
  return json({ ok: true });
});
