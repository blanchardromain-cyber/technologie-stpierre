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
     justifs : 3 propositions, bonne = indice de la juste (jamais affichée telle quelle avant le choix). */
  appareils: [
    { id: "ordinateur", attendu: "filaire", reseau: "principal", bonne: 0,
      justifs: ["Il reste sur le bureau et a besoin d'un débit rapide et stable.", "Il se déplace dans toute la maison.", "Un câble est plus joli qu'une antenne."] },
    { id: "tv", attendu: "filaire", reseau: "principal", bonne: 1,
      justifs: ["Elle doit pouvoir changer de pièce chaque soir.", "Elle reste à sa place et la vidéo demande beaucoup de débit.", "Le Wi-Fi ne passe jamais dans un séjour."] },
    { id: "camera", attendu: "filaire", reseau: "objets", bonne: 2,
      justifs: ["Elle fonctionne sur piles.", "Elle bouge avec la porte d'entrée.", "Elle est fixe et envoie des images en continu : la liaison doit être stable."] },
    { id: "box_domotique", attendu: "filaire", reseau: "objets", bonne: 0,
      justifs: ["Elle commande toute la maison : elle doit rester reliée en permanence.", "Elle se déplace avec l'enfant.", "Elle est trop petite pour une antenne."] },
    { id: "ascenseur", attendu: "filaire", reseau: null, bonne: 1, vers: "box_domotique",
      justifs: ["Il monte et descend, il est donc mobile.", "La sécurité des personnes dépend de lui : la liaison ne doit jamais couper.", "Il est trop loin de la box Internet."] },
    { id: "tablette", attendu: "wifi", reseau: "principal", bonne: 0,
      justifs: ["L'enfant l'emporte partout avec son fauteuil.", "Elle est fixée au mur de la chambre.", "Elle a besoin d'un câble pour se recharger."] },
    { id: "volet_chambre", attendu: "wifi", reseau: "objets", bonne: 2,
      justifs: ["Il se déplace avec l'enfant.", "Il a besoin d'un très gros débit.", "Il est loin des prises, en haut d'une fenêtre."] },
    { id: "volet_sejour", attendu: "wifi", reseau: "objets", bonne: 2,
      justifs: ["Il se déplace avec l'enfant.", "Il a besoin d'un très gros débit.", "Il est loin des prises, en haut d'une fenêtre."] },
    { id: "lumiere_chambre", attendu: "wifi", reseau: "objets", bonne: 1,
      justifs: ["Elle demande un très gros débit.", "Elle est au plafond, là où il n'y a pas de prise réseau.", "Elle se déplace dans la maison."] },
    { id: "lumiere_sde", attendu: "wifi", reseau: "objets", bonne: 1,
      justifs: ["Elle demande un très gros débit.", "Elle est au plafond, là où il n'y a pas de prise réseau.", "Elle se déplace dans la maison."] },
    { id: "lumiere_hall", attendu: "wifi", reseau: "objets", bonne: 1,
      justifs: ["Elle demande un très gros débit.", "Elle est au plafond, là où il n'y a pas de prise réseau.", "Elle se déplace dans la maison."] },
    { id: "detecteur_porte", attendu: "wifi", reseau: "objets", bonne: 0,
      justifs: ["Il fonctionne sur piles, collé là où il n'y a pas de prise.", "Il filme en continu.", "Il commande l'ascenseur."] },
    { id: "detecteur_hall", attendu: "wifi", reseau: "objets", bonne: 0,
      justifs: ["Il fonctionne sur piles, collé là où il n'y a pas de prise.", "Il filme en continu.", "Il commande l'ascenseur."] }
  ],
  /* État de départ : vide pour le formatif (une évaluation y met du matériel posé et des pannes). */
  etatDepart: { materiel: [], cables: [], liaisons: {}, securite: {} }
};
if (typeof module !== "undefined") module.exports = LAMY_SCENARIOS;
