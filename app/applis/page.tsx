"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { FolderKanban, ImageIcon, Plus } from "lucide-react";
import { api, useApi } from "@/components/api";
import { Chargement, EnTete, Erreur, Pastille } from "@/components/communs";
import { Button } from "@/components/ui/button";
import { Badge, Card, Vide } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Champ, Input } from "@/components/ui/input";
import { urlFichier } from "@/lib/utils";

type Appli = { id: string; marque: { nom?: string; url?: string; accent?: string; accent2?: string; encre?: string; papier?: string; logo?: string; musique?: string }; erreur?: string; captures: number; logoExiste: boolean };

export default function Applis() {
  const { data, erreur, charge } = useApi<{ applis: Appli[] }>("/api/applis");
  const [ouvert, setOuvert] = useState(false);
  const [f, setF] = useState({ nom: "", id: "", url: "", accent: "#F7841E" });
  const router = useRouter();
  const creer = async () => {
    try {
      const r = await api<{ id: string }>("/api/applis", { corps: f });
      toast.success("Appli créée");
      router.push(`/applis/${r.id}`);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  return (
    <>
      <EnTete
        titre="Applis"
        description="Chaque appli a son dossier dans projets/ : marque.json (couleurs, lien, contexte), logo et captures d'écran."
        actions={
          <Dialog open={ouvert} onOpenChange={setOuvert}>
            <DialogTrigger asChild><Button><Plus /> Nouvelle appli</Button></DialogTrigger>
            <DialogContent titre="Nouvelle appli" description="Crée projets/<identifiant>/ avec un marque.json à compléter ensuite. Astuce : la page Prompts prépare un prompt « nouveau projet » à partir du lien du site.">
              <div className="grid gap-3">
                <Champ label="Nom affiché"><Input value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value, id: f.id || "" })} placeholder="Mon Appli" /></Champ>
                <Champ label="Identifiant (nom du dossier, utilisé dans « appli: » des scripts)" aide="Minuscules et tirets. Laisse vide pour le déduire du nom.">
                  <Input value={f.id} onChange={(e) => setF({ ...f, id: e.target.value })} placeholder={f.nom.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "mon-appli"} />
                </Champ>
                <Champ label="Lien du site"><Input value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} placeholder="monappli.com" /></Champ>
                <Champ label="Couleur principale">
                  <div className="flex gap-2"><input type="color" value={f.accent} onChange={(e) => setF({ ...f, accent: e.target.value })} className="h-9 w-12 cursor-pointer rounded border border-input" /><Input value={f.accent} onChange={(e) => setF({ ...f, accent: e.target.value })} /></div>
                </Champ>
              </div>
              <DialogFooter><Button onClick={creer} disabled={!f.nom && !f.id}>Créer</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />
      <Erreur message={erreur} />
      {charge && !data ? <Chargement /> : null}
      {data && !data.applis.length ? <Vide icone={<FolderKanban />} titre="Aucune appli">Crée ta première appli.</Vide> : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {data?.applis.map((a) => (
          <Link key={a.id} href={`/applis/${a.id}`}>
            <Card className="overflow-hidden transition-shadow hover:shadow-md">
              <div className="flex items-center gap-4 p-5" style={{ background: a.marque.papier }}>
                <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-white shadow-sm">
                  {a.logoExiste ? <img src={urlFichier("projets", `${a.id}/${a.marque.logo}`)} alt="" className="size-full object-contain" /> : <FolderKanban className="text-muted-foreground" />}
                </div>
                <div className="min-w-0">
                  <div className="font-display text-lg font-bold" style={{ color: a.marque.encre }}>{a.marque.nom ?? a.id}</div>
                  <div className="truncate text-xs" style={{ color: a.marque.encre, opacity: 0.7 }}>{a.marque.url}</div>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-border px-5 py-3 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  {[a.marque.accent, a.marque.accent2, a.marque.encre, a.marque.papier].map((c, i) => <Pastille key={i} couleur={c} />)}
                </span>
                <span className="flex items-center gap-2">
                  <span className="flex items-center gap-1"><ImageIcon className="size-3.5" /> {a.captures}</span>
                  <Badge>{a.id}</Badge>
                </span>
              </div>
              {a.erreur ? <div className="px-5 pb-3 text-xs text-red-700">{a.erreur}</div> : null}
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
