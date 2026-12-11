/* Scénario formatif du simulateur « Réseau de la maison LAMY » (cahier des charges §13 : données, pas code).
   Une évaluation sera un autre scénario (même format, état de départ non vide, pannes à trouver). */
var LAMY_SCENARIOS = (typeof LAMY_SCENARIOS !== "undefined" && LAMY_SCENARIOS) || {};
LAMY_SCENARIOS.formatif = {
  id: "formatif",
  titre: "Relier la maison LAMY",
  pieceFibre: "Bureau",
  repeteurMax: 3,
  prisesObligatoires: ["Bureau", "Séjour", "Porche", "Chambre de l'enfant"],
  /* Trajet de l'enfant : la tablette doit capter partout (§8 point 2). */
  trajet: [
    { id: "chambre", piece: "Chambre de l'enfant", niveau: "level0", x: -2.17, y: 7.71 },
    { id: "sde", piece: "Salle d'eau PMR", niveau: "level0", x: -2.17, y: 5.11 },
    { id: "sejour", piece: "Séjour", niveau: "level0", x: 4.5, y: 6.9 },
    { id: "palier", piece: "Palier", niveau: "level1", x: 11.0, y: 3.0 }
  ],
  /* attendu : liaison juste ; reseau : principal (famille) ou objets (objets connectés), null = relié à la box domotique ;
     justifs : 3 propositions, bonne = indice de la juste (jamais affichée telle quelle avant le choix) ;
     suggere : la liaison que défend chaque raison (contrôle immédiat de cohérence ; null = neutre). */
  appareils: [
    { id: "ordinateur", attendu: "filaire", reseau: "principal", bonne: 0, suggere: ["filaire", "wifi", "filaire"],
      justifs: ["Il reste sur le bureau et a besoin d'un débit rapide et stable.", "Il se déplace dans toute la maison.", "Un câble est plus joli qu'une antenne."] },
    { id: "tv", attendu: "filaire", reseau: "principal", bonne: 1, suggere: ["wifi", "filaire", "filaire"],
      justifs: ["Elle doit pouvoir changer de pièce chaque soir.", "Elle reste à sa place et la vidéo demande beaucoup de débit.", "Le Wi-Fi ne passe jamais dans un séjour."] },
    { id: "camera", attendu: "filaire", reseau: "objets", bonne: 2, suggere: ["wifi", "wifi", "filaire"],
      justifs: ["Elle fonctionne sur piles.", "Elle bouge avec la porte d'entrée.", "Elle est fixe et envoie des images en continu : la liaison doit être stable."] },
    { id: "box_domotique", attendu: "filaire", reseau: "objets", bonne: 0, suggere: ["filaire", "wifi", null],
      justifs: ["Elle commande toute la maison : elle doit rester reliée en permanence.", "Elle se déplace avec l'enfant.", "Elle est trop petite pour une antenne."] },
    { id: "ascenseur", attendu: "filaire", reseau: null, bonne: 1, suggere: ["wifi", "filaire", null], vers: "box_domotique",
      justifs: ["Il monte et descend, il est donc mobile.", "La sécurité des personnes dépend de lui : la liaison ne doit jamais couper.", "Il est trop loin de la box Internet."] },
    { id: "tablette", attendu: "wifi", reseau: "principal", bonne: 0, suggere: ["wifi", "filaire", "filaire"],
      justifs: ["L'enfant l'emporte partout avec son fauteuil.", "Elle est fixée au mur de la chambre.", "Elle a besoin d'un câble pour se recharger."] },
    { id: "volet_chambre", attendu: "wifi", reseau: "objets", bonne: 2, suggere: ["wifi", "filaire", "wifi"],
      justifs: ["Il se déplace avec l'enfant.", "Il a besoin d'un très gros débit.", "Il est loin des prises, en haut d'une fenêtre."] },
    { id: "volet_sejour", attendu: "wifi", reseau: "objets", bonne: 2, suggere: ["wifi", "filaire", "wifi"],
      justifs: ["Il se déplace avec l'enfant.", "Il a besoin d'un très gros débit.", "Il est loin des prises, en haut d'une fenêtre."] },
    { id: "lumiere_chambre", attendu: "wifi", reseau: "objets", bonne: 1, suggere: ["filaire", "wifi", "wifi"],
      justifs: ["Elle demande un très gros débit.", "Elle est au plafond, là où il n'y a pas de prise réseau.", "Elle se déplace dans la maison."] },
    { id: "lumiere_sde", attendu: "wifi", reseau: "objets", bonne: 1, suggere: ["filaire", "wifi", "wifi"],
      justifs: ["Elle demande un très gros débit.", "Elle est au plafond, là où il n'y a pas de prise réseau.", "Elle se déplace dans la maison."] },
    { id: "lumiere_hall", attendu: "wifi", reseau: "objets", bonne: 1, suggere: ["filaire", "wifi", "wifi"],
      justifs: ["Elle demande un très gros débit.", "Elle est au plafond, là où il n'y a pas de prise réseau.", "Elle se déplace dans la maison."] },
    { id: "detecteur_porte", attendu: "wifi", reseau: "objets", bonne: 0, suggere: ["wifi", "filaire", null],
      justifs: ["Il fonctionne sur piles, collé là où il n'y a pas de prise.", "Il filme en continu.", "Il commande l'ascenseur."] },
    { id: "detecteur_hall", attendu: "wifi", reseau: "objets", bonne: 0, suggere: ["wifi", "filaire", null],
      justifs: ["Il fonctionne sur piles, collé là où il n'y a pas de prise.", "Il filme en continu.", "Il commande l'ascenseur."] }
  ],
  /* Indices progressifs (§8) : deux indices qui font réfléchir, puis la solution. À relire par le professeur. */
  indices: {
    "pas-de-box": ["Par où Internet entre-t-il dans la maison ?", "Il faut un appareil qui reçoit la fibre et partage Internet.", "Posez la box Internet dans le bureau, là où arrive la fibre."],
    "box-loin-fibre": ["Regardez où arrive la fibre sur le plan.", "La box doit être branchée sur l'arrivée de la fibre.", "Déplacez la box Internet dans le bureau."],
    "pas-de-switch": ["Les prises murales sont reliées par des câbles cachés dans les murs. Où arrivent ces câbles ?", "Il faut un appareil qui réunit tous les câbles des prises.", "Posez le commutateur (switch) dans le bureau, près de la box."],
    "switch-non-relie": ["Le commutateur réunit les prises. Mais est-il lui-même relié à Internet ?", "Il manque un câble entre deux appareils du bureau.", "Reliez le commutateur à la box Internet par un câble RJ45."],
    "pas-de-prise": ["Un appareil relié par câble a besoin d'une prise dans le mur de sa pièce.", "Y a-t-il une prise murale RJ45 dans cette pièce, et le câble y arrive-t-il ?", "Posez une prise murale RJ45 dans la pièce de l'appareil et reliez l'appareil à cette prise."],
    "prise-autre-piece": ["Un câble ne traverse pas les murs d'une pièce à l'autre.", "Cherchez la prise la plus proche, dans la même pièce que l'appareil.", "Reliez l'appareil à une prise murale RJ45 de sa propre pièce (posez-en une s'il n'y en a pas)."],
    "non-relie": ["Cet appareil est-il relié au réseau ?", "Choisissez comment il se connecte : par câble ou sans fil.", "Ouvrez cet appareil et choisissez sa liaison (filaire ou Wi-Fi), puis la raison."],
    "repeteur-non-relie": ["Un répéteur prolonge le réseau. Mais d'où reçoit-il Internet ?", "Dans cette maison, les répéteurs sont reliés par câble.", "Reliez le répéteur à une prise murale RJ45 de sa pièce."],
    "hors-portee": ["Le signal baisse avec la distance, et chaque mur ou plancher l'affaiblit.", "Affichez la carte de couverture : où le signal manque-t-il ?", "Posez un répéteur Wi-Fi près de la zone sans signal (dans le séjour côté chambre, ou sur le palier à l'étage) et reliez-le à une prise."],
    "ascenseur-sans-box-domotique": ["Qui envoie les ordres à l'ascenseur quand l'enfant appuie sur la tablette ?", "Un appareil de la maison commande l'ascenseur, les volets et les lumières.", "Reliez l'ascenseur par câble à la box domotique."],
    "liaison-inadaptee": ["Cet appareil reste-t-il toujours au même endroit, ou se déplace-t-il ?", "Un appareil fixe qui a besoin d'une liaison stable se relie plutôt par câble ; un appareil mobile ou loin des prises, en Wi-Fi.", "Changez la liaison de cet appareil (fixe : filaire ; mobile ou au plafond : Wi-Fi)."],
    "justification": ["Relisez les raisons proposées en pensant à ce que fait l'appareil.", "Une seule raison décrit vraiment cet appareil : où est-il, que transmet-il ?", "Choisissez la raison qui parle de l'endroit où il se trouve ou de ce qu'il transmet."],
    "wifi-faible": ["Le signal est « faible » : l'appareil marche mal.", "Rapprochez une borne : la box ou un répéteur.", "Déplacez un répéteur pour qu'il soit à moins de quelques mètres, avec peu de murs entre lui et l'appareil."],
    "securite": ["Un voleur pourrait-il entrer dans votre réseau ?", "Regardez le mot de passe, les identifiants d'usine et les mises à jour.", "Protégez le Wi-Fi par un mot de passe robuste, changez admin / 1234, activez les mises à jour et rangez les objets connectés à part."]
  },
  /* État de départ : vide pour le formatif (une évaluation y met du matériel posé et des pannes). */
  etatDepart: { materiel: [], cables: [], liaisons: {}, securite: {} }
};
if (typeof module !== "undefined") module.exports = LAMY_SCENARIOS;
