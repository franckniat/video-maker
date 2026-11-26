"use client";
import Link from "next/link";
import dynamic from "next/dynamic";
import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle, ArrowRightLeft, CheckCircle2, Clapperboard, Clock, Eye, FileText, Film, Image as ImageIcon, Loader2, MessageSquareText, Mic, Play, Save, Square, Trash2, Type, Wand2,
} from "lucide-react";
import { api, useApi } from "@/components/api";
import { Chargement, EnTete, Erreur, SuiviTache } from "@/components/communs";
import { BarreInsertion } from "@/components/insertion";
import { ChoixFormats, MOTEURS } from "@/components/lot";
import type { EditeurAPI, Marque } from "@/components/editeur";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Vide } from "@/components/ui/card";
import { Confirmer } from "@/components/ui/dialog";
import { Champ, Select } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn, duree, quand, urlFichier } from "@/lib/utils";
import type { InfoScript } from "@/lib/scripts";
import type { Validation } from "@/lib/usine";
import type { Tache } from "@/lib/taches";

const Editeur = dynamic(() => import("@/components/editeur").then((m) => m.Editeur), { ssr: false, loading: () => <div className="h-[480px] animate-pulse bg-muted/40" /> });

type Meta = { applis: { id: string; nom: string; captures: string[] }[]; personnages: { id: string; nom: string }[]; blocs: string[]; poses: string[]; expressions: string[] };
type Cache = { moteur: string; modele: string; erreurs: string[]; total: number; enCache: number; caracteresAGenerer: number; repliques: { n: number; ligne: number; qui: string; dit: string; caracteres: number; enCache: boolean; voixManquante: string | null }[] };
type VideoInfo = {
  info: InfoScript;
  video: null | { titre: string; duree: number; prepare: number; synthetique: boolean; plans: number; voixWav: number | null; repliques: { qui: string; pose: string; expr: string; texte: string; d: number; f: number; duree: number; caracteres: number; vitesse: number }[] };
  planche: null | { cree: number; duree: number; synthetique: boolean; images: { fichier: string; d: number; f: number; bloc: { type: string; arg: string } | null; titre: string | null; repliques: number[] }[] };
};

const dec = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };

