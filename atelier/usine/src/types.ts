// Format de la vidéo « compilée » : produit par outils/voix.mjs à partir d'un script texte,
// lu par la composition Remotion. Tous les temps sont en secondes depuis le début.

export type Pose = "repos" | "explique" | "pointe" | "pouce" | "salut" | "reflechit";
export type Expression = "neutre" | "sourire" | "surpris" | "serieux";

export type Mot = { t: string; d: number; f: number };

export type Replique = {
  qui: string; // id du personnage (franck, awa, junior…)
  pose: Pose;
  expr: Expression;
  texte: string; // texte affiché
  d: number;
  f: number;
  mots: Mot[];
};

export type Bloc = { type: string; arg: string };

export type Plan = {
  d: number;
  f: number;
  titre?: string; // étiquette en haut (persiste d'un plan à l'autre)
  bloc?: Bloc;
  repliques: number[]; // index dans Video.repliques
  sfx?: boolean;
};

export type Marque = {
  id: string;
  nom: string;
  url: string;
  accent: string; // couleur principale
  accent2: string; // couleur secondaire (surlignage, alertes)
  encre: string; // texte foncé
  papier: string; // fond
  papierMotif: string; // couleur des guilloches
  logo: string; // chemin dans public/ (svg ou png)
  stores: { appstore: boolean; playstore: boolean };
  mrz: string; // ligne façon passeport en bas
  hashtags: string[];
};

export type Video = {
  version: 1;
  slug: string;
  titre: string;
  appli: string;
  fps: number;
  duree: number;
  personnages: { gauche?: string; droite: string };
  marque: Marque;
  repliques: Replique[];
  plans: Plan[];
  bouche: number[]; // ouverture 0..1 par image (voix complète)
  audio: { voix?: string; musique?: string; sfx?: string };
  medias: string; // dossier public/ des captures de l'appli
};
