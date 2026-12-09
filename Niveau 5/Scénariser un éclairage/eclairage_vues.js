/* ════════════════════════════════════════════════════════════════════
   Capsule 5e « Scénariser l'éclairage » — VUES
   Schémas de la fiche redessinés (diagramme fonctionnel, chaînes
   d'information et d'énergie, cartes ①–⑤), maison qui s'éclaire,
   miniatures des pages de la fiche, pictogrammes. Rien ne décide ici :
   les cases à remplir sont fournies par l'interface (fonction slot).
   Couleurs de la fiche : bleu = information, rouge = énergie, vert = pastilles.
   ════════════════════════════════════════════════════════════════════ */
(function (R) {
  "use strict";
  var V = {};

  V.esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  /* Typographie française : espace fine insécable avant ? ! ; et insécable avant :, dans « ». */
  V.typo = function (s) {
    return String(s == null ? "" : s)
      .replace(/ ([?!;])/g, " $1").replace(/ :/g, " :")
      .replace(/« /g, "« ").replace(/ »/g, " »").replace(/(\d) %/g, "$1 %");
  };
  V.t = function (s) { return V.esc(V.typo(s)); };

  /* ── Pictogrammes (traits, couleur du texte) ───────────────────────── */
  var P = {
    trier: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="10" y="4" width="5" height="16" rx="1.5"/><rect x="17" y="4" width="4" height="16" rx="1.5"/>',
    completer: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4"/>',
    relier: '<circle cx="6" cy="7" r="2.5"/><circle cx="18" cy="17" r="2.5"/><path d="M8.2 8.6l7.6 6.8"/>',
    video: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',
    schema: '<rect x="3" y="4" width="7" height="5" rx="1.5"/><rect x="14" y="4" width="7" height="5" rx="1.5"/><rect x="8.5" y="15" width="7" height="5" rx="1.5"/><path d="M10 6.5h4M17.5 9v3.5H12V15"/>',
    tableau: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M9 9v11M15 9v11"/>',
    cocher: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 12l3 3 5-6"/>',
    capteur: '<path d="M5 12a7 7 0 0 1 14 0"/><path d="M8 12a4 4 0 0 1 8 0"/><circle cx="12" cy="12" r="1.5"/><path d="M12 14v6"/>',
    actionneur: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>',
    interface: '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
    logique: '<path d="M3 17h5V7h6v10h7"/>',
    analogique: '<path d="M3 15c3-8 5-8 8 0s5 8 10-4"/>',
    entree: '<path d="M3 12h12M11 8l4 4-4 4"/><rect x="16" y="5" width="5" height="14" rx="1.5"/>',
    sortie: '<rect x="3" y="5" width="5" height="14" rx="1.5"/><path d="M9 12h12M17 8l4 4-4 4"/>',
    broche: '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M10 7h4M10 11h4M10 15h4"/>',
    logigramme: '<rect x="8" y="2" width="8" height="4" rx="2"/><path d="M12 6v2l5 4-5 4-5-4 5-4"/><path d="M12 16v2"/><rect x="8" y="18" width="8" height="4"/>',
    chaineinfo: '<rect x="2" y="9" width="6" height="6" rx="3"/><rect x="16" y="9" width="6" height="6" rx="3"/><path d="M8 12h8M13 10l3 2-3 2"/>',
    chaineenergie: '<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>',
    rappel: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z"/>',
    lexique: '<path d="M5 4h10a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4z"/><path d="M5 16a4 4 0 0 1 4-4h10"/>',
    adapte: '<circle cx="12" cy="7" r="3"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
    projection: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M12 16v4M8 20h8"/>',
    ampoule: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z"/>',
    main: '<path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4a1.5 1.5 0 0 1 3 0v7M14 11V5.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3 14.5a1.6 1.6 0 0 1 2.6-1.8L8 15"/>'
  };
  V.picto = function (nom, taille) {
    var s = taille || 22;
    return '<svg class="picto" width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + (P[nom] || P.schema) + "</svg>";
  };

  /* ── Maison qui s'éclaire (niveau 0 à 4 = parties validées) ─────────── */
  V.maison = function (niveau) {
    var n = niveau || 0;
    function on(k) { return n >= k ? " on" : ""; }
    return '<svg class="maison" viewBox="0 0 320 200" role="img" aria-label="La maison : ' + n + ' partie' + (n > 1 ? "s" : "") + ' sur 4 validée' + (n > 1 ? "s" : "") + '">'
      + '<defs><radialGradient id="mHalo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#FFE7A3" stop-opacity=".95"/><stop offset="1" stop-color="#FFE7A3" stop-opacity="0"/></radialGradient>'
      + '<linearGradient id="mCiel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B1E3A"/><stop offset="1" stop-color="#23406B"/></linearGradient></defs>'
      + '<rect width="320" height="200" rx="14" fill="url(#mCiel)"/>'
      + '<g fill="#F4F1DE"><circle cx="40" cy="28" r="1.4"/><circle cx="90" cy="18" r="1"/><circle cx="150" cy="30" r="1.2"/><circle cx="210" cy="14" r="1"/><circle cx="290" cy="40" r="1.3"/></g>'
      + '<path d="M276 22a14 14 0 1 0 14 18 11 11 0 0 1-14-18z" fill="#F4E3A1"/>'
      + '<rect y="168" width="320" height="32" fill="#16263F"/><rect y="168" width="320" height="3" fill="#2B4166"/>'
      /* 1 : lampadaire de la rue */
      + '<g class="m-lum' + on(1) + '"><ellipse class="m-halo" cx="58" cy="118" rx="48" ry="56" fill="url(#mHalo)"/></g>'
      + '<path d="M40 168V64h14" stroke="#8FA3BF" stroke-width="4" fill="none"/><path d="M50 60h16l-4 8h-8z" fill="#8FA3BF"/><circle class="m-lampe' + on(1) + '" cx="58" cy="70" r="4"/>'
      /* maison */
      + '<path d="M120 96l70-48 70 48v72H120z" fill="#2E4A72" stroke="#4E6C97" stroke-width="2"/>'
      + '<path d="M108 100l82-58 82 58" fill="none" stroke="#C8D3E3" stroke-width="5" stroke-linejoin="round"/>'
      + '<rect x="176" y="122" width="28" height="46" rx="3" fill="#1A2F4E"/><circle cx="198" cy="146" r="1.8" fill="#C8D3E3"/>'
      + '<rect x="134" y="112" width="28" height="22" rx="2" fill="#1A2F4E"/><rect x="218" y="112" width="28" height="22" rx="2" fill="#1A2F4E"/>'
      /* 2 : capteurs posés sur la façade */
      + '<g class="m-etape' + on(2) + '"><g class="m-capteurs"><path d="M222 100a7 7 0 0 1 14 0z" fill="#E9EEF6"/><rect x="226" y="100" width="6" height="3" fill="#B8C4D6"/>'
      + '<rect x="140" y="96" width="12" height="7" rx="2" fill="#E9EEF6"/><circle cx="146" cy="99.5" r="2" fill="#5B8BD4"/></g></g>'
      /* 3 : la règle « nuit ET présence » */
      + '<g class="m-etape' + on(3) + '"><g class="m-regle"><rect x="222" y="54" width="94" height="26" rx="8" fill="#FFFFFF" opacity=".95"/>'
      + '<text x="269" y="71" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1F4E79">nuit ET présence</text></g></g>'
      /* 4 : la lampe extérieure de la maison s'allume au passage */
      + '<g class="m-lum' + on(4) + '"><ellipse class="m-halo" cx="212" cy="132" rx="58" ry="44" fill="url(#mHalo)"/></g>'
      + '<g class="m-etape' + on(4) + '"><g class="m-passant"><circle cx="262" cy="142" r="5" fill="#F4F1DE"/><path d="M262 148v12M262 152l-6 6M262 152l6 5M262 160l-5 8M262 160l5 8" stroke="#F4F1DE" stroke-width="3" stroke-linecap="round"/></g></g>'
      + '<rect x="207" y="114" width="10" height="8" rx="2" fill="#B8C4D6"/><circle class="m-lampe' + (n >= 4 ? " on" : "") + '" cx="212" cy="124" r="3.5"/>'
      + "</svg>";
  };

  /* ── Miniature d'une page de la fiche (A4), zone à remplir surlignée ── */
  V.miniature = function (contenu, page, zone) {
    var pg = null;
    (contenu.pages || []).forEach(function (p) { if (p.n === page) pg = p; });
    if (!pg) return "";
    var y = 34, corps = "";
    var i = 0;
    while (i < pg.blocs.length) {
      var b = pg.blocs[i], suivant = pg.blocs[i + 1];
      if (b.demi && suivant && suivant.memeLigne) {
        corps += bloc(b, 18, y, 84) + bloc(suivant, 108, y, 84);
        y += b.h + 5; i += 2; continue;
      }
      corps += bloc(b, 18, y, 174);
      y += b.h + 5; i++;
    }
    function bloc(b, x, yy, w) {
      var actif = zone && b.zone === zone;
      var fond = actif ? "#FFE08A" : (b.titre ? "#DCE6F2" : (b.image ? "#EEF1F5" : "#FFFFFF"));
      var trait = actif ? "#B7791F" : "#C9D2DE";
      var s = '<rect x="' + x + '" y="' + yy + '" width="' + w + '" height="' + b.h + '" rx="3" fill="' + fond + '" stroke="' + trait + '" stroke-width="' + (actif ? 2.4 : 0.8) + '"/>';
      if (!b.titre && !b.image) for (var l = yy + 8; l < yy + b.h - 3; l += 7) s += '<line x1="' + (x + 5) + '" y1="' + l + '" x2="' + (x + w - 5) + '" y2="' + l + '" stroke="' + (actif ? "#C08A20" : "#E3E8EF") + '" stroke-width=".8" stroke-dasharray="2 2"/>';
      if (actif) s += '<text x="' + (x + w - 10) + '" y="' + (yy + 14) + '" font-size="12" text-anchor="middle">✎</text>';
      return s;
    }
    return '<svg class="mini-page" viewBox="0 0 210 ' + Math.max(297, y + 10) + '" role="img" aria-label="Page ' + page + ' de la fiche' + (zone ? ", zone à remplir surlignée" : "") + '">'
      + '<rect x="1" y="1" width="208" height="' + (Math.max(297, y + 10) - 2) + '" rx="4" fill="#FFFFFF" stroke="#94A3B8"/>'
      + '<rect x="18" y="10" width="174" height="16" rx="2" fill="#F1F5F9"/><text x="105" y="21" text-anchor="middle" font-size="7" fill="#64748B">Séquence 3 - Activité</text>'
      + corps + "</svg>";
  };

  /* ── Diagramme fonctionnel (questions 2.1 et 2.2) ───────────────────── */
  V.diagramme = function (o) {
    var lignes = ["detecteur", "capteur", "lampe", "interface", "reseau"];
    var noms = { detecteur: "Détecteur de présence", capteur: "Capteur de luminosité", lampe: "Lampe", interface: "Interface programmable", reseau: "Réseau électrique (230V)" };
    var h = '<div class="df" role="group" aria-label="Diagramme fonctionnel de l\'éclairage intelligent">'
      + '<div class="df-t">Fonction principale</div><div class="df-t">Fonctions techniques</div><div class="df-t">Solutions techniques</div>'
      + '<div class="df-fp">' + (o.principale || "") + "</div><div class=\"df-mid\">";
    lignes.forEach(function (id) { h += '<div class="df-ft">' + (o.technique ? o.technique(id) : "") + "</div>"; });
    h += '</div><div class="df-sols">';
    lignes.forEach(function (id) { h += '<div class="df-st">' + V.t(noms[id]) + "</div>"; });
    return h + "</div></div>";
  };

  /* ── Chaînes d'information et d'énergie (question 2.4, rappel en 2.5) ─
     o.cases(id) → HTML d'une case (à remplir ou remplie) pour :
     acq_lune, acq_pers, traiter, alimenter, convertir, e1…e4. */
  V.chaines = function (o) {
    function fo(x, y, w, h, id) {
      return '<foreignObject x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"><div class="fo">' + (o.cases ? o.cases(id) : "") + "</div></foreignObject>";
    }
    function boite(x, y, w, h, texte, info) {
      return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="24" class="' + (info ? "ch-i" : "ch-e") + '"/>'
        + '<text x="' + (x + w / 2) + '" y="' + (y + h / 2 + 7) + '" text-anchor="middle" class="ch-tx">' + texte + "</text>";
    }
    function pastille(x, y, n) {
      return '<circle cx="' + x + '" cy="' + y + '" r="21" class="ch-p"/><text x="' + x + '" y="' + (y + 8) + '" text-anchor="middle" class="ch-pn">' + n + "</text>";
    }
    function fleche(d, rouge) { return '<path d="' + d + '" class="ch-f' + (rouge ? " r" : "") + '" marker-end="url(#chF' + (rouge ? "r" : "") + ')"/>'; }
    var s = '<svg class="chaines" viewBox="0 0 1050 690" role="img" aria-label="Schéma du système : chaîne d\'information en bleu, chaîne d\'énergie en rouge">'
      + '<defs><marker id="chF" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5 0 10z" fill="#3C4A5C"/></marker>'
      + '<marker id="chFr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5 0 10z" fill="#3C4A5C"/></marker></defs>'
      /* chaîne d'information */
      + '<rect x="110" y="70" width="790" height="330" rx="26" class="ch-zi"/>'
      + '<rect x="134" y="52" width="248" height="34" fill="#fff"/><text x="140" y="78" class="ch-ti">Chaîne d\'information</text>'
      /* lune, personne, programme */
      + '<g transform="translate(14 120)"><path d="M40 6a24 24 0 1 0 22 36 19 19 0 0 1-22-36z" fill="#1F2937"/><path d="M4 50a12 12 0 0 1 20-6 10 10 0 0 1 18 4 8 8 0 0 1 0 16H8a8 8 0 0 1-4-14z" fill="#1F2937"/><circle cx="66" cy="10" r="2" fill="#1F2937"/><circle cx="60" cy="30" r="1.6" fill="#1F2937"/></g>'
      + '<g transform="translate(36 268)"><circle cx="14" cy="10" r="9" fill="#111827"/><rect x="4" y="22" width="20" height="38" rx="6" fill="#111827"/><rect x="5" y="54" width="7" height="26" rx="3" fill="#111827"/><rect x="16" y="54" width="7" height="26" rx="3" fill="#111827"/></g>'
      + '<g transform="translate(448 2)"><rect x="0" y="0" width="42" height="30" rx="3" fill="#fff" stroke="#111827" stroke-width="4"/><path d="M14 36h14M21 30v6" stroke="#111827" stroke-width="4"/></g>'
      + '<text x="500" y="22" class="ch-it">Programme</text>'
      + fleche("M90 170H168") + fleche("M78 310H168")
      + boite(170, 145, 170, 54, "Acquérir", true) + boite(170, 285, 170, 54, "Acquérir", true)
      + fo(170, 206, 170, 54, "acq_lune") + fo(170, 344, 170, 54, "acq_pers")
      + pastille(130, 222, "1") + pastille(130, 362, "3")
      + fleche("M340 172L412 212") + fleche("M340 312L412 236")
      + pastille(372, 160, "2") + pastille(372, 330, "4")
      + fleche("M469 40V196")
      + boite(414, 198, 180, 54, "Traiter", true) + fo(414, 260, 180, 52, "traiter")
      + fleche("M594 225H664") + pastille(628, 172, "5")
      + boite(666, 198, 190, 54, "Communiquer", true) + '<text x="761" y="286" text-anchor="middle" class="ch-it">Fil électrique</text>'
      + '<path d="M856 225H930V430H452V528" class="ch-f" marker-end="url(#chF)"/>'
      /* chaîne d'énergie */
      + '<rect x="40" y="460" width="900" height="222" rx="26" class="ch-ze"/>'
      + '<rect x="62" y="442" width="208" height="34" fill="#fff"/><text x="68" y="468" class="ch-te">Chaîne d\'énergie</text>'
      + fleche("M2 557H126", true) + fleche("M296 557H372", true) + fleche("M536 557H612", true) + fleche("M776 557H852", true) + fleche("M1016 557H1046", true)
      + boite(128, 530, 168, 54, "Alimenter") + boite(374, 530, 162, 54, "Distribuer") + boite(614, 530, 162, 54, "Convertir") + boite(854, 530, 162, 54, "Transmettre")
      + fo(4, 488, 120, 40, "e1") + fo(272, 488, 124, 40, "e2") + fo(512, 488, 124, 40, "e3") + fo(752, 488, 124, 40, "e4")
      + fo(128, 594, 168, 52, "alimenter") + fo(614, 594, 162, 52, "convertir")
      + '<text x="455" y="616" text-anchor="middle" class="ch-it">Interface de</text><text x="455" y="640" text-anchor="middle" class="ch-it">puissance</text>'
      + '<text x="935" y="622" text-anchor="middle" class="ch-it">Réflecteur</text>'
      + "</svg>";
    return s;
  };

  /* ── Cartes ① à ⑤ (question 2.5) ────────────────────────────────────── */
  V.cartes = function (o) {
    function carte(n, info, type) {
      return '<div class="ci"><span class="ci-n" aria-hidden="true">' + n + '</span><span class="vh">Carte ' + n + "</span>"
        + '<div class="ci-l"><span>Information :</span><span class="ci-v">' + info + "</span></div>"
        + (type !== null ? '<div class="ci-l"><span>Type d\'information :</span><span class="ci-ty">' + type + "</span></div>" : "")
        + "</div>";
    }
    return '<div class="cis">'
      + carte("1", '<em class="ci-donne">Luminosité</em>', null) + carte("3", '<em class="ci-donne">Présence</em>', null)
      + carte("2", o.cases("i2"), o.cases("t2")) + carte("4", o.cases("i4"), o.cases("t4"))
      + '<div class="ci-seule">' + carte("5", o.cases("i5"), o.cases("t5")) + "</div></div>";
  };

  /* ── Petits dessins réutilisés ──────────────────────────────────────── */
  function lune(x, y, s) {
    return '<g transform="translate(' + x + " " + y + ") scale(" + (s || 1) + ')"><path d="M30 4a26 26 0 1 0 22 38 20 20 0 0 1-22-38z" fill="#C9DAF3" stroke="#5B7DB8" stroke-width="2"/>'
      + '<path d="M58 10l2 5 5 1-4 3 1 5-4-3-4 3 1-5-4-3 5-1z" fill="#C9DAF3" stroke="#5B7DB8"/></g>';
  }
  function soleil(x, y, s) {
    var r = "";
    for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6; r += '<line x1="' + (30 + 22 * Math.cos(a)) + '" y1="' + (30 + 22 * Math.sin(a)) + '" x2="' + (30 + 30 * Math.cos(a)) + '" y2="' + (30 + 30 * Math.sin(a)) + '" stroke="#F2B400" stroke-width="4" stroke-linecap="round"/>'; }
    return '<g transform="translate(' + x + " " + y + ") scale(" + (s || 1) + ')">' + r + '<circle cx="30" cy="30" r="16" fill="#FFD33D" stroke="#F2B400" stroke-width="3"/></g>';
  }
  function bonhomme(x, y, s) {
    return '<g transform="translate(' + x + " " + y + ") scale(" + (s || 1) + ')" fill="#111827"><circle cx="12" cy="8" r="7"/><rect x="4" y="17" width="16" height="28" rx="5"/><rect x="5" y="40" width="6" height="20" rx="3"/><rect x="13" y="40" width="6" height="20" rx="3"/></g>';
  }

  /* ── Frise A / É (question 3.1), d'après la fiche, page 4 ───────────── */
  V.FRISE = { bornes: [10, 140, 300, 430, 690, 820, 990, 1110], jour: 690, presences: [[140, 300], [430, 755], [820, 990]] };
  V.frise = function (o) {
    var F = V.FRISE, s = '<svg class="frise" viewBox="0 0 1120 330" role="img" aria-label="Frise : la nuit à gauche, une ligne pointillée marque le lever du jour, trois périodes de présence ; une case par intervalle">';
    s += lune(10, 2, 1.1) + soleil(F.jour + 20, 6, 1.2);
    s += '<line x1="' + F.jour + '" y1="10" x2="' + F.jour + '" y2="320" stroke="#111827" stroke-width="4" stroke-dasharray="10 8"/>';
    F.presences.forEach(function (p) {
      var cx = (p[0] + p[1]) / 2;
      s += '<path d="M' + (p[0] + 4) + ' 150V100a12 12 0 0 1 12-12H' + (p[1] - 16) + 'a12 12 0 0 1 12 12V150" fill="none" stroke="#D0362F" stroke-width="2.5"/>'
        + '<text x="' + cx + '" y="134" text-anchor="middle" font-size="22" fill="#C9302C">Présence</text>' + bonhomme(cx - 12, 48, 1.05);
    });
    F.bornes.forEach(function (x) { s += '<line x1="' + x + '" y1="150" x2="' + x + '" y2="320" stroke="#6B7280" stroke-width="1.5" stroke-dasharray="4 4"/>'; });
    for (var i = 0; i < 7; i++) {
      var a = F.bornes[i], b = F.bornes[i + 1];
      s += '<path d="M' + (a + 4) + ' 196H' + (b - 4) + '" stroke="#111827" stroke-width="3" marker-start="url(#frD)" marker-end="url(#frF)"/>';
      s += '<foreignObject x="' + (a + 6) + '" y="216" width="' + (b - a - 12) + '" height="92"><div class="fo fo-frise">' + (o.cases ? o.cases("f" + (i + 1)) : "") + "</div></foreignObject>";
    }
    s += '<defs><marker id="frF" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5 0 10z" fill="#111827"/></marker>'
      + '<marker id="frD" viewBox="0 0 10 10" refX="1" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M10 0L0 5 10 10z" fill="#111827"/></marker></defs>';
    return s + "</svg>";
  };

  /* ── Chronogramme (question 3.2), d'après la fiche, page 4 ──────────────
     Temps de 0 à 1. Luminosité : courbe qui passe la valeur limite à 0,22,
     0,58 et 0,83 (nuit au départ). Présence : 1 / 0 aux instants de la fiche. */
  var LUM_PTS = [[0, 0.03], [0.11, 0.18], [0.22, 0.5], [0.4, 0.95], [0.58, 0.5], [0.70, 0.08], [0.83, 0.5], [1, 0.86]];
  var PRES = [[0, 0.08, 1], [0.08, 0.16, 0], [0.16, 0.40, 1], [0.40, 0.53, 0], [0.53, 0.77, 1], [0.77, 1.01, 0]];
  V.CHRONO = { limite: 0.5, croisements: [0.22, 0.58, 0.83] };
  V.lumiere = function (t) {
    for (var i = 0; i < LUM_PTS.length - 1; i++) {
      var a = LUM_PTS[i], b = LUM_PTS[i + 1];
      if (t <= b[0]) { var u = (t - a[0]) / (b[0] - a[0]); var w = (1 - Math.cos(Math.PI * u)) / 2; return a[1] + (b[1] - a[1]) * w; }
    }
    return LUM_PTS[LUM_PTS.length - 1][1];
  };
  V.presence = function (t) { for (var i = 0; i < PRES.length; i++) if (t >= PRES[i][0] && t < PRES[i][1]) return PRES[i][2]; return 0; };
  V.nuit = function (t) { return V.lumiere(t) < V.CHRONO.limite; };
  V.chrono = function (o) {
    var X0 = 110, X1 = 980, W = X1 - X0;
    function x(t) { return X0 + t * W; }
    var s = '<svg class="chrono" viewBox="0 0 1000 600" role="img" aria-label="Chronogramme : luminosité, présence et lampe en fonction du temps">';
    function axe(y0, titre) {
      return '<path d="M' + X0 + " " + (y0 + 140) + "H" + (X1 + 10) + '" stroke="#111827" stroke-width="2.5" marker-end="url(#chA)"/>'
        + '<path d="M' + X0 + " " + (y0 + 140) + "V" + (y0 + 4) + '" stroke="#111827" stroke-width="2.5" marker-end="url(#chA)"/>'
        + '<text x="' + (X1 + 8) + '" y="' + (y0 + 166) + '" font-size="18" font-style="italic" text-anchor="end">Temps</text>'
        + '<text x="6" y="' + (y0 + 16) + '" font-size="18" font-weight="700" font-style="italic">' + titre + "</text>";
    }
    s += '<defs><marker id="chA" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5 0 10z" fill="#111827"/></marker></defs>';
    /* luminosité */
    s += axe(0, "Luminosité") + soleil(18, 26, 0.8) + lune(16, 88, 0.62);
    var yLim = 140 - 0.5 * 120, pts = [];
    for (var i = 0; i <= 200; i++) { var t = i / 200; pts.push(x(t).toFixed(1) + "," + (140 - V.lumiere(t) * 120).toFixed(1)); }
    s += '<line x1="' + X0 + '" y1="' + yLim + '" x2="' + X1 + '" y2="' + yLim + '" stroke="#111827" stroke-dasharray="5 5"/>'
      + '<text x="' + (X1 - 6) + '" y="' + (yLim - 8) + '" font-size="16" font-style="italic" font-weight="700" text-anchor="end">Valeur limite</text>'
      + '<polyline points="' + pts.join(" ") + '" fill="none" stroke="#5B8C2A" stroke-width="3.5"/>';
    V.CHRONO.croisements.forEach(function (t) { s += '<line x1="' + x(t) + '" y1="20" x2="' + x(t) + '" y2="560" stroke="#111827" stroke-dasharray="3 5" stroke-width="1.5"/>'; });
    /* présence */
    var y1 = 200;
    s += axe(y1, "Présence") + bonhomme(26, y1 + 50, 1);
    s += '<text x="' + (X0 - 10) + '" y="' + (y1 + 50) + '" font-size="17" text-anchor="end">1</text><text x="' + (X0 - 10) + '" y="' + (y1 + 140) + '" font-size="17" text-anchor="end">0</text>'
      + '<line x1="' + X0 + '" y1="' + (y1 + 44) + '" x2="' + X1 + '" y2="' + (y1 + 44) + '" stroke="#111827" stroke-dasharray="3 5"/>';
    var d = "";
    PRES.forEach(function (p, k) { var yy = p[2] ? y1 + 44 : y1 + 138; d += (k ? "L" : "M") + x(p[0]) + " " + yy + "L" + x(Math.min(p[1], 1)) + " " + yy; });
    s += '<path d="' + d + '" fill="none" stroke="#5B8C2A" stroke-width="3.5"/>';
    PRES.forEach(function (p) { if (p[0] > 0) s += '<line x1="' + x(p[0]) + '" y1="' + (y1 + 140) + '" x2="' + x(p[0]) + '" y2="560" stroke="#94A3B8" stroke-dasharray="2 5"/>'; });
    /* lampe : dessinée seulement quand la question est réussie (sinon elle donnerait la réponse) */
    var y2 = 400;
    s += axe(y2, "Lampe") + '<g transform="translate(20 ' + (y2 + 40) + ')"><path d="M18 4a14 14 0 0 0-8 25v6h16v-6a14 14 0 0 0-8-25z" fill="' + (o.lampe ? "#FFD666" : "#E5E7EB") + '" stroke="#111827" stroke-width="2.5"/><path d="M12 40h12" stroke="#111827" stroke-width="2.5"/></g>'
      + '<text x="' + (X0 - 10) + '" y="' + (y2 + 50) + '" font-size="17" text-anchor="end">1</text><text x="' + (X0 - 10) + '" y="' + (y2 + 140) + '" font-size="17" text-anchor="end">0</text>'
      + '<line x1="' + X0 + '" y1="' + (y2 + 44) + '" x2="' + X1 + '" y2="' + (y2 + 44) + '" stroke="#111827" stroke-dasharray="3 5"/>';
    if (o.lampe) {
      var dl = "", prec = null;
      for (var k = 0; k <= 400; k++) {
        var tt = k / 400, on = V.nuit(tt) && V.presence(tt) === 1, yy = on ? y2 + 44 : y2 + 138;
        dl += (k ? "L" : "M") + x(tt).toFixed(1) + " " + (prec === null ? yy : prec) + (prec !== null && prec !== yy ? "L" + x(tt).toFixed(1) + " " + yy : "");
        prec = yy;
      }
      s += '<path d="' + dl + '" fill="none" stroke="#C9302C" stroke-width="3.5"/>';
    }
    /* curseur temporel */
    s += '<g class="chrono-curseur" transform="translate(' + x(o.t || 0) + ' 0)"><line x1="0" y1="8" x2="0" y2="572" stroke="#E0A100" stroke-width="4"/><circle cx="0" cy="8" r="7" fill="#E0A100"/></g>';
    return s + "</svg>";
  };

  /* ── Logigramme (question 3.4), d'après la fiche, page 5 ─────────────── */
  V.logigramme = function (o) {
    function fo(x, y, w, h, id) { return '<foreignObject x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"><div class="fo">' + (o.cases ? o.cases(id) : "") + "</div></foreignObject>"; }
    var on = o.on || {};
    function los(cx, cy, id) { return '<path data-lg="' + id + '" class="' + (on[id] ? "lg-on" : "") + '" d="M' + cx + " " + (cy - 62) + "L" + (cx + 150) + " " + cy + "L" + cx + " " + (cy + 62) + "L" + (cx - 150) + " " + cy + 'Z" fill="#fff" stroke="#111827" stroke-width="2.5"/>'; }
    function f(dd) { return '<path d="' + dd + '" fill="none" stroke="#111827" stroke-width="2.5" marker-end="url(#lgF)"/>'; }
    var s = '<svg class="logigramme" viewBox="0 0 760 760" role="img" aria-label="Logigramme : Début, un premier losange, un second losange, un rectangle sous les deux réponses Oui, un rectangle pour les branches Non, puis retour au début">'
      + '<defs><marker id="lgF" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5 0 10z" fill="#111827"/></marker></defs>'
      + '<ellipse cx="250" cy="44" rx="78" ry="32" fill="#fff" stroke="#111827" stroke-width="2.5"/><text x="250" y="52" text-anchor="middle" font-size="22">Début</text>'
      + f("M250 76V178") + '<path d="M30 724V120H250" fill="none" stroke="#111827" stroke-width="2.5" marker-end="url(#lgF)"/>'
      + los(250, 240, "l1") + fo(140, 211, 220, 58, "l1")
      + '<text x="410" y="200" font-size="21" font-style="italic">Non</text><circle cx="412" cy="240" r="9" fill="#fff" stroke="#111827" stroke-width="2.5"/>'
      + '<path d="M421 240H600V580" fill="none" stroke="#111827" stroke-width="2.5"/>'
      + f("M250 302V378") + '<text x="262" y="336" font-size="21" font-style="italic">Oui</text>'
      + los(250, 440, "l2") + fo(140, 411, 220, 58, "l2")
      + '<text x="410" y="400" font-size="21" font-style="italic">Non</text><circle cx="412" cy="440" r="9" fill="#fff" stroke="#111827" stroke-width="2.5"/>'
      + '<path d="M421 440H600" fill="none" stroke="#111827" stroke-width="2.5"/>'
      + f("M250 502V578") + '<text x="262" y="536" font-size="21" font-style="italic">Oui</text>'
      + '<rect data-lg="oui" class="' + (on.oui ? "lg-on" : "") + '" x="120" y="580" width="260" height="104" fill="#fff" stroke="#111827" stroke-width="2.5"/>' + fo(130, 598, 240, 68, "oui")
      + '<rect data-lg="non" class="' + (on.non ? "lg-on" : "") + '" x="480" y="580" width="250" height="104" fill="#fff" stroke="#111827" stroke-width="2.5"/>' + fo(490, 598, 230, 68, "non")
      + f("M250 684V722") + f("M605 684V722") + '<path d="M30 724H605" fill="none" stroke="#111827" stroke-width="2.5"/>'
      + "</svg>";
    return s;
  };

  /* ── Shield Grove et ses modules (question 3.5), d'après la fiche ──────
     o.port(nom) → HTML d'un port cliquable (ou rien). */
  V.shield = function (o) {
    function prise(x, y, nom, vertical) {
      var clic = o.port ? o.port(nom) : "";
      var r = vertical ? '<rect x="' + x + '" y="' + y + '" width="40" height="52" rx="4" fill="#F4F4F2" stroke="#9CA3AF"/>' : '<rect x="' + x + '" y="' + y + '" width="40" height="52" rx="4" fill="#F4F4F2" stroke="#9CA3AF"/>';
      return r + '<text x="' + (x + 50) + '" y="' + (y + 32) + '" font-size="14" fill="#fff" font-weight="700" transform="rotate(-90 ' + (x + 50) + " " + (y + 32) + ')">' + nom + "</text>"
        + (clic ? '<foreignObject x="' + (x - 6) + '" y="' + (y - 4) + '" width="74" height="60"><div class="fo fo-port">' + clic + "</div></foreignObject>" : "");
    }
    var s = '<svg class="shield" viewBox="0 0 640 430" role="img" aria-label="Shield Grove : le module LED est relié à la prise D3, le détecteur de mouvement à la prise D2, le capteur de luminosité à la prise A0">'
      + '<defs><marker id="shF" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5 0 10z" fill="#111827"/></marker></defs>'
      + '<path d="M150 150H600V410H150Z" fill="#3F4448" stroke="#1F2326" stroke-width="3"/>'
      + '<rect x="230" y="140" width="330" height="12" fill="#2E6FD8"/><rect x="230" y="398" width="330" height="12" fill="#2E6FD8"/>';
    ["D4", "D3", "D2", "UART"].forEach(function (n, i) { s += prise(230 + i * 82, 170, n); });
    ["D8", "D7", "D6", "D5"].forEach(function (n, i) { s += prise(230 + i * 82, 250, n); });
    ["I2C", "I2C", "I2C", "I2C"].forEach(function (n, i) { s += prise(230 + i * 82, 330, n); });
    ["A3", "A2", "A1", "A0"].forEach(function (n, i) {
      var cliquable = o.port && (n === "A1" || n === "A0") && o.port(n);
      s += '<rect x="158" y="' + (168 + i * 58) + '" width="44" height="40" rx="4" fill="#F4F4F2" stroke="#9CA3AF"/>'
        + (cliquable ? "" : '<text x="210" y="' + (194 + i * 58) + '" font-size="14" fill="#fff" font-weight="700">' + n + "</text>");
    });
    if (o.port) ["A1", "A0"].forEach(function (n) { var i = n === "A1" ? 2 : 3; s += '<foreignObject x="152" y="' + (162 + i * 58) + '" width="84" height="52"><div class="fo fo-port">' + o.port(n) + "</div></foreignObject>"; });
    /* cercles verts et modules, comme sur la fiche */
    s += '<circle cx="332" cy="196" r="32" fill="none" stroke="#7BC043" stroke-width="5"/><circle cx="414" cy="196" r="32" fill="none" stroke="#7BC043" stroke-width="5"/><circle cx="180" cy="362" r="30" fill="none" stroke="#7BC043" stroke-width="5"/>'
      + '<g transform="translate(206 18)"><rect width="92" height="62" rx="6" fill="#2563EB"/><circle cx="30" cy="24" r="13" fill="#E11D48"/><rect x="56" y="22" width="24" height="22" rx="3" fill="#F59E0B"/><text x="46" y="78" font-size="12" text-anchor="middle" fill="#111827">LED</text></g>'
      + '<path d="M270 84L322 160" stroke="#111827" stroke-width="3" marker-end="url(#shF)"/>'
      + '<g transform="translate(470 10)"><rect width="110" height="62" rx="6" fill="#2563EB"/><circle cx="40" cy="32" r="18" fill="#F1F5F9"/><text x="55" y="80" font-size="12" text-anchor="middle" fill="#111827">Détecteur de mouvement</text></g>'
      + '<path d="M486 76L424 160" stroke="#111827" stroke-width="3" marker-end="url(#shF)"/>'
      + '<g transform="translate(18 300)"><rect width="92" height="58" rx="6" fill="#2563EB"/><rect x="16" y="20" width="22" height="18" fill="#111827"/><circle cx="66" cy="22" r="9" fill="#F8FAFC"/><text x="46" y="74" font-size="11" text-anchor="middle" fill="#111827">Capteur de</text><text x="46" y="87" font-size="11" text-anchor="middle" fill="#111827">luminosité</text></g>'
      + '<path d="M110 336L146 356" stroke="#111827" stroke-width="3" marker-end="url(#shF)"/>';
    return s + "</svg>";
  };

  /* ── Programme Codecraft (question 4.1), blocs aux couleurs de Codecraft-PC ──
     o.cases(id) → HTML de la case (liste déroulante du bloc). Libellés relevés
     dans Codecraft-PC 2.7.3. */
  V.programme = function (o) {
    var c = o.cases;
    function ic(nom) { return '<span class="cc-ic" aria-hidden="true">' + (nom === "led" ? "◉" : nom === "pir" ? "◎" : "☼") + "</span>"; }
    function pir(id) { return '<span class="cc-r cc-pir">' + ic("pir") + "Mouvement détecté par le capteur PIR broche " + c(id) + "</span>"; }
    function lum(id) { return '<span class="cc-r cc-lum">' + ic("lum") + "Lecture du Capteur de Luminosité broche " + c(id) + "</span>"; }
    return '<div class="cc" role="group" aria-label="Programme Codecraft">'
      + '<div class="cc-chapeau">setup</div><div class="cc-corps">'
      + '<div class="cc-b cc-led">' + ic("led") + "LED broche " + c("setup_br") + " état " + c("setup_etat") + "</div>"
      + '<div class="cc-b cc-serie">Débit en Bauds Série ' + c("baud") + " bps</div></div>"
      + '<div class="cc-chapeau">boucle</div><div class="cc-corps">'
      + '<div class="cc-si"><div class="cc-si-l"><span class="cc-mot">si</span><span class="cc-cond">'
      + '<span class="cc-hex">' + pir("pir_br") + c("pir_op") + c("pir_val") + "</span>" + c("et")
      + '<span class="cc-hex">' + lum("lum_br") + c("lum_op") + c("lum_val") + '</span></span><span class="cc-mot">alors</span></div>'
      + '<div class="cc-dans"><div class="cc-b cc-led">' + ic("led") + "LED broche " + c("alors_br") + " état " + c("alors_etat") + "</div></div>"
      + '<div class="cc-si-l"><span class="cc-mot">sinon</span></div>'
      + '<div class="cc-dans"><div class="cc-b cc-led">' + ic("led") + "LED broche " + c("sinon_br") + " état " + c("sinon_etat") + "</div></div>"
      + '<div class="cc-si-fin"></div></div>'
      + '<div class="cc-b cc-serie">plotter print ' + pir("plot1") + lum("plot2") + "</div>"
      + '<div class="cc-b cc-ctrl">Délai ms ' + c("delai") + "</div></div></div>";
  };

  /* ── Platine virtuelle, d'après la photo (plaque perforée, Arduino + shield,
     PIR en bas à gauche sur D2, capteur de luminosité en haut à droite sur A0,
     LED en bas à droite sur D3). o.led, o.pir, o.lum (0..1023), o.main. ── */
  V.platine = function (o) {
    var trous = "";
    for (var y = 40; y < 330; y += 22) for (var x = 40; x < 560; x += 22) trous += "M" + x + " " + y + "h.1";
    var sombre = Math.max(0, Math.min(1, 1 - (o.lum || 0) / 1023));
    return '<svg class="platine" viewBox="0 0 600 360" role="img" aria-label="Platine virtuelle : lampe ' + (o.led ? "allumée" : "éteinte") + ", détecteur " + (o.pir ? "activé" : "au repos") + ", luminosité " + Math.round(o.lum || 0) + '">'
      + '<defs><radialGradient id="plHalo"><stop offset="0" stop-color="#FF4D4D" stop-opacity=".95"/><stop offset=".45" stop-color="#FF6B6B" stop-opacity=".45"/><stop offset="1" stop-color="#FF6B6B" stop-opacity="0"/></radialGradient></defs>'
      + '<rect x="10" y="12" width="580" height="336" rx="18" fill="#E8EEF3" stroke="#B8C6D3" stroke-width="3"/>'
      + '<path d="' + trous + '" stroke="#A9B8C6" stroke-width="7" stroke-linecap="round"/>'
      /* câble USB (petit côté gauche, en haut) */
      + '<path d="M10 124H200" stroke="#9CA3AF" stroke-width="10"/><text x="60" y="112" font-size="12" fill="#475569">câble USB</text>'
      /* câbles Grove : A0 sort par le petit côté (à gauche), D2 et D3 par le dessus du shield */
      + '<path d="M218 206C170 206 150 236 130 248" fill="none" stroke="#F2C230" stroke-width="5"/><path d="M218 210C172 212 154 240 134 252" fill="none" stroke="#111827" stroke-width="3"/>'
      + '<path d="M328 112C330 56 420 60 462 90" fill="none" stroke="#F2C230" stroke-width="5"/><path d="M332 112C334 62 422 66 462 96" fill="none" stroke="#111827" stroke-width="3"/>'
      + '<path d="M296 112C300 50 450 70 440 170S440 258 462 262" fill="none" stroke="#F2C230" stroke-width="5"/><path d="M300 112C304 56 456 76 446 172S446 262 462 268" fill="none" stroke="#111827" stroke-width="3"/>'
      /* boîtier Arduino + shield Grove : A3…A0 sur le petit côté, D4 D3 D2 UART sur le dessus */
      + '<rect x="200" y="100" width="190" height="140" rx="14" fill="#D7E3EE" fill-opacity=".9" stroke="#9AB0C4" stroke-width="3"/>'
      + '<rect x="212" y="108" width="170" height="124" rx="8" fill="#1F3550"/>'
      + '<g fill="#F4F4F2">' + ["A3", "A2", "A1", "A0"].map(function (n, i) { return '<rect x="216" y="' + (118 + i * 28) + '" width="20" height="20" rx="2"/>'; }).join("")
      + ["D4", "D3", "D2", "UART"].map(function (n, i) { return '<rect x="' + (252 + i * 32) + '" y="114" width="22" height="22" rx="2"/>'; }).join("")
      + [0, 1, 2, 3].map(function (i) { return '<rect x="' + (252 + i * 32) + '" y="150" width="22" height="22" rx="2"/><rect x="' + (252 + i * 32) + '" y="186" width="22" height="22" rx="2"/>'; }).join("") + "</g>"
      + '<g font-size="8" font-weight="700" fill="#FFFFFF">' + ["A3", "A2", "A1", "A0"].map(function (n, i) { return '<text x="239" y="' + (131 + i * 28) + '">' + n + "</text>"; }).join("")
      + ["D4", "D3", "D2", "UART"].map(function (n, i) { return '<text x="' + (263 + i * 32) + '" y="145" text-anchor="middle">' + n + "</text>"; }).join("") + "</g>"
      + '<text x="295" y="262" text-anchor="middle" font-size="14" fill="#334155">Arduino Uno + shield Grove</text>'
      /* détecteur de présence PIR (D2), en haut à droite */
      + '<g transform="translate(462 66)"><rect width="84" height="58" rx="6" fill="#2563EB"/><circle cx="30" cy="29" r="17" fill="' + (o.pir ? "#FDE68A" : "#F1F5F9") + '" stroke="#CBD5E1" stroke-width="2"/>'
      + '<rect x="56" y="20" width="18" height="18" rx="2" fill="#111827"/><text x="42" y="76" font-size="13" text-anchor="middle" fill="#334155">Détecteur (D2)</text></g>'
      /* capteur de luminosité (A0), en bas à gauche */
      + '<g transform="translate(64 236)"><rect width="104" height="62" rx="6" fill="#2563EB"/><rect x="18" y="22" width="24" height="18" fill="#111827"/>'
      + '<circle cx="74" cy="28" r="11" fill="#F8FAFC"/><text x="52" y="82" font-size="13" text-anchor="middle" fill="#334155">Luminosité (A0)</text>'
      + (o.main ? '<path d="M44 -16c10-6 30-6 40 4l14 30c4 10-4 20-14 18l-40-4c-10-1-16-10-12-20z" fill="#E9B98F" stroke="#B9835A" stroke-width="2"/>' : "") + "</g>"
      + '<rect x="64" y="236" width="104" height="62" rx="6" fill="#0B1E3A" opacity="' + (0.55 * sombre).toFixed(2) + '"/>'
      /* LED (D3) */
      + (o.led ? '<circle cx="497" cy="266" r="70" fill="url(#plHalo)"/>' : "")
      + '<g transform="translate(462 236)"><rect width="84" height="62" rx="6" fill="#2563EB"/><circle cx="35" cy="30" r="13" fill="' + (o.led ? "#FF3B3B" : "#7F1D1D") + '"/>'
      + '<rect x="56" y="22" width="18" height="18" rx="3" fill="#F59E0B"/><text x="42" y="82" font-size="13" text-anchor="middle" fill="#334155">Lampe (D3)</text></g>'
      + "</svg>";
  };

  /* ── Traceur série simulé (comme plotter print) : deux courbes, même axe ── */
  V.traceur = function (hist) {
    var W = 560, H = 170, n = Math.max(2, hist.length);
    function pts(k) { return hist.map(function (t, i) { return (40 + i * (W / (n - 1))).toFixed(1) + "," + (10 + H - (t[k] / 1023) * H).toFixed(1); }).join(" "); }
    return '<svg class="traceur" viewBox="0 0 620 200" role="img" aria-label="Traceur série : courbe du détecteur et courbe de la luminosité">'
      + '<rect x="40" y="10" width="' + W + '" height="' + H + '" fill="#0F172A"/>'
      + [0, 256, 512, 768, 1023].map(function (v) { var y = (10 + H - v / 1023 * H).toFixed(1); return '<line x1="40" y1="' + y + '" x2="600" y2="' + y + '" stroke="#334155"/><text x="34" y="' + (Number(y) + 4) + '" font-size="11" text-anchor="end" fill="#475569">' + v + "</text>"; }).join("")
      + '<line x1="40" y1="' + (10 + H - 400 / 1023 * H).toFixed(1) + '" x2="600" y2="' + (10 + H - 400 / 1023 * H).toFixed(1) + '" stroke="#F59E0B" stroke-dasharray="4 4"/>'
      + (hist.length > 1 ? '<polyline points="' + pts(1) + '" fill="none" stroke="#FB923C" stroke-width="2.5"/><polyline points="' + pts(0) + '" fill="none" stroke="#38BDF8" stroke-width="2.5"/>' : "")
      + "</svg>";
  };

  R.ECL_VUES = V;
})(window);
