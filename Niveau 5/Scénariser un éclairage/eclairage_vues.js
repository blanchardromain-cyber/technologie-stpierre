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
      + fo(170, 208, 170, 52, "acq_lune") + fo(170, 348, 170, 46, "acq_pers")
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

  R.ECL_VUES = V;
})(window);
