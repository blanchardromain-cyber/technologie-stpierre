# Conventions du site Technologie — Collège Saint-Pierre

Site élève à capsule unique : presque tout vit dans `index.html`, une application
d'une seule page. Ces règles viennent de pannes réelles, pas de préférences de
style : elles cassent en silence quand on les oublie.

## 1. Un corrigé ne montre pas la préparation de séance

Les élèves accèdent aux corrigés après l'évaluation, avec le code d'accès. Ils n'y
ont rien à lire de ce qui sert à préparer le cours.

**Sont réservés au professeur** — à envelopper dans un `<div class="prof-only">` :

- le paragraphe d'introduction qui parle de *repères de correction* ;
- la partie **Organisation** (modalité, durée, support, code élève) ;
- la partie **Notes techniques** (chemins de fichiers, backend, formats) ;
- la partie **Aménagements pour les élèves à besoins particuliers** — elle range
  les élèves par trouble (« Pour qui : dyslexie, TDAH »), un élève n'a pas à lire
  cela dans son corrigé ;
- toute mention de l'outillage interne. Le mot « (auto-corrigé) » a été retiré
  partout : c'est du jargon de développement, il n'apprend rien à personne.

`.prof-only` est masqué par défaut et révélé par la classe `est-prof` posée sur
`<body>`, que `majClasseProf()` met à jour. **Les comptes enseignants collègues en
font partie** : ils préparent leurs séances comme le compte administrateur.

L'impression d'un corrigé recopie le contenu dans une fenêtre neuve, avec sa
propre feuille de style : le masquage CSS n'y suffit pas. Toute fonction
d'impression de corrigé doit passer par **`_corpsCorrigePourImpression(id)`**, qui
retire les blocs réservés du clone quand l'utilisateur n'est pas professeur.

`verifierCorriges()` liste dans la console, au démarrage d'une session
professeur, les corrigés où un bloc réservé aurait été laissé visible. Une règle
écrite finit par s'oublier ; ce contrôle, non.

**Corrigé réservé aux enseignants (depuis P2 5e « Organiser un réseau numérique »).**
Un corrigé écrit dans `index.html` se lit par « Afficher le code source », code
d'accès ou non. Quand un corrigé ne doit jamais atteindre les élèves, il est
**chiffré** : source en clair `*.source.html` + clé de correction `*.cles.json`,
hors du dépôt (`.gitignore`), puis `python outils/chiffrer_corrige.py` publie un
`*.chiffre.json` (AES-GCM, clé dérivée du code du corrigé, rangé dans le coffre).
Le script écrit aussi l'empreinte de ce code sur la tuile du corrigé : le panneau
« Codes d'accès » l'affiche, et l'élève à qui le professeur le donne déverrouille la
tuile et déchiffre le corrigé d'une seule saisie (code gardé en `sessionStorage`).
Avant, le corrigé est illisible, même dans le source. La capsule élève ne contient
**aucune** réponse attendue, ni autocorrection des questions de la fiche. Après
toute modification du corrigé : relancer le script.
Une telle capsule peut être notée : sa grille `EVALUATIONS` ne contient que les
points et lit les réponses dans le corrigé déchiffré, avec `get manuel()` vrai tant
qu'il ne l'est pas (« à noter /20 », jamais « 0/20 »). Le compte administrateur le
déchiffre seul à la connexion (`roCorPrecharger`, code lu dans le coffre).

