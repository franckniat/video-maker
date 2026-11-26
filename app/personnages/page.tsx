"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ImageIcon, Loader2, Save, Volume2 } from "lucide-react";
import { api, useApi } from "@/components/api";
import { Chargement, EnTete, Erreur, SuiviTache } from "@/components/communs";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/card";
import { Champ, Input, Textarea } from "@/components/ui/input";
import { urlFichier } from "@/lib/utils";
import type { Personnage } from "@/lib/usine";

type P = Personnage & { voix: string; voixGemini: string; role: string; image: number | null };

/** Silhouette simple aux couleurs du personnage (quand l'image Remotion n'est pas encore faite). */
const Silhouette = ({ p }: { p: P }) => (
  <svg viewBox="0 0 100 140" className="h-full">
    <ellipse cx="50" cy="134" rx="26" ry="4" fill="#00000015" />
    <rect x="36" y="92" width="11" height="38" rx="5" fill={p.bas ?? "#333"} />
    <rect x="53" y="92" width="11" height="38" rx="5" fill={p.bas ?? "#333"} />
    {p.robe ? <path d="M30 60 h40 l8 46 h-56z" fill={p.haut} /> : <rect x="30" y="56" width="40" height="44" rx="12" fill={p.haut ?? "#888"} />}
    <circle cx="50" cy="36" r="17" fill={p.peau ?? "#8a5a3a"} />
    {p.coiffure === "afro" ? <circle cx="50" cy="27" r="20" fill={p.couleurCoiffure} opacity="0.95" /> : null}
    {p.coiffure === "foulard" ? <path d="M31 30 q19 -22 38 0 v-6 q-19 -18 -38 0z" fill={p.couleurCoiffure} /> : null}
    {p.coiffure === "casquette" ? <path d="M33 26 q17 -16 34 0 v4 h12 v3 h-46z" fill={p.couleurCoiffure} /> : null}
    {p.coiffure === "degrade" ? <path d="M33 30 q17 -20 34 0 q-17 -9 -34 0z" fill={p.couleurCoiffure} /> : null}
    <circle cx="44" cy="38" r="2" fill="#1b1411" />
    <circle cx="56" cy="38" r="2" fill="#1b1411" />
    {p.lunettes ? <g fill="none" stroke="#1b1411" strokeWidth="1.5"><circle cx="44" cy="38" r="5" /><circle cx="56" cy="38" r="5" /></g> : null}
    <path d="M44 45 q6 5 12 0" stroke="#1b1411" strokeWidth="1.8" fill="none" strokeLinecap="round" />
  </svg>
);

function CartePerso({ p, onMaj }: { p: P; onMaj: () => void }) {
  const [voix, setVoix] = useState(p.voix);
  const [role, setRole] = useState(p.role);
  const [test, setTest] = useState(false);
  const [tache, setTache] = useState<string | null>(null);
  useEffect(() => { setVoix(p.voix); setRole(p.role); }, [p.voix, p.role]);
  const modifie = voix !== p.voix || role !== p.role;
  const enregistrer = async () => {
    try {
      await api("/api/personnages", { method: "PUT", corps: { id: p.id, voix, role } });
      toast.success(`${p.nom} enregistré`);
      onMaj();
    } catch (e) { toast.error((e as Error).message); }
  };
  const tester = async () => {
    setTest(true);
    try {
      const r = await fetch(`/api/personnages/${p.id}/tester`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      if (!r.ok) throw new Error((await r.json()).erreur);
      const url = URL.createObjectURL(await r.blob());
      await new Audio(url).play();
    } catch (e) { toast.error((e as Error).message); } finally { setTest(false); }
  };
  return (
    <Card className="flex gap-4 p-4">
      <div className="flex h-44 w-28 shrink-0 items-end justify-center overflow-hidden rounded-lg border border-border bg-[#f4efe3]">
        {p.image ? <div role="img" aria-label={p.nom} className="size-full bg-no-repeat" style={{ backgroundImage: `url(${urlFichier("personnages", `${p.id}.jpeg`, p.image)})`, backgroundSize: "300% auto", backgroundPosition: "50% 66%" }} /> : <Silhouette p={p} />}
      </div>
      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="font-display text-lg font-bold">{p.nom}</div>
            <div className="font-mono text-xs text-muted-foreground">{p.id}</div>
          </div>
          {p.voix ? <Badge ton="ok">voix réglée</Badge> : <Badge ton="attention">sans voix</Badge>}
        </div>
        <Champ label={`Voix ElevenLabs (VOIX_${p.id.toUpperCase()})`}>
          <Input value={voix} onChange={(e) => setVoix(e.target.value)} placeholder="Voice ID" className="font-mono text-xs" />
        </Champ>
        <Champ label="Rôle (repris dans les prompts)">
          <Textarea value={role} onChange={(e) => setRole(e.target.value)} rows={2} className="min-h-0 text-xs" />
        </Champ>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={enregistrer} disabled={!modifie}><Save /> Enregistrer</Button>
          <Button size="sm" variant="outline" onClick={tester} disabled={!p.voix || test} title="Phrase courte (≈ 45 caractères ElevenLabs)">{test ? <Loader2 className="animate-spin" /> : <Volume2 />} Tester la voix</Button>
          <Button size="sm" variant="ghost" onClick={async () => { const r = await api<{ tache: string }>(`/api/personnages/${p.id}/image`, { method: "POST" }); setTache(r.tache); }}><ImageIcon /> {p.image ? "Refaire l'image" : "Image Remotion"}</Button>
        </div>
        {tache ? <SuiviTache id={tache} compact onFini={() => { onMaj(); setTimeout(() => setTache(null), 1500); }} /> : null}
      </div>
    </Card>
  );
}

export default function Personnages() {
  const { data, erreur, recharger } = useApi<{ personnages: P[]; moteur: string; cleElevenLabs: boolean }>("/api/personnages");
  return (
    <>
      <EnTete
        titre="Personnages"
        description={<>Lus dans <span className="font-mono text-xs">usine/src/personnages/catalogue.ts</span>. La voix de chacun est une ligne <span className="font-mono text-xs">VOIX_NOM=…</span> de cles.txt. « Tester la voix » consomme quelques dizaines de caractères ElevenLabs.</>}
      />
      <Erreur message={erreur} />
      {data && data.moteur === "gemini" ? <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Moteur de voix actuel : Gemini (MOTEUR_VOIX=gemini). Les voix ElevenLabs ci-dessous ne servent que si tu repasses sur ElevenLabs.</div> : null}
      {data && !data.cleElevenLabs ? <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Aucune clé ElevenLabs dans cles.txt : renseigne-la dans Réglages pour tester les voix.</div> : null}
      {!data ? <Chargement /> : (
        <div className="grid gap-4 lg:grid-cols-2">
          {data.personnages.map((p) => <CartePerso key={p.id} p={p} onMaj={recharger} />)}
        </div>
      )}
    </>
  );
}
