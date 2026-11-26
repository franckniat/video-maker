import fs from "node:fs";
import path from "node:path";
import { gerer, json } from "@/lib/api";
import { ecrireConfig, lireConfig } from "@/lib/config";
import { ecrireCles, lireCles } from "@/lib/cles";
import { ROLES_DEFAUT, personnages } from "@/lib/usine";
import { dossierPersonnages } from "@/lib/actions";

export const dynamic = "force-dynamic";

export const GET = gerer(async () => {
  const { valeurs } = lireCles();
  const roles = { ...ROLES_DEFAUT, ...(lireConfig().roles ?? {}) };
  const liste = personnages().map((p) => {
    const img = path.join(dossierPersonnages(), `${p.id}.jpeg`);
    return { ...p, voix: valeurs[`VOIX_${p.id.toUpperCase()}`] ?? "", voixGemini: valeurs[`VOIX_GEMINI_${p.id.toUpperCase()}`] ?? "", role: roles[p.id] ?? "", image: fs.existsSync(img) ? fs.statSync(img).mtimeMs : null };
  });
  return json({ personnages: liste, moteur: (valeurs.MOTEUR_VOIX || "elevenlabs").toLowerCase(), cleElevenLabs: !!valeurs.ELEVENLABS_API_KEY });
});

export const PUT = gerer(async (req: Request) => {
  const b = await req.json();
  const id = String(b.id || "").toLowerCase().replace(/[^a-z0-9_]/g, "");
  if (!id) throw new Error("Personnage inconnu");
  if (typeof b.voix === "string") {
    const v = b.voix.trim();
    if (v && !/^[A-Za-z0-9_-]{6,64}$/.test(v)) throw new Error("Identifiant de voix invalide (copie le « Voice ID » d'ElevenLabs)");
    ecrireCles({ [`VOIX_${id.toUpperCase()}`]: v || null });
  }
  if (typeof b.role === "string") {
    const c = lireConfig();
    ecrireConfig({ roles: { ...(c.roles ?? {}), [id]: b.role.trim() } });
  }
  return json({ ok: true });
});
