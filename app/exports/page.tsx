"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Copy, Download, Film, FolderOpen, ImageIcon, LayoutGrid } from "lucide-react";
import { api, copier, useApi } from "@/components/api";
import { Chargement, EnTete, Erreur } from "@/components/communs";
import { Button } from "@/components/ui/button";
import { Badge, Card, Vide } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Select, Textarea } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { quand, taille, urlFichier } from "@/lib/utils";
import type { ExportVideo } from "@/lib/exports";

const RATIO: Record<string, string> = { "9x16": "aspect-[9/16] max-h-[62vh]", "1x1": "aspect-square max-h-[62vh]", "16x9": "aspect-video w-full" };

function Detail({ e }: { e: ExportVideo }) {
  const [post, setPost] = useState(e.post ?? "");
  useEffect(() => setPost(e.post ?? ""), [e]);
  const dossier = `${e.appli}/${e.slug}`;
  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
      <div>
        {e.formats.length ? (
          <Tabs defaultValue={e.formats[0].format}>
            <TabsList>{e.formats.map((f) => <TabsTrigger key={f.format} value={f.format}>{f.format.replace("x", ":")}</TabsTrigger>)}</TabsList>
            {e.formats.map((f) => (
              <TabsContent key={f.format} value={f.format} className="space-y-2">
                <div className="flex justify-center rounded-lg bg-[#1f1a14] p-2">
                  <video controls preload="metadata" poster={e.miniature && f.format === "9x16" ? urlFichier("exports", e.miniature, e.modifie) : undefined} className={`${RATIO[f.format]} rounded`} src={urlFichier("exports", `${dossier}/${f.fichier}`, e.modifie)} />
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-mono">{f.fichier} · {taille(f.taille)}</span>
                  <Button size="sm" variant="outline" asChild><a href={urlFichier("exports", `${dossier}/${f.fichier}`, null, true)}><Download /> Télécharger</a></Button>
                </div>
              </TabsContent>
            ))}
          </Tabs>
        ) : <Vide icone={<Film />} titre="Pas de MP4 dans ce dossier" />}
      </div>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={async () => { const r = await api<{ message: string }>("/api/ouvrir", { corps: { racine: "exports", chemin: dossier } }); toast.info(r.message); }}><FolderOpen /> Ouvrir le dossier</Button>
          {e.miniature ? <Button size="sm" variant="outline" asChild><a href={urlFichier("exports", e.miniature, null, true)}><ImageIcon /> Miniature</a></Button> : null}
          {e.controle ? <Button size="sm" variant="outline" asChild><a href={urlFichier("exports", e.controle, e.modifie)} target="_blank" rel="noreferrer"><LayoutGrid /> Planche de contrôle</a></Button> : null}
        </div>
        {e.miniature ? <img src={urlFichier("exports", e.miniature, e.modifie)} alt="miniature" className="w-32 rounded-md border border-border" /> : null}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold">Texte du post (post.txt)</span>
            <Button size="sm" onClick={async () => { if (await copier(post)) toast.success("Texte copié"); }} disabled={!post}><Copy /> Copier</Button>
          </div>
          <Textarea value={post} onChange={(x) => setPost(x.target.value)} rows={14} className="font-mono text-xs" placeholder="Pas de post.txt" />
          <p className="text-[11px] text-muted-foreground">Les modifications ici servent seulement à copier (le fichier n&apos;est pas réécrit).</p>
        </div>
      </div>
    </div>
  );
}

function Galerie() {
  const params = useSearchParams();
  const { data, erreur } = useApi<{ exports: ExportVideo[] }>("/api/exports", 10000);
  const [appli, setAppli] = useState("");
  const [ouvert, setOuvert] = useState<string | null>(params.get("video"));
  const applis = useMemo(() => [...new Set((data?.exports ?? []).map((e) => e.appli))].sort(), [data]);
  const liste = (data?.exports ?? []).filter((e) => !appli || e.appli === appli);
  const groupes = useMemo(() => {
    const g: Record<string, ExportVideo[]> = {};
    for (const e of liste) (g[e.appli] ??= []).push(e);
    return g;
  }, [liste]);
  const actuel = data?.exports.find((e) => `${e.appli}/${e.slug}` === ouvert);
  return (
    <>
      <EnTete
        titre="Exports"
        description="Les vidéos fabriquées (exports/<appli>/<vidéo>/) : MP4 par format, miniature, planche de contrôle et texte du post."
        actions={
          <>
            <Select value={appli} onChange={(e) => setAppli(e.target.value)} className="w-48"><option value="">Toutes les applis</option>{applis.map((a) => <option key={a}>{a}</option>)}</Select>
            <Button variant="outline" onClick={async () => { const r = await api<{ message: string }>("/api/ouvrir", { corps: { racine: "exports" } }); toast.info(r.message); }}><FolderOpen /> Dossier exports</Button>
          </>
        }
      />
      <Erreur message={erreur} />
      {!data ? <Chargement /> : !liste.length ? <Vide icone={<Film />} titre="Aucune vidéo exportée" /> : (
        <div className="space-y-8">
          {Object.entries(groupes).map(([a, vids]) => (
            <section key={a}>
              <h2 className="mb-3 font-display text-lg font-semibold">{a} <span className="text-sm font-normal text-muted-foreground">({vids.length})</span></h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
                {vids.map((e) => (
                  <button key={e.slug} className="group text-left" onClick={() => setOuvert(`${e.appli}/${e.slug}`)}>
                    <Card className="overflow-hidden transition-shadow group-hover:shadow-md">
                      <div className="aspect-[9/16] bg-muted">
                        {e.miniature ? <img src={urlFichier("exports", e.miniature, e.modifie)} alt="" loading="lazy" className="size-full object-cover" /> : <div className="grid size-full place-items-center text-muted-foreground"><Film /></div>}
                      </div>
                      <div className="space-y-1 p-2.5">
                        <div className="truncate text-xs font-medium">{e.slug}</div>
                        <div className="flex flex-wrap gap-1">{e.formats.map((f) => <Badge key={f.format}>{f.format}</Badge>)}</div>
                        <div className="text-[11px] text-muted-foreground">{quand(e.modifie)}</div>
                      </div>
                    </Card>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
      <Dialog open={!!actuel} onOpenChange={(o) => !o && setOuvert(null)}>
        {actuel ? <DialogContent titre={actuel.slug} description={`exports/${actuel.appli}/${actuel.slug}/`} className="max-w-5xl"><Detail e={actuel} /></DialogContent> : null}
      </Dialog>
    </>
  );
}

export default function PageExports() {
  return <Suspense fallback={<Chargement />}><Galerie /></Suspense>;
}
