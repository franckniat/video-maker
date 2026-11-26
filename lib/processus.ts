import { spawn, type ChildProcessWithoutNullStreams, type SpawnOptions } from "node:child_process";

/**
 * Lance un programme externe (node, taskkill, explorer…).
 * Passe par cette fonction pour que le bundler de Next n'essaie pas de suivre les scripts lancés.
 */
export function lancerProgramme(commande: string, args: string[], options: SpawnOptions = {}): ChildProcessWithoutNullStreams {
  const lanceur = spawn as unknown as (c: string, a: string[], o: SpawnOptions) => ChildProcessWithoutNullStreams;
  return lanceur(commande, args, { ...options, stdio: options.stdio ?? "pipe" });
}

/** Commande node configurée (sans valeur littérale analysable). */
// « node » (réglage par défaut) = le node qui fait tourner video-maker lui-même.
export const commandeNode = (n?: string) => (n && n.trim() && n.trim() !== "node" ? n.trim() : process.execPath);