/* ─────────────── page ─────────────── */
export default function PageScript({ params }: { params: Promise<{ dossier: string; nom: string }> }) {
  const p = use(params);
  const dossier = p.dossier;
  const nom = dec(p.nom);
  const router = useRouter();
  const base = `/api/scripts/${dossier}/${encodeURIComponent(nom)}`;
  const { data: fichier, erreur } = useApi<{ texte: string; info: InfoScript }>(base);
  const { data: meta } = useApi<Meta>("/api/scripts");
  const [texte, setTexte] = useState<string | null>(null);
  const [original, setOriginal] = useState("");
  const [validation, setValidation] = useState<Validation | null>(null);
  const [onglet, setOnglet] = useState("script");
  const [tache, setTache] = useState<string | null>(null);
  const [suppr, setSuppr] = useState(false);
  const [rev, setRev] = useState(0); // force le rechargement des onglets après une tâche
  const ed = useRef<EditeurAPI>(null);

  useEffect(() => {
    if (fichier && texte === null) { setTexte(fichier.texte); setOriginal(fichier.texte); }
  }, [fichier, texte]);

  // reprendre une tâche en cours pour ce script
  useEffect(() => {
    api<{ taches: Tache[] }>("/api/taches").then((r) => {
      const t = r.taches.find((x) => (x.etat === "en-cours" || x.etat === "attente") && x.script?.nom === nom);
      if (t) setTache(t.id);
    }).catch(() => {});
  }, [nom]);

  // validation en direct (≈ 0,4 s après la dernière frappe)
  useEffect(() => {
    if (texte === null) return;
    const t = setTimeout(() => { api<Validation>("/api/valider", { corps: { texte } }).then(setValidation).catch((e) => toast.error(e.message)); }, 400);
    return () => clearTimeout(t);
  }, [texte]);

  const modifie = texte !== null && texte !== original;
  const sauver = useCallback(async () => {
    const t = ed.current?.valeur() ?? texte;
    if (t === null || t === undefined) return false;
    try {
      await api(base, { method: "PUT", corps: { texte: t } });
      setOriginal(t);
      return true;
    } catch (e) { toast.error((e as Error).message); return false; }
  }, [base, texte]);

  useEffect(() => {
    const avant = (e: BeforeUnloadEvent) => { if (modifie) { e.preventDefault(); } };
    window.addEventListener("beforeunload", avant);
    return () => window.removeEventListener("beforeunload", avant);
  }, [modifie]);

  const lancer = async (corps: Record<string, unknown>) => {
    if (modifie && !(await sauver())) return;
    try {
      const r = await api<{ tache: string }>("/api/taches", { corps: { dossier, nom, ...corps } });
      setTache(r.tache);
      toast.success("Tâche ajoutée à la file");
    } catch (e) { toast.error((e as Error).message); }
  };
  const finTache = (t: Tache) => {
    setRev((x) => x + 1);
    if (t.etat === "ok") toast.success(`${t.titre} : terminé`);
    if (t.script && (t.script.dossier !== dossier || t.script.nom !== nom)) router.replace(`/scripts/${t.script.dossier}/${encodeURIComponent(t.script.nom)}`);
  };

  const appli = (validation?.meta.appli || fichier?.info.appli || "").toLowerCase();
  const images = meta?.applis.find((a) => a.id === appli)?.captures ?? [];
  const marques: Marque[] = useMemo(() => [
    ...(validation?.erreurs ?? []).map((e) => ({ ...e, niveau: "error" as const })),
    ...(validation?.avertissements ?? []).map((e) => ({ ...e, niveau: "warning" as const })),
  ], [validation]);

  if (erreur) return <><EnTete retour={{ href: "/scripts", label: "Scripts" }} titre={nom} /><Erreur message={erreur} /></>;
  if (!fichier || texte === null) return <Chargement />;
  const info = fichier.info;

  return (
    <>
      <EnTete
        retour={{ href: `/scripts?onglet=${dossier}`, label: `Scripts / ${dossier}` }}
        titre={<span className="flex items-center gap-3">{validation?.meta.titre || info.titre}{modifie ? <Badge ton="attention">non enregistré</Badge> : null}</span>}
        description={<span className="font-mono text-xs">scripts/{dossier}/{nom} → exports/{appli || "?"}/{info.slug}/</span>}
        actions={
          <>
            <Button variant="outline" asChild><Link href={`/prompts?type=corriger&dossier=${dossier}&nom=${encodeURIComponent(nom)}`}><MessageSquareText /> Corriger / traduire avec Claude</Link></Button>
            {dossier !== "exemples" ? (
              <Button variant="outline" onClick={async () => {
                if (modifie && !(await sauver())) return;
                const vers = dossier === "a-faire" ? "faits" : "a-faire";
                const r = await api<{ dossier: string; nom: string }>(`${base}/deplacer`, { corps: { vers } });
                toast.success(`Déplacé dans ${vers}/`);
                router.replace(`/scripts/${r.dossier}/${encodeURIComponent(r.nom)}`);
              }}><ArrowRightLeft /> {dossier === "a-faire" ? "Ranger dans faits" : "Remettre à faire"}</Button>
            ) : null}
            <Button variant="ghost" className="text-red-700" onClick={() => setSuppr(true)}><Trash2 /></Button>
            <Button onClick={async () => { if (await sauver()) toast.success("Enregistré"); }} disabled={!modifie}><Save /> Enregistrer</Button>
          </>
        }
      />
      {tache ? <div className="mb-6"><SuiviTache id={tache} onFini={finTache} /></div> : null}
      <Tabs value={onglet} onValueChange={setOnglet}>
        <TabsList>
          <TabsTrigger value="script"><FileText /> Script</TabsTrigger>
          <TabsTrigger value="apercu"><Eye /> Aperçu gratuit</TabsTrigger>
          <TabsTrigger value="voix"><Mic /> Voix</TabsTrigger>
          <TabsTrigger value="rendu"><Clapperboard /> Rendu</TabsTrigger>
        </TabsList>

        <TabsContent value="script" forceMount className="data-[state=inactive]:hidden">
          <div className="grid gap-6 xl:grid-cols-[1fr_330px]">
            <Card className="overflow-hidden">
              {meta ? <BarreInsertion onInserer={(t) => ed.current?.insererLignes(t)} images={images} personnages={meta.personnages} poses={meta.poses} expressions={meta.expressions} parleurs={validation?.parleurs ?? []} /> : null}
              <div className="h-[calc(100vh-330px)] min-h-[480px]">
                <Editeur ref={ed} valeur={texte} onChange={setTexte} onSauver={async () => { if (await sauver()) toast.success("Enregistré"); }} marques={marques} />
              </div>
            </Card>
            <PanneauValidation v={validation} allerLigne={(n) => ed.current?.allerLigne(n)} />
          </div>
        </TabsContent>
        <TabsContent value="apercu">
          <OngletApercu base={base} rev={rev} occupe={!!tache} lancer={() => lancer({ action: "apercu" })} />
        </TabsContent>
        <TabsContent value="voix">
          <OngletVoix base={base} rev={rev} texte={original} lancer={(moteur) => lancer({ action: "voix", moteur })} />
        </TabsContent>
        <TabsContent value="rendu">
          <OngletRendu base={base} rev={rev} dossier={dossier} info={info} validation={validation} lancer={(c) => lancer({ action: "rendu", ...c })} />
        </TabsContent>
      </Tabs>
      <Confirmer ouvert={suppr} setOuvert={setSuppr} titre="Supprimer ce script ?" message={<>« {nom} » sera supprimé définitivement.</>} onConfirmer={async () => { await api(base, { method: "DELETE" }); toast.success("Script supprimé"); router.push("/scripts"); }} />
    </>
  );
}

