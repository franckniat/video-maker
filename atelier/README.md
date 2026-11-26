# Atelier — le moteur vidéo de video-maker

Ce dossier contient tout ce qui fabrique les vidéos. video-maker le pilote pour toi : tu n'as normalement pas besoin d'y toucher.
Une vidéo = un script texte d'une vingtaine de lignes. Le moteur (Remotion) dessine le décor papier, les personnages qui parlent, les visuels, les sous-titres, la musique, et sort 3 formats : 9:16 (TikTok, Reels, statuts), 1:1 (Instagram, LinkedIn) et 16:9 (YouTube, X).

    atelier/
      scripts/a-faire/         ← scripts à fabriquer (un fichier .md par vidéo)
      scripts/faits/           ← scripts déjà fabriqués (rangés automatiquement)
      scripts/exemples/        ← scripts modèles
      projets/<appli>/         ← marque.json (nom, lien, couleurs, contexte), logo, captures/
      exports/<appli>/<vidéo>/ ← MP4 (3 formats), miniature.png, controle.jpg, post.txt
      usine/                   ← le moteur Remotion (src/ = dessin, outils/ = commandes)
      PROMPT-SCRIPTS.md        ← règles d'écriture, à coller dans une IA pour écrire des scripts
      modele-cles.txt          ← modèle de cles.txt (clé ElevenLabs + voix)
      cles.txt                 ← TES clés (créé par Installer.bat, jamais publié)

## Utilisation sans video-maker (ligne de commande)

Dans `atelier/usine` :

    npm run verifier                                   # vérifie tous les scripts de a-faire
    npm run apercu -- ../scripts/a-faire/mon-script.md # prépare sans voix (gratuit), puis npm run studio
    npm run video -- ../scripts/a-faire/mon-script.md  # voix + rendu des 3 formats
    npm run video -- mon-script.md --formats 9x16      # un seul format
    npm run lot                                        # tous les scripts de a-faire, puis rangés dans faits

Les fichiers .bat de ce dossier font la même chose en double-clic.

## Écrire un script

```
---
appli: ma-tontine
titre: Qui a payé la tontine ?
invite: awa
musique: calme
---

[etiquette] Dimanche, jour de tontine
[calcul] 10 000 F × 12 membres = 120 000 F
Franck (explique): Douze membres qui cotisent {10 000 F|dix mille francs} chacun…
Awa (surpris): Une seule erreur, et c'est la bagarre !

[fin] Envoie ça au responsable de ta tontine.
Franck (salut, sourire): Le lien est à l'écran !
```

- **En-tête** : `appli` (= nom du dossier dans `projets/`), `titre`, `musique` (calme, energie, aucune), `invite` (personnage de gauche, facultatif), `hote` (personnage de droite, franck par défaut), `langue: en` pour une vidéo en anglais.
- **Personnages** : franck, awa, junior, grace, manuel, kimora, abdel, leandra (`usine/src/personnages/catalogue.ts` : peau, coiffure, vêtements, lunettes… modifiables).
- **Visuel** : une ligne `[bloc] …`, affichée à la réplique suivante et gardée jusqu'au visuel suivant.
- **Réplique** : `Nom (pose, expression): texte`. Poses : explique, pointe, pouce, salut, reflechit, repos. Expressions : neutre, sourire, surpris, serieux.
- **Nombres** : `{ce qui s'affiche|ce qui se prononce}`, par exemple `{80 %|quatre-vingts pour cent}`.
- Les éléments d'une liste, d'un téléphone ou d'un calcul apparaissent quand le mot est prononcé : écris dans la réplique les mots affichés.

| Visuel | Exemple |
| --- | --- |
| etiquette | `[etiquette] Le tour de chacun` |
| texte | `[texte] Phrase forte — petite note` |
| liste | `[liste] ✓ Janvier : Brice \| ✗ Avril : Paul` |
| prix | `[prix] 120 000 FCFA — par mois` |
| calcul | `[calcul] 10 000 F × 12 membres = 120 000 F` |
| jauge | `[jauge] Cotisations 75 % — 9 sur 12` |
| comparaison | `[comparaison] Septembre 52 000 F / Octobre 44 000 F` |
| calendrier | `[calendrier] juin -> septembre — saison sèche` |
| photo | `[photo] marche.png Légende` |
| telephone | `[telephone] Brice 10 000 F \| Paul en retard` ou `[telephone] capture.png Note` |
| ecran | `[ecran] capture.png#55,40,1.5 Note` (logiciel d'ordinateur, zoom progressif vers x %, y %) |
| notification | `[notification] Ma Tontine \| Rappel : cotisation demain` |
| citation | `[citation] Texte — Auteur` |
| carte | `[carte] Douala -> Kigali \| Cameroun, Rwanda` (villes connues : `usine/src/blocs/geo.ts`) |
| fin | `[fin] Envoie ça à …` (logo, lien, phrase de partage) |

Les images (`[photo]`, `[telephone]`, `[ecran]`) se rangent dans `projets/<appli>/captures/`, noms en minuscules sans espaces. Pour `[telephone]`, une capture d'écran de téléphone en portrait (environ 430 × 930) donne le meilleur résultat.

## Voix

- **ElevenLabs** (conseillé) : `ELEVENLABS_API_KEY` et une ligne `VOIX_<NOM>=<voice id>` par personnage dans `cles.txt`. L'émotion de chaque réplique est déduite de la pose et de l'expression. Une vidéo de 60 s ≈ 900 caractères. Seules les répliques modifiées sont refacturées (cache dans `usine/.cache/voix`).
- **Gemini** (Google AI Studio) : `MOTEUR_VOIX=gemini` + `GEMINI_API_KEY`. Gratuit mais très limité, sans accent africain.
- **Tes propres fichiers audio** : un fichier par réplique, numérotés dans l'ordre (`01-awa.mp3`, `02-franck.mp3`…), puis `npm run video -- mon-script.md --voix-dossier ../voix/mon-script`.
- **Sans voix** : `--hors-ligne` (durées estimées), pour les aperçus.

## Licence de Remotion

Le moteur utilise [Remotion](https://www.remotion.dev), qui a sa propre licence : gratuite pour un particulier ou une entreprise de 3 personnes au plus ; au-delà, une licence entreprise Remotion est nécessaire. Voir https://www.remotion.dev/docs/license.
