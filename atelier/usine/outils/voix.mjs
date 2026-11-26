// Préparation d'une vidéo : script texte → voix (ElevenLabs ou hors-ligne) + minutage mot à mot
// → public/rendu/<slug>/voix.wav + vidéo compilée (JSON) pour Remotion.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { DOSSIERS, chargerEnv, ecrireWav, lireWav, log, reechantillonner, slugifier, synchroniserMedias } from "./commun.mjs";
import { lireScript } from "./script.mjs";

const SR = 24000;
const FPS = 30;
const PAUSE = 0.28; // entre deux répliques
const PAUSE_PLAN = 0.18; // en plus quand le visuel change
const DEBUT = 0.5;
const FIN = 1.8;

export const MODELE = () => process.env.ELEVENLABS_MODELE || "eleven_multilingual_v2";

/* ── moteurs de voix : renvoient { pcm (Float32 24 kHz), chars, debuts, fins } ── */
// émotion passée aux modèles eleven_v3 / eleven_v4 sous forme de balise, ex. « [warm, smiling] »
const EL_EMOTION = { sourire: "smiling", surpris: "surprised", serieux: "sincere, calm", neutre: "", reflechit: "thoughtful", pouce: "enthusiastic", salut: "warm", explique: "explaining, friendly", pointe: "explaining", repos: "" };
export const avecBalises = () => /v3|v4/.test(MODELE());
export const baliseEL = (pose, expr) => {
  const mots = [...new Set([EL_EMOTION[pose], EL_EMOTION[expr], "warm"].filter(Boolean).join(", ").split(", "))];
  return `[${mots.join(", ")}]`;
};
const elevenlabs = async (texteSeul, voixEtBalise) => {
  const [voix, balise] = String(voixEtBalise).split("|");
  const texte = balise ? `${balise} ${texteSeul}` : texteSeul;
  const cle = process.env.ELEVENLABS_API_KEY;
  if (!cle) throw new Error("ELEVENLABS_API_KEY manquante dans le fichier .env (voir README). Astuce : --hors-ligne pour un aperçu gratuit.");
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voix}/with-timestamps?output_format=pcm_24000`;
  const rep = await fetch(url, {
    method: "POST",
    headers: { "xi-api-key": cle, "Content-Type": "application/json" },
    body: JSON.stringify({
      text: texte,
      model_id: MODELE(),
      voice_settings: { stability: Number(process.env.ELEVENLABS_STABILITE ?? 0.45), similarity_boost: 0.8, style: Number(process.env.ELEVENLABS_STYLE ?? 0.25), use_speaker_boost: true },
    }),
  });
  if (!rep.ok) throw new Error(`ElevenLabs ${rep.status} : ${(await rep.text()).slice(0, 300)}`);
  const j = await rep.json();
  const b = Buffer.from(j.audio_base64, "base64");
  const pcm = new Float32Array(b.length / 2);
  for (let i = 0; i < pcm.length; i++) pcm[i] = b.readInt16LE(i * 2) / 32768;
  const a = j.alignment ?? j.normalized_alignment;
  let chars = a.characters, debuts = a.character_start_times_seconds, fins = a.character_end_times_seconds;
  if (balise) {
    // retire la balise de l'alignement ; si l'alignement ne correspond pas, minutage réparti sur la durée
    const p = balise.length + 1;
    if (chars.slice(0, p).join("") === `${balise} ` && chars.length - p === texteSeul.length) { chars = chars.slice(p); debuts = debuts.slice(p); fins = fins.slice(p); }
    else if (chars.length !== texteSeul.length) return { pcm, ...alignementLineaire(texteSeul, pcm.length / SR, 0.05) };
  }
  return { pcm, chars, debuts, fins };
};

const alignementLineaire = (texte, duree, decal = 0.05) => {
  const chars = [...texte], n = chars.length, pas = (duree - decal * 2) / Math.max(1, n);
  return { chars, debuts: chars.map((_, i) => decal + i * pas), fins: chars.map((_, i) => decal + (i + 1) * pas) };
};

const horsLigne = async (texte) => {
  // aucune voix : durée estimée (≈ 14 caractères / s), utile pour un aperçu gratuit
  const duree = 0.35 + texte.length / 14;
  return { pcm: new Float32Array(Math.round(duree * SR)), ...alignementLineaire(texte, duree), synthetique: true };
};

const piper = async (texte, voix) => {
  const qui = String(voix).replace(/^piper:/, "").toUpperCase();
  const modele = process.env[`PIPER_MODELE_${qui}`] || process.env.PIPER_MODELE;
  const locuteur = process.env[`PIPER_LOCUTEUR_${qui}`];
  if (!modele) throw new Error("PIPER_MODELE manquant (chemin du fichier .onnx)");
  fs.mkdirSync(DOSSIERS.cache, { recursive: true });
  const tmp = path.join(DOSSIERS.cache, `piper-${process.pid}.wav`);
  const r = spawnSync(process.env.PYTHON || "python", ["-m", "piper", "-m", modele, "-f", tmp, ...(locuteur ? ["-s", locuteur] : [])], { input: texte });
  if (r.status !== 0) throw new Error(`Piper : ${r.stderr}`);
  const { x, sr } = lireWav(tmp);
  const pcm = reechantillonner(x, sr, SR);
  let a = 0, z = pcm.length - 1;
  while (a < z && Math.abs(pcm[a]) < 0.01) a++;
  while (z > a && Math.abs(pcm[z]) < 0.01) z--;
  const rogne = pcm.slice(Math.max(0, a - 400), z + 1200);
  return { pcm: rogne, ...alignementLineaire(texte, rogne.length / SR, 0.02) };
};

// voix déjà enregistrées (ta propre voix, ou des prises téléchargées d'ElevenLabs) :
// un fichier audio par réplique, dans l'ordre (01.mp3, 02.mp3…), dossier passé avec --voix-dossier
let fichiersVoix = [];
let indexFichier = 0;
export const utiliserDossierVoix = (dossier) => {
  fichiersVoix = fs.readdirSync(dossier).filter((f) => /\.(mp3|wav|m4a|ogg)$/i.test(f)).sort().map((f) => path.join(dossier, f));
  indexFichier = 0;
};
const decoder = (fichier) => {
  const tmp = path.join(DOSSIERS.cache, `dec-${process.pid}.wav`);
  fs.mkdirSync(DOSSIERS.cache, { recursive: true });
  const args = ["-y", "-loglevel", "error", "-i", fichier, "-ac", "1", "-ar", String(SR), "-c:a", "pcm_s16le", tmp];
  let r = spawnSync("ffmpeg", args);
  if (r.error || r.status !== 0) r = spawnSync(process.platform === "win32" ? "npx.cmd" : "npx", ["remotion", "ffmpeg", ...args], { cwd: path.resolve(DOSSIERS.cache, ".."), shell: process.platform === "win32" });
  if (r.status !== 0) throw new Error(`Impossible de lire ${fichier}`);
  return lireWav(tmp).x;
};
const fichiers = async (texte) => {
  const f = fichiersVoix[indexFichier++];
  if (!f) throw new Error(`Pas assez de fichiers audio dans le dossier de voix (il en faut un par réplique, dans l'ordre)`);
  const x = decoder(f);
  let a = 0, z = x.length - 1;
  while (a < z && Math.abs(x[a]) < 0.015) a++;
  while (z > a && Math.abs(x[z]) < 0.015) z--;
  const pcm = x.slice(Math.max(0, a - 600), Math.min(x.length, z + 2400));
  return { pcm, ...alignementLineaire(texte, pcm.length / SR, 0.03) };
};

