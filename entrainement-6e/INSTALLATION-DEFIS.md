# Brancher les défis Classe et Niveau (une seule fois, environ 10 minutes)

Les défis ont besoin d'un petit classeur Google qui garde les points. Il est à vous,
dans votre Drive, et gratuit. Il ne contient **aucun nom d'élève** : seulement la classe,
le code de la carte, le pseudo choisi et les points.

## 1. Créer le classeur et coller le script

1. Ouvrez <https://sheets.new> (connecté avec votre compte Google du collège).
2. Renommez le classeur : **Défis 6e**.
3. Menu **Extensions → Apps Script**. Un éditeur s'ouvre.
4. Effacez tout ce qu'il contient, puis collez le contenu du fichier
   [`defis-backend.gs`](defis-backend.gs) (sur GitHub : bouton « Copy raw file » en haut à droite du fichier).
5. Cliquez sur l'icône **Enregistrer** (la disquette).

## 2. Autoriser le script

1. En haut, dans la liste des fonctions, choisissez **installer**, puis cliquez sur **Exécuter**.
2. Google demande une autorisation : **Examiner les autorisations** → votre compte →
   « Google n'a pas validé cette application » → **Paramètres avancés** →
   **Accéder à Défis 6e (non sécurisé)** → **Autoriser**.
   (C'est votre propre script : l'avertissement est normal.)
3. Retournez dans le classeur : deux onglets sont apparus, **Cartes** et **Series**.

## 3. Mettre en ligne

1. Dans l'éditeur Apps Script : bouton bleu **Déployer → Nouveau déploiement**.
2. Roue dentée à côté de « Sélectionner le type » → **Application Web**.
3. Réglages :
   - Exécuter en tant que : **Moi**
   - Qui a accès : **Tout le monde** (les élèves n'ont pas de compte Google ; sans carte ni mot de passe, le service ne donne accès à rien)
4. **Déployer**, puis copiez l'**URL de l'application Web** (elle se termine par `/exec`).

## 4. Me donner l'adresse

Envoyez l'adresse dans la conversation : je la place dans `config.js` et les défis
apparaissent sur le site. (Ou bien, sur GitHub : fichier `entrainement-6e/config.js`,
crayon, collez l'adresse entre les apostrophes de `URL: ''`, puis « Commit changes ».)

## 5. Première connexion enseignant

1. Ouvrez la page enseignant : `…/entrainement-6e/prof.html`.
2. Choisissez votre mot de passe enseignant (8 caractères minimum). Il n'est écrit nulle part dans le site.
3. Onglet **Cartes élèves** : choisissez la classe, collez la colonne « Nom et prénom »
   de votre liste, cliquez **Créer et imprimer**. Les noms restent sur votre ordinateur :
   seul le nombre de cartes part en ligne. Pensez à **Exporter la correspondance (CSV)**
   et à la garder dans vos fichiers : elle permet de retrouver les noms sur un autre poste
   (bouton **Importer un CSV**).
4. Onglet **Lancer un défi** : date de début, un thème par semaine, objectif de points.

## Si besoin

- **Mot de passe enseignant oublié** : dans l'éditeur Apps Script, exécutez la fonction
  `oublierMotDePasseEnseignant`, puis rouvrez la page enseignant pour en créer un nouveau.
- **Mettre à jour le script** (quand je vous envoie une nouvelle version) : dans l'éditeur Apps Script,
  sélectionnez tout le code (Ctrl+A), collez la nouvelle version, enregistrez, puis
  **Déployer → Gérer les déploiements → crayon → Version : Nouvelle version → Déployer**.
  L'adresse ne change pas, vos cartes et vos points sont gardés (ils sont dans le classeur).
- **Modifier le script plus tard** : après avoir collé la nouvelle version,
  **Déployer → Gérer les déploiements → crayon → Version : Nouvelle version → Déployer**.
  L'adresse ne change pas.
- **Carte perdue** : page enseignant, onglet Cartes, « Nouveau code ». Les points sont gardés.
- **Fin d'année** : supprimez le classeur, ou effacez les onglets Cartes et Series.
