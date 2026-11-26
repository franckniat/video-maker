import fs from "node:fs";
import path from "node:path";
import { commandeNode, lancerProgramme } from "./processus";
import crypto from "node:crypto";
import type { ChildProcess } from "node:child_process";
import { DONNEES, envSupplementaires, lireConfig } from "./config";
import { nettoyer } from "./cles";

/* File d'attente des tâches longues : une seule à la fois, progression lue dans la sortie des outils. */

export type Analyse = "video" | "lot" | "remotion" | "brut";

export type EtapeCommande = { libelle: string; args: string[]; cwd: string; analyse: Analyse; poids?: number; totalRepliques?: number[]; formats?: string[]; sansRendu?: boolean };
export type EtapeFonction = { libelle: string; fonction: (t: Tache) => Promise<void> | void; poids?: number };
export type Etape = EtapeCommande | EtapeFonction;

export type EtatTache = "attente" | "en-cours" | "ok" | "erreur" | "annulee" | "interrompue";

export type Tache = {
  id: string;
  type: "apercu" | "voix" | "rendu" | "lot" | "personnage" | "autre";
  titre: string;
  script?: { dossier: string; nom: string; slug: string; appli?: string };
  etat: EtatTache;
  progression: number; // 0..1
  phase: string;
  cree: number;
  debut?: number;
  fin?: number;
  erreur?: string;
  etapeCourante: number;
  libellesEtapes: string[];
  journal: string[];
};

type Interne = { taches: Tache[]; etapes: Map<string, Etape[]>; proc: ChildProcess | null; annuler: Set<string>; enMarche: boolean; charge: boolean };
const G = globalThis as unknown as { __videoMakerTaches?: Interne };
const etat: Interne = (G.__videoMakerTaches ??= { taches: [], etapes: new Map(), proc: null, annuler: new Set(), enMarche: false, charge: false });

const FICHIER = path.join(DONNEES, "taches.json");
const JOURNAUX = path.join(DONNEES, "journaux");
const MAX_JOURNAL = 3000;

const charger = () => {
  if (etat.charge) return;
  etat.charge = true;
  try {
    if (fs.existsSync(FICHIER)) {
      const t = JSON.parse(fs.readFileSync(FICHIER, "utf8")) as Tache[];
      for (const x of t) if (x.etat === "attente" || x.etat === "en-cours") { x.etat = "interrompue"; x.phase = "Interrompue (video-maker a été fermé)"; }
      etat.taches = t;
    }
  } catch {
    etat.taches = [];
  }
};

let sauvegardePrevue: NodeJS.Timeout | null = null;
const sauver = (tout = false) => {
  const ecrire = () => {
    sauvegardePrevue = null;
    fs.mkdirSync(DONNEES, { recursive: true });
    const garder = etat.taches.slice(-40).map((t) => ({ ...t, journal: t.journal.slice(-300) }));
    etat.taches = etat.taches.slice(-40);
    fs.writeFileSync(FICHIER, JSON.stringify(garder));
  };
  if (tout) { if (sauvegardePrevue) clearTimeout(sauvegardePrevue); ecrire(); }
  else if (!sauvegardePrevue) sauvegardePrevue = setTimeout(ecrire, 1500);
};

