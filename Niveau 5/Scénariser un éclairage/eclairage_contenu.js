/* ════════════════════════════════════════════════════════════════════
   Capsule 5e « Scénariser l'éclairage d'une maison » — CONTENU
   Libellés et numérotation de la fiche (Google Doc « Séquence 3 »,
   onglet « Activité », 6 pages A4). AUCUNE réponse attendue ici :
   elles sont dans eclairage.cles.json (hors dépôt), d'où sont tirées
   les empreintes de eclairage_empreintes.js.
   Les espaces avant ? ! : ; et dans « » sont rendus insécables à l'affichage.
   ════════════════════════════════════════════════════════════════════ */
(function (racine) {
  "use strict";

  /* Raccourcis : options partagées */
  var POURCENTS = [{ v: "0", t: "0 %" }, { v: "20", t: "20 %" }, { v: "50", t: "50 %" }, { v: "100", t: "100 %" }];
  var SOLUTIONS = [
    { v: "detecteur", t: "Détecteur de présence" }, { v: "capteur", t: "Capteur de luminosité" },
    { v: "lampe", t: "Lampe" }, { v: "interface", t: "Interface programmable" }, { v: "reseau", t: "Réseau électrique (230 V)" }
  ];
  var FONCTIONS = [
    { v: "signaler", t: "signaler une présence" }, { v: "produire", t: "produire de la lumière" },
    { v: "alimenter", t: "alimenter en énergie" }, { v: "mesurer", t: "mesurer la luminosité" }, { v: "gerer", t: "gérer le système" }
  ];
  var ENERGIES = [
    { v: "electrique", t: "électrique" }, { v: "lumineuse", t: "lumineuse" }, { v: "mecanique", t: "mécanique" },
    { v: "sonore", t: "sonore" }, { v: "chimique", t: "chimique" }
  ];
  var INFOS = [
    { v: "lumi", t: "Niveau de luminosité" }, { v: "pres", t: "Présence ou absence" },
    { v: "ordre", t: "Ordre d'allumer ou d'éteindre la lampe" }, { v: "energie", t: "Énergie électrique" }, { v: "lumiere", t: "Lumière produite" }
  ];
  var TYPES = [{ v: "logique", t: "Logique" }, { v: "analogique", t: "Analogique" }];
  var CONDITIONS = [
    { v: "nuit", t: "il fait nuit" }, { v: "presence", t: "une personne est présente" },
    { v: "jour", t: "il fait jour" }, { v: "heure", t: "il est 20 heures" }
  ];

  /* Une étape « tri » : chaque carte est une case dont les options sont les colonnes. */
  function tri(def) {
    def.type = "tri";
    def.cases = def.cartes.map(function (c) { return { id: c.id, t: c.t, options: def.colonnes }; });
    return def;
  }
  function cases(liste, options) {
    return liste.map(function (c) { return { id: c[0], t: c[1], options: c[2] || options }; });
  }

  var C = {
    cap: "eclairage5e",
    fiche: {
      titre: "Séquence 3 - Activité – Automatiser l'éclairage",
      situation: "Comment scénariser l'éclairage d'une maison ?"
    },

    parties: [
      { n: 1, titre: "Pourquoi automatiser l'éclairage ?",
        intro: "Avant d'équiper une maison, observons comment une ville gère déjà ses lumières.",
        objectif: "Comprendre pourquoi une commune automatise son éclairage public." },
      { n: 2, titre: "Quels composants permettent d'automatiser le système ?",
        intro: "Notre système d'éclairage automatisé se compose de plusieurs éléments. Nous allons identifier la fonction de chacun.",
        objectif: "Identifier les éléments du système et le rôle de chacun." },
      { n: 3, titre: "Comment définir les règles de fonctionnement ?",
        intro: "",
        objectif: "Écrire la règle qui allume la lampe, puis la traduire en logigramme." },
      { n: 4, titre: "Comment programmer et tester le système ?",
        intro: "A l'aide du logiciel Codecraft vous allez programmer le système d'éclairage automatique.",
        objectif: "Programmer l'interface, puis vérifier le fonctionnement sur la platine." }
    ],

    /* Miniatures des 6 pages de la fiche : blocs de haut en bas (hauteur en mm),
       « zone » = bloc surligné quand l'étape y fait écrire. */
    pages: [
      { n: 1, blocs: [
        { t: "1. Pourquoi automatiser l'éclairage ?", h: 10, titre: true },
        { t: "Photos de la ville la nuit", h: 22, image: true },
        { t: "Question 1 et ses lignes", h: 34, zone: "p1q1" },
        { t: "Question 2, illustrations « Avant / Après » et lignes", h: 72, zone: "p1q2" },
        { t: "Question 3 et ses deux puces", h: 26, zone: "p1q3" }
      ] },
      { n: 2, blocs: [
        { t: "2. Quels composants permettent d'automatiser le système ?", h: 12, titre: true },
        { t: "Questions 1 et 2", h: 16 },
        { t: "Cadre vert « Fonction principale »", h: 54, zone: "p2q1", demi: "gauche" },
        { t: "Cases rouges « Fonctions techniques »", h: 54, zone: "p2q2", demi: "droite", memeLigne: true },
        { t: "Question 3 : tableau à trois colonnes", h: 40, zone: "p2q3" }
      ] },
      { n: 3, blocs: [
        { t: "Pour automatiser l'éclairage extérieur de notre maison…", h: 12 },
        { t: "Question 4 : chaînes d'information et d'énergie (cases pointillées)", h: 66, zone: "p3q4" },
        { t: "Étiquettes « Énergie : » sur les flèches rouges", h: 10, zone: "p3q4e" },
        { t: "Question 5 : cartes ① à ⑤", h: 52, zone: "p3q5" }
      ] },
      { n: 4, blocs: [
        { t: "3. Comment définir les règles de fonctionnement ?", h: 10, titre: true },
        { t: "Question 1 : frise A / É", h: 40, zone: "p4q1" },
        { t: "Question 2 : chronogramme", h: 70, image: true },
        { t: "Question 2 : tableau 0 / 1", h: 40, zone: "p4q2" }
      ] },
      { n: 5, blocs: [
        { t: "Question 3 : Si… et… Alors… Sinon…", h: 34, zone: "p5q3" },
        { t: "Question 4 : logigramme", h: 80, zone: "p5q4" },
        { t: "Question 5 : tableau des broches", h: 36, zone: "p5q5" }
      ] },
      { n: 6, blocs: [
        { t: "4. Comment programmer et tester le système ?", h: 12, titre: true },
        { t: "Question 1 : programme Codecraft", h: 64, image: true, zone: "p6q1" },
        { t: "Question 2 : tableau de test", h: 46, zone: "p6q2" }
      ] }
    ],

    etapes: [
      /* ── Partie 1 ─────────────────────────────────────────────────── */
      tri({ id: "1.1", partie: 1, question: 1, page: 1, zone: "p1q1", picto: "trier", media: "photos",
        titre: "D'après vous, comment fonctionnent les éclairages publics classiques de nos communes, et quel problème cela pose-t-il en termes de consommation d'énergie et de pollution lumineuse ?",
        consigne: "Range chaque phrase : décrit-elle le fonctionnement de l'éclairage classique, un problème qu'il pose, ou ne lui correspond-elle pas ?",
        colonnes: [{ v: "fonct", t: "Comment il fonctionne" }, { v: "pb", t: "Quel problème il pose" }, { v: "non", t: "Ne correspond pas" }],
        cartes: [
          { id: "k1", t: "Les lampadaires restent allumés toute la nuit, même dans les rues vides." },
          { id: "k5", t: "Ils s'allument seulement quand quelqu'un passe." },
          { id: "k3", t: "Ils consomment de l'électricité pour éclairer des rues vides." },
          { id: "k2", t: "Ils éclairent toujours avec la même intensité, qu'il y ait du monde ou non." },
          { id: "k6", t: "Les laisser allumés ne coûte rien à la commune." },
          { id: "k4", t: "Cette lumière inutile gêne les animaux la nuit et cache les étoiles : c'est la pollution lumineuse." }
        ],
        libre: "Avec tes mots (facultatif) : comment fonctionne l'éclairage classique, et quel problème pose-t-il ?",
        indice: "Pense à une rue de ta commune à 3 heures du matin : les lampadaires sont-ils allumés ? Qui en profite ?",
        report: { ou: "Page 1, sur les lignes sous la question 1",
          texte: "Écris en une ou deux phrases comment fonctionne l'éclairage classique, puis le problème qu'il pose. Tes cartes peuvent t'aider :",
          montrer: ["fonct", "pb"] } }),

      { id: "1.2a", partie: 1, question: 2, page: 1, zone: "p1q2", type: "phrase", picto: "completer", media: "illustrations",
        titre: "À l'aide de la vidéo et des illustrations ci-dessous, décrivez le fonctionnement de l'éclairage public intelligent.",
        consigne: "Observe les deux illustrations « Avant » et « Après », puis complète la phrase.",
        cases: cases([["veille", "Rue vide"], ["passage", "Passage détecté"]], POURCENTS),
        morceaux: ["Rue vide : le lampadaire reste en veille, à ", "@veille", " de sa puissance. Un passage est détecté : il éclaire à ", "@passage", "."],
        indice: "Le pourcentage est écrit à côté de chaque lampadaire.",
        report: { ou: "Page 1, question 2", rien: true,
          texte: "Rien à recopier pour l'instant : garde ces deux valeurs, la question 2 se termine à l'étape suivante, avec la vidéo." } },

      { id: "1.2b", partie: 1, question: 2, page: 1, zone: "p1q2", type: "liste", picto: "video", media: "video",
        titre: "À l'aide de la vidéo et des illustrations ci-dessous, décrivez le fonctionnement de l'éclairage public intelligent.",
        consigne: "Regarde la vidéo, puis relie chaque endroit à ce que fait l'éclairage intelligent.",
        cases: cases([
          ["abribus", "À l'abribus"], ["pieton", "Au passage pour piétons"],
          ["poteaux", "Sur les poteaux de signalisation des endroits dangereux"], ["monuments", "Pour les monuments et les illuminations de fête"]
        ], [
          { v: "r1", t: "l'éclairage augmente quand des gens attendent" },
          { v: "r2", t: "des signaux s'allument quand un piéton veut traverser" },
          { v: "r3", t: "ils s'allument en cas de mauvaise visibilité, d'accident ou de forte circulation" },
          { v: "r4", t: "ils sont programmés au lieu de rester allumés toute la nuit" },
          { v: "r5", t: "tout reste allumé à pleine puissance toute la nuit" }
        ]),
        libre: "Avec tes mots (facultatif) : comment fonctionne l'éclairage public intelligent ?",
        indice: "Revois la vidéo à partir de 0:40 : chaque exemple montre un endroit, puis ce qui s'allume.",
        report: { ou: "Page 1, sur les lignes sous les illustrations (question 2)",
          texte: "Décris le fonctionnement de l'éclairage intelligent. Par exemple : « La nuit, quand la rue est vide, l'éclairage reste en veille à {1.2a.veille}. Des capteurs détectent un passage : il éclaire alors à {1.2a.passage}, au moment et à l'endroit où il le faut. »" } },

      tri({ id: "1.3", partie: 1, question: 3, page: 1, zone: "p1q3", picto: "trier",
        titre: "Quels sont les avantages de ce nouveau système pour la commune, les usagers et l'environnement ?",
        consigne: "Range chaque avantage : à qui profite-t-il d'abord ?",
        colonnes: [{ v: "commune", t: "La commune" }, { v: "usagers", t: "Les usagers" }, { v: "env", t: "L'environnement" }],
        cartes: [
          { id: "a2", t: "Les conducteurs sont avertis d'un danger : brouillard, accident, piéton qui traverse." },
          { id: "a4", t: "On consomme moins d'énergie." },
          { id: "a1", t: "La commune paie moins d'électricité." },
          { id: "a5", t: "Moins de lumière inutile la nuit : moins de pollution lumineuse." },
          { id: "a3", t: "À l'abribus, le chauffeur voit de loin qu'il doit s'arrêter." }
        ],
        libre: "Un autre avantage, avec tes mots (facultatif) :",
        indice: "La commune paie la facture ; les usagers sont les personnes qui circulent ; l'environnement, c'est la nature et l'énergie.",
        report: { ou: "Page 1, sur les deux puces de la question 3",
          texte: "Écris deux avantages pris dans deux colonnes différentes, en disant pour qui ils comptent.",
          montrer: ["commune", "usagers", "env"] } }),

      /* ── Partie 2 ─────────────────────────────────────────────────── */
      { id: "2.1", partie: 2, question: 1, page: 2, zone: "p2q1", type: "phrase", vue: "diagramme", picto: "completer",
        titre: "Complétez la fonction principale de l'éclairage intelligent sur le schéma.",
        consigne: "Complète le cadre vert : à quoi sert tout le système, et quand ?",
        cases: cases([
          ["verbe", "Action", [{ v: "eclairer", t: "d'éclairer automatiquement" }, { v: "mesurer", t: "de mesurer la luminosité" }, { v: "toutenuit", t: "de produire de la lumière toute la nuit" }]],
          ["quoi", "Lieu", [{ v: "exterieur", t: "l'extérieur de la maison" }, { v: "interieur", t: "l'intérieur de la maison" }, { v: "rue", t: "la rue du quartier" }]],
          ["c1", "Condition 1", CONDITIONS], ["c2", "Condition 2", CONDITIONS]
        ]),
        groupes: [["c1", "c2"]],
        morceaux: ["Doit permettre ", "@verbe", " ", "@quoi", " quand ", "@c1", " et ", "@c2", "."],
        indice: "La fonction principale décrit le service rendu à l'utilisateur, pas le travail d'un seul composant.",
        report: { ou: "Page 2, dans le cadre vert « Fonction principale »",
          texte: "Doit permettre {verbe} {quoi} quand {c1} et {c2}." } },

      { id: "2.2", partie: 2, question: 2, page: 2, zone: "p2q2", type: "etiquettes", vue: "diagramme", picto: "relier", notion: "capteur-actionneur",
        titre: "Associez ces fonctions techniques aux solutions du schéma : signaler une présence, produire de la lumière, alimenter en énergie, mesurer la luminosité, gérer le système.",
        consigne: "Place une fonction technique dans chaque case rouge, en face de sa solution technique.",
        cases: cases([["detecteur", "Détecteur de présence"], ["capteur", "Capteur de luminosité"], ["lampe", "Lampe"],
          ["interface", "Interface programmable"], ["reseau", "Réseau électrique (230V)"]], FONCTIONS),
        indice: "Lis le nom de chaque solution : il dit souvent ce qu'elle fait.",
        report: { ou: "Page 2, dans les cases rouges « Fonctions techniques »",
          texte: "Écris chaque fonction technique dans la case rouge en face de sa solution :" } },

      tri({ id: "2.3", partie: 2, question: 3, page: 2, zone: "p2q3", picto: "tableau", aspect: "tableau", notion: "capteur-actionneur",
        titre: "Classez les solutions techniques dans le tableau selon leur rôle :",
        consigne: "Range chaque solution technique dans la colonne de son rôle. Si une solution ne correspond à aucune colonne, range-la « Hors du tableau ».",
        colonnes: [{ v: "observe", t: "Ils observent et informent" }, { v: "decide", t: "Elle réfléchit et décide" },
          { v: "agit", t: "Il agit" }, { v: "hors", t: "Hors du tableau", hors: true }],
        cartes: SOLUTIONS.map(function (s) { return { id: s.v, t: s.t }; }),
        indice: "Un élément observe et informe, un autre réfléchit et décide à partir de ces informations, un dernier agit sur l'environnement.",
        report: { ou: "Page 2, tableau de la question 3",
          texte: "Recopie dans le tableau les solutions que tu as rangées dans ses colonnes :",
          montrer: ["observe", "decide", "agit"] } }),

      { id: "2.4a", partie: 2, question: 4, page: 3, zone: "p3q4", type: "etiquettes", vue: "chaines", picto: "schema", notion: "chaines",
        titre: "Positionnez les solutions techniques dans le schéma du système.",
        intro: "Pour automatiser l'éclairage extérieur de notre maison, il faut connecter les éléments précédents entre eux et réfléchir au fonctionnement du système.",
        consigne: "Place chaque solution technique dans la case pointillée de la fonction qu'elle réalise.",
        cases: cases([["acq_lune", "Acquérir (luminosité)"], ["acq_pers", "Acquérir (présence)"], ["traiter", "Traiter"],
          ["alimenter", "Alimenter"], ["convertir", "Convertir"]], SOLUTIONS),
        indice: "En bleu, la chaîne d'information : elle acquiert puis traite les informations. En rouge, la chaîne d'énergie : elle alimente puis convertit l'énergie.",
        report: { ou: "Page 3, dans les cases pointillées du schéma",
          texte: "Écris chaque solution technique dans sa case pointillée :" } },

      { id: "2.4b", partie: 2, question: 4, page: 3, zone: "p3q4e", type: "etiquettes", vue: "chaines", picto: "schema", notion: "chaines",
        titre: "Positionnez les solutions techniques dans le schéma du système.",
        consigne: "Complète chaque étiquette « Énergie : » de la chaîne d'énergie, en rouge.",
        cases: cases([["e1", "Énergie qui arrive à Alimenter"], ["e2", "Énergie entre Alimenter et Distribuer"],
          ["e3", "Énergie entre Distribuer et Convertir"], ["e4", "Énergie entre Convertir et Transmettre"]], ENERGIES),
        indice: "L'énergie change de forme à un seul endroit de la chaîne : là où on la convertit.",
        report: { ou: "Page 3, sur les flèches rouges « Énergie : »",
          texte: "Écris la forme d'énergie sur chaque flèche, de gauche à droite :" } },

      { id: "2.5", partie: 2, question: 5, page: 3, zone: "p3q5", type: "etiquettes", vue: "cartes", picto: "cocher", notion: "logique-analogique",
        titre: "Complétez pour chaque information ce qu'elle identifie et son type.",
        consigne: "Pour les cartes ②, ④ et ⑤ : choisis l'information transmise, puis coche son type.",
        cases: cases([["i2", "② Information"], ["t2", "② Type", TYPES], ["i4", "④ Information"], ["t4", "④ Type", TYPES],
          ["i5", "⑤ Information"], ["t5", "⑤ Type", TYPES]], INFOS),
        aide: "Logique (2 valeurs : 0 ou 1) — Analogique (infinité de valeurs)",
        indice: "Repère chaque pastille verte sur le schéma : d'où part la flèche, où arrive-t-elle ?",
        report: { ou: "Page 3, dans les cartes ②, ④ et ⑤",
          texte: "Écris l'information dans le cadre pointillé et coche son type :" } }
    ],

    /* Retours ciblés : nomment l'erreur probable, jamais la réponse. */
    messages: {
      "classique-intelligent": "Cette phrase décrit l'éclairage intelligent, pas l'éclairage classique : relis-la.",
      "cout": "Éclairer toute la nuit consomme de l'électricité : qui paie la facture ?",
      "veille": "Regarde bien les deux illustrations : quel pourcentage est écrit quand la rue est vide ? Et quand quelqu'un passe ?",
      "argent-energie": "La commune paie : c'est une question d'argent. L'environnement, c'est l'énergie et la nature.",
      "usagers": "Les usagers sont les personnes qui circulent : piétons, conducteurs, passagers du bus.",
      "fonction-technique": "Mesurer la luminosité, c'est le travail d'un seul composant. La fonction principale décrit le service rendu par tout le système.",
      "nuit-jour": "Faut-il de la lumière quand il fait jour ?",
      "exterieur": "Relis la phrase d'introduction de la page : quel éclairage de la maison automatise-t-on ?",
      "presence-luminosite": "Relis le nom de chaque capteur : lequel repère une personne qui passe, lequel mesure la lumière du jour ?",
      "decide-agit": "Tu as confondu celui qui décide et celui qui agit : qui exécute le programme, qui produit la lumière ?",
      "reseau-alimente": "Le réseau électrique fournit l'énergie : il n'observe pas, ne décide pas et ne produit pas la lumière.",
      "capteur-actionneur": "Tu as confondu capteur et actionneur : qui observe et informe, qui agit sur l'environnement ?",
      "decide": "Un seul élément réfléchit et décide : celui qu'on programme.",
      "traiter-convertir": "Traiter, c'est décider à partir des informations ; convertir, c'est transformer l'énergie électrique en une autre forme.",
      "alimenter": "Alimenter, c'est fournir l'énergie au système : d'où vient l'électricité de la maison ?",
      "conversion": "Après la conversion, l'énergie n'est plus sous la même forme : que produit la lampe ?",
      "energie-entree": "Quelle énergie le réseau de la maison apporte-t-il ?",
      "avant-conversion": "Avant la lampe, l'énergie n'a pas encore été convertie : elle a toujours la même forme.",
      "analogique": "Une information logique ne prend que deux valeurs (0 ou 1). La luminosité peut-elle prendre seulement deux valeurs ?",
      "logique": "Ici, il n'y a que deux possibilités : c'est une information à deux valeurs (0 ou 1).",
      "info-energie": "Une information n'est pas de l'énergie : l'interface envoie un ordre, la lumière vient de la chaîne d'énergie."
    },

    /* Lexique : une phrase et un pictogramme par mot, exemples pris hors de la fiche. */
    lexique: [
      { mot: "Capteur", picto: "capteur", def: "Composant qui prélève une information sur son environnement et la transmet.", ex: "Le capteur de température d'un thermostat." },
      { mot: "Actionneur", picto: "actionneur", def: "Composant qui agit sur l'environnement : il produit un mouvement, de la lumière, du son ou de la chaleur.", ex: "Le moteur d'un volet roulant." },
      { mot: "Interface programmable", picto: "interface", def: "Carte électronique qui reçoit des informations, exécute un programme et envoie des ordres.", ex: "La carte électronique d'une machine à laver." },
      { mot: "Logique", picto: "logique", def: "Information qui ne peut prendre que deux valeurs : 0 ou 1, oui ou non.", ex: "Une porte ouverte ou fermée." },
      { mot: "Analogique", picto: "analogique", def: "Information qui peut prendre une infinité de valeurs entre un minimum et un maximum.", ex: "La température d'une pièce." },
      { mot: "Entrée", picto: "entree", def: "Broche par laquelle l'interface reçoit une information.", ex: "Le bouton d'une manette de jeu est relié à une entrée." },
      { mot: "Sortie", picto: "sortie", def: "Broche par laquelle l'interface envoie un ordre.", ex: "Le vibreur d'une manette est relié à une sortie." },
      { mot: "Broche", picto: "broche", def: "Point de branchement de l'interface, repéré par un nom (une lettre et un numéro).", ex: "Les prises du shield Grove." },
      { mot: "Logigramme", picto: "logigramme", def: "Schéma d'un programme : un losange pose une question (Oui / Non), un rectangle donne une action.", ex: "S'il pleut, je prends un parapluie." },
      { mot: "Chaîne d'information", picto: "chaineinfo", def: "Partie du système qui acquiert, traite et communique les informations. Sur la fiche, elle est en bleu.", ex: "Dans un ascenseur : le bouton d'appel et la carte qui décide." },
      { mot: "Chaîne d'énergie", picto: "chaineenergie", def: "Partie du système qui alimente, distribue, convertit et transmet l'énergie. Sur la fiche, elle est en rouge.", ex: "Dans un ascenseur : le moteur qui soulève la cabine." }
    ],

    /* Parcours bis : exercices simplifiés sur la même notion, supports du quotidien.
       Leurs réponses (va) ne sont pas celles de la fiche. */
    bis: {
      "capteur-actionneur": [
        { titre: "Il observe ou il agit ?", consigne: "Un seul critère : l'objet observe-t-il et informe-t-il, ou agit-il sur ce qui l'entoure ?",
          colonnes: [{ id: "observe", t: "Il observe et informe" }, { id: "agit", t: "Il agit" }],
          items: [{ texte: "Le bouton de la sonnette", va: "observe" }, { texte: "La sonnerie", va: "agit" },
            { texte: "Le capteur de température du thermostat", va: "observe" }, { texte: "Le ventilateur", va: "agit" }],
          bilan: "Un capteur observe et informe ; un actionneur agit sur l'environnement." },
        { titre: "Qui décide ?", consigne: "Ajoutons celui qui réfléchit et décide. Range chaque élément du chauffage d'une maison.",
          colonnes: [{ id: "observe", t: "Il observe et informe" }, { id: "decide", t: "Il réfléchit et décide" }, { id: "agit", t: "Il agit" }],
          items: [{ texte: "Le thermomètre du salon", va: "observe" }, { texte: "Le boîtier qui compare la température à celle qu'on veut", va: "decide" },
            { texte: "La chaudière qui chauffe l'eau", va: "agit" }, { texte: "Le détecteur de fenêtre ouverte", va: "observe" }],
          bilan: "Entre ceux qui observent et celui qui agit, un élément programmable réfléchit et décide." }
      ],
      "chaines": [
        { titre: "Il pense ou il agit physiquement ?", consigne: "Comme dans la vidéo de rappel : chaque action relève-t-elle de l'information (on « pense ») ou de l'énergie (on « agit physiquement ») ?",
          colonnes: [{ id: "info", t: "Ça « pense » : chaîne d'information" }, { id: "energie", t: "Ça « agit physiquement » : chaîne d'énergie" }],
          items: [{ texte: "Repérer qu'il fait sombre", va: "info" }, { texte: "Décider d'allumer", va: "info" },
            { texte: "Amener le courant jusqu'à la lampe", va: "energie" }, { texte: "Transformer l'électricité en lumière", va: "energie" }],
          bilan: "La chaîne d'information acquiert et traite ; la chaîne d'énergie alimente et convertit." },
        { titre: "Quelle forme d'énergie ?", consigne: "Pour chaque objet, quelle énergie produit-il ?",
          colonnes: [{ id: "lumineuse", t: "Lumineuse" }, { id: "sonore", t: "Sonore" }, { id: "mecanique", t: "Mécanique (mouvement)" }],
          items: [{ texte: "Une ampoule", va: "lumineuse" }, { texte: "Un haut-parleur", va: "sonore" },
            { texte: "Le moteur d'un ventilateur", va: "mecanique" }, { texte: "L'écran d'un téléphone", va: "lumineuse" }],
          bilan: "Un convertisseur reçoit de l'énergie électrique et la transforme en une autre forme." }
      ],
      "logique-analogique": [
        { titre: "Deux valeurs ou une infinité ?", consigne: "Un interrupteur et un variateur commandent tous deux une lampe. Lequel ne connaît que deux positions ?",
          colonnes: [{ id: "logique", t: "Logique : 2 valeurs" }, { id: "analogique", t: "Analogique : infinité de valeurs" }],
          items: [{ texte: "Un interrupteur : allumé ou éteint", va: "logique" }, { texte: "Un variateur : de très faible à très fort", va: "analogique" }],
          bilan: "Logique : 0 ou 1. Analogique : toutes les valeurs entre un minimum et un maximum." },
        { titre: "Dans la maison", consigne: "Range chaque information.",
          colonnes: [{ id: "logique", t: "Logique : 2 valeurs" }, { id: "analogique", t: "Analogique : infinité de valeurs" }],
          items: [{ texte: "La porte : ouverte ou fermée", va: "logique" }, { texte: "La température du thermomètre", va: "analogique" },
            { texte: "Le bouton de sonnette : appuyé ou relâché", va: "logique" }, { texte: "Le volume d'une enceinte", va: "analogique" }],
          bilan: "Une information qui se compte en « oui / non » est logique ; une grandeur qui varie doucement est analogique." }
      ]
    },

    rappel: {
      notebooklm: { titre: "Comment pense une lumière intelligente", url: "https://drive.google.com/file/d/1afS_rGoUD6GI-JEXNAuZNXpeCMXSTID9/view" },
      youtube: { titre: "Éclairage public intelligent", id: "tPMINNTj8d0", url: "https://www.youtube.com/watch?v=tPMINNTj8d0" }
    }
  };

  if (typeof module === "object" && module.exports) module.exports = C;
  else racine.ECL_CONTENU = C;
})(typeof window !== "undefined" ? window : globalThis);
