import { gerer, json } from "@/lib/api";
import { lireCles } from "@/lib/cles";

// Test de connexion facultatif : lit l'abonnement (ne consomme aucun caractère).
export const POST = gerer(async () => {
  const cle = lireCles().valeurs.ELEVENLABS_API_KEY;
  if (!cle) return json({ ok: false, message: "Aucune clé ElevenLabs dans cles.txt" });
  const r = await fetch("https://api.elevenlabs.io/v1/user/subscription", { headers: { "xi-api-key": cle } });
  if (!r.ok) {
    const t = (await r.text()).slice(0, 200).replace(cle, "•••");
    return json({ ok: false, message: r.status === 401 ? "Clé refusée (401) : vérifie la clé et sa permission." : `ElevenLabs ${r.status} : ${t}` });
  }
  const j = await r.json();
  return json({ ok: true, message: `Connexion OK — offre ${j.tier ?? "?"}, ${j.character_count ?? "?"} / ${j.character_limit ?? "?"} caractères utilisés ce mois-ci.` });
});