// Gemini (Google AI Studio) : voix préréglées + « notes du réalisateur » (accent, chaleur, émotion).
// Clé : GEMINI_API_KEY dans .env. Voix par personnage : VOIX_GEMINI_<NOM> (sinon valeurs ci-dessous).
const GEMINI_VOIX = { franck: "Achird", manuel: "Puck", kimora: "Leda", awa: "Sulafat", junior: "Fenrir", grace: "Aoede" };
const GEMINI_PROFILS = {
  franck: "Franck, un homme camerounais d'une trentaine d'années, de Douala. Créateur d'applis, croyant, proche des gens, comme un grand frère.",
  manuel: "Manuel, un jeune homme camerounais d'environ 28 ans, de Douala. Responsable d'une cellule de prière, dynamique, souriant et bienveillant.",
  kimora: "Kimora, une jeune femme camerounaise d'environ 25 ans, de Douala. Membre d'une cellule de prière, spontanée, joyeuse et attachante.",
  awa: "Awa, une jeune femme camerounaise de Douala, spontanée et expressive.",
};
const GEMINI_EMOTION = {
  sourire: "souriante, joyeuse", surpris: "surprise, étonnée, expressive", serieux: "posée, sincère, un peu plus grave", neutre: "naturelle",
  reflechit: "pensive, qui se pose la question", pouce: "enthousiaste", salut: "chaleureuse, qui dit au revoir", pointe: "qui explique en montrant quelque chose",
};
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const gemini = async (texte, voix) => {
  const cle = process.env.GEMINI_API_KEY;
  if (!cle) throw new Error("GEMINI_API_KEY manquante dans le fichier .env (clé créée sur aistudio.google.com).");
  const [, qui = "franck", ...humeurs] = String(voix).split(":");
  const nomVoix = process.env[`VOIX_GEMINI_${qui.toUpperCase()}`] || GEMINI_VOIX[qui] || "Achird";
  const emotion = humeurs.map((h) => GEMINI_EMOTION[h]).filter(Boolean).join(", ") || "naturelle";
  const prompt = `# PROFIL AUDIO\n${GEMINI_PROFILS[qui] || `${qui}, une personne camerounaise de Douala.`}\n\n## SCÈNE\nUne courte vidéo explicative pour les réseaux sociaux : on parle à un ami, ambiance intime et bienveillante.\n\n### NOTES DU RÉALISATEUR\nStyle : très chaleureux, voix ${emotion}. On entend le sourire dans la voix.\nAccent : français d'Afrique centrale, accent camerounais naturel.\nRythme : conversationnel et fluide, ni lent ni pressé.\n\n#### TRANSCRIPTION\n${texte}`;
  const modele = process.env.GEMINI_MODELE || "gemini-3.8-flash-tts";
  const corps = JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseModalities: ["AUDIO"], speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: nomVoix } } } } });
  let j;
  for (let essai = 1; ; essai++) {
    const rep = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": cle }, body: corps });
    if (rep.ok) { j = await rep.json(); break; }
    const msg = (await rep.text()).slice(0, 300);
    if ((rep.status === 429 || rep.status >= 500) && essai < 6) { log(`Gemini ${rep.status}, nouvel essai dans ${15 * essai} s…`); await attendre(15000 * essai); continue; }
    throw new Error(`Gemini ${rep.status} : ${msg}`);
  }
  const part = j.candidates?.[0]?.content?.parts?.find((p) => p.inlineData);
  if (!part) throw new Error(`Gemini : pas d'audio dans la réponse (${JSON.stringify(j).slice(0, 200)})`);
  const b = Buffer.from(part.inlineData.data, "base64");
  const x = new Float32Array(b.length / 2);
  for (let i = 0; i < x.length; i++) x[i] = b.readInt16LE(i * 2) / 32768;
  let a = 0, z = x.length - 1;
  while (a < z && Math.abs(x[a]) < 0.015) a++;
  while (z > a && Math.abs(x[z]) < 0.015) z--;
  const pcm = x.slice(Math.max(0, a - 600), Math.min(x.length, z + 2400));
  // garde-fou : une prise beaucoup trop lente (Gemini a lu la consigne ou ajouté des silences) est refaite
  const vitesse = texte.length / (pcm.length / SR);
  if (vitesse < 10 && (geminiEssais.get(texte) || 0) < 3) {
    geminiEssais.set(texte, (geminiEssais.get(texte) || 0) + 1);
    log(`Gemini : prise trop lente (${vitesse.toFixed(1)} car/s), nouvelle prise…`);
    return gemini(texte, voix);
  }
  return { pcm, ...alignementLineaire(texte, pcm.length / SR, 0.03) };
};
const geminiEssais = new Map();

