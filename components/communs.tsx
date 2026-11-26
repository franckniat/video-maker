"use client";
import * as React from "react";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronRight, CircleX, Loader2, Square, TerminalSquare } from "lucide-react";
import { Button } from "./ui/button";
import { Badge, Progression } from "./ui/card";
import { api } from "./api";
import { cn, duree } from "@/lib/utils";
import type { Tache } from "@/lib/taches";

export const EnTete = ({ titre, description, actions, retour }: { titre: React.ReactNode; description?: React.ReactNode; actions?: React.ReactNode; retour?: { href: string; label: string } }) => (
  <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
    <div className="min-w-0 space-y-1">
      {retour ? (
        <Link href={retour.href} className="text-xs text-muted-foreground hover:text-foreground">
          ← {retour.label}
        </Link>
      ) : null}
      <h1 className="font-display text-3xl font-bold tracking-tight">{titre}</h1>
      {description ? <div className="max-w-3xl text-sm text-muted-foreground">{description}</div> : null}
    </div>
    {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
  </div>
);

export const EtatBadge = ({ etat }: { etat: Tache["etat"] }) => {
  const m = {
    attente: <Badge ton="neutre">En attente</Badge>,
    "en-cours": <Badge ton="info"><Loader2 className="animate-spin" />En cours</Badge>,
    ok: <Badge ton="ok"><CheckCircle2 />Terminé</Badge>,
    erreur: <Badge ton="erreur"><CircleX />Échec</Badge>,
    annulee: <Badge ton="attention">Annulée</Badge>,
    interrompue: <Badge ton="attention">Interrompue</Badge>,
  };
  return m[etat];
};

/** Suit une tâche de la file : progression en direct, annulation, journal. */
export function SuiviTache({ id, onFini, compact }: { id: string | null; onFini?: (t: Tache) => void; compact?: boolean }) {
  const [t, setT] = useState<Tache | null>(null);
  const [journal, setJournal] = useState(false);
  const fini = useRef<string | null>(null);
  const boite = useRef<HTMLPreElement>(null);
  useEffect(() => {
    if (!id) return;
    let actif = true;
    const lire = async () => {
      try {
        const x = await api<Tache>(`/api/taches/${id}`);
        if (!actif) return;
        setT(x);
        if (["ok", "erreur", "annulee", "interrompue"].includes(x.etat) && fini.current !== id) {
          fini.current = id;
          onFini?.(x);
        }
      } catch {
        /* rien */
      }
    };
    void lire();
    const iv = setInterval(lire, 1000);
    return () => { actif = false; clearInterval(iv); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  useEffect(() => { if (boite.current) boite.current.scrollTop = boite.current.scrollHeight; }, [t?.journal.length, journal]);
  if (!id || !t) return null;
  const actif = t.etat === "en-cours" || t.etat === "attente";
  const ecoule = ((t.fin ?? Date.now()) - (t.debut ?? t.cree)) / 1000;
  return (
    <div className={cn("rounded-xl border border-border bg-card p-4", compact && "p-3")}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <EtatBadge etat={t.etat} />
          <span className="truncate text-sm font-medium">{t.titre}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs tabular-nums text-muted-foreground">{t.debut ? duree(ecoule) : ""}</span>
          {actif ? (
            <Button size="sm" variant="outline" onClick={async () => { await api(`/api/taches/${id}`, { method: "DELETE" }); toast.info("Annulation demandée"); }}>
              <Square /> Annuler
            </Button>
          ) : null}
        </div>
      </div>
      <div className="mt-3 space-y-1.5">
        <Progression valeur={t.progression} />
        <div className="flex justify-between gap-3 text-xs text-muted-foreground">
          <span className="truncate">{t.phase}</span>
          <span className="tabular-nums">{Math.round(t.progression * 100)} %</span>
        </div>
      </div>
      {t.erreur ? (
        <div className="mt-3 flex gap-2 rounded-md border border-red-200 bg-red-50 p-2.5 text-xs text-red-800">
          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
          <span className="whitespace-pre-wrap break-words">{t.erreur}</span>
        </div>
      ) : null}
      <button className="mt-2 flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground" onClick={() => setJournal(!journal)}>
        {journal ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
        <TerminalSquare className="size-3.5" /> Journal ({t.journal.length} lignes)
      </button>
      {journal ? (
        <pre ref={boite} className="mt-2 max-h-72 overflow-auto rounded-md bg-[#1f1a14] p-3 font-mono text-[11px] leading-relaxed text-[#e9e1d2]">
          {t.journal.join("\n") || "…"}
        </pre>
      ) : null}
    </div>
  );
}

export const Erreur = ({ message }: { message: string | null }) =>
  message ? (
    <div className="flex gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </div>
  ) : null;

export const Chargement = () => (
  <div className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
    <Loader2 className="size-4 animate-spin" /> Chargement…
  </div>
);

/** Petite vignette ronde de couleur. */
export const Pastille = ({ couleur, className }: { couleur?: string; className?: string }) => <span className={cn("inline-block size-3 rounded-full border border-black/10", className)} style={{ background: couleur || "#ccc" }} />;
