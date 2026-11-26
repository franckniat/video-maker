"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ListChecks, ScrollText } from "lucide-react";
import { api, useApi } from "@/components/api";
import { Chargement, EnTete, EtatBadge, SuiviTache } from "@/components/communs";
import { Button } from "@/components/ui/button";
import { Card, Vide } from "@/components/ui/card";
import { cn, duree, quand } from "@/lib/utils";
import type { Tache } from "@/lib/taches";

function Taches() {
  const params = useSearchParams();
  const { data } = useApi<{ taches: (Omit<Tache, "journal"> & { derniere: string })[] }>("/api/taches", 2000);
  const [choix, setChoix] = useState<string | null>(params.get("id"));
  const [complet, setComplet] = useState<string | null>(null);
  useEffect(() => { if (!choix && data?.taches[0]) setChoix(data.taches[0].id); }, [data, choix]);
  useEffect(() => { setComplet(null); }, [choix]);
  return (
    <>
      <EnTete titre="Tâches et journal" description="File d'attente des voix, aperçus et rendus : une seule tâche tourne à la fois. Les 40 dernières sont gardées, avec leur journal complet." />
      {!data ? <Chargement /> : !data.taches.length ? <Vide icone={<ListChecks />} titre="Aucune tâche pour l'instant" /> : (
        <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
          <Card className="divide-y divide-border self-start">
            {data.taches.map((t) => (
              <button key={t.id} onClick={() => setChoix(t.id)} className={cn("block w-full px-4 py-3 text-left hover:bg-muted/50", choix === t.id && "bg-primary/5")}>
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium">{t.titre}</span>
                  <EtatBadge etat={t.etat} />
                </div>
                <div className="mt-1 flex justify-between text-[11px] text-muted-foreground">
                  <span>{quand(t.cree)}</span>
                  <span>{t.debut ? duree(((t.fin ?? Date.now()) - t.debut) / 1000) : ""}</span>
                </div>
              </button>
            ))}
          </Card>
          <div className="space-y-4">
            {choix ? <SuiviTache key={choix} id={choix} /> : null}
            {choix ? (
              <Card className="p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-semibold">Journal complet</span>
                  <Button size="sm" variant="outline" onClick={async () => { const t = await api<Tache>(`/api/taches/${choix}?complet=1`); setComplet(t.journal.join("\n")); }}><ScrollText /> Charger</Button>
                </div>
                {complet !== null ? <pre className="max-h-[60vh] overflow-auto rounded-md bg-[#1f1a14] p-3 font-mono text-[11px] leading-relaxed text-[#e9e1d2]">{complet || "(vide)"}</pre> : <p className="text-xs text-muted-foreground">Le journal ne contient jamais les clés API.</p>}
              </Card>
            ) : null}
          </div>
        </div>
      )}
    </>
  );
}

export default function PageTaches() {
  return <Suspense fallback={<Chargement />}><Taches /></Suspense>;
}