const MOTEURS = { elevenlabs, "hors-ligne": horsLigne, piper, fichiers, gemini };

/** Fichier de cache d'une réplique (même clé que la génération : moteur, voix, modèle, texte). */
export const cheminCache = (moteur, texte, voix) => {
  const modeleCache = moteur === "gemini" ? process.env.GEMINI_MODELE || "gemini-3.8-flash-tts" : MODELE();
  const cle = crypto.createHash("sha1").update([moteur, voix, modeleCache, texte].join("|")).digest("hex").slice(0, 16);
  return path.join(DOSSIERS.cache, "voix", `${cle}.json`);
};

const avecCache = async (moteur, texte, voix) => {
  if (moteur === "hors-ligne") return horsLigne(texte);
  if (moteur === "fichiers") return fichiers(texte);
  const f = cheminCache(moteur, texte, voix);
  if (fs.existsSync(f)) {
    const c = JSON.parse(fs.readFileSync(f, "utf8"));
    const b = Buffer.from(c.pcm, "base64");
    return { ...c, pcm: new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) };
  }
  const r = await MOTEURS[moteur](texte, voix);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify({ ...r, pcm: Buffer.from(r.pcm.buffer).toString("base64") }));
  return r;
};

/* ── mots affichés avec leurs temps, à partir de l'alignement des caractères prononcés ── */
const motsAvecTemps = (rep, al, t0) => {
  const tChar = (i, fin) => {
    const k = Math.max(0, Math.min(al.chars.length - 1, i));
    return t0 + (fin ? al.fins[k] : al.debuts[k]);
  };
  const mots = [];
  let pos = 0;
  for (const seg of rep.segments) {
    const debutSeg = pos;
    pos += seg.dit.length;
    if (seg.aff === seg.dit) {
      const re = /\S+/g;
      let m;
      while ((m = re.exec(seg.aff))) mots.push({ t: m[0], d: tChar(debutSeg + m.index, false), f: tChar(debutSeg + m.index + m[0].length - 1, true) });
    } else {
      const aff = seg.aff.split(/\s+/).filter(Boolean);
      const d = tChar(debutSeg + (seg.dit.length - seg.dit.trimStart().length), false), f = tChar(pos - 1 - (seg.dit.length - seg.dit.trimEnd().length), true);
      const total = aff.reduce((s, w) => s + w.length + 1, 0);
      let t = d;
      for (const w of aff) { const du = ((f - d) * (w.length + 1)) / total; mots.push({ t: w, d: t, f: t + du }); t += du; }
    }
  }
  return mots;
};

