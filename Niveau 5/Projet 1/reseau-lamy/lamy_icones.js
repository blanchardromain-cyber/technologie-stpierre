/* Pictogrammes du simulateur LAMY : dessinés ici (24 × 24, trait), et non en emoji. Les emoji « ascenseur » et
   « fenêtre » n'existent pas sous Windows 10 : l'élève voyait un carré vide. Un seul style partout : plan, listes,
   chaîne de liaison et tablette. Les noms de clés sont ceux des appareils (maison_plan.js) et des types de matériel. */
(function () {
  "use strict";
  var volet = '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M4 7h16M4 10.5h16M4 14h16"/>',
    lampe = '<path d="M9.5 18h5M10.5 21h3M12 3a6 6 0 0 0-3.7 10.7c.8.7 1.2 1.4 1.2 2.3h5c0-.9.4-1.6 1.2-2.3A6 6 0 0 0 12 3z"/>';
  var D = {
    ordinateur: '<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M8.5 20h7M12 16v4"/>',
    tv: '<rect x="2.5" y="7" width="19" height="12" rx="1.5"/><path d="M8 3l4 4 4-4M8 22h8"/>',
    camera: '<path d="M3 8.5l13-3.5 1.8 6.2-13 3.5z"/><path d="M10 13.5V19H4M4 16.5v5M18 7.5l3 1.2-1 2.6"/>',
    box_domotique: '<path d="M3 11l9-7.5L21 11M5.5 9.5V20.5h13V9.5"/><path d="M8.8 14.2a4.6 4.6 0 0 1 6.4 0"/><path d="M12 17.4v.1" stroke-width="3"/>',
    ascenseur: '<rect x="4" y="2.5" width="16" height="19" rx="1.5"/><path d="M8.5 10L12 6l3.5 4M8.5 14l3.5 4 3.5-4"/>',
    tablette: '<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M10.5 18.3h3"/>',
    volet_chambre: volet, volet_sejour: volet, volets: volet,
    lumiere_chambre: lampe, lumiere_sde: lampe, lumiere_hall: lampe, lumieres: lampe,
    detecteur_porte: '<path d="M5 21V3h9v18M2.5 21h19M11 12v.1" /><path d="M17 8.5a5 5 0 0 1 0 6M19.6 6a9 9 0 0 1 0 11"/>',
    detecteur_hall: '<circle cx="8" cy="4.8" r="2"/><path d="M8 8v6.2l-3 6M8 14.2l3 6M4.2 11.5L8 9l3.8 2.5"/><path d="M15.5 8a6 6 0 0 1 0 7M18.6 5.5a10 10 0 0 1 0 12"/>',
    box: '<rect x="3" y="13" width="18" height="7" rx="1.5"/><path d="M6.5 16.5v.1M10 16.5h7M12 13v-3M9 7.6a4.4 4.4 0 0 1 6 0M6.5 4.8a8 8 0 0 1 11 0"/>',
    "switch": '<rect x="2" y="7" width="20" height="10" rx="1.5"/><path d="M5.5 14v-3.2h2.6V14M10.7 14v-3.2h2.6V14M15.9 14v-3.2h2.6V14"/>',
    prise: '<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M7.5 15.5V10h2.3V7.7h4.4V10h2.3v5.5z"/>',
    repeteur: '<path d="M12 12v9M8 21h8"/><path d="M12 10.4v.1" stroke-width="3.2"/><path d="M8.6 14a5 5 0 0 1 0-7M15.4 7a5 5 0 0 1 0 7M5.8 16.8a9 9 0 0 1 0-12.6M18.2 4.2a9 9 0 0 1 0 12.6"/>',
    borne: '<path d="M12 18v.1" stroke-width="3.2"/><path d="M8.5 14.5a5 5 0 0 1 7 0M5.5 11a9.4 9.4 0 0 1 13 0M2.5 7.6a13.6 13.6 0 0 1 19 0"/>',
    internet: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.4 3.2 3.4 14.8 0 18M12 3c-3.4 3.2-3.4 14.8 0 18"/>',
    detecteurs: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10.2 21h3.6"/>',
    lien: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3A4 4 0 0 0 13 5.3l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"/>'
  };
  window.LAMY_ICONES = {
    dessin: function (nom) { return D[nom] || ""; },
    /* Pictogramme HTML, toujours décoratif : le nom de l'appareil est écrit à côté. */
    html: function (nom, taille) {
      return '<svg class="ico" width="' + (taille || 22) + '" height="' + (taille || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (D[nom] || "") + "</svg>";
    }
  };
})();
