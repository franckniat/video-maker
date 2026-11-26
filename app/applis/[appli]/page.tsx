"use client";
import { use, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Copy, ExternalLink, FolderOpen, ImagePlus, Pencil, Save, Trash2, Upload } from "lucide-react";
import { api, copier, useApi } from "@/components/api";
import { Chargement, EnTete, Erreur } from "@/components/communs";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Vide } from "@/components/ui/card";
import { Confirmer, Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Champ, Input, Select, Textarea } from "@/components/ui/input";
import { taille, urlFichier } from "@/lib/utils";
import type { Marque } from "@/lib/usine";

type Capture = { nom: string; dossier: string; taille: number; modifie: number };
type Donnees = { id: string; marque: Marque; captures: Capture[] };

const COULEURS: { cle: keyof Marque; label: string; aide: string }[] = [
  { cle: "accent", label: "Accent", aide: "couleur principale" },
  { cle: "accent2", label: "Accent 2", aide: "surlignage, alertes" },
  { cle: "encre", label: "Encre", aide: "texte foncé" },
  { cle: "papier", label: "Papier", aide: "fond" },
  { cle: "papierMotif", label: "Motif", aide: "guilloches du fond" },
];

const Couleur = ({ valeur, onChange }: { valeur: string; onChange: (v: string) => void }) => (
  <div className="flex gap-2">
    <input type="color" value={/^#[0-9a-f]{6}$/i.test(valeur) ? valeur : "#000000"} onChange={(e) => onChange(e.target.value.toUpperCase())} className="h-9 w-11 shrink-0 cursor-pointer rounded border border-input bg-card" />
    <Input value={valeur} onChange={(e) => onChange(e.target.value)} className="font-mono text-xs" />
  </div>
);

export default function PageAppli({ params }: { params: Promise<{ appli: string }> }) {
  const { appli } = use(params);
  const { data, erreur, recharger } = useApi<Donnees>(`/api/applis/${appli}`);
  const [m, setM] = useState<Marque | null>(null);
  const [tags, setTags] = useState({ fr: "", en: "" });
  const [modifie, setModifie] = useState(false);
  const [v, setV] = useState(Date.now());
  const [apercu, setApercu] = useState<Capture | null>(null);
  const [renommer, setRenommer] = useState<{ c: Capture; nom: string } | null>(null);
  const [suppr, setSuppr] = useState<Capture | null>(null);
  const [glisse, setGlisse] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);
  const capRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (data && !modifie) {
      setM(data.marque);
      setTags({ fr: (data.marque.hashtags ?? []).join(" "), en: (data.marque.hashtags_en ?? []).join(" ") });
    }
  }, [data, modifie]);

  if (erreur) return <Erreur message={erreur} />;
  if (!data || !m) return <Chargement />;
  const maj = (cle: string, val: unknown) => { setM({ ...m, [cle]: val } as Marque); setModifie(true); };
  const enregistrer = async () => {
    const decouper = (s: string) => s.split(/[\s,]+/).filter(Boolean).map((t) => (t.startsWith("#") ? t : `#${t}`));
    try {
      await api(`/api/applis/${appli}`, { method: "PUT", corps: { marque: { ...m, hashtags: decouper(tags.fr), hashtags_en: decouper(tags.en) } } });
      toast.success("marque.json enregistré");
      setModifie(false);
      void recharger();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  const envoyerLogo = async (f: File) => {
    const fd = new FormData();
    fd.append("fichier", f);
    try {
      const r = await api<{ logo: string }>(`/api/applis/${appli}/logo`, { form: fd });
      toast.success("Logo remplacé");
      setM({ ...m, logo: r.logo });
      setV(Date.now());
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  const envoyerCaptures = async (fichiers: FileList | File[]) => {
    const fd = new FormData();
    for (const f of Array.from(fichiers)) fd.append("fichiers", f);
    try {
      const r = await api<{ ajoutees: string[] }>(`/api/applis/${appli}/captures`, { form: fd });
      toast.success(`${r.ajoutees.length} image(s) ajoutée(s)`);
      void recharger();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <>
      <EnTete
        retour={{ href: "/applis", label: "Applis" }}
        titre={m.nom}
        description={<>Dossier <span className="font-mono text-xs">projets/{appli}/</span> — dans un script : <span className="font-mono text-xs">appli: {appli}</span></>}
        actions={
          <>
            <Button variant="outline" onClick={async () => { const r = await api<{ message: string }>("/api/ouvrir", { corps: { racine: "projets", chemin: appli } }); toast.info(r.message); }}><FolderOpen /> Ouvrir le dossier</Button>
            <Button onClick={enregistrer} disabled={!modifie}><Save /> Enregistrer</Button>
          </>
        }
      />
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Identité</CardTitle><CardDescription>Nom, lien affiché à la fin des vidéos, logo.</CardDescription></CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Champ label="Nom"><Input value={m.nom} onChange={(e) => maj("nom", e.target.value)} /></Champ>
              <Champ label="Lien (sans https://)"><Input value={m.url} onChange={(e) => maj("url", e.target.value)} /></Champ>
              <div className="flex items-center gap-4 sm:col-span-2">
                <div className="grid size-20 place-items-center overflow-hidden rounded-xl border border-border bg-white">
                  <img src={urlFichier("projets", `${appli}/${m.logo}`, v)} alt="logo" className="size-full object-contain" />
                </div>
                <div className="space-y-1">
                  <Button variant="outline" size="sm" onClick={() => logoRef.current?.click()}><Upload /> Remplacer le logo</Button>
                  <p className="text-xs text-muted-foreground">SVG (idéal, carré arrondi) ou PNG. Fichier actuel : {m.logo}</p>
                  <input ref={logoRef} type="file" accept=".svg,.png" className="hidden" onChange={(e) => e.target.files?.[0] && envoyerLogo(e.target.files[0])} />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Couleurs</CardTitle></CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {COULEURS.map((c) => (
                <Champ key={c.cle as string} label={`${c.label} — ${c.aide}`}><Couleur valeur={String(m[c.cle] ?? "")} onChange={(x) => maj(c.cle as string, x)} /></Champ>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Publication et ambiance</CardTitle></CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Champ label="Hashtags (français)" aide="Séparés par des espaces"><Input value={tags.fr} onChange={(e) => { setTags({ ...tags, fr: e.target.value }); setModifie(true); }} /></Champ>
              <Champ label="Hashtags (anglais, vidéos « langue: en »)"><Input value={tags.en} onChange={(e) => { setTags({ ...tags, en: e.target.value }); setModifie(true); }} /></Champ>
              <Champ label="Musique par défaut">
                <Select value={m.musique ?? "calme"} onChange={(e) => maj("musique", e.target.value)}>
                  <option value="calme">calme (piano doux)</option>
                  <option value="energie">energie (batterie légère)</option>
                  <option value="aucune">aucune</option>
                </Select>
              </Champ>
              <Champ label="Disponible sur les stores">
                <div className="flex h-9 items-center gap-5 text-sm">
                  <label className="flex items-center gap-2"><input type="checkbox" checked={!!m.stores?.appstore} onChange={(e) => maj("stores", { ...m.stores, appstore: e.target.checked })} /> App Store</label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={!!m.stores?.playstore} onChange={(e) => maj("stores", { ...m.stores, playstore: e.target.checked })} /> Google Play</label>
                </div>
              </Champ>
              <Champ className="sm:col-span-2" label="Ligne façon passeport (mrz) — 2 lignes" aide="Majuscules, chiffres et <, environ 44 caractères par ligne.">
                <Textarea value={m.mrz} onChange={(e) => maj("mrz", e.target.value)} rows={2} className="font-mono text-xs" />
              </Champ>
              <Champ className="sm:col-span-2" label="Contexte (fonctionnalités réelles)" aide="Repris dans les prompts pour Claude : c'est ce qui l'empêche d'inventer des fonctionnalités.">
                <Textarea value={m.contexte ?? ""} onChange={(e) => maj("contexte", e.target.value)} rows={7} />
              </Champ>
            </CardContent>
          </Card>
        </div>
        <div className="space-y-6">
          <div className="sticky top-6 space-y-3">
            <h3 className="text-sm font-semibold text-muted-foreground">Aperçu des couleurs</h3>
            <div className="relative aspect-[9/14] overflow-hidden rounded-xl border border-border shadow-sm" style={{ background: m.papier }}>
              <div className="absolute inset-0 opacity-50" style={{ backgroundImage: `repeating-radial-gradient(circle at 50% 70%, transparent 0 14px, ${m.papierMotif} 14px 15px)` }} />
              <div className="absolute left-5 top-6 -rotate-2 rounded-md px-3 py-1.5 font-display text-sm font-bold text-white shadow" style={{ background: m.encre }}>Ton titre ici</div>
              <div className="absolute inset-x-6 top-20 rotate-1 rounded-lg border-2 bg-white p-4 shadow-md" style={{ borderColor: m.encre }}>
                <div className="font-display text-xl font-extrabold leading-tight" style={{ color: m.encre }}>
                  Ton argent ne <span style={{ color: m.accent }}>disparaît</span> pas.
                </div>
                <div className="mt-2 text-xs" style={{ color: m.accent2 }}>— il part en petites dépenses</div>
              </div>
              <div className="absolute inset-x-0 bottom-16 flex justify-center">
                <div className="flex items-center gap-2 rounded-lg border-2 bg-white px-3 py-1.5 shadow" style={{ borderColor: m.encre }}>
                  <img src={urlFichier("projets", `${appli}/${m.logo}`, v)} alt="" className="size-6 object-contain" />
                  <span className="font-display text-sm font-bold" style={{ color: m.encre }}>{m.url}</span>
                </div>
              </div>
              <pre className="absolute inset-x-3 bottom-3 overflow-hidden font-mono text-[8px] leading-tight opacity-50" style={{ color: m.encre }}>{m.mrz}</pre>
            </div>
            {m.url ? <a href={`https://${m.url}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-primary"><ExternalLink className="size-3" /> Ouvrir le site</a> : null}
          </div>
        </div>
      </div>

      <Card className="mt-6">
        <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
          <div>
            <CardTitle>Captures et photos ({data.captures.length})</CardTitle>
            <CardDescription>Pour les blocs [photo], [telephone] et [ecran]. Noms en minuscules sans espaces.</CardDescription>
          </div>
          <Button variant="outline" onClick={() => capRef.current?.click()}><ImagePlus /> Ajouter des images</Button>
          <input ref={capRef} type="file" multiple accept=".png,.jpg,.jpeg,.webp" className="hidden" onChange={(e) => e.target.files && envoyerCaptures(e.target.files)} />
        </CardHeader>
        <CardContent>
          <div
            onDragOver={(e) => { e.preventDefault(); setGlisse(true); }}
            onDragLeave={() => setGlisse(false)}
            onDrop={(e) => { e.preventDefault(); setGlisse(false); if (e.dataTransfer.files.length) void envoyerCaptures(e.dataTransfer.files); }}
            className={glisse ? "rounded-xl ring-2 ring-primary ring-offset-2" : ""}
          >
            {data.captures.length ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {data.captures.map((c) => (
                  <div key={c.dossier + c.nom} className="group overflow-hidden rounded-lg border border-border bg-card">
                    <button className="block aspect-[3/4] w-full overflow-hidden bg-muted" onClick={() => setApercu(c)}>
                      <img src={urlFichier("projets", `${appli}/${c.dossier}/${c.nom}`, c.modifie)} alt={c.nom} loading="lazy" className="size-full object-cover object-top transition-transform group-hover:scale-[1.03]" />
                    </button>
                    <div className="space-y-1 p-2">
                      <div className="truncate font-mono text-[11px]" title={c.nom}>{c.nom}</div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-muted-foreground">{taille(c.taille)}{c.dossier !== "captures" ? ` · ${c.dossier}` : ""}</span>
                        <span className="flex">
                          <Button size="icon" variant="ghost" className="size-7" title="Copier le nom" onClick={async () => { await copier(c.nom); toast.success(`« ${c.nom} » copié`); }}><Copy /></Button>
                          <Button size="icon" variant="ghost" className="size-7" title="Renommer" onClick={() => setRenommer({ c, nom: c.nom })}><Pencil /></Button>
                          <Button size="icon" variant="ghost" className="size-7 text-red-700" title="Supprimer" onClick={() => setSuppr(c)}><Trash2 /></Button>
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <Vide icone={<ImagePlus />} titre="Aucune image">Glisse des captures ici ou utilise « Ajouter des images ».</Vide>
            )}
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!apercu} onOpenChange={(o) => !o && setApercu(null)}>
        <DialogContent titre={apercu?.nom ?? ""} className="max-w-3xl">
          {apercu ? <img src={urlFichier("projets", `${appli}/${apercu.dossier}/${apercu.nom}`, apercu.modifie)} alt="" className="max-h-[70vh] w-full rounded-md object-contain" /> : null}
          <div className="flex flex-wrap gap-2 text-xs">
            <Badge>[telephone] {apercu?.nom} Note</Badge>
            <Badge>[photo] {apercu?.nom} Légende</Badge>
            <Badge>[ecran] {apercu?.nom} Note</Badge>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={!!renommer} onOpenChange={(o) => !o && setRenommer(null)}>
        <DialogContent titre="Renommer l'image" description="Attention : les scripts qui utilisent l'ancien nom devront être corrigés.">
          <Input value={renommer?.nom ?? ""} onChange={(e) => renommer && setRenommer({ ...renommer, nom: e.target.value })} className="font-mono" />
          <DialogFooter>
            <Button onClick={async () => {
              if (!renommer) return;
              try {
                await api(`/api/applis/${appli}/captures`, { method: "PATCH", corps: { dossier: renommer.c.dossier, ancien: renommer.c.nom, nouveau: renommer.nom } });
                toast.success("Image renommée");
                setRenommer(null);
                void recharger();
              } catch (e) { toast.error((e as Error).message); }
            }}>Renommer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Confirmer
        ouvert={!!suppr}
        setOuvert={(o) => !o && setSuppr(null)}
        titre="Supprimer l'image ?"
        message={<>« {suppr?.nom} » sera supprimée définitivement du dossier {suppr?.dossier}/.</>}
        onConfirmer={async () => {
          if (!suppr) return;
          try {
            await api(`/api/applis/${appli}/captures?dossier=${suppr.dossier}&nom=${encodeURIComponent(suppr.nom)}`, { method: "DELETE" });
            toast.success("Image supprimée");
            void recharger();
          } catch (e) { toast.error((e as Error).message); }
        }}
      />
    </>
  );
}
