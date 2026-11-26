"use client";
import Link from "next/link";
import { ArrowRight, Clapperboard, FileText, Film, FolderKanban, Layers, MessageSquareText, Plus, Settings, Sparkles } from "lucide-react";
import { useApi } from "@/components/api";
import { Chargement, EnTete, Erreur, Pastille, SuiviTache } from "@/components/communs";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardHeader, CardTitle, Vide } from "@/components/ui/card";
import { quand, urlFichier } from "@/lib/utils";
import type { InfoScript } from "@/lib/scripts";
import type { Tache } from "@/lib/taches";

type Etat = {
  configure: boolean;
  dossier: string;
  verification?: { points: { nom: string; ok: boolean }[] };
  applis: { id: string; nom: string; accent: string; logo: string }[];
  scripts: { aFaire: number; faits: number; exemples: number; aFaireListe: InfoScript[] };
  exports: { total: number; recents: { appli: string; slug: string; miniature?: string; formats: { format: string }[]; modifie: number }[] };
  tache: Tache | null;
  dernieres: Tache[];
  cacheVoix: number;
};

export default function TableauDeBord() {
  const { data, erreur, charge } = useApi<Etat>("/api/etat", 3000);
  if (charge && !data) return <Chargement />;
  if (erreur) return <Erreur message={erreur} />;
  if (!data) return null;
  if (!data.configure)
    return (
      <>
        <EnTete titre="Bienvenue dans video-maker" description="Le dossier de l'atelier est introuvable ou incomplet : lance Installer.bat, ou indique son emplacement dans les Réglages." />
        <Card className="max-w-xl">
          <CardHeader><CardTitle>Dossier introuvable ou incomplet</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <p className="font-mono text-xs">{data.dossier || "(aucun dossier réglé)"}</p>
            <ul className="space-y-1">{data.verification?.points.map((p) => <li key={p.nom}>{p.ok ? "✓" : "✗"} {p.nom}</li>)}</ul>
            <Button asChild><Link href="/reglages"><Settings /> Ouvrir les réglages</Link></Button>
          </CardContent>
        </Card>
      </>
    );
  const stats = [
    { label: "Applis", valeur: data.applis.length, href: "/applis", icone: FolderKanban },
    { label: "Scripts à faire", valeur: data.scripts.aFaire, href: "/scripts", icone: FileText },
    { label: "Scripts faits", valeur: data.scripts.faits, href: "/scripts?onglet=faits", icone: Layers },
    { label: "Vidéos exportées", valeur: data.exports.total, href: "/exports", icone: Film },
  ];
  return (
    <>
      <EnTete
        titre="Tableau de bord"
        description={<>Usine : <span className="font-mono text-xs">{data.dossier}</span> — {data.cacheVoix} voix en cache (gratuites à réutiliser).</>}
        actions={
          <>
            <Button variant="outline" asChild><Link href="/prompts"><MessageSquareText /> Prompts pour Claude</Link></Button>
            <Button asChild><Link href="/scripts?nouveau=1"><Plus /> Nouveau script</Link></Button>
          </>
        }
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href}>
            <Card className="p-5 transition-shadow hover:shadow-md">
              <div className="flex items-center justify-between text-muted-foreground"><span className="text-sm">{s.label}</span><s.icone className="size-4" /></div>
              <div className="mt-2 font-display text-4xl font-bold tabular-nums">{s.valeur}</div>
            </Card>
          </Link>
        ))}
      </div>

      {data.tache ? (
        <div className="mt-6">
          <h2 className="mb-2 text-sm font-semibold text-muted-foreground">Tâche en cours</h2>
          <SuiviTache id={data.tache.id} />
        </div>
      ) : null}

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Vidéos récentes</h2>
            <Link href="/exports" className="flex items-center gap-1 text-sm text-primary">Tout voir <ArrowRight className="size-3.5" /></Link>
          </div>
          {data.exports.recents.length ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {data.exports.recents.map((e) => (
                <Link key={`${e.appli}/${e.slug}`} href={`/exports?video=${e.appli}/${e.slug}`} className="group">
                  <div className="aspect-[9/16] overflow-hidden rounded-lg border border-border bg-muted">
                    {e.miniature ? <img src={urlFichier("exports", e.miniature, e.modifie)} alt="" className="size-full object-cover transition-transform group-hover:scale-[1.02]" /> : <div className="grid size-full place-items-center text-muted-foreground"><Film /></div>}
                  </div>
                  <div className="mt-1.5 truncate text-xs font-medium">{e.slug}</div>
                  <div className="text-[11px] text-muted-foreground">{quand(e.modifie)} · {e.formats.map((f) => f.format).join(", ")}</div>
                </Link>
              ))}
            </div>
          ) : (
            <Vide icone={<Film />} titre="Aucune vidéo pour l'instant">Écris un script puis lance un rendu.</Vide>
          )}
        </div>
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>À fabriquer</CardTitle></CardHeader>
            <CardContent className="space-y-1">
              {data.scripts.aFaireListe.length ? (
                data.scripts.aFaireListe.map((s) => (
                  <Link key={s.nom} href={`/scripts/a-faire/${encodeURIComponent(s.nom)}`} className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted">
                    <span className="truncate">{s.titre}</span>
                    <Badge>{s.appli}</Badge>
                  </Link>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">Rien à faire. Génère des scripts avec la page Prompts.</p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Raccourcis</CardTitle></CardHeader>
            <CardContent className="grid gap-2">
              <Button variant="outline" className="justify-start" asChild><Link href="/scripts?lot=1"><Clapperboard /> Fabriquer tout le lot</Link></Button>
              <Button variant="outline" className="justify-start" asChild><Link href="/prompts?type=scripts"><Sparkles /> Écrire des scripts avec Claude</Link></Button>
              <Button variant="outline" className="justify-start" asChild><Link href="/applis"><FolderKanban /> Gérer les applis</Link></Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Applis</CardTitle></CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {data.applis.map((a) => (
                <Link key={a.id} href={`/applis/${a.id}`} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 text-sm hover:bg-muted">
                  <Pastille couleur={a.accent} /> {a.nom}
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