/* ─────────────── validation ─────────────── */
function PanneauValidation({ v, allerLigne }: { v: Validation | null; allerLigne: (n: number) => void }) {
  if (!v) return <Card className="p-5 text-sm text-muted-foreground"><Loader2 className="mr-2 inline size-4 animate-spin" />Vérification…</Card>;
  const stats = [
    { l: "Répliques", v: v.repliques, i: Type, alerte: v.repliques > 14 || v.repliques < 6 },
    { l: "Visuels", v: v.visuels, i: ImageIcon },
    { l: "Caractères ElevenLabs", v: v.caracteres, i: Mic },
    { l: "Durée estimée (sans voix)", v: duree(v.dureeEstimee), i: Clock, alerte: v.dureeEstimee > 90 },
  ];
  return (
    <div className="space-y-4">
      <Card className={cn("p-4", v.ok ? "border-emerald-200" : "border-red-200")}>
        <div className="flex items-center gap-2 font-medium">
          {v.ok ? <CheckCircle2 className="size-5 text-emerald-600" /> : <AlertTriangle className="size-5 text-red-600" />}
          {v.ok ? "Script valide" : `${v.erreurs.length} erreur(s) à corriger`}
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {stats.map((s) => (
            <div key={s.l} className={cn("rounded-lg bg-muted/60 p-2.5", s.alerte && "bg-amber-50")}>
              <div className="flex items-center gap-1 text-[11px] text-muted-foreground"><s.i className="size-3" />{s.l}</div>
              <div className="font-display text-xl font-bold tabular-nums">{s.v}</div>
            </div>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">Conseillé : 8 à 14 répliques, 45 à 75 s. Une vidéo de 60 s ≈ 900 caractères. L&apos;estimation sans voix est souvent plus longue que la vraie voix.</p>
      </Card>
      {v.erreurs.length ? (
        <Card className="p-4">
          <div className="mb-2 text-sm font-semibold text-red-700">Erreurs</div>
          <ul className="space-y-1.5">
            {v.erreurs.map((e, i) => (
              <li key={i}>
                <button className="w-full rounded-md p-1.5 text-left text-xs hover:bg-red-50" onClick={() => e.ligne && allerLigne(e.ligne)}>
                  {e.ligne ? <Badge ton="erreur" className="mr-1.5">ligne {e.ligne}</Badge> : null}{e.message}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      {v.avertissements.length ? (
        <Card className="p-4">
          <div className="mb-2 text-sm font-semibold text-amber-800">À vérifier</div>
          <ul className="space-y-1.5">
            {v.avertissements.map((e, i) => (
              <li key={i}>
                <button className="w-full rounded-md p-1.5 text-left text-xs hover:bg-amber-50" onClick={() => e.ligne && allerLigne(e.ligne)}>
                  {e.ligne ? <Badge ton="attention" className="mr-1.5">ligne {e.ligne}</Badge> : null}{e.message}
                </button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      <Card className="p-4 text-xs text-muted-foreground">
        <div className="mb-1.5 font-semibold text-foreground">Mémo</div>
        <p><span className="font-mono">Nom (pose, expression): texte</span></p>
        <p className="mt-1">Nombres : <span className="font-mono">{"{26 000 F|vingt-six mille francs}"}</span></p>
        <p className="mt-1">Ctrl+S : enregistrer. Clique une erreur pour aller à la ligne.</p>
      </Card>
    </div>
  );
}

/* ─────────────── aperçu ─────────────── */
function OngletApercu({ base, rev, occupe, lancer }: { base: string; rev: number; occupe: boolean; lancer: () => void }) {
  const { data, recharger } = useApi<VideoInfo>(`${base}/video?rev=${rev}`);
  const studio = useApi<{ actif: boolean; url: string | null; erreur: string | null }>("/api/studio", 2000);
  const [attenteStudio, setAttenteStudio] = useState(false);
  useEffect(() => { void recharger(); }, [rev, recharger]);
  useEffect(() => {
    if (attenteStudio && studio.data?.url) { window.open(studio.data.url, "_blank"); setAttenteStudio(false); }
    if (attenteStudio && studio.data?.erreur) { toast.error(studio.data.erreur); setAttenteStudio(false); }
  }, [attenteStudio, studio.data]);
  const pl = data?.planche;
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Aperçu sans crédits</CardTitle>
          <CardDescription>Prépare la vidéo sans voix (minutage estimé, aucun appel ElevenLabs), puis rend une image par plan avec Remotion. Compte 30 s à 1 min.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button onClick={lancer} disabled={occupe}><Eye /> Préparer l&apos;aperçu</Button>
          {studio.data?.actif ? (
            <>
              <Button variant="outline" onClick={() => studio.data?.url && window.open(studio.data.url, "_blank")} disabled={!studio.data.url}>
                {studio.data.url ? <Play /> : <Loader2 className="animate-spin" />} Ouvrir Remotion Studio
              </Button>
              <Button variant="ghost" onClick={async () => { await api("/api/studio", { method: "DELETE" }); void studio.recharger(); }}><Square /> Arrêter le Studio</Button>
            </>
          ) : (
            <Button variant="outline" onClick={async () => { await api("/api/studio", { method: "POST" }); setAttenteStudio(true); void studio.recharger(); }}>
              <Film /> Ouvrir Remotion Studio
            </Button>
          )}
          <p className="w-full text-xs text-muted-foreground">Le Studio montre la dernière vidéo préparée (aperçu ou voix) : prépare d&apos;abord celle-ci.</p>
        </CardContent>
      </Card>
      {pl ? (
        <div>
          <div className="mb-3 flex items-center justify-between text-sm">
            <span className="font-semibold">{pl.images.length} plans · {duree(pl.duree)}{pl.synthetique ? " (durée estimée, sans voix)" : ""}</span>
            <span className="text-xs text-muted-foreground">Planche du {quand(pl.cree)}</span>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {pl.images.map((im, i) => {
              const reps = (data?.video?.repliques ?? []).filter((_, k) => im.repliques.includes(k));
              return (
                <div key={im.fichier} className="overflow-hidden rounded-lg border border-border bg-card">
                  <a href={urlFichier("apercus", `${data?.info.slug}/${im.fichier}`, pl.cree)} target="_blank" rel="noreferrer">
                    <img src={urlFichier("apercus", `${data?.info.slug}/${im.fichier}`, pl.cree)} alt="" className="aspect-[9/16] w-full object-cover" />
                  </a>
                  <div className="space-y-1 p-2 text-[11px]">
                    <div className="flex items-center justify-between">
                      <Badge ton={im.bloc ? "info" : "neutre"}>{im.bloc ? im.bloc.type : "—"}</Badge>
                      <span className="whitespace-nowrap text-[10px] tabular-nums text-muted-foreground">#{i + 1} · {im.d.toFixed(0)}–{im.f.toFixed(0)} s</span>
                    </div>
                    {im.bloc?.arg ? <div className="line-clamp-2 font-mono text-[10px] text-muted-foreground">{im.bloc.arg}</div> : null}
                    {reps.map((r, k) => <div key={k} className="line-clamp-2"><b className="capitalize">{r.qui}</b> : {r.texte}</div>)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <Vide icone={<ImageIcon />} titre="Pas encore d'aperçu">Clique sur « Préparer l&apos;aperçu » : une image par plan s&apos;affichera ici.</Vide>
      )}
    </div>
  );
}

/* ─────────────── voix ─────────────── */
function OngletVoix({ base, rev, texte, lancer }: { base: string; rev: number; texte: string; lancer: (moteur: string) => void }) {
  const [moteur, setMoteur] = useState("defaut");
  const [cache, setCache] = useState<Cache | null>(null);
  const [errCache, setErrCache] = useState<string | null>(null);
  const { data, recharger } = useApi<VideoInfo>(`${base}/video?rev=${rev}`);
  const audio = useRef<HTMLAudioElement>(null);
  const [joue, setJoue] = useState<number | null>(null);
  const fin = useRef<number | null>(null);
  useEffect(() => { void recharger(); }, [rev, recharger]);
  useEffect(() => {
    setCache(null);
    api<Cache>(`${base}/cache?moteur=${moteur}`).then((c) => { setCache(c); setErrCache(null); }).catch((e) => setErrCache(e.message));
  }, [base, moteur, rev, texte]);
  const v = data?.video;
  const reelles = v && !v.synthetique && v.voixWav;
  const jouer = (i: number) => {
    const a = audio.current;
    if (!a || !v) return;
    if (joue === i) { a.pause(); setJoue(null); return; }
    a.currentTime = v.repliques[i].d;
    fin.current = v.repliques[i].f;
    setJoue(i);
    void a.play();
  };
  const aGenerer = cache ? cache.total - cache.enCache : 0;
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Générer les voix</CardTitle>
          <CardDescription>Prépare la vidéo avec les vraies voix, sans rendu MP4. Seules les répliques absentes du cache partent chez ElevenLabs : une réplique modifiée seule est régénérée, les autres sont réutilisées gratuitement.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <Champ label="Moteur" className="w-80"><Select value={moteur} onChange={(e) => setMoteur(e.target.value)}>{MOTEURS.filter((m) => m.id !== "hors-ligne").map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}</Select></Champ>
            <Button onClick={() => lancer(moteur)} disabled={!cache || cache.erreurs.length > 0 || cache.repliques.some((r) => r.voixManquante)}>
              <Mic /> {aGenerer ? `Générer (${cache?.caracteresAGenerer} caractères à payer)` : "Préparer (tout est en cache, gratuit)"}
            </Button>
          </div>
          <Erreur message={errCache} />
          {cache ? (
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge ton="ok">{cache.enCache} / {cache.total} en cache</Badge>
              {aGenerer ? <Badge ton="attention">{aGenerer} à générer · {cache.caracteresAGenerer} caractères</Badge> : <Badge ton="ok">aucun crédit consommé</Badge>}
              <Badge>{cache.moteur} · {cache.modele}</Badge>
              {cache.repliques.filter((r) => r.voixManquante).map((r) => <Badge key={r.n} ton="erreur">{r.voixManquante} manquante</Badge>)}
            </div>
          ) : !errCache ? <div className="text-xs text-muted-foreground"><Loader2 className="mr-1 inline size-3 animate-spin" />Lecture du cache…</div> : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
          <div>
            <CardTitle>Répliques</CardTitle>
            <CardDescription>
              {reelles ? <>Voix préparées le {quand(v!.prepare)} — durée totale {duree(v!.duree)}. Une vitesse sous 10 caractères/s signale une prise trop lente.</> : v?.synthetique ? "Dernière préparation : aperçu sans voix. Génère les voix pour écouter." : "Aucune voix préparée pour l'instant."}
            </CardDescription>
          </div>
          {reelles ? <audio ref={audio} controls src={urlFichier("rendu", `${data!.info.slug}/voix.wav`, v!.voixWav)} onTimeUpdate={(e) => { if (fin.current && e.currentTarget.currentTime >= fin.current) { e.currentTarget.pause(); fin.current = null; setJoue(null); } }} onPause={() => setJoue(null)} className="h-9" /> : null}
        </CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="border-y border-border bg-muted/50 text-left text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr><th className="px-4 py-2">#</th><th className="px-2 py-2">Qui</th><th className="px-2 py-2">Texte prononcé</th><th className="px-2 py-2 text-right">Car.</th><th className="px-2 py-2">Cache</th><th className="px-2 py-2 text-right">Durée</th><th className="px-2 py-2 text-right">Car./s</th><th className="px-4 py-2"></th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {(cache?.repliques ?? []).map((r, i) => {
                const vr = reelles ? v!.repliques[i] : undefined;
                const lent = vr && vr.vitesse < 10;
                return (
                  <tr key={r.n} className={cn(joue === i && "bg-primary/5")}>
                    <td className="px-4 py-2 tabular-nums text-muted-foreground">{r.n}</td>
                    <td className="px-2 py-2 font-medium capitalize">{r.qui}</td>
                    <td className="max-w-xl px-2 py-2 text-xs">{r.dit}</td>
                    <td className="px-2 py-2 text-right tabular-nums text-xs">{r.caracteres}</td>
                    <td className="px-2 py-2">{r.enCache ? <Badge ton="ok">en cache</Badge> : <Badge ton="attention">à générer</Badge>}</td>
                    <td className="px-2 py-2 text-right tabular-nums text-xs">{vr ? `${vr.duree.toFixed(1)} s` : "–"}</td>
                    <td className="px-2 py-2 text-right tabular-nums text-xs">{vr ? <span className={cn(lent && "font-semibold text-red-700")}>{lent ? <AlertTriangle className="mr-1 inline size-3" /> : null}{vr.vitesse}</span> : "–"}</td>
                    <td className="px-4 py-2 text-right">{vr ? <Button size="icon" variant="ghost" className="size-7" onClick={() => jouer(i)}>{joue === i ? <Square /> : <Play />}</Button> : null}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}

/* ─────────────── rendu ─────────────── */
function OngletRendu({ base, rev, dossier, info, validation, lancer }: { base: string; rev: number; dossier: string; info: InfoScript; validation: Validation | null; lancer: (c: Record<string, unknown>) => void }) {
  const [formats, setFormats] = useState(["9x16", "1x1", "16x9"]);
  const [moteur, setMoteur] = useState("defaut");
  const [ranger, setRanger] = useState(true);
  const [cache, setCache] = useState<Cache | null>(null);
  const { data, recharger } = useApi<VideoInfo>(`${base}/video?rev=${rev}`);
  useEffect(() => { void recharger(); }, [rev, recharger]);
  useEffect(() => {
    setCache(null);
    if (moteur === "hors-ligne") return;
    api<Cache>(`${base}/cache?moteur=${moteur}`).then(setCache).catch(() => setCache(null));
  }, [base, moteur, rev]);
  const exporte = data?.info.exporte ?? info.exporte;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <Card>
        <CardHeader>
          <CardTitle>Fabriquer la vidéo</CardTitle>
          <CardDescription>Voix + musique + rendu MP4 + miniature + planche de contrôle + post.txt, dans exports/{info.appli}/{info.slug}/. Environ 2 à 3 minutes par format.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <Champ label="Formats"><ChoixFormats formats={formats} setFormats={setFormats} /></Champ>
          <Champ label="Voix" className="max-w-md"><Select value={moteur} onChange={(e) => setMoteur(e.target.value)}>{MOTEURS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}</Select></Champ>
          {cache ? (
            <div className={cn("rounded-lg border p-3 text-sm", cache.caracteresAGenerer ? "border-amber-200 bg-amber-50 text-amber-900" : "border-emerald-200 bg-emerald-50 text-emerald-900")}>
              {cache.caracteresAGenerer ? <>{cache.total - cache.enCache} réplique(s) à générer : <b>{cache.caracteresAGenerer} caractères</b> seront consommés ({cache.moteur}).</> : <>Toutes les voix sont en cache : aucun crédit consommé.</>}
            </div>
          ) : null}
          {dossier === "a-faire" && moteur !== "hors-ligne" ? (
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={ranger} onChange={(e) => setRanger(e.target.checked)} /> Ranger le script dans faits/ une fois la vidéo fabriquée</label>
          ) : null}
          <Button size="lg" disabled={!formats.length || (validation ? !validation.ok : false)} onClick={() => lancer({ formats, moteur, ranger })}>
            <Wand2 /> Lancer le rendu ({formats.length} format{formats.length > 1 ? "s" : ""})
          </Button>
          {validation && !validation.ok ? <p className="text-xs text-red-700">Corrige d&apos;abord les erreurs du script (onglet Script).</p> : null}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Déjà exporté</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          {exporte.length ? (
            <>
              <div className="flex gap-1">{exporte.map((f) => <Badge key={f} ton="ok">{f}</Badge>)}</div>
              <Button variant="outline" asChild className="w-full"><Link href={`/exports?video=${info.appli}/${info.slug}`}><Film /> Voir dans Exports</Link></Button>
            </>
          ) : <p className="text-muted-foreground">Aucun MP4 pour ce script.</p>}
        </CardContent>
      </Card>
    </div>
  );
}