**Dérogation : capsule formative vérifiée dans le navigateur (depuis P3 5e « Scénariser
l'éclairage », `eclairage5e`).** Une capsule peut vérifier elle-même les réponses de la
fiche quand elle est **formative et non notée** (pas de grille `EVALUATIONS`) et que
l'autonomie des élèves exige un retour immédiat sans le professeur. Conditions :
- la page ne contient **aucune réponse en clair** : seulement `SHA-256(sel + ":" + forme
  canonique)`, tronquées, une empreinte par case (et par motif d'erreur, pour les retours
  ciblés) ; les réponses vivent dans un `*.cles.json` hors dépôt, d'où un générateur tire
  le fichier d'empreintes (`outils/empreintes_eclairage.js`) ;
- les messages d'erreur nomment l'erreur probable sans donner la réponse ;
- **limite assumée** : une empreinte empêche de lire la réponse dans le source, pas de la
  retrouver par essais (quelques dizaines de combinaisons) ; l'encart « À reporter » montre
  de toute façon la réponse validée. Ce qui doit rester secret (organisation, notes) va
  dans le corrigé chiffré, comme ci-dessus ;
- la capsule n'envoie que son **avancement** (`fields._av`), jamais une note.

## 2. La correction automatique tolère les fautes d'orthographe

`evalMot(reponse, motsAttendus)` renvoie **1** (mot attendu bien écrit), **0,5**
(phonétiquement juste mais mal orthographié) ou **0**. C'est le point d'extension
unique : une capsule évaluée multiplie ses points par `evalMot(...)` au lieu de
tester `evalContient(...)`, et hérite de la règle sans code supplémentaire.

Côté P11, `_p11match` suit la même logique avec une convention de clés
différente : **mot entier** pour le point plein (pluriel toléré), et une clé
terminée par `*` pour accepter un radical (`econom*` accepte « économiser »).
Sans cette exigence du mot entier, « acquérirent » décrochait le point plein
puisqu'il contient « acquerir » — justement la faute à demi-compter.

Le modal affiche les points obtenus à côté du symbole (`≈ 0,5 pt`) : la pastille
seule laissait un doute sur ce qui était réellement compté.

## 3. Google Sheets interprète ce qu'on lui écrit

Le backend Apps Script écrit les valeurs telles quelles. **Toute cellule
commençant par `=`, `+` ou `@` devient une formule** : un résumé démarrant par
`=== PARTIE A ===` revenait en `#ERROR!` et le travail devenait illisible côté
professeur. Les séparateurs s'écrivent `---`, et `sanitizeForSheet()` neutralise
le premier caractère avant tout envoi.

Corollaire : une branche de rendu côté professeur s'active sur `sub.cap` seul,
**jamais** sur `sub.cap && sub.fields`. Une donnée partielle ne doit pas faire
basculer sur l'affichage générique, inexploitable pour un exercice.

## 4. Une page servie en local n'écrit pas dans le classeur de production

Le backend fait un *upsert* sur `(eid + cap)`. Une soumission de test faite depuis
un serveur local, sous le nom d'un élève réel, **remplace sa vraie copie** — sans
aucun signal, l'envoi se faisant en `no-cors`. `cloudSync.send` et
`cloudSync.delete` refusent d'écrire depuis `localhost`, `127.0.0.1`, `::1` ou un
fichier local. La lecture reste permise.

Les capsules servies en iframe ont **chacune leur propre fonction d'envoi** : le
garde-fou y est repris sous le nom `urlEcriture()`, qui renvoie `""` quand
l'écriture est refusée — `postSub` / `poster` et le rejeu de la file d'attente
s'arrêtent là, le travail restant en file locale. Une page locale peut malgré tout
écrire dans un **déploiement de TEST**, branché sur une copie du classeur, désigné
par `localStorage.apps_script_url_test`.

Angle mort à connaître : les capsules 5e « P2 — Réseau informatique », « P10 — Réseau
avec Filius » (ex-P3, déplacée le 9/12/2026) et « P4 — Mon réseau à la maison » sont
servies depuis leurs propres dépôts (`reseau-5e`, `filius-5e`, `maison-5e`). Ouvrir `index.html` en
local n'y change rien — l'iframe charge la page GitHub Pages, dont l'origine n'est
pas locale, et l'envoi part donc bien en production. Pour tester ces trois
capsules, il faut servir **leur dépôt** en local.

## 5. Le corrigé du professeur redescend jusqu'à l'élève

Le travail ne doit pas circuler dans un seul sens. Une fois la copie validée,
l'élève voit **sa note sur le barème choisi et l'appréciation** : bandeau en tête
de capsule, carte « Mes travaux », et encadré en tête de son export PDF. La
synchronisation rapatrie aussi `bareme`, `score` et `qcmTot` — sans le barème,
l'élève lisait « 27/20 ».

Une appréciation automatique déjà enregistrée reste régénérable
(`apprEstAutomatique()`), sinon elle se fige sur l'ancienne note pendant que les
points continuent de bouger. Un texte rédigé par le professeur est préservé, et
un avertissement signale l'écart s'il mentionne une autre note.

## 6. Ajouter une capsule évaluée

Une capsule se câble à une vingtaine d'endroits d'`index.html` (CSS, pages,
entrée `SEQUENCES_DEF`, `goPage`, badge, `clickAction`, déverrouillage, colonne
score, `openModal`, impression, `capTitles`, export CSV, filtre `fcap`, widget
statistiques, bloc JS, brouillon, auto-save, modules dys). **La liste ne se
reconstitue pas de mémoire** : on l'extrait mécaniquement d'une capsule sœur
(`grep -n "p11-ex1"`), et on applique les modifications par un script qui échoue
si une ancre manque. Un oubli silencieux coûte bien plus cher qu'un script qui
refuse de s'exécuter.

**Toute capsule déclare son type dans `SEQUENCES_DEF`** : `cat:"act"`, `"exo"`, `"syn"` ou
`"eval"` (un corrigé prend le type de son travail). Le tableau de bord la range dans le
sous-dossier Activités, Exercices, Synthèses ou Évaluations de sa séquence ; sans `cat`, elle
tombe dans « Autres ». Une séquence de 3 capsules ou moins n'a pas de sous-dossiers. `ordre`
fixe la progression (et « Ta prochaine mission ») ; `rang`, facultatif, ne change que la place
dans le sous-dossier. Une capsule qui **n'envoie pas de copie** (synthèse, entraînement) ou qui
ne concerne que certains élèves (rattrapage) porte `horsBilan:true` : sinon elle reste « à faire »
pour toujours dans « Ton avancement ».

L'impression d'une copie passe par `ficheTitre` / `ficheScoreTexte` /
`ficheReponsesHTML` / `ficheEvalProfHTML` / `ficheCopieHTML` : déclarer la
capsule à ce seul endroit la rend imprimable partout, à l'unité comme en lot.

**La question « cette capsule est-elle notée ? » se pose à la conception, pas
après coup.** Si la réponse est oui, on écrit sa grille dans `EVALUATIONS` en
même temps que la capsule : parties, points par partie, total. La capsule hérite
alors de tout l'enchaînement — note au tableau de bord, panneau d'ajustement
dans le modal, validation, note dans la copie imprimée et dans l'export CSV.
Posée après, la question coûte bien plus cher : les capsules eau 4e, bâtiment 5e
et réseau ont vécu des mois en n'affichant qu'un **nombre de champs remplis**,
sans aucun moyen de saisir une note.

Deux cas, et il faut trancher dès le départ :

- **Réponses vérifiables** (choix, ordre, associations, valeurs) : `corriger()`
  propose une note, le professeur l'ajuste. C'est le cas de P11 exercices 1 et 2,
  et de l'évaluation 5e.
- **Réponses rédigées** : aucune proposition n'est possible, on déclare la grille
  avec `manuel: true`. Le tableau de bord affiche alors « à noter /20 » et non un
  « 0/20 » qui ferait croire à une copie déjà corrigée. C'est le cas d'Aménager
  un bâtiment.

Quand une capsule a son propre rendu de copie (`buildXxxModalHTML`), sa branche
doit passer **avant** `EVALUATIONS[sub.cap]` dans `openModal` et dans
`ficheReponsesHTML` : sinon la copie annotée générique, vide faute de correction
automatique, s'affiche à la place des réponses de l'élève.

Enfin, la note enregistrée doit écrire `bareme` sur la soumission. Sans lui,
l'affichage élève retombe sur `qcmTot`, qui compte des champs remplis et non des
points : l'élève lisait « 16/50 » (règle 5).

**Le classeur ne garde que les colonnes de `COLUMNS`** (`apps-script-backend.gs`), et
de la copie de l'élève, seul `fields` (sérialisé dans `fields_json`). Toute réponse
d'une capsule s'envoie donc **dans `fields`** ; une structure (associations, quiz) y
va sous une clé préfixée (`fields._qq`, `fields._quiz`…). Jusqu'au 1er octobre 2026,
eau34, eau 4e et bâtiment 5e envoyaient `qq`, `quiz`, `vf`, `assoc` et `chips` à
côté de `fields` : rien n'en arrivait au classeur, et la copie relue sur un autre
poste affichait « 0/6 ». Le rendu lit `fields._qq || sub.qq`, pour les copies
anciennes restées sur le poste. Avant de livrer une capsule, tester l'aller-retour :
envoyer, vider le stockage local, relire depuis le classeur, afficher.

## 7. Divers

- Les notes s'affichent avec la **virgule décimale française** (`p11x1Fmt`).
- Le marqueur `build AAAA-MM-JJx`, à côté de « Soumissions » dans la page
  professeur, s'incrémente à chaque mise en ligne : il permet de repérer une page
  encore servie depuis le cache du navigateur.
- Les statuts s'affichent en français (`FICHE_STATUTS`), jamais `validated`.
- **`index.html` et les pages de capsules sont en CRLF** : jamais de `sed -i`, qui les
  réécrit entièrement en LF (c'est arrivé deux fois, une fois jusqu'en ligne). Modifier
  avec l'outil Edit ou un script Python lisant et écrivant en binaire, puis vérifier
  qu'aucune ligne n'a perdu son `\r` avant de committer.
- Valeurs numériques lues par l'élève : police courante avec
  `font-variant-numeric: tabular-nums`, jamais une police à chasse fixe (gêne la
  lecture des élèves dys).
- **Une capsule en iframe se teste dans le site**, pas seule : ouverte seule, elle n'a
  pas d'identité d'élève et son accueil diffère. Vérifier aussi les textes de l'accueil
  de la capsule en vue élève **et** en vue professeur.
- **La copie de travail de référence est `ClaudeConfig/Site Techno`.** Avant tout audit
  ou toute conception : `git fetch`, puis comparer avec la version publiée ; d'autres
  copies du site traînent sur le disque, parfois avec des centaines de commits de retard.
- **Relooking de l'accueil (piste B « Cité-circuit »)** : une couche posée par-dessus,
  `assets/css/accueil-b.css` (tout préfixé par `html.accueil-b`), `assets/js/accueil-b.js`
  et la ville 3D `assets/js/cite-circuit.js`. Le script *enveloppe* `goPage`, `launch`,
  `renderDash` et `doLogout` (l'original d'abord) sans les modifier ; rien ne s'insère comme
  enfant direct de `.main`. `?classique` rend l'aspect d'origine, `?sans3d` le décor fixe,
  `?rm` l'image fixe, `?fps` la fluidité mesurée. Une nouvelle page apparaît automatiquement
  en aspect clair d'origine (vue `page`), la 3D s'y arrête.
- Aménagements dys : `assets/js/confort-lecture.js` et
  `assets/js/lecture-immersive.js`, portée limitée à la page concernée. Les
  sélecteurs de lecture doivent couvrir les `div` de consigne, et les boutons
  micro porter `data-nolecture` pour que la synthèse vocale ne prononce pas
  l'emoji. Options activées **par le balisage seulement** (les autres capsules ne
  changent pas) : `data-consigne` → bouton 🔊 qui lit cette consigne seule ;
  `[data-etapes] > .etape` → « Consignes une par une » ; `data-secondaire` →
  « Page allégée ». `CONFORT_LECTURE.eleve` (identifiant du compte) range les
  réglages par élève sur un poste partagé. Polices : Luciole, OpenDyslexic, B612,
  Verdana (`pp4g/fonts/`, licences à côté).