export const preparerVideo = async (fichier, { moteur = "elevenlabs" } = {}) => {
  chargerEnv();
  const { meta, elements, erreurs } = lireScript(fichier);
  if (erreurs.length) throw new Error(`Script invalide (${path.basename(fichier)}) :\n  - ${erreurs.join("\n  - ")}`);
  const appli = meta.appli.toLowerCase();
  const { marque, medias } = synchroniserMedias(appli);
  const slug = slugifier(meta.slug || path.basename(fichier, path.extname(fichier)));
  const dossierRendu = path.join(DOSSIERS.public, "rendu", slug);
  fs.mkdirSync(dossierRendu, { recursive: true });

  // personnages à l'écran : l'hôte à droite, l'invité à gauche
  const hote = (meta.hote || "franck").toLowerCase();
  const parleurs = [...new Set(elements.filter((e) => e.type === "replique").map((e) => e.qui))];
  const invite = (meta.invite || parleurs.find((p) => p !== hote) || "").toLowerCase() || undefined;
  const intrus = parleurs.filter((p) => p !== hote && p !== invite);
  if (intrus.length) throw new Error(`Deux personnages maximum à l'écran (${hote} + ${invite}) ; en trop : ${intrus.join(", ")}`);

  const voixDe = (qui) => {
    if (moteur === "piper" || moteur === "fichiers") return `${moteur}:${qui}`;
    if (moteur === "gemini") return `gemini:${qui}`;
    const v = process.env[`VOIX_${qui.toUpperCase()}`] || marque.voix?.[qui];
    if (!v && moteur === "elevenlabs") throw new Error(`Pas de voix ElevenLabs pour « ${qui} » : ajoute VOIX_${qui.toUpperCase()}=<id de la voix> dans .env`);
    return v || "aucune";
  };

  const repliques = [], plans = [], morceaux = [];
  let t = DEBUT, titre, planCourant = null, attenteBloc = null, nouvellePause = false;
  const ouvrirPlan = (d) => {
    if (planCourant) planCourant.f = d;
    planCourant = { d, f: d, titre, bloc: undefined, repliques: [], sfx: true };
    plans.push(planCourant);
  };
  morceaux.push(new Float32Array(Math.round(DEBUT * SR)));
  for (const el of elements) {
    if (el.type === "bloc") {
      if (el.bloc === "etiquette") titre = el.arg;
      else attenteBloc = { type: el.bloc, arg: el.arg };
      if (!attenteBloc && el.bloc === "etiquette") attenteBloc = { type: "_titre", arg: "" };
      nouvellePause = true;
      continue;
    }
    if (attenteBloc || !planCourant) {
      if (nouvellePause && repliques.length) {
        morceaux.push(new Float32Array(Math.round(PAUSE_PLAN * SR)));
        t += PAUSE_PLAN;
      }
      ouvrirPlan(Math.max(0, t - 0.25));
      if (attenteBloc && attenteBloc.type !== "_titre") planCourant.bloc = attenteBloc;
      attenteBloc = null;
      nouvellePause = false;
    }
    log(`voix ${el.qui} : ${el.dit.slice(0, 50)}${el.dit.length > 50 ? "…" : ""}`);
    const voixLigne = moteur === "gemini" ? `${voixDe(el.qui)}:${el.expr}:${el.pose}` : moteur === "elevenlabs" && avecBalises() ? `${voixDe(el.qui)}|${baliseEL(el.pose, el.expr)}` : voixDe(el.qui);
    const al = await avecCache(moteur, el.dit, voixLigne);
    const duree = al.pcm.length / SR;
    const rep = { qui: el.qui, pose: el.pose, expr: el.expr, texte: el.texte, d: t, f: t + duree, mots: [] };
    rep.mots = motsAvecTemps(el, al, t);
    if (al.synthetique) rep.synth = true;
    planCourant.repliques.push(repliques.length);
    repliques.push(rep);
    morceaux.push(al.pcm, new Float32Array(Math.round(PAUSE * SR)));
    t += duree + PAUSE;
  }
  // un bloc posé après la dernière réplique (ex. [fin] seul) : plan sans voix de 3 s
  if (attenteBloc && attenteBloc.type !== "_titre") {
    ouvrirPlan(t);
    planCourant.bloc = attenteBloc;
    morceaux.push(new Float32Array(Math.round(3 * SR)));
    t += 3;
  }
  morceaux.push(new Float32Array(Math.round(FIN * SR)));
  const duree = t + FIN;
  planCourant.f = duree;

  // assemblage + normalisation de la voix (≈ -18 dBFS RMS sur les passages parlés, crête -1 dBFS)
  const total = morceaux.reduce((s, m) => s + m.length, 0);
  const voix = new Float32Array(total);
  let o = 0;
  for (const m of morceaux) { voix.set(m, o); o += m.length; }
  let somme = 0, n = 0, crete = 0;
  for (let i = 0; i < voix.length; i++) { const a = Math.abs(voix[i]); if (a > 0.02) { somme += voix[i] * voix[i]; n++; } if (a > crete) crete = a; }
  if (n > 0) {
    const rms = Math.sqrt(somme / n), gain = Math.min(0.15 / rms, 0.89 / crete * 1.6);
    for (let i = 0; i < voix.length; i++) { const v = voix[i] * gain; voix[i] = Math.abs(v) > 0.89 ? Math.sign(v) * (0.89 + (Math.abs(v) - 0.89) * 0.2) : v; }
  }
  const synthetique = repliques.every((r) => r.synth);
  if (!synthetique) ecrireWav(path.join(dossierRendu, "voix.wav"), voix, SR);

  // ouverture de bouche par image
  const nbImages = Math.ceil(duree * FPS), pasE = SR / FPS, bouche = new Array(nbImages).fill(0);
  if (!synthetique) {
    const rms = [];
    for (let i = 0; i < nbImages; i++) { let s = 0; const a = Math.round(i * pasE), b = Math.min(voix.length, Math.round((i + 1) * pasE)); for (let k = a; k < b; k++) s += voix[k] * voix[k]; rms.push(Math.sqrt(s / Math.max(1, b - a))); }
    const tri = rms.filter((v) => v > 0.01).sort((a, b) => a - b), ref = tri[Math.floor(tri.length * 0.92)] || 1;
    for (let i = 0; i < nbImages; i++) bouche[i] = Math.round(Math.min(1, rms[i] / ref) * 100) / 100;
  } else {
    for (const r of repliques) for (const m of r.mots) for (let i = Math.round(m.d * FPS); i < Math.round(m.f * FPS); i++) bouche[i] = Math.round((0.35 + 0.45 * Math.abs(Math.sin(i * 1.7))) * 100) / 100;
  }
  for (let i = 1; i < nbImages - 1; i++) if (bouche[i] < 0.08) bouche[i] = 0;

  const video = {
    version: 1,
    slug,
    titre: meta.titre || slug,
    appli,
    fps: FPS,
    duree: Math.round(duree * 100) / 100,
    personnages: { droite: hote, gauche: invite },
    marque: { id: appli, ...marque, logo: `projets/${appli}/${marque.logo}` },
    repliques: repliques.map((r) => ({ ...r, d: +r.d.toFixed(3), f: +r.f.toFixed(3), mots: r.mots.map((m) => ({ t: m.t, d: +m.d.toFixed(3), f: +m.f.toFixed(3) })) })),
    plans: plans.map((p) => ({ ...p, d: +p.d.toFixed(3), f: +p.f.toFixed(3) })),
    bouche,
    audio: { voix: synthetique ? undefined : `rendu/${slug}/voix.wav` },
    medias,
    meta,
  };
  return { video, slug, dossierRendu, voix: synthetique ? null : voix, voixSR: SR };
};
