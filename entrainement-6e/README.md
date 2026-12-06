# Entraîne-toi au numérique (6e)

Plateforme d'entraînement autonome, sans compte, pour la Culture numérique 6e.

- `index.html` : l'application (choix d'un thème, séries courtes, correction immédiate expliquée, étoiles, « refaire mes erreurs », fiche-bilan à recopier).
- `data.js` : la banque de questions (tableau `THEMES`). Format décrit en tête du fichier. Pour un QCM, la bonne réponse est écrite en premier.

Conçue selon la CUA : bouton « Mode adapté » (police lisible, texte plus grand, consignes et explications simplifiées, 3 choix maximum, lecture audio), coup de pouce, réponses au clavier, pas de chrono.

Page autonome : elle n'utilise ni les comptes du site, ni le backend, ni le classeur. La progression reste dans le navigateur (`localStorage`, clés `kn6-…`).
