# video-maker

**Des vidéos explicatives pour tes applis, sans monter une seule image.**

Tu écris un petit script texte (une vingtaine de lignes). video-maker fabrique la vidéo : décor façon papier, deux personnages dessinés qui parlent avec de vraies voix (ElevenLabs), tes captures d'écran dans un téléphone, des chiffres qui s'animent, des sous-titres et de la musique. Chaque vidéo sort en trois formats : 9:16 (TikTok, Reels, statuts WhatsApp), 1:1 (Instagram, LinkedIn) et 16:9 (YouTube, X).

Tout tourne sur ton PC, dans ton navigateur. Aucune IA n'est appelée par l'application : seules les voix ElevenLabs sont payantes, et l'appli te dit combien avant de les générer.

![Le tableau de bord de video-maker](docs/img/tableau-de-bord.jpg)

Page de présentation : https://franckniat.github.io/video-maker/

---

## Sommaire

1. [Ce qu'il te faut](#1-ce-quil-te-faut)
2. [Installer video-maker sur ton PC](#2-installer-video-maker-sur-ton-pc)
3. [Premier lancement : les réglages](#3-premier-lancement--les-réglages)
4. [Ta première vidéo (avec l'exemple)](#4-ta-première-vidéo-avec-lexemple)
5. [Ajouter ton appli](#5-ajouter-ton-appli)
6. [Écrire des scripts (seul ou avec une IA)](#6-écrire-des-scripts-seul-ou-avec-une-ia)
7. [Coûts et licences](#7-coûts-et-licences)
8. [Dépannage](#8-dépannage)
9. [Organisation du dépôt](#9-organisation-du-dépôt)

---

## 1. Ce qu'il te faut

| | |
| --- | --- |
| **Ordinateur** | Windows 10 ou 11 (macOS et Linux marchent aussi, voir la note en bas de la section 2). 8 Go de mémoire conseillés. |
| **Espace disque** | Environ 2 Go (modules, navigateur de rendu, vidéos). |
| **Node.js** | Version LTS 20 ou plus récente : https://nodejs.org (bouton « LTS », installer avec les options par défaut). |
| **Connexion internet** | Pour l'installation, puis pour générer les voix. |
| **Compte ElevenLabs** | Pour les voix : https://elevenlabs.io. Un abonnement payant (Starter) est nécessaire pour utiliser les voix de la bibliothèque via l'API. Sans compte, tu peux quand même faire des aperçus et des vidéos sans voix. |
| **Git** (facultatif) | Seulement si tu veux cloner le dépôt plutôt que télécharger le ZIP. |

Pour vérifier Node.js : ouvre un terminal (touche Windows, tape `cmd`, Entrée) et tape `node -v`. Tu dois voir `v20…` ou plus.

## 2. Installer video-maker sur ton PC

### Étape 1 — Télécharger

- **Sans Git** : sur la page GitHub du projet, bouton vert **Code** → **Download ZIP**. Fais un clic droit sur le ZIP → **Extraire tout…**, et choisis un dossier simple, par exemple `C:\video-maker`.
- **Avec Git** :

      git clone https://github.com/franckniat/video-maker.git C:\video-maker

> Évite les dossiers synchronisés (OneDrive, Google Drive) et les chemins très longs : l'installation y est lente, et le rendu peut y échouer.

### Étape 2 — Installer

Dans le dossier, double-clique sur **`Installer.bat`**. Il :

1. vérifie que Node.js est installé ;
2. télécharge les modules de l'application, puis ceux du moteur vidéo (`atelier/usine`) ;
3. construit l'application ;
4. crée `atelier/cles.txt` (tes clés, à remplir à l'étape 3) et `video-maker.config.json` (tes réglages).

Compte 3 à 8 minutes. À la fin : **« Installation terminée »**. Si un message « ECHEC » apparaît, voir [Dépannage](#8-dépannage).

### Étape 3 — Lancer

Double-clique sur **`Lancer video-maker.bat`**. Une fenêtre noire s'ouvre (le serveur), puis ton navigateur s'ouvre sur **http://127.0.0.1:3210**.

- Laisse la fenêtre noire ouverte pendant que tu travailles. Pour arrêter : ferme-la.
- Astuce : clic droit sur `Lancer video-maker.bat` → **Envoyer vers** → **Bureau (créer un raccourci)**.
- L'application n'écoute que ton PC (127.0.0.1) : personne d'autre sur le réseau ne peut l'ouvrir.

> **macOS / Linux** : dans un terminal, à la racine du dossier :
>
>     cp video-maker.config.example.json video-maker.config.json
>     cp atelier/modele-cles.txt atelier/cles.txt
>     npm install && (cd atelier/usine && npm install) && npm run build
>     npm run start        # puis ouvre http://127.0.0.1:3210

## 3. Premier lancement : les réglages

Ouvre **Réglages** dans le menu de gauche.

1. **Dossier de l'atelier** : laisse vide (c'est le dossier `atelier` livré avec video-maker). Clique sur **Vérifier** : tous les points doivent être cochés ✓.
2. **Clé ElevenLabs** : sur elevenlabs.io → **Developers** → **API Keys** → **Create API Key**. Coche au moins la permission **Text to Speech** (et « User : Read » pour le bouton « Tester la connexion »). Copie la clé, colle-la dans le champ, puis **Enregistrer**. La clé est écrite dans `atelier/cles.txt` et n'est jamais réaffichée en entier.
3. **Tester la connexion ElevenLabs** : affiche ton abonnement et les caractères déjà utilisés ce mois-ci, sans rien consommer.
4. **Modèle** : `eleven_v4` (conseillé). **Moteur de voix par défaut** : ElevenLabs.

Ensuite, ouvre **Personnages**. Chaque personnage a une voix ElevenLabs (un « Voice ID »). Les voix proposées ont un accent d'Afrique de l'Ouest ; tu peux les changer :

- ElevenLabs → **Voices** → choisis ou ajoute une voix → **⋯** → **Copy voice ID**, puis colle l'ID dans la fiche du personnage et **Enregistrer** ;
- **Ta propre voix** : ElevenLabs → Voices → **Add a new voice** → **Instant Voice Clone** (1 à 3 minutes de ta voix, enregistrée dans une pièce calme), puis copie son ID dans le personnage « franck » (l'hôte par défaut) ;
- **Tester la voix** lui fait dire une phrase courte (environ 45 caractères).

## 4. Ta première vidéo (avec l'exemple)

Le dépôt contient une appli fictive, **Ma Tontine**, et deux scripts d'exemple déjà rangés dans **Scripts → À faire**.

1. **Scripts** → clique sur « Qui a payé la tontine ? ».
2. Onglet **Script** : le texte, avec la vérification en direct à droite (erreurs, nombre de caractères, durée estimée). `Ctrl+S` enregistre.
3. Onglet **Aperçu gratuit** → **Préparer l'aperçu** : une image par plan, sans voix et sans crédits. Au tout premier aperçu, Remotion télécharge son navigateur de rendu (environ 100 Mo).
4. Onglet **Voix** → **Générer** : l'appli indique d'abord combien de caractères partiront chez ElevenLabs. Ensuite, écoute chaque réplique. Une ligne rouge = prise trop lente : corrige la phrase et régénère (seules les répliques modifiées sont refacturées).
5. Onglet **Rendu** : coche les formats (9:16, 1:1, 16:9), choisis la voix (ou « sans voix » pour un essai), puis **Lancer le rendu**. Compte 2 à 3 minutes par format.
6. **Exports** : regarde la vidéo, télécharge-la, ouvre la planche de contrôle, et copie le texte du post (`post.txt`, avec hashtags).

![Éditeur de script](docs/img/editeur.jpg)

## 5. Ajouter ton appli

1. **Applis** → **Nouvelle appli** : donne un identifiant court (par exemple `mon-appli`). Le dossier `atelier/projets/mon-appli/` est créé.
2. Remplis la fiche : nom, lien, logo (SVG ou PNG carré), couleurs (avec l'aperçu à droite), hashtags, musique et surtout le **contexte** : 5 à 8 phrases qui décrivent les **vraies** fonctionnalités de ton appli. C'est ce texte qui sert aux prompts pour l'IA.
3. **Captures** : glisse-dépose les captures d'écran de ton appli. Pour le bloc `[telephone]`, des captures **de téléphone en portrait** (environ 430 × 930 pixels) donnent le meilleur résultat. Noms en minuscules, sans espaces (l'appli les renomme pour toi).
4. Tu peux ensuite supprimer l'exemple Ma Tontine (dossier `atelier/projets/ma-tontine` et ses scripts).

## 6. Écrire des scripts (seul ou avec une IA)

**Seul** : Scripts → **Nouveau script** (appli, titre, personnages, musique), puis écris dans l'éditeur. La barre d'outils insère les répliques et les blocs visuels avec un petit formulaire.

Un script ressemble à ça :

```
---
appli: ma-tontine
titre: Qui a payé la tontine ?
invite: awa
musique: calme
---

[etiquette] Le calcul qui fait mal
[calcul] 10 000 F × 12 membres = 120 000 F
Franck (explique): Douze membres qui cotisent {10 000 F|dix mille francs} chacun…
Awa (surpris): Une seule erreur, et c'est la bagarre !

[fin] Envoie ça au responsable de ta tontine.
Franck (salut, sourire): Le lien est à l'écran !
```

- `[bloc] …` pose un visuel (étiquette, texte, liste, prix, calcul, jauge, comparaison, calendrier, photo, téléphone, écran, notification, citation, carte, fin).
- `Nom (pose, expression): texte` est une réplique. Poses : explique, pointe, pouce, salut, reflechit, repos. Expressions : neutre, sourire, surpris, serieux.
- `{ce qui s'affiche|ce qui se prononce}` pour les nombres.
- Toutes les règles et tous les blocs : [`atelier/README.md`](atelier/README.md) et [`atelier/PROMPT-SCRIPTS.md`](atelier/PROMPT-SCRIPTS.md).

**Avec une IA (gratuit, sans API)** : **Prompts pour Claude** fabrique un prompt complet (règles, blocs, contexte de ton appli, liste de tes captures, personnages). Clique sur **Copier et ouvrir claude.ai** (ou colle-le dans ChatGPT, Gemini…), puis recopie toute la réponse dans **Coller la réponse** → **Analyser** → coche les scripts à garder → **Enregistrer**. Ils arrivent dans Scripts → À faire, vérifiés.

![Prompts pour Claude](docs/img/prompts.jpg)

## 7. Coûts et licences

- **ElevenLabs** : une vidéo de 60 secondes ≈ 900 caractères. Voir les offres sur https://elevenlabs.io/pricing. Les répliques déjà générées sont gardées en cache (gratuites à réutiliser).
- **Gemini** (facultatif) : `MOTEUR_VOIX=gemini` et `GEMINI_API_KEY=…` dans `atelier/cles.txt`. Gratuit mais très limité, et sans accent africain : à réserver aux essais.
- **Rendu, musique, effets sonores** : gratuits, fabriqués sur ton PC.
- **Remotion** (le moteur de rendu) a sa propre licence : gratuite pour un particulier ou une entreprise de 3 personnes au plus ; au-delà, il faut une licence entreprise Remotion. Détails : https://www.remotion.dev/docs/license.
- **video-maker** est sous licence MIT (voir [`LICENSE`](LICENSE)).

## 8. Dépannage

| Problème | Solution |
| --- | --- |
| « Node.js est introuvable » | Installe Node.js LTS depuis https://nodejs.org, **ferme puis rouvre** la fenêtre, relance `Installer.bat`. |
| « ECHEC de npm install » | Vérifie ta connexion, désactive un éventuel proxy/antivirus trop strict, relance `Installer.bat`. |
| Page « Dossier introuvable ou incomplet » | Une ligne est en ✗ : relance `Installer.bat` (souvent `atelier/usine/node_modules` manquant), puis **Réglages → Vérifier**. |
| La fenêtre noire se ferme avec `EADDRINUSE` | video-maker tourne déjà (une autre fenêtre noire) ou le port 3210 est pris : ferme l'autre fenêtre. |
| « Impossible de lancer node » | Dans Réglages, mets le chemin complet : `C:\Program Files\nodejs\node.exe`. |
| ElevenLabs **401** | Clé refusée : vérifie la clé et sa permission « Text to Speech ». |
| ElevenLabs **402** « Free users cannot use library voices » | Les voix de la bibliothèque demandent un abonnement payant : abonne-toi, ou mets des voix de ton compte dans Personnages. |
| ElevenLabs **429** / « quota » | Trop de demandes ou plus de crédits ce mois-ci : attends, ou change d'offre. |
| Une image n'apparaît pas | Le nom dans le script doit être exactement celui de la capture (la vérification le signale). |
| Le premier rendu est long ou échoue au début | Remotion télécharge son navigateur (~100 Mo) au premier rendu : relance une fois la connexion rétablie. |
| Le rendu plante | Relance une fois. Sinon : **Tâches et journal** → la tâche → **Charger** le journal complet, et copie la fin. |
| Remotion Studio ne s'ouvre pas | Le port 3000 est pris : change-le dans Réglages. |
| Après une mise à jour (nouveau ZIP ou `git pull`) | Relance `Installer.bat`. Tes clés, réglages, projets et vidéos sont gardés. |

## 9. Organisation du dépôt

    video-maker/
      Installer.bat, Lancer video-maker.bat   ← les deux seuls fichiers à double-cliquer
      app/, components/, lib/                 ← l'application web (Next.js, React, Tailwind, shadcn/ui, CodeMirror)
      outils-usine/                           ← petits outils lancés avec le moteur (cache des voix, aperçus)
      atelier/                                ← le moteur vidéo et tes fichiers
        usine/                                ← Remotion : dessin (src/) et commandes (outils/)
        projets/<appli>/                      ← fiche marque.json, logo, captures/
        scripts/a-faire, faits, exemples/     ← les scripts
        exports/<appli>/<vidéo>/              ← les MP4, la miniature, la planche de contrôle, post.txt
        PROMPT-SCRIPTS.md                     ← règles d'écriture (base des prompts)
        modele-cles.txt                       ← modèle de cles.txt
      docs/                                   ← la page de présentation (GitHub Pages)

**Ne publie jamais** `atelier/cles.txt` ni `video-maker.config.json` : ils sont déjà exclus par `.gitignore`.

Pour les développeurs : `npm run dev` (développement sur 127.0.0.1:3210), `npm run build`, `npm run start`. Le moteur s'utilise aussi seul en ligne de commande (voir [`atelier/README.md`](atelier/README.md)).

---

Créé par [Franck Niat](https://franckniat.me) à Douala, pour promouvoir ses propres applis, et partagé pour que d'autres créateurs puissent faire pareil.