- **P3 5e « Scénariser l'éclairage » (`eclairage5e`)** : `Niveau 5/Scénariser un éclairage/` —
  `eclairage_eleve.html` (page, configuration unique `ECLAIRAGE_CONFIG` : seuils, simulateur,
  plafond par défaut, empreintes des codes de classe), `eclairage_logique.js` (vérification,
  parcours, remédiation, travaux par binôme, interpréteur du programme Codecraft : testé par
  `node outils/test_eclairage.js`), `eclairage_contenu.js` (libellés de la fiche, sans réponses),
  `eclairage_vues.js` (schémas redessinés), `eclairage_ui.js`, `eclairage_empreintes.js` (généré).
  Après toute modification d'une réponse ou d'une case : `node outils/empreintes_eclairage.js
  "<…>/eclairage.cles.json"` (clé hors dépôt), puis les tests. Codes de classe (accès sans compte
  par lien direct) : `outils/codes_classes_eclairage.py`. Câblage : `outils/cabler_eclairage5e.py`
  (gabarits `outils/cablage_eclairage5e/`). Le bloc JS d'`index.html` est la copie de
  `outils/cablage_eclairage5e/bloc.js` : modifier le gabarit, puis `python
  outils/cablage_eclairage5e/maj_bloc.py` (refuse d'écrire si les deux ont divergé), et committer
  les deux. Appels des binômes : bannière + son (`ecl5VeillerAppels`, interrupteur « Son des
  appels » par poste), lancés après chaque synchronisation (`refreshProf` → `ecl5ApresSynchro`) ;
  seuls les appels apparus depuis l'ouverture sonnent. Professeur : page « 📊 Suivi éclairage 5e » (vue
  triable, plafond et pause par classe, mode adapté imposé) ; serveur : `PATCH-BACKEND-REGLAGES.md`
  (action `capsule_reglages`). Ajouter une étape : contenu + clé + empreintes ; ouvrir à une autre
  classe : un code de classe de plus. Banc Playwright hors dépôt (`recette/` du dossier source).
  `ConfortLecture.imposer()` (ajouté pour elle) active des réglages dys depuis une capsule.
