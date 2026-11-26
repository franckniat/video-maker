"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, ClipboardPaste, Copy, ExternalLink, FilePlus2, Globe, Languages, Lightbulb, PenLine, Save, Sparkles, Wrench } from "lucide-react";
import { api, copier, useApi } from "@/components/api";
import { Chargement, EnTete } from "@/components/communs";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Champ, Input, Select, Textarea } from "@/components/ui/input";
import { cn, duree } from "@/lib/utils";
import type { InfoScript } from "@/lib/scripts";
import type { Validation } from "@/lib/usine";

type TypeP = "nouveau-projet" | "idees" | "scripts" | "corriger" | "traduire";
const TYPES: { id: TypeP; titre: string; desc: string; icone: typeof Globe }[] = [
  { id: "nouveau-projet", titre: "Nouveau projet", desc: "À partir du lien d'un site : marque.json, captures, idées, 2 scripts", icone: Globe },
  { id: "idees", titre: "10 idées de vidéos", desc: "Pour une appli existante", icone: Lightbulb },
  { id: "scripts", titre: "Écrire des scripts", desc: "N scripts sur un thème, au bon format", icone: PenLine },
  { id: "corriger", titre: "Corriger un script", desc: "Avec les erreurs du vérificateur", icone: Wrench },
  { id: "traduire", titre: "Traduire en anglais", desc: "Version « langue: en » d'un script", icone: Languages },
];

type Detecte = { nom: string; texte: string; nomPropose: boolean; existe: boolean; validation: Validation; garder?: boolean };

