"use client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, CircleX, FolderSearch, KeyRound, Plug, Save, Terminal } from "lucide-react";
import { api, useApi } from "@/components/api";
import { Chargement, EnTete } from "@/components/communs";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Champ, Input, Select, Textarea } from "@/components/ui/input";
import type { Config } from "@/lib/config";

type R = { config: Config; verification: { ok: boolean; points: { nom: string; ok: boolean }[] }; cles: Record<string, string>; autres: string[]; plateforme: string; node: string };

export default function Reglages() {
  const { data, recharger } = useApi<R>("/api/reglages");
  const [c, setC] = useState<Config | null>(null);
  const [cles, setCles] = useState<Record<string, string>>({});
  const [verif, setVerif] = useState<R["verification"] | null>(null);
  const [test, setTest] = useState<string | null>(null);
  useEffect(() => { if (data) { setC(data.config); setCles(data.cles); setVerif(data.verification); } }, [data]);
  if (!data || !c) return <Chargement />;
  const verifier = async () => setVerif(await api<R["verification"]>("/api/reglages/verifier", { corps: { dossier: c.dossierMontages } }));
  const enregistrer = async () => {
    try {
      await api("/api/reglages", { method: "PUT", corps: { ...c, cles } });
      toast.success("Réglages enregistrés");
      void recharger();
    } catch (e) { toast.error((e as Error).message); }
  };
  const secret = (k: string, label: string, aide?: string) => (
    <Champ label={label} aide={aide}>
      <div className="flex gap-2">
        <Input value={cles[k] ?? ""} onChange={(e) => setCles({ ...cles, [k]: e.target.value })} onFocus={(e) => { if ((cles[k] ?? "").includes("…")) { setCles({ ...cles, [k]: "" }); e.target.placeholder = "Colle la nouvelle clé (vide = inchangée)"; } }} className="font-mono text-xs" placeholder="(aucune)" autoComplete="off" />
        {data.cles[k] ? <Badge ton="ok" className="self-center">enregistrée</Badge> : <Badge ton="attention" className="self-center">absente</Badge>}
      </div>
    </Champ>
  );
  return (
    <>
      <EnTete titre="Réglages" actions={<Button onClick={enregistrer}><Save /> Enregistrer</Button>} description="Enregistrés dans video-maker.config.json (dossier de video-maker) et dans cles.txt (dossier atelier)." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><FolderSearch className="size-4" /> Dossier de l’atelier</CardTitle><CardDescription>Celui qui contient usine/, projets/, scripts/ et exports/.</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <Input value={c.dossierMontages} onChange={(e) => setC({ ...c, dossierMontages: e.target.value })} className="font-mono text-xs" placeholder="(vide = le dossier atelier livré avec video-maker)" />
              <Button variant="outline" onClick={verifier}>Vérifier</Button>
            </div>
            {verif ? (
              <ul className="space-y-1 text-sm">
                {verif.points.map((p) => <li key={p.nom} className="flex items-center gap-2">{p.ok ? <CheckCircle2 className="size-4 text-emerald-600" /> : <CircleX className="size-4 text-red-600" />}{p.nom}</li>)}
              </ul>
            ) : null}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Terminal className="size-4" /> Node et environnement</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Champ label="Commande node (ou chemin complet de node.exe)" aide={data.node ? `Version détectée : ${data.node}` : "node introuvable avec ce réglage"}>
              <Input value={c.node} onChange={(e) => setC({ ...c, node: e.target.value })} className="font-mono text-xs" placeholder="node ou C:\Program Files\nodejs\node.exe" />
            </Champ>
            <Champ label="Port de Remotion Studio"><Input type="number" value={c.portStudio} onChange={(e) => setC({ ...c, portStudio: Number(e.target.value) })} className="w-32" /></Champ>
            <Champ label="Variables d'environnement supplémentaires pour les outils (NOM=valeur, une par ligne)" aide="Vide en temps normal sous Windows. Exemple : REMOTION_CHROME=… pour un navigateur précis.">
              <Textarea value={c.envSupplementaires} onChange={(e) => setC({ ...c, envSupplementaires: e.target.value })} rows={4} className="font-mono text-xs" placeholder="# vide par défaut" />
            </Champ>
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><KeyRound className="size-4" /> cles.txt — voix</CardTitle>
            <CardDescription>Les clés ne quittent jamais ton PC et ne sont jamais réaffichées en entier. Pour changer une clé, clique dans le champ et colle la nouvelle. Les voix des personnages se règlent dans la page Personnages.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            {secret("ELEVENLABS_API_KEY", "Clé API ElevenLabs", "Permission « Text to Speech » nécessaire.")}
            <Champ label="Modèle ElevenLabs" aide="eleven_v4 conseillé (émotions déduites des poses).">
              <Input value={cles.ELEVENLABS_MODELE ?? ""} onChange={(e) => setCles({ ...cles, ELEVENLABS_MODELE: e.target.value })} className="font-mono text-xs" placeholder="eleven_v4" list="modeles" />
              <datalist id="modeles"><option value="eleven_v4" /><option value="eleven_v3" /><option value="eleven_multilingual_v2" /></datalist>
            </Champ>
            <Champ label="Moteur de voix par défaut (MOTEUR_VOIX)">
              <Select value={cles.MOTEUR_VOIX ?? ""} onChange={(e) => setCles({ ...cles, MOTEUR_VOIX: e.target.value })}>
                <option value="">ElevenLabs (par défaut)</option>
                <option value="gemini">Gemini (gratuit, 10 répliques / jour)</option>
              </Select>
            </Champ>
            {secret("GEMINI_API_KEY", "Clé Gemini (facultatif)", "Créée sur aistudio.google.com.")}
            <div className="flex items-center gap-3 md:col-span-2">
              <Button variant="outline" onClick={async () => { setTest("…"); try { const r = await api<{ ok: boolean; message: string }>("/api/reglages/elevenlabs", { method: "POST" }); setTest(r.message); } catch (e) { setTest((e as Error).message); } }}><Plug /> Tester la connexion ElevenLabs</Button>
              <span className="text-xs text-muted-foreground">{test ?? "Lit ton abonnement (ne consomme aucun caractère). Enregistre d'abord une nouvelle clé."}</span>
            </div>
            {data.autres.length ? <p className="text-xs text-muted-foreground md:col-span-2">Autres variables présentes dans cles.txt (gardées telles quelles) : {data.autres.join(", ")}</p> : null}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