- **P2 5e « Évaluation n°3 » (`reseau5e-ev3`)** : `evaluation3_eleve.html`, module `RE3` = gabarit
  `outils/cablage_reseau5e_ev3/re3.js` (câblé par `outils/cabler_reseau5e_ev3.py`, testé par `node
  outils/test_reseau5e_ev3.js`, clé `corrige_evaluation3.cles.json` hors dépôt). Version adaptée imposée par
  élève (encadré de la page, action `capsule_reglages`, `fields._adapte`), fixée à la première réponse. Piège :
  sur une clé courte, le demi-point phonétique d'`evalMot` rapprochait « cachait » de « c'est », « paquets » de
  « pas », « parler » de « parce que » : des réponses hors sujet gagnaient des points. `RE3` ne garde le
  demi-point que pour une clé dont le code phonétique compte au moins 8 lettres ; toute clé nouvelle se teste
  avec des réponses hors sujet.
- **Projet 1 5e « Le réseau de la maison LAMY » (`reseau-lamy`)** : `Niveau 5/Projet 1/reseau-lamy/` — simulateur
  formatif **sans aucun envoi** (sauvegarde dans le navigateur, clé classe + prénoms triés, et par fichier JSON ;
  le mot de passe Wi-Fi saisi n'est jamais enregistré). `lamy_logique.js` (modèle Wi-Fi, chemins, contrôle en 5 points,
  scénario de vie ; testé par `node outils/test_reseau_lamy.js`), `scenario_formatif.js` (données : appareils,
  justifications, indices, état de départ — une évaluation sera un autre scénario), `lamy_ui.js` (plans SVG, missions),
  `lamy_3d.js` (visite three.js facultative), `maison_plan.js` **généré** par `outils/lamy_extraire_plan.py` depuis
  `source/Maison_Lamy_renovee.sh3d` (ne pas l'éditer). Glb : `3d/maison_lamy.glb` et cartes d'éclairage
  `3d/lm_*.jpg` (lumière de jour précalculée par `cuire_lumiere.py` puis `exporter_web.py`, hors dépôt :
  `livrables/reseau-lamy/outils/` ; la carte stocke l'éclairement / 2, la page la multiplie par 2π en MeshBasicMaterial). `lamy_perf.html` : test de fluidité à ouvrir sur un poste de la salle. Câblage :
  `outils/cabler_reseau_lamy.py`. Banc Playwright hors dépôt (`livrables/reseau-lamy/recette/`).
  Refonte du 28 décembre 2026 : tout tient à l'écran (plan toujours visible, seul le panneau de droite défile ; la visite et le
  bilan **remplacent** l'espace de travail par `body[data-vue]`). Quand la place manque, `adapterPage()` pose `html.defile` /
  `html.etroit` : pas de `@media (max-width)`, qui ne voit ni le zoom ni l'espacement du confort de lecture. Pictogrammes :
  `lamy_icones.js` (les emoji 🛗 et 🪟 n'existent pas sous Windows 10). Les `text` du plan gardent `letter-spacing: 0` : en unités
  du plan, 1 px vaut un mètre. `placer()` écarte les pictogrammes des appareils, `placeEtiquette()` place les noms du matériel.
  `video/visite-lamy.mp4` porte la voix du professeur et ses sous-titres incrustés : elle reste à un clic de l'accueil et de la mission 4,
  avec le son, et le fichier `.vtt` n'est pas activé par défaut (il s'écrirait par-dessus).
  Maison corrigée le 28 décembre 2026 (plan, visite et vidéo) : sanitaires PMR (WC suspendu, barre d'appui coudée, barre de relevage,
  lavabo et douche accessibles : modèles `pmr/*.obj` dans le `.sh3d`), box domotique et fibre sur le mur ouest du bureau, ordinateur sur le
  bureau, lampe et table retirées de la gaine de l'ascenseur. Le glb publié a été corrigé **après** le convertisseur : le relancer
  depuis le `.sh3d` remurerait les « Porte ouverte » (un film de mur de 1 à 2 cm reste derrière elles) et demanderait de recuire la lumière.
  Leur centre tombe à 33 cm du mur : l'extracteur les ramène sur le mur, sinon le plan et les collisions les ignorent. Cinq plans de la vidéo
  (hall, salle d'eau, ascenseur, palier, bureau) ont été rendus de nouveau ; le son d'origine est recopié tel quel.
  Chambre de l'enfant meublée le 28 décembre 2026 : modèles `chambre/*.obj` dans le `.sh3d`, matériaux `ch_*` et mur de couleur `mur_chambre` dans le glb.
  Règle : 1,50 m libres pour tourner, 90 cm le long du lit, bureau sans caisson, rangements entre 40 cm et 1,30 m. `MEUBLES` (`lamy_3d.js`) liste ce que
  le fauteuil contourne : déplacer un meuble impose de le corriger là aussi (testé), et de recuire la lumière de la pièce. Aucun ordinateur ni
  objet connecté dans le décor : il ne serait relié à rien dans l'exercice.
  Dans la visite, attendre `cabineArrivee()`, jamais un délai fixe : sur un poste lent la cabine n'est pas encore arrivée.
- **Une capsule qui réunit plusieurs pages** (P11 exercices 1 et 2 partagent une même
  config dys) : `hote` et `racine` peuvent lister plusieurs sélecteurs, et les deux modules
  ne retiennent que l'élément **affiché**. Le bouton suit la page grâce à `placer()`, appelé
  par `goPage` ; le zoom du confort s'applique à toutes les zones listées. Avant ce
  correctif, `querySelector` ne renvoyait que le premier élément du document : en
  fusionnant deux pages dans une config, l'exercice 1 avait perdu tous ses boutons sans
  la moindre erreur. Toute nouvelle page à aménagements dys s'ajoute à cette liste, puis
  se teste **page par page**, pas seulement la dernière ajoutée.

## 8. Aucun secret en clair dans le dépôt

Le dépôt est public : tout ce que contient `index.html` se lit par « Afficher le
code source » et reste pour toujours dans l'historique git. Jusqu'au 30 septembre
2026, les mots de passe des élèves, celui du professeur et les codes des corrigés y
étaient en clair. **Aucun mot de passe ni code ne s'écrit dans un fichier du dépôt,
même dans un commentaire ou un exemple.**

- **Comptes** : chaque entrée de `ELEVES` et `ENSEIGNANTS` porte `h`, l'empreinte
  PBKDF2-SHA256 (100 000 itérations, sel `stp-techno:` + identifiant), jamais `pwd`.
  `doLogin` compare l'empreinte de la saisie.
- **Codes d'accès** : un `code:"#…"` de `SEQUENCES_DEF` (et `DC_CODES_ANCIENS`) est
  une empreinte ; `codeCorrect()` compare. Un code sans `#` vient du modal « Codes
  d'accès » du professeur, rangé sur son seul navigateur. **Nouvelle tuile à code :
  `python outils/coffre.py code --id <id>`**, qui écrit l'empreinte ET range le code dans le
  coffre. Un script qui n'écrit que l'empreinte verrouille la tuile mais laisse le panneau
  « Codes d'accès » vide (vécu avec `eclairage5e`, 9 décembre 2026).
- **Professeur** : pas de mot de passe dans `CFG`. `CFG.COFFRE` (AES-GCM, clé dérivée
  de son mot de passe, 600 000 itérations) contient les mots de passe et codes en
  clair ; il s'ouvre à la connexion professeur et se referme à la déconnexion.
  `mdpClair()` et `codeAffiche()` y lisent pour l'impression des identifiants et les
  panneaux « code à communiquer ».
- **Se souvenir de moi** garde l'empreinte (`rem_h`) ou la clé du coffre
  (`rem_pcle`), jamais un mot de passe.
- **Ajouter un compte** : `python outils/coffre.py ajouter …` (voir
  ACCES-ENSEIGNANTS.md). Le script génère le mot de passe, écrit l'empreinte, met à
  jour le coffre, et refuse d'écrire si une ancre manque ; `outils/test_coffre.py`
  le teste. Le mot de passe professeur se tape dans une fenêtre masquée, jamais en
  argument. Sur le poste du professeur, lancer le script avec Python 3.12
  (`…\AppData\Local\Programs\Python\Python312\python.exe`) : le `python` du PATH
  est celui de WAPT, embarqué, sans tkinter ; sa saisie masquée ne reçoit pas la frappe.
- `verifierSecrets()` signale dans la console, en session professeur, tout `pwd`,
  `h` manquant, code sans `#` ou `PMDP` revenu. Une règle écrite s'oublie ; ce
  contrôle, non.
- **Un secret fuit par sa valeur, pas seulement par son champ.** Après la conversion
  du 30 septembre, quinze codes valides restaient écrits en clair dans des commentaires
  HTML, les tableaux « Organisation » des corrigés, les corrigés `.md` et `suivi-paul/`. Une mention
  de code s'écrit « voir le panneau professeur », jamais la valeur. `verifierSecrets()`
  cherche aussi chaque code ouvert par le coffre dans le source de la page (toute
  casse, sans l'afficher) ; les pages en iframe et les `.md` n'y passent pas, ils se
  contrôlent par recherche de la valeur. Un code ne doit pas non plus être un mot du
  site : un code égal au nom de sa séquence se devine.

- **Renouveler les mots de passe élèves** : `coffre.py renouveler --jusqu-au AAAA-MM-JJ`
  génère des mots de passe « bako-rimu-47 », écrit les planches Word à découper (une
  série par classe) et garde l'ancienne empreinte en `h0`, acceptée jusqu'au soir de
  `CFG.ANCIENS_JUSQUAU` (`empreinteAcceptee()`), puis refusée d'elle-même. Après la date,
  `coffre.py nettoyer` retire `h0` ; `verifierSecrets()` le rappelle.

Limites connues. Les mots de passe de la première version (3 lettres du prénom + 4
chiffres, 10 000 possibilités) restent lisibles dans l'historique git : ils ont été
renouvelés le 30 septembre 2026 (valables jusqu'au 7 octobre). La vérification côté
serveur (étape 3) reste à faire : la clé du backend est publique.
Ouvert en `file://`, le site ne connecte plus personne : `crypto.subtle` exige
https ou localhost.

## 9. Capsules à sujet personnalisé corrigées par le serveur (P11 exercices n°4 et n°5)

`p11-ex4` (choix du matériau) et `p11-ex5` (énergie grise) : une pièce d'objet du quotidien
par élève, la même pour les deux exercices. Tout est **généré** par
`P11/P11_exercices_4_5/_sources` (hors dépôt : il contient la clé) ; ne pas modifier à la main
`exercice4-materiau.html`, `exercice5-energie-grise.html`, `assets/p11-ex4/*.svg` ni le bloc P45 d'`index.html`.

- **Attribution** : `P11X45_ATTR.attribuer` (même module dans le site, les capsules et les scripts),
  équilibrée par classe, deux voisins de liste jamais sur le même sujet. La référence est l'onglet
  **« Attributions »** du classeur de l'exercice n°4 (le professeur y change un sujet ou impose une
  aide : colonne « Aides imposées ») ; le calcul du site ne sert que de secours.
- **Correction côté serveur** : la capsule n'envoie que les réponses brutes ; `Ex4-Report.gs` /
  `Ex5-Report.gs` (dépôt `techno-p11-eau`) corrigent avec l'onglet masqué « Clé » du classeur de
  l'exercice n°4, écrivent la ligne de l'élève et **ne renvoient jamais les points** (le script n'est
  pas un oracle). La première copie fait foi. Le tableau de bord recalcule la même correction
  (`P11X45`) avec la clé du corrigé chiffré.
- **Corrigés chiffrés personnalisés** : `exercice4_corrige.chiffre.json`, `exercice5_corrige.chiffre.json`
  contiennent `{cleCorrection, donneesPubliques}` ; `p45CorrigeHTML` affiche le sujet de l'élève
  (le professeur choisit un des 14). Clés du paquet volontairement longues : le garde-fou de
  `chiffrer_corrige.py` cherche les noms de clés en clair dans le base64 (« cle » y apparaît par hasard).
- **Énergie grise** : lue dans la Matériauthèque (`?niveau=4&catalogue`), en kJ par gramme comme le
  mini-tableur d'A8. Changer une valeur dans `materiaux.json` impose de régénérer et de réécrire la
  clé du classeur (`exporter.py`, puis onglet « Clé »).
