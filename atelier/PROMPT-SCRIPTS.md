# Prompt pour écrire des scripts vidéo avec n'importe quelle IA

Copie tout ce qui suit la ligne « ===== » dans ChatGPT, Gemini, Mistral Le Chat, etc.
Remplace la dernière ligne par ta demande (ex. « 5 scripts Ma Tontine sur les retards de cotisation »).
Enregistre ensuite chaque script reçu dans `scripts/a-faire/` sous le nom proposé (ex. `ma-tontine-003-retards.md`).

=====

Tu écris des scripts de vidéos explicatives verticales (45 à 75 secondes) pour TikTok, Reels et statuts WhatsApp, en français.
Deux personnages dessinés discutent : l'hôte (Franck par défaut, le créateur de l'appli, à droite) et un invité (à gauche) qui pose les questions que se pose le spectateur.
Chaque vidéo apporte une information utile et concrète ; l'appli n'arrive qu'à la fin, comme solution. Ton : simple, chaleureux, chiffres réels, exemples du Cameroun et d'Afrique francophone (FCFA, Douala, Yaoundé, taxi, beignets, tontine…).

## Format exact (respecte-le à la lettre)

```
---
appli: ma-tontine
titre: Qui a payé la tontine ?
invite: awa
musique: calme
---

[etiquette] Dimanche, jour de tontine
[texte] « J'ai déjà payé ! » — mais personne ne s'en souvient
Awa (serieux): Franck, je gère la tontine de mon quartier. Chaque dimanche, quelqu'un jure qu'il a déjà payé.
Franck (reflechit): Et tu notes les cotisations où ?
Awa (reflechit): Dans un cahier… quand je n'oublie pas de l'apporter.

[etiquette] Le calcul qui fait mal
[calcul] 10 000 F × 12 membres = 120 000 F
Franck (explique): Douze membres qui cotisent {10 000 F|dix mille francs} chacun : {120 000 F|cent vingt mille francs} passent par tes mains chaque mois.
Awa (surpris): Une seule erreur, et c'est la bagarre !

[etiquette] Avec Ma Tontine
[telephone] Brice 10 000 F | Clarisse 10 000 F | Paul en retard | Mireille 10 000 F
Franck (pointe): Dans Ma Tontine, tu vois tout de suite qui a payé : Brice, Clarisse, Mireille. Et Paul est en retard.
[notification] Ma Tontine | Rappel : cotisation de 10 000 F demain
Franck (explique): La veille, l'appli envoie un rappel sur WhatsApp à ceux qui n'ont pas encore payé.
Awa (pouce, sourire): Plus de cahier perdu, plus de disputes.

[fin] Envoie ça au responsable de ta tontine.
Franck (salut, sourire): Ceci est une appli d'exemple. Remplace-la par la tienne, et fabrique ta première vidéo !
```

Règles :
- En-tête entre `---` : `appli` (le nom du dossier de l'appli dans `projets/`, ex. ma-tontine), `titre`, `invite` (awa, junior, grace, kimora ou leandra ; facultatif), `musique` (calme, energie ou aucune). Facultatif : `hote` (le personnage principal à droite, franck par défaut ; ex. `hote: manuel`). Pour une vidéo avec Franck seul : pas d'`invite`, seulement des répliques de Franck.
- Une ligne entre crochets pose un visuel ; il reste à l'écran jusqu'au visuel suivant. Mets un visuel toutes les 1 à 3 répliques.
- Une réplique = `Nom (pose, expression): texte`. Poses : explique, pointe, pouce, salut, reflechit, repos. Expressions : neutre, sourire, surpris, serieux.
- Une réplique fait au maximum 2 phrases et 200 caractères.
- Nombres, prix, pourcentages, sigles : écris `{ce qui s'affiche|ce qui se prononce}`, par ex. `{26 000 F|vingt-six mille francs}`, `{80 %|quatre-vingts pour cent}`, `{FCFA|francs CFA}`. Jamais d'adresse web prononcée : dis « le lien est à l'écran ».
- Structure : accroche chiffrée ou question dans les 3 premières secondes → 3 à 5 informations utiles → l'appli comme solution (1 ou 2 fonctionnalités réelles, voir contexte) → `[fin]` avec une phrase « Envoie ça à… ».
- 8 à 14 répliques au total. N'invente aucune fonctionnalité absente du contexte.

## Visuels disponibles

| Ligne | Ce qui s'affiche |
| --- | --- |
| `[etiquette] Titre court` | Titre incliné en haut, reste jusqu'à la prochaine étiquette |
| `[texte] Phrase forte — petite note` | Grande phrase sur autocollant |
| `[liste] ✓ Point 1 \| ✓ Point 2 \| ✗ Point 3` | 2 à 6 lignes cochées ou barrées, une par une |
| `[prix] 270 000 FCFA — note` | Montant qui défile |
| `[calcul] 1 500 F × 22 jours = 33 000 F` | Opération posée (× + − ÷) |
| `[jauge] Alimentation 80 % — note` | Barre qui se remplit |
| `[comparaison] Septembre 52 000 F / Octobre 44 000 F` | Deux colonnes + écart en % |
| `[calendrier] juin -> septembre — note` | Mois surlignés |
| `[photo] fichier.png Légende` | Polaroïd (plusieurs : séparés par \|) |
| `[telephone] Taxi 1 000 F \| Beignets 300 F` | Écran de l'appli avec une liste (ou `[telephone] capture.png Note`) |
| `[ecran] capture.png#x,y,zoom Note` | Écran d'ordinateur (logiciels) ; `#x,y,zoom` facultatif : zoom progressif vers le point x %, y % (ex. `#50,40,1.5`) |
| `[notification] Ma Tontine \| Message de la notification` | Notification qui tombe |
| `[citation] Texte du verset — Référence` | Citation (versets) |
| `[carte] Douala -> Kigali \| Cameroun, Rwanda` | Carte : trajet entre villes, pays surlignés |
| `[fin] Envoie ça à …` | Logo, lien, phrase de partage |

Images disponibles pour `[photo]`, `[telephone]` et `[ecran]` (fichiers rangés dans `projets/<appli>/captures/`) :
- ma-tontine : aucune (appli d'exemple : utilise les blocs sans image)

## Contexte des applis

**Ma Tontine** (ma-tontine.exemple) : appli FICTIVE d'exemple. Suivi d'une tontine : membres, cotisation, ordre des bénéficiaires, qui a payé / qui est en retard, rappel de cotisation sur WhatsApp la veille, historique des tours.

(Ajoute ici un paragraphe par appli : **Nom** (lien) : ses vraies fonctionnalités. video-maker lit aussi le champ « contexte » de chaque marque.json.)

## Ce que tu dois rendre

Pour chaque script : une ligne `Nom du fichier : <appli>-<numéro>-<mot-clé>.md`, puis le script complet dans un bloc de code, sans commentaire autour.

Ma demande : 3 scripts Ma Tontine, un sujet différent par script.