function Prompts() {
  const params = useSearchParams();
  const { data: meta } = useApi<{ scripts: Record<string, InfoScript[]>; applis: { id: string; nom: string }[] }>("/api/scripts");
  const [type, setType] = useState<TypeP>((params.get("type") as TypeP) || "scripts");
  const [f, setF] = useState({ appli: "", url: "", nombre: "3", theme: "", source: params.get("dossier") && params.get("nom") ? `${params.get("dossier")}/${params.get("nom")}` : "", script: "" });
  const [prompt, setPrompt] = useState("");
  const [reponse, setReponse] = useState("");
  const [detectes, setDetectes] = useState<Detecte[] | null>(null);
  const [enregistres, setEnregistres] = useState<string[]>([]);
  const [erreursScript, setErreursScript] = useState<string[]>([]);

  useEffect(() => { if (meta && !f.appli && meta.applis[0]) setF((x) => ({ ...x, appli: meta.applis[0].id })); }, [meta, f.appli]);
  // script source (corriger / traduire) : texte + erreurs du validateur
  useEffect(() => {
    if (!f.source) return;
    const [d, ...n] = f.source.split("/");
    api<{ texte: string }>(`/api/scripts/${d}/${encodeURIComponent(n.join("/"))}`).then(async (r) => {
      setF((x) => ({ ...x, script: r.texte }));
      const v = await api<Validation>("/api/valider", { corps: { texte: r.texte } });
      setErreursScript([...v.erreurs, ...v.avertissements].map((e) => (e.ligne ? `Ligne ${e.ligne} : ${e.message}` : e.message)));
    }).catch((e) => toast.error(e.message));
  }, [f.source]);

  const generer = async () => {
    try {
      const nomScript = f.source ? f.source.split("/").slice(1).join("/") : undefined;
      const r = await api<{ prompt: string }>("/api/prompts", { corps: { type, appli: f.appli, url: f.url, nombre: Number(f.nombre), theme: f.theme, script: f.script, nomScript, erreurs: erreursScript } });
      setPrompt(r.prompt);
    } catch (e) { toast.error((e as Error).message); }
  };
  const analyser = async () => {
    try {
      const r = await api<{ scripts: Detecte[] }>("/api/prompts/importer", { corps: { reponse } });
      setDetectes(r.scripts.map((s) => ({ ...s, garder: true })));
      setEnregistres([]);
      if (!r.scripts.length) toast.warning("Aucun script trouvé dans la réponse (il faut un bloc de code qui commence par ---)");
    } catch (e) { toast.error((e as Error).message); }
  };
  const enregistrer = async () => {
    const choisis = (detectes ?? []).filter((d) => d.garder);
    try {
      const r = await api<{ enregistres: string[] }>("/api/prompts/enregistrer", { corps: { scripts: choisis.map((d) => ({ nom: d.nom, texte: d.texte })) } });
      setEnregistres(r.enregistres);
      toast.success(`${r.enregistres.length} script(s) enregistré(s) dans scripts/a-faire/`);
    } catch (e) { toast.error((e as Error).message); }
  };

  const tous = meta ? (["a-faire", "faits", "exemples"] as const).flatMap((d) => (meta.scripts[d] ?? []).map((s) => ({ d, s }))) : [];
  const besoinAppli = type === "idees" || type === "scripts";
  const besoinScript = type === "corriger" || type === "traduire";

  return (
    <>
      <EnTete
        titre="Prompts pour Claude"
        description="Gratuit, sans API : video-maker prépare un prompt complet (format, blocs, images, contexte de l'appli, personnages). Copie-le dans claude.ai, puis colle la réponse plus bas pour enregistrer les scripts."
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {TYPES.map((t) => (
          <button key={t.id} onClick={() => { setType(t.id); setPrompt(""); }} className={cn("flex flex-col items-start rounded-xl border p-4 text-left transition-colors", type === t.id ? "border-primary bg-primary/10" : "border-border bg-card hover:bg-muted")}>
            <t.icone className={cn("mb-2 size-5", type === t.id ? "text-primary" : "text-muted-foreground")} />
            <div className="font-semibold">{t.titre}</div>
            <div className="text-xs text-muted-foreground">{t.desc}</div>
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[360px_1fr]">
        <Card>
          <CardHeader><CardTitle>1. Ta demande</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {!meta ? <Chargement /> : null}
            {type === "nouveau-projet" ? <Champ label="Lien du site" aide="Claude visitera le site et proposera marque.json, captures, idées et 2 scripts."><Input value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} placeholder="https://monappli.com" /></Champ> : null}
            {besoinAppli && meta ? <Champ label="Appli"><Select value={f.appli} onChange={(e) => setF({ ...f, appli: e.target.value })}>{meta.applis.map((a) => <option key={a.id} value={a.id}>{a.nom}</option>)}</Select></Champ> : null}
            {type === "scripts" ? (
              <>
                <Champ label="Nombre de scripts"><Input type="number" min={1} max={20} value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} /></Champ>
                <Champ label="Thème (facultatif)"><Textarea value={f.theme} onChange={(e) => setF({ ...f, theme: e.target.value })} rows={3} placeholder="Ex. le budget des étudiants à Yaoundé" /></Champ>
              </>
            ) : null}
            {besoinScript && meta ? (
              <>
                <Champ label="Script">
                  <Select value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })}>
                    <option value="">— choisir —</option>
                    {tous.map(({ d, s }) => <option key={`${d}/${s.nom}`} value={`${d}/${s.nom}`}>{d} · {s.nom}</option>)}
                  </Select>
                </Champ>
                {type === "corriger" && f.source ? (
                  erreursScript.length ? (
                    <div className="rounded-md border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
                      <div className="mb-1 font-semibold">{erreursScript.length} remarque(s) du vérificateur incluse(s) :</div>
                      <ul className="list-disc space-y-0.5 pl-4">{erreursScript.slice(0, 8).map((e, i) => <li key={i}>{e}</li>)}</ul>
                    </div>
                  ) : <div className="text-xs text-emerald-700">Le vérificateur ne signale rien.</div>
                ) : null}
              </>
            ) : null}
            <Button className="w-full" onClick={generer} disabled={(besoinScript && !f.script) || (type === "nouveau-projet" && !f.url.trim())}><Sparkles /> Fabriquer le prompt</Button>
          </CardContent>
        </Card>
        <Card className="flex flex-col">
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
            <div>
              <CardTitle>2. Le prompt à copier</CardTitle>
              <CardDescription>{prompt ? `${prompt.length.toLocaleString("fr-FR")} caractères — modifiable avant de copier` : "Clique sur « Fabriquer le prompt »."}</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" disabled={!prompt} onClick={async () => { if (await copier(prompt)) toast.success("Prompt copié"); }}><Copy /> Copier</Button>
              <Button disabled={!prompt} onClick={async () => { await copier(prompt); window.open("https://claude.ai/new", "_blank"); toast.success("Prompt copié : colle-le dans claude.ai (Ctrl+V)"); }}><ExternalLink /> Copier et ouvrir claude.ai</Button>
            </div>
          </CardHeader>
          <CardContent className="flex-1">
            <Textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} className="h-[420px] font-mono text-xs leading-relaxed" placeholder="Le prompt apparaîtra ici." />
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>3. Coller la réponse de Claude</CardTitle>
          <CardDescription>video-maker repère chaque script (bloc de code qui commence par --- et ligne « Nom du fichier : … »), le vérifie et l&apos;enregistre dans scripts/a-faire/.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea value={reponse} onChange={(e) => setReponse(e.target.value)} rows={8} className="font-mono text-xs" placeholder="Colle ici toute la réponse de Claude…" />
          <div className="flex gap-2">
            <Button onClick={analyser} disabled={!reponse.trim()}><ClipboardPaste /> Analyser la réponse</Button>
            {detectes?.length ? <Button variant="outline" onClick={enregistrer} disabled={!detectes.some((d) => d.garder)}><Save /> Enregistrer {detectes.filter((d) => d.garder).length} script(s) dans a-faire</Button> : null}
          </div>
          {detectes?.length ? (
            <div className="space-y-3">
              {detectes.map((d, i) => (
                <div key={i} className={cn("rounded-lg border p-3", d.validation.ok ? "border-emerald-200" : "border-red-200")}>
                  <div className="flex flex-wrap items-center gap-3">
                    <input type="checkbox" checked={!!d.garder} onChange={(e) => setDetectes(detectes.map((x, k) => (k === i ? { ...x, garder: e.target.checked } : x)))} />
                    <Input value={d.nom} onChange={(e) => setDetectes(detectes.map((x, k) => (k === i ? { ...x, nom: e.target.value } : x)))} className="w-80 font-mono text-xs" />
                    {d.validation.ok ? <Badge ton="ok"><CheckCircle2 />valide</Badge> : <Badge ton="erreur"><AlertTriangle />{d.validation.erreurs.length} erreur(s)</Badge>}
                    {d.existe ? <Badge ton="attention">nom déjà pris : un suffixe sera ajouté</Badge> : null}
                    {!d.nomPropose ? <Badge>nom déduit du titre</Badge> : null}
                    <span className="text-xs text-muted-foreground">{d.validation.meta.titre} · {d.validation.repliques} répliques · {d.validation.caracteres} car. · ≈ {duree(d.validation.dureeEstimee)}</span>
                  </div>
                  {!d.validation.ok ? <ul className="mt-2 list-disc pl-10 text-xs text-red-700">{d.validation.erreurs.map((e, k) => <li key={k}>{e.ligne ? `Ligne ${e.ligne} : ` : ""}{e.message}</li>)}</ul> : null}
                  {d.validation.avertissements.length ? <ul className="mt-1 list-disc pl-10 text-xs text-amber-800">{d.validation.avertissements.map((e, k) => <li key={k}>{e.ligne ? `Ligne ${e.ligne} : ` : ""}{e.message}</li>)}</ul> : null}
                </div>
              ))}
            </div>
          ) : null}
          {enregistres.length ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm">
              <div className="mb-1 font-medium text-emerald-900">Enregistrés dans scripts/a-faire/ :</div>
              <ul className="space-y-1">{enregistres.map((n) => <li key={n}><Link className="flex items-center gap-1.5 text-primary hover:underline" href={`/scripts/a-faire/${encodeURIComponent(n)}`}><FilePlus2 className="size-3.5" />{n}</Link></li>)}</ul>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </>
  );
}

export default function PagePrompts() {
  return <Suspense fallback={<Chargement />}><Prompts /></Suspense>;
}
