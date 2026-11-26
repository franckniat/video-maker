import { gerer, json, type Ctx } from "@/lib/api";
import { lireCles } from "@/lib/cles";

/** Fait dire une phrase courte à la voix du personnage (ElevenLabs, quelques dizaines de caractères). */
export const POST = gerer(async (req: Request, ctx: Ctx<{ id: string }>) => {
  const { id } = await ctx.params;
  const b = await req.json().catch(() => ({}));
  const { valeurs } = lireCles();
  const cle = valeurs.ELEVENLABS_API_KEY;
  const voix = valeurs[`VOIX_${id.toUpperCase()}`];
  if (!cle) return json({ erreur: "Aucune clé ElevenLabs dans cles.txt (page Réglages)" }, 400);
  if (!voix) return json({ erreur: `Pas de voix pour ce personnage : renseigne VOIX_${id.toUpperCase()}` }, 400);
  const nom = id.charAt(0).toUpperCase() + id.slice(1);
  const texte = String(b.texte || `Bonjour, moi c'est ${nom}. On regarde ça ensemble ?`).slice(0, 120);
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voix)}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": cle, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({ text: texte, model_id: valeurs.ELEVENLABS_MODELE || "eleven_multilingual_v2" }),
  });
  if (!r.ok) {
    const t = (await r.text()).slice(0, 300).split(cle).join("•••");
    return json({ erreur: `ElevenLabs ${r.status} : ${t}` }, 400);
  }
  return new Response(await r.arrayBuffer(), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
});