const journaliser = (t: Tache, ligne: string) => {
  const propre = nettoyer(ligne.replace(/\x1b\[[0-9;]*[A-Za-z]/g, "")).trimEnd();
  if (!propre.trim()) return;
  t.journal.push(propre);
  if (t.journal.length > MAX_JOURNAL) t.journal.splice(0, t.journal.length - MAX_JOURNAL);
  try {
    fs.mkdirSync(JOURNAUX, { recursive: true });
    fs.appendFileSync(path.join(JOURNAUX, `${t.id}.log`), propre + "\n");
  } catch {
    /* rien */
  }
};

export const listerTaches = () => {
  charger();
  return etat.taches.slice().reverse();
};
export const tache = (id: string) => {
  charger();
  return etat.taches.find((t) => t.id === id);
};
export const tacheCourante = () => {
  charger();
  return etat.taches.find((t) => t.etat === "en-cours") ?? null;
};
export const journalComplet = (id: string) => {
  const f = path.join(JOURNAUX, `${path.basename(id)}.log`);
  return fs.existsSync(f) ? fs.readFileSync(f, "utf8") : (tache(id)?.journal ?? []).join("\n");
};

export const ajouterTache = (o: { type: Tache["type"]; titre: string; script?: Tache["script"]; etapes: Etape[] }) => {
  charger();
  const t: Tache = {
    id: `${Date.now().toString(36)}-${crypto.randomBytes(3).toString("hex")}`,
    type: o.type,
    titre: o.titre,
    script: o.script,
    etat: "attente",
    progression: 0,
    phase: "En attente",
    cree: Date.now(),
    etapeCourante: 0,
    libellesEtapes: o.etapes.map((e) => e.libelle),
    journal: [],
  };
  etat.taches.push(t);
  etat.etapes.set(t.id, o.etapes);
  sauver(true);
  void tourner();
  return t;
};

export const annulerTache = (id: string) => {
  const t = tache(id);
  if (!t) return false;
  if (t.etat === "attente") {
    t.etat = "annulee";
    t.phase = "Annulée avant le départ";
    t.fin = Date.now();
    sauver(true);
    return true;
  }
  if (t.etat !== "en-cours") return false;
  etat.annuler.add(id);
  if (etat.proc?.pid) tuer(etat.proc);
  return true;
};

export const tuer = (p: ChildProcess) => {
  if (!p.pid) return;
  if (process.platform === "win32") {
    lancerProgramme("taskkill", ["/pid", String(p.pid), "/T", "/F"], { windowsHide: true }).on("error", () => p.kill());
  } else {
    try { process.kill(-p.pid, "SIGTERM"); } catch { p.kill("SIGTERM"); }
    setTimeout(() => { try { process.kill(-p.pid!, "SIGKILL"); } catch { /* déjà fini */ } }, 4000).unref();
  }
};

/** Environnement des outils : celui du serveur, sans les variables de Next, + les variables supplémentaires. */
export const envOutils = () => {
  const env: Record<string, string> = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (v === undefined) continue;
    if (k === "NODE_ENV" || k === "NODE_OPTIONS" || k.startsWith("__NEXT") || k.startsWith("NEXT_") || k === "TURBOPACK") continue;
    env[k] = v;
  }
  return { ...env, ...envSupplementaires(), FORCE_COLOR: "0", NO_COLOR: "1" } as unknown as NodeJS.ProcessEnv;
};

/* ── analyse de la sortie ── */
type Suivi = { k: number; total: number; formatsFaits: number; pctFormat: number; moteur: boolean; scriptIndex: number; termine: boolean };

const progressionVideo = (s: Suivi, e: EtapeCommande, totalReps: number) => {
  if (e.sansRendu) return totalReps ? Math.min(1, s.k / totalReps) * 0.95 : 0.5;
  const nf = Math.max(1, e.formats?.length ?? 3);
  const voix = totalReps ? Math.min(1, s.k / totalReps) : 0;
  return 0.15 * voix + (s.moteur ? 0.05 : 0) + 0.75 * Math.min(1, (s.formatsFaits + s.pctFormat / 100) / nf) + (s.termine ? 0.05 : 0);
};

const analyser = (t: Tache, e: EtapeCommande, s: Suivi, ligne: string, base: number, poids: number) => {
  const l = ligne.trim();
  let local: number | null = null;
  if (e.analyse === "remotion") {
    const m = l.match(/^PROGRESSION (\d+)\/(\d+)/);
    if (m) { local = Number(m[1]) / Number(m[2]); t.phase = `${e.libelle} : image ${m[1]}/${m[2]}`; }
    const et = l.match(/^ETAPE (.*)/);
    if (et) t.phase = et[1];
  } else if (e.analyse === "video" || e.analyse === "lot") {
    const reps = e.totalRepliques ?? [];
    const nScripts = Math.max(1, reps.length);
    const total = reps[Math.min(s.scriptIndex, reps.length - 1)] ?? 0;
    const prefixe = e.analyse === "lot" ? `Script ${Math.min(s.scriptIndex + 1, nScripts)}/${nScripts} — ` : "";
    let m: RegExpMatchArray | null;
    if ((m = l.match(/^• voix (\S+) :/))) { s.k++; t.phase = `${prefixe}Voix ${s.k}/${total || "?"} (${m[1]})`; }
    else if (/préparation du moteur/.test(l)) { s.moteur = true; t.phase = `${prefixe}Préparation du moteur Remotion`; }
    else if ((m = l.match(/^(9x16|1x1|16x9) (\d+) %/))) { s.pctFormat = Number(m[2]); t.phase = `${prefixe}Rendu ${m[1]} : ${m[2]} %`; }
    else if ((m = l.match(/^• (9x16|1x1|16x9) → /))) { s.formatsFaits++; s.pctFormat = 0; t.phase = `${prefixe}${m[1]} terminé, miniature et planche…`; }
    else if (/^• « .* » : /.test(l)) t.phase = `${prefixe}${l.replace(/^• /, "")}`;
    else if (/^• vidéo préparée/.test(l)) { s.k = total; t.phase = `${prefixe}Voix prêtes`; }
    else if (/^• terminé en/.test(l) || /^✗ /.test(l)) {
      s.termine = true;
      if (e.analyse === "lot") { s.scriptIndex++; Object.assign(s, { k: 0, formatsFaits: 0, pctFormat: 0, moteur: s.moteur, termine: false }); }
    }
    const fait = e.analyse === "lot" ? s.scriptIndex : 0;
    const enCours = e.analyse === "lot" && s.scriptIndex >= nScripts ? 0 : progressionVideo(s, e, total);
    local = Math.min(1, (fait + enCours) / nScripts);
  }
  if (local !== null) t.progression = Math.max(t.progression, Math.min(0.999, base + poids * local));
};

