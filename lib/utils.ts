import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...c: ClassValue[]) => twMerge(clsx(c));

/** URL d'un fichier servi par /api/fichier. */
export const urlFichier = (racine: string, chemin: string, v?: number | string | null, telecharger = false) =>
  `/api/fichier?racine=${racine}&chemin=${encodeURIComponent(chemin)}${v ? `&v=${v}` : ""}${telecharger ? "&telecharger=1" : ""}`;

export const duree = (s: number) => {
  if (!isFinite(s)) return "–";
  const m = Math.floor(s / 60), r = Math.round(s % 60);
  return m ? `${m} min ${String(r).padStart(2, "0")} s` : `${r} s`;
};

export const taille = (o: number) => (o > 1e6 ? `${(o / 1e6).toFixed(1)} Mo` : `${Math.max(1, Math.round(o / 1e3))} ko`);

export const quand = (ms: number) => {
  const d = new Date(ms);
  const auj = new Date();
  const h = d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  return d.toDateString() === auj.toDateString() ? `aujourd'hui ${h}` : `${d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })} ${h}`;
};
