# Patch backend — réglages d'une capsule (plafond, pause par classe, mode adapté imposé)

Pour la capsule **P3 5e « Scénariser l'éclairage »** (`eclairage5e`), réutilisable par d'autres.
Le script en production n'est **pas remplacé** : on lui **ajoute un fichier** (`apps-script-reglages.gs`,
à coller tel quel) et on insère **deux lignes** dans le fichier principal. Aucune colonne nouvelle :
les réglages vivent dans une propriété du script, `REGLAGES_<cap>`.

Testé hors Google avec le vrai `apps-script-backend.gs` et ces deux lignes : `node outils/test_reglages_backend.js` (30 tests).

## Ce que fait le patch

| Action | Qui | Effet |
|---|---|---|
| `POST {action:"capsule_reglages", cap, classe, plafond, bloque}` | professeur ; collègue pour **ses** classes | plafond (1 à 4, ou aucun) et pause de la classe |
| `POST {action:"capsule_reglages", cap, eid, adapte}` | professeur ; collègue si la copie de l'élève est dans ses classes | impose (ou non) le mode adapté à un élève |
| `GET ?action=capsule_reglages&cap=…&key=…` | page professeur | tous les réglages (un collègue : ceux de ses classes) |
| `GET ?action=capsule_reglages&cap=…&cls=5A&eid=…` | capsule de l'élève | `{plafond, bloque, adapte}` : sa classe, et **son seul** mode adapté |

L'écriture exige la clé du professeur (`PROF_KEY`) ou celle d'un collègue (`COLLEGUE_…`).
Sans `PROF_KEY`, personne ne peut écrire de réglage : la capsule tourne alors sans plafond.

**Limite connue** (même niveau que l'action `own`) : la clé publique du site suffit pour demander
si un `eid` donné a le mode adapté imposé. Risque accepté le 9 décembre 2026 ; la vérification
côté serveur (étape 3 de la sécurité) le refermera.

## Démarche (une dizaine de minutes)

1. **Ouvrir le script** : le classeur **qui reçoit déjà les copies** (il contient l'onglet
   « Submissions ») › *Extensions* › *Apps Script*. Ne créer **ni classeur ni projet** : le script
   du site existe déjà, attaché à ce classeur. Contrôle : le fichier principal contient
   `var SHEET_NAME = 'Submissions';` et `function doPost`. Si l'éditeur montre seulement
   `function myFunction() {}`, ce n'est pas le bon projet.
2. **Sauvegarder l'existant** : dans le fichier principal, Ctrl+A puis Ctrl+C, et coller dans un
   fichier texte daté. *Déployer › Gérer les déploiements* : noter le numéro de version actif.
3. **Ajouter le fichier** : à gauche, *Fichiers* › **+** › *Script*, nommer **`Reglages`**. Effacer
   les trois lignes proposées (`function myFunction`), coller **tout** `apps-script-reglages.gs`,
   enregistrer (Ctrl+S).
4. **Brancher dans le fichier principal** (Ctrl+F pour chaque ancre) :
   - chercher `var sub = body.sub;` et coller **au-dessus** :
     ```js
         if (body.action === 'capsule_reglages') return _reglagesPost(body);
     ```
   - chercher `// VERROU — Copies d'UN eleve` et coller **au-dessus** :
     ```js
       if (p.action === 'capsule_reglages') return _reglagesGet(p);
     ```
   Enregistrer (Ctrl+S).
5. **Contrôler** : dans la liste des fonctions de la barre du haut, choisir **`diagnostiquerReglages`**,
   cliquer *Exécuter*, lire le *Journal d'exécution*. Attendu : quatre « présent » pour le fichier
   principal, et `PROF_KEY : présente`. Si `PROF_KEY : ABSENTE`, créer la propriété (*Paramètres du
   projet ⚙️ › Propriétés du script*) comme pour le verrou des copies.
6. **Déployer** : *Déployer › Gérer les déploiements* › ✏️ du déploiement **existant** › *Version :
   Nouvelle version* › description « Réglages capsule » › *Déployer*. **Ne pas créer un nouveau
   déploiement** : son URL changerait et le site ne le connaîtrait pas.
7. **Vérifier dans le site** (une fois la capsule en ligne) : page professeur › **📊 Suivi éclairage
   5e** : aucun message « le serveur n'a pas encore les réglages ». Poser un plafond « partie 1 »
   sur une classe, ouvrir la capsule avec un compte de cette classe : à la fin de la partie 1,
   « La partie 2 s'ouvrira bientôt ». Remettre « aucun ».

L'ordre avec la mise en ligne du site n'a pas d'importance : la capsule sait se passer des
réglages, et ce patch ne change rien pour les autres capsules.

**Retour arrière** : *Gérer les déploiements* › ✏️ › *Version* : reprendre le numéro noté à l'étape 2
› *Déployer*. Le fichier `Reglages` et les propriétés `REGLAGES_*` peuvent rester : plus rien ne
les appelle.

## Tester sur une copie (facultatif)

Copier le classeur, y faire les étapes 3 à 6, puis dans la console du site servi en local :
`localStorage.apps_script_url_test = "<URL /exec de la copie>"`. La capsule et la page de suivi
lisent et écrivent alors sur la copie, jamais en production.
