"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowRightLeft, CheckCircle2, Clapperboard, FileText, Mic, Plus, Trash2 } from "lucide-react";
import { api, useApi } from "@/components/api";
import { Chargement, EnTete, Erreur, SuiviTache } from "@/components/communs";
import { DialogueLot } from "@/components/lot";
import { Button } from "@/components/ui/button";
import { Badge, Card, Vide } from "@/components/ui/card";
import { Confirmer, Dialog, DialogContent, DialogFooter } from "@/components/ui/dialog";
import { Champ, Input, Select } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { quand } from "@/lib/utils";
import type { InfoScript } from "@/lib/scripts";

type Donnees = {
  scripts: Record<"a-faire" | "faits" | "exemples", InfoScript[]>;
  applis: { id: string; nom: string; accent: string; captures: string[] }[];
  personnages: { id: string; nom: string }[];
};

const LIBELLES = { "a-faire": "À faire", faits: "Faits", exemples: "Exemples" } as const;

function ListeScripts() {
  const params = useSearchParams();
  const router = useRouter();
  const { data, erreur, recharger } = useApi<Donnees>("/api/scripts");
  const [onglet, setOnglet] = useState(params.get("onglet") || "a-faire");
  const [nouveau, setNouveau] = useState(params.get("nouveau") === "1");
  const [lot, setLot] = useState(params.get("lot") === "1");
  const [tacheLot, setTacheLot] = useState<string | null>(null);
  const [suppr, setSuppr] = useState<InfoScript | null>(null);
  const [filtre, setFiltre] = useState("");
  const [f, setF] = useState({ appli: "", titre: "", invite: "", hote: "franck", musique: "", langue: "fr", modele: "" });
  useEffect(() => { if (data && !f.appli && data.applis[0]) setF((x) => ({ ...x, appli: data.applis[0].id })); }, [data, f.appli]);

  const creer = async () => {
    try {
      const [dossier, nom] = f.modele ? f.modele.split("/") : [];
      const r = await api<{ dossier: string; nom: string }>("/api/scripts", { corps: { ...f, musique: f.musique || undefined, depuis: f.modele ? { dossier, nom } : undefined } });
      toast.success(`${r.nom} créé`);
      router.push(`/scripts/${r.dossier}/${encodeURIComponent(r.nom)}`);
    } catch (e) { toast.error((e as Error).message); }
  };
  const deplacer = async (s: InfoScript, vers: string) => {
    try {
      await api(`/api/scripts/${s.dossier}/${encodeURIComponent(s.nom)}/deplacer`, { corps: { vers } });
      toast.success(`Déplacé dans ${vers}/`);
      void recharger();
    } catch (e) { toast.error((e as Error).message); }
  };

  return (
    <>
      <EnTete
        titre="Scripts"
        description="Un script = une vidéo. À faire : scripts/a-faire/ ; faits : déjà fabriqués ; exemples : modèles de référence."
        actions={
          <>
            <Button variant="outline" onClick={() => setLot(true)} disabled={!data?.scripts["a-faire"].length}><Clapperboard /> Fabriquer tout le lot</Button>
            <Button onClick={() => setNouveau(true)}><Plus /> Nouveau script</Button>
          </>
        }
      />
      <Erreur message={erreur} />
      {tacheLot ? <div className="mb-6"><SuiviTache id={tacheLot} onFini={() => recharger()} /></div> : null}
      {!data ? <Chargement /> : (
        <Tabs value={onglet} onValueChange={setOnglet}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <TabsList>
              {(Object.keys(LIBELLES) as (keyof typeof LIBELLES)[]).map((k) => (
                <TabsTrigger key={k} value={k}>{LIBELLES[k]} <Badge className="ml-1">{data.scripts[k].length}</Badge></TabsTrigger>
              ))}
            </TabsList>
            <Input value={filtre} onChange={(e) => setFiltre(e.target.value)} placeholder="Filtrer (titre, appli, fichier)…" className="w-64" />
          </div>
          {(Object.keys(LIBELLES) as (keyof typeof LIBELLES)[]).map((k) => {
            const liste = data.scripts[k].filter((s) => !filtre || `${s.titre} ${s.appli} ${s.nom}`.toLowerCase().includes(filtre.toLowerCase()));
            return (
              <TabsContent key={k} value={k}>
                {liste.length ? (
                  <Card className="divide-y divide-border">
                    {liste.map((s) => (
                      <div key={s.nom} className="flex flex-wrap items-center gap-4 px-4 py-3 hover:bg-muted/40">
                        <Link href={`/scripts/${k}/${encodeURIComponent(s.nom)}`} className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-medium">{s.titre}</span>
                            {s.langue === "en" ? <Badge ton="info">EN</Badge> : null}
                          </div>
                          <div className="truncate font-mono text-xs text-muted-foreground">{s.nom}</div>
                        </Link>
                        <Badge ton="accent">{s.appli || "?"}</Badge>
                        <span className="w-20 text-xs text-muted-foreground">{s.repliques} répliques</span>
                        <span className="flex w-48 flex-wrap gap-1">
                          {s.voix ? <Badge ton="ok"><Mic />voix</Badge> : s.prepare ? <Badge>aperçu</Badge> : null}
                          {s.exporte.length ? <Badge ton="ok"><CheckCircle2 />{s.exporte.join(" ")}</Badge> : null}
                        </span>
                        <span className="w-32 text-right text-xs text-muted-foreground">{quand(s.modifie)}</span>
                        <span className="flex gap-1">
                          {k !== "exemples" ? (
                            <Button size="sm" variant="ghost" title={k === "a-faire" ? "Ranger dans faits/" : "Remettre dans a-faire/"} onClick={() => deplacer(s, k === "a-faire" ? "faits" : "a-faire")}>
                              <ArrowRightLeft /> {k === "a-faire" ? "faits" : "à faire"}
                            </Button>
                          ) : null}
                          <Button size="icon" variant="ghost" className="text-red-700" title="Supprimer" onClick={() => setSuppr(s)}><Trash2 /></Button>
                        </span>
                      </div>
                    ))}
                  </Card>
                ) : (
                  <Vide icone={<FileText />} titre="Aucun script ici">{k === "a-faire" ? "Crée un script ou importe-en depuis la page Prompts." : null}</Vide>
                )}
              </TabsContent>
            );
          })}
        </Tabs>
      )}

      <Dialog open={nouveau} onOpenChange={setNouveau}>
        <DialogContent titre="Nouveau script" description="Créé dans scripts/a-faire/ avec un numéro libre (ex. ma-tontine-002-…).">
          {data ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Champ label="Appli">
                <Select value={f.appli} onChange={(e) => setF({ ...f, appli: e.target.value })}>{data.applis.map((a) => <option key={a.id} value={a.id}>{a.nom}</option>)}</Select>
              </Champ>
              <Champ label="Langue">
                <Select value={f.langue} onChange={(e) => setF({ ...f, langue: e.target.value })}><option value="fr">Français</option><option value="en">Anglais (langue: en)</option></Select>
              </Champ>
              <Champ label="Titre" className="sm:col-span-2"><Input value={f.titre} onChange={(e) => setF({ ...f, titre: e.target.value })} placeholder="Le piège du taxi" /></Champ>
              <Champ label="Hôte (à droite)">
                <Select value={f.hote} onChange={(e) => setF({ ...f, hote: e.target.value })}>{data.personnages.map((p) => <option key={p.id} value={p.id}>{p.nom}</option>)}</Select>
              </Champ>
              <Champ label="Invité (à gauche)">
                <Select value={f.invite} onChange={(e) => setF({ ...f, invite: e.target.value })}><option value="">— seul, au centre —</option>{data.personnages.filter((p) => p.id !== f.hote).map((p) => <option key={p.id} value={p.id}>{p.nom}</option>)}</Select>
              </Champ>
              <Champ label="Musique">
                <Select value={f.musique} onChange={(e) => setF({ ...f, musique: e.target.value })}><option value="">celle de l&apos;appli</option><option value="calme">calme</option><option value="energie">energie</option><option value="aucune">aucune</option></Select>
              </Champ>
              <Champ label="Modèle">
                <Select value={f.modele} onChange={(e) => setF({ ...f, modele: e.target.value })}>
                  <option value="">Squelette simple</option>
                  {data.scripts.exemples.map((s) => <option key={s.nom} value={`exemples/${s.nom}`}>Exemple : {s.titre}</option>)}
                  {data.scripts.faits.map((s) => <option key={s.nom} value={`faits/${s.nom}`}>Copie : {s.titre}</option>)}
                </Select>
              </Champ>
            </div>
          ) : null}
          <DialogFooter><Button onClick={creer} disabled={!f.appli || !f.titre.trim()}>Créer et ouvrir</Button></DialogFooter>
        </DialogContent>
      </Dialog>
      <DialogueLot ouvert={lot} setOuvert={setLot} nombre={data?.scripts["a-faire"].length ?? 0} onLance={setTacheLot} />
      <Confirmer
        ouvert={!!suppr}
        setOuvert={(o) => !o && setSuppr(null)}
        titre="Supprimer ce script ?"
        message={<>« {suppr?.nom} » sera supprimé définitivement de scripts/{suppr?.dossier}/. Les vidéos déjà exportées ne sont pas touchées.</>}
        onConfirmer={async () => {
          if (!suppr) return;
          try { await api(`/api/scripts/${suppr.dossier}/${encodeURIComponent(suppr.nom)}`, { method: "DELETE" }); toast.success("Script supprimé"); void recharger(); } catch (e) { toast.error((e as Error).message); }
        }}
      />
    </>
  );
}

export default function PageScripts() {
  return <Suspense fallback={<Chargement />}><ListeScripts /></Suspense>;
}
