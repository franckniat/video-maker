import path from "node:path";
import { commandeNode, lancerProgramme } from "./processus";
import type { ChildProcess } from "node:child_process";
import { chemins, lireConfig } from "./config";
import { envOutils, tuer } from "./taches";
import { nettoyer } from "./cles";

/* Remotion Studio de l'usine (équivalent de « npm run studio »), lancé sans passer par npm. */
type EtatStudio = { proc: ChildProcess | null; url: string | null; journal: string[]; demarre: number | null; erreur: string | null };
const G = globalThis as unknown as { __videoMakerStudio?: EtatStudio };
const s: EtatStudio = (G.__videoMakerStudio ??= { proc: null, url: null, journal: [], demarre: null, erreur: null });

export const etatStudio = () => ({ actif: !!s.proc, url: s.url, demarre: s.demarre, erreur: s.erreur, journal: s.journal.slice(-40) });

export const demarrerStudio = () => {
  if (s.proc) return etatStudio();
  const c = lireConfig();
  const { usine } = chemins(c);
  const cli = path.join(usine, "node_modules", "@remotion", "cli", "remotion-cli.js");
  s.journal = [];
  s.url = null;
  s.erreur = null;
  s.demarre = Date.now();
  const p = lancerProgramme(commandeNode(c.node), [cli, "studio", "src/index.ts", "--public-dir=public", `--port=${c.portStudio || 3000}`, "--no-open"], {
    cwd: usine,
    env: envOutils(),
    windowsHide: true,
    detached: process.platform !== "win32",
  });
  s.proc = p;
  const lire = (d: Buffer) => {
    for (const l of d.toString("utf8").split(/\r?\n/)) {
      const propre = nettoyer(l.replace(/\x1b\[[0-9;]*[A-Za-z]/g, "")).trimEnd();
      if (!propre) continue;
      s.journal.push(propre);
      const m = propre.match(/https?:\/\/localhost:\d+/);
      if (m && !s.url) s.url = m[0];
    }
    if (s.journal.length > 400) s.journal.splice(0, s.journal.length - 400);
  };
  p.stdout?.on("data", lire);
  p.stderr?.on("data", lire);
  p.on("error", (e) => { s.erreur = e.message; s.proc = null; });
  p.on("close", (code) => {
    if (s.proc === p) { s.proc = null; s.url = null; if (code && !s.erreur) s.erreur = `Studio arrêté (code ${code})`; }
  });
  return etatStudio();
};

export const arreterStudio = () => {
  if (s.proc) tuer(s.proc);
  s.proc = null;
  s.url = null;
  return etatStudio();
};