const lancerCommande = (t: Tache, e: EtapeCommande, base: number, poids: number) =>
  new Promise<void>((ok, ko) => {
    const c = lireConfig();
    journaliser(t, `$ ${path.basename(c.node)} ${e.args.map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(" ")}`);
    const p = lancerProgramme(commandeNode(c.node), e.args, { cwd: e.cwd, env: envOutils(), windowsHide: true, detached: process.platform !== "win32" });
    etat.proc = p;
    const s: Suivi = { k: 0, total: 0, formatsFaits: 0, pctFormat: 0, moteur: false, scriptIndex: 0, termine: false };
    const lire = (flux: NodeJS.ReadableStream) => {
      let reste = "";
      flux.setEncoding?.("utf8");
      flux.on("data", (d: string) => {
        const morceaux = (reste + d).split(/\r\n|\r|\n/);
        reste = morceaux.pop() ?? "";
        for (const l of morceaux) { journaliser(t, l); analyser(t, e, s, l, base, poids); }
        sauver();
      });
      flux.on("end", () => { if (reste) { journaliser(t, reste); analyser(t, e, s, reste, base, poids); } });
    };
    if (p.stdout) lire(p.stdout);
    if (p.stderr) lire(p.stderr);
    p.on("error", (err) => { etat.proc = null; ko(new Error(`Impossible de lancer node (${c.node}) : ${err.message}`)); });
    p.on("close", (code, signal) => {
      etat.proc = null;
      if (etat.annuler.has(t.id)) return ko(new Error("annulee"));
      if (code === 0) ok();
      else {
        const derniere = [...t.journal].reverse().find((l) => /error|erreur|✗|invalide|manquante|ElevenLabs|Gemini|introuvable/i.test(l));
        ko(new Error(derniere || `L'outil s'est arrêté (code ${code ?? signal})`));
      }
    });
  });

const tourner = async () => {
  if (etat.enMarche) return;
  etat.enMarche = true;
  try {
    for (;;) {
      const t = etat.taches.find((x) => x.etat === "attente");
      if (!t) break;
      const etapes = etat.etapes.get(t.id) ?? [];
      t.etat = "en-cours";
      t.debut = Date.now();
      t.phase = "Démarrage…";
      sauver(true);
      const poidsTotal = etapes.reduce((s, e) => s + (e.poids ?? 1), 0) || 1;
      let base = 0;
      try {
        for (let i = 0; i < etapes.length; i++) {
          const e = etapes[i];
          const poids = (e.poids ?? 1) / poidsTotal;
          t.etapeCourante = i;
          t.phase = e.libelle;
          journaliser(t, `── ${e.libelle}`);
          if (etat.annuler.has(t.id)) throw new Error("annulee");
          if ("fonction" in e) await e.fonction(t);
          else await lancerCommande(t, e, base, poids);
          base += poids;
          t.progression = Math.max(t.progression, base);
          sauver();
        }
        t.etat = "ok";
        t.progression = 1;
        t.phase = "Terminé";
      } catch (err) {
        const msg = (err as Error).message;
        if (msg === "annulee" || etat.annuler.has(t.id)) {
          t.etat = "annulee";
          t.phase = "Annulée";
          journaliser(t, "■ Tâche annulée");
        } else {
          t.etat = "erreur";
          t.erreur = nettoyer(msg);
          t.phase = "Échec";
          journaliser(t, `✗ ${t.erreur}`);
        }
      } finally {
        t.fin = Date.now();
        etat.annuler.delete(t.id);
        etat.etapes.delete(t.id);
        sauver(true);
      }
    }
  } finally {
    etat.enMarche = false;
  }
};

export const journalTache = journaliser;
