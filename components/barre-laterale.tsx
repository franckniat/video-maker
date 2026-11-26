"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clapperboard, FileText, Film, FolderKanban, LayoutDashboard, ListChecks, MessageSquareText, Settings, Users, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useApi } from "./api";
import type { Tache } from "@/lib/taches";

const LIENS = [
  { href: "/", label: "Tableau de bord", icone: LayoutDashboard },
  { href: "/applis", label: "Applis", icone: FolderKanban },
  { href: "/personnages", label: "Personnages", icone: Users },
  { href: "/scripts", label: "Scripts", icone: FileText },
  { href: "/exports", label: "Exports", icone: Film },
  { href: "/prompts", label: "Prompts pour Claude", icone: MessageSquareText },
  { href: "/taches", label: "Tâches et journal", icone: ListChecks },
  { href: "/reglages", label: "Réglages", icone: Settings },
];

export function BarreLaterale() {
  const chemin = usePathname();
  const { data } = useApi<{ taches: (Omit<Tache, "journal"> & { derniere: string })[] }>("/api/taches", 2000);
  const enCours = data?.taches.find((t) => t.etat === "en-cours");
  const attente = data?.taches.filter((t) => t.etat === "attente").length ?? 0;
  return (
    <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col bg-sidebar text-[#f6f1e7]">
      <Link href="/" className="flex items-center gap-2.5 px-5 pb-6 pt-6">
        <span className="grid size-9 place-items-center rounded-lg bg-primary text-white">
          <Clapperboard className="size-5" />
        </span>
        <span>
          <span className="block font-display text-lg font-bold leading-none">video-maker</span>
          <span className="text-[11px] text-[#b9ad98]">l&apos;usine à vidéos</span>
        </span>
      </Link>
      <nav className="flex-1 space-y-0.5 px-3">
        {LIENS.map((l) => {
          const actif = l.href === "/" ? chemin === "/" : chemin.startsWith(l.href);
          return (
            <Link key={l.href} href={l.href} className={cn("flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors", actif ? "bg-white/10 font-medium text-white" : "text-[#cfc4b1] hover:bg-white/5 hover:text-white")}>
              <l.icone className={cn("size-4", actif && "text-primary")} />
              {l.label}
            </Link>
          );
        })}
      </nav>
      <div className="m-3 rounded-lg bg-white/5 p-3 text-xs">
        {enCours ? (
          <Link href={`/taches?id=${enCours.id}`} className="block space-y-2">
            <div className="flex items-center gap-2 font-medium text-white">
              <Loader2 className="size-3.5 animate-spin text-primary" />
              <span className="truncate">{enCours.titre}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full bg-primary transition-[width] duration-500" style={{ width: `${Math.round(enCours.progression * 100)}%` }} />
            </div>
            <div className="truncate text-[#b9ad98]">{enCours.phase}</div>
            {attente ? <div className="text-[#b9ad98]">+ {attente} en attente</div> : null}
          </Link>
        ) : (
          <div className="text-[#b9ad98]">Aucune tâche en cours</div>
        )}
      </div>
    </aside>
  );
}
