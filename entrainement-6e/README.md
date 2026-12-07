# Entraîne-toi au numérique (6e)

Plateforme d'entraînement autonome, sans compte, pour la Culture numérique 6e.

- `index.html` : l'application (choix d'un thème, séries courtes, correction immédiate expliquée, étoiles, « refaire mes erreurs », fiche-bilan à recopier).
- `data.js` : la banque de questions (tableau `THEMES`). Format décrit en tête du fichier. Pour un QCM, la bonne réponse est écrite en premier.
- `illustrations.js` : dessins SVG originaux (scènes des thèmes, pictos, illustrations de consignes avec texte alternatif, mascotte Bit). Aucune image externe.

Conçue selon la CUA : bouton « Mode adapté » (police lisible, texte plus grand, consignes et explications simplifiées, 3 choix maximum, lecture audio), coup de pouce, réponses au clavier, pas de chrono. Bouton « Moins d'images » pour les élèves que les images distraient.

Page autonome : elle n'utilise ni les comptes du site, ni le backend, ni le classeur. La progression reste dans le navigateur (`localStorage`, clés `kn6-…`).

## Défis Classe et Niveau (facultatif)

- `defi.js` : connexion par carte (code classe + code secret de 4 caractères, sans I, L, O, 0, 1), pseudo et avatar choisis dans une liste, jauge de la classe, classement des classes de 6e, thème de la semaine.
- `prof.html` : page enseignant (création et impression des cartes, lancement d'un défi, résultats, réussite par thème).
- `defis-backend.gs` : service Apps Script, sur un classeur **séparé** de celui des soumissions du site. Installation : `INSTALLATION-DEFIS.md`.
- `config.js` : adresse du service. Vide = défis masqués, le site marche comme avant.

Données envoyées : classe, code de carte, pseudo, avatar, thème, nombre de bonnes réponses. Aucun nom : la correspondance nom ↔ carte reste sur le poste du professeur (`localStorage` `kn6p-noms`, export CSV).

Barème identique en mode adapté (le serveur ne reçoit pas le mode) : +5 par série terminée, +10 par bonne réponse (×2 sur le thème de la semaine), +20 première série du jour, +10 nouveau thème, +15 record battu ; 6 séries par jour rapportent des points. Score de classe = points du défi / nombre de cartes actives.

Test en local : une page servie depuis `localhost` n'écrit pas en production ; désigner un service de test avec `localStorage.kn6_url_test`.

## Thèmes ouverts (verrouillage)

Onglet « Thèmes ouverts » de `prof.html` : des périodes (début, fin incluse, un ou plusieurs thèmes) et des thèmes toujours ouverts. Hors période, un thème est verrouillé pour tous les élèves, avec ou sans carte, en mode adapté comme en mode standard (cadenas, date d'ouverture si elle est prévue, message lisible à voix haute) et ne rapporte pas de points. Sans période, tout est ouvert. Règle commune : `_themeOuvert` (defis-backend.gs) et `KN6Ouv.etat` (defi.js). Le verrou est pédagogique, pas une sécurité : les questions restent dans `data.js`.

## Cache du navigateur

GitHub Pages laisse les navigateurs garder les fichiers 10 minutes. Les scripts sont appelés avec `?v=AAAA-MM-JJx` dans `index.html` et `prof.html` : **changer ce numéro à chaque mise en ligne** d'un `.js`, sinon une page neuve peut tourner avec un ancien script (c'est ce qui a fait disparaître les verrous le 7 décembre).
