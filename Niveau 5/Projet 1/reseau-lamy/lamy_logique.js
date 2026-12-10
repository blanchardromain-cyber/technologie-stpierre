/* Simulateur « Réseau de la maison LAMY » (5e, Projet 1, étape 4) — logique pure, sans DOM.
   Testée par : node outils/test_reseau_lamy.js
   Unités : mètres, repère du plan (y vers le bas), niveaux « level0 » (RDC) et « level1 » (étage). */
(function (racine, fabrique) {
  var L = fabrique();
  if (typeof module !== "undefined" && module.exports) module.exports = L; else racine.LAMY = L;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  var L = {};

  /* ── Modèle Wi-Fi (cahier des charges §8) ─────────────────────────────────
     « Plus on s'éloigne de la box, plus le signal baisse ; chaque mur et surtout
     le plancher l'affaiblissent encore. » */
  L.REGLAGES_WIFI = { portee: 20, mur: 10, plancher: 55, bon: 40, faible: 20, hauteurNiveau: 2.62 };
  /* Réglés (outil .superpowers/…/reglages.js) pour que : la box seule ne couvre ni la chambre de
     l'enfant (« aucun ») ni la chambre de l'étage (« faible ») ; un répéteur unique par niveau
     suffise, posé n'importe où sur environ 50 m² au RDC (moitié ouest du séjour) et 60 m² à l'étage. */

  function coupe(p, q, a, b) {           // les segments pq et ab se coupent-ils (au sens strict) ?
    function o(u, v, w) { return (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]); }
    var d1 = o(a, b, p), d2 = o(a, b, q), d3 = o(p, q, a), d4 = o(p, q, b);
    return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
  }
  L.murEntre = function (plan, niveau, p, q) {
    var n = 0, P = [p.x, p.y], Q = [q.x, q.y];
    plan.murs.forEach(function (m) { if (m.niveau === niveau && coupe(P, Q, m.a, m.b)) n++; });
    return n;
  };
  L.signal = function (plan, source, point, reglages) {
    var R = reglages || L.REGLAGES_WIFI;
    var etages = Math.abs(parseInt(source.niveau.slice(-1), 10) - parseInt(point.niveau.slice(-1), 10));
    var dh = Math.hypot(point.x - source.x, point.y - source.y), dv = etages * R.hauteurNiveau;
    var murs = L.murEntre(plan, point.niveau, source, point);
    return 100 - 100 * Math.hypot(dh, dv) / R.portee - R.mur * murs - R.plancher * etages;
  };
  L.niveauSignal = function (s, reglages) {
    var R = reglages || L.REGLAGES_WIFI;
    return s >= R.bon ? "bon" : s >= R.faible ? "faible" : "aucun";
  };

  /* ── Géométrie du plan ─────────────────────────────────────────────────── */
  function dansPoly(x, y, poly) {
    var c = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
  }
  L.pieceA = function (plan, niveau, x, y) {
    for (var i = 0; i < plan.pieces.length; i++) {
      var p = plan.pieces[i];
      if (p.niveau === niveau && dansPoly(x, y, p.poly)) return p.nom;
    }
    return null;
  };
  function distSegment(x, y, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
    var t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)) : 0;
    return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
  }
  L.contreUnMur = function (plan, niveau, x, y) {
    return plan.murs.some(function (m) { return m.niveau === niveau && distSegment(x, y, m.a, m.b) <= m.ep / 2 + 0.3; });
  };

  /* ── Pose du matériel (§7 mission 1, §16.3) ────────────────────────────── */
  var NOMS = { box: "box Internet", "switch": "commutateur", prise: "prise murale RJ45", repeteur: "répéteur Wi-Fi" };
  L.NOMS_MATERIEL = NOMS;
  L.poserPossible = function (plan, etat, scenario, type, niveau, x, y) {
    if (!L.pieceA(plan, niveau, x, y)) return { ok: false, raison: "Pose-le à l'intérieur de la maison, dans une pièce." };
    var memes = etat.materiel.filter(function (m) { return m.type === type; });
    if ((type === "box" || type === "switch") && memes.length)
      return { ok: false, raison: "Il n'y a qu'un seul " + (type === "box" ? "box Internet" : "commutateur") + " : déplace celui qui est déjà posé." };
    if (type === "repeteur" && memes.length >= scenario.repeteurMax)
      return { ok: false, raison: "Trois répéteurs au plus : déplace-en un plutôt que d'en ajouter." };
    if (type === "prise" && !L.contreUnMur(plan, niveau, x, y))
      return { ok: false, raison: "Une prise murale RJ45 se pose contre un mur." };
    return { ok: true, raison: "" };
  };

  /* ── Chemin d'un appareil jusqu'à Internet (§8 point 1, §16.5) ─────────── */
  function objet(etat, id) { for (var i = 0; i < etat.materiel.length; i++) if (etat.materiel[i].id === id) return etat.materiel[i]; return null; }
  function relies(etat, a, b) {
    return etat.cables.some(function (c) { return (c.de === a && c.vers === b) || (c.de === b && c.vers === a); });
  }
  function ou(plan, o) { return { niveau: o.niveau, x: o.x, y: o.y, piece: o.piece || L.pieceA(plan, o.niveau, o.x, o.y) }; }
  function panne(code, lieu, texte) { return { ok: false, maillons: [], panne: { code: code, ou: lieu, texte: texte } }; }
  L.TEXTES_PANNES = {
    "pas-de-box": "Il n'y a pas de box Internet : rien ne peut sortir de la maison.",
    "box-loin-fibre": "La box n'est pas dans la pièce où arrive la fibre : elle ne reçoit pas Internet.",
    "pas-de-switch": "La prise murale n'est reliée à rien : il manque le commutateur qui réunit les prises.",
    "switch-non-relie": "Le commutateur n'est pas relié à la box : l'information s'arrête là.",
    "pas-de-prise": "Le câble de cet appareil n'arrive à aucune prise murale RJ45.",
    "prise-autre-piece": "Le câble part vers la prise d'une autre pièce : il traverserait les murs.",
    "non-relie": "Cet appareil n'est relié à rien.",
    "repeteur-non-relie": "Ce répéteur n'est pas relié par câble à une prise de sa pièce : il n'a rien à transmettre.",
    "hors-portee": "Ici, le signal Wi-Fi est trop faible : l'appareil ne capte aucune borne.",
    "ascenseur-sans-box-domotique": "L'ascenseur doit être relié à la box domotique, qui reçoit les ordres de la tablette."
  };
  function cheminBox(plan, etat, scenario) {
    var box = etat.materiel.filter(function (m) { return m.type === "box"; })[0];
    if (!box) return panne("pas-de-box", null, L.TEXTES_PANNES["pas-de-box"]);
    if (L.pieceA(plan, box.niveau, box.x, box.y) !== scenario.pieceFibre)
      return panne("box-loin-fibre", ou(plan, box), L.TEXTES_PANNES["box-loin-fibre"]);
    return { ok: true, maillons: [box.id, "fibre"], panne: null };
  }
  function cheminPrise(plan, etat, scenario, prise) {
    var sw = etat.materiel.filter(function (m) { return m.type === "switch"; })[0];
    if (!sw) return panne("pas-de-switch", ou(plan, prise), L.TEXTES_PANNES["pas-de-switch"]);
    var box = etat.materiel.filter(function (m) { return m.type === "box"; })[0];
    if (!box || !relies(etat, sw.id, box.id)) {
      if (!box) return cheminBox(plan, etat, scenario);
      return panne("switch-non-relie", ou(plan, sw), L.TEXTES_PANNES["switch-non-relie"]);
    }
    var b = cheminBox(plan, etat, scenario);
    return b.ok ? { ok: true, maillons: [prise.id, sw.id].concat(b.maillons), panne: null } : b;
  }
  function cheminBorne(plan, etat, scenario, borne) {
    if (borne.type === "box") return cheminBox(plan, etat, scenario);
    var piece = L.pieceA(plan, borne.niveau, borne.x, borne.y);
    var prise = etat.materiel.filter(function (m) {
      return m.type === "prise" && relies(etat, borne.id, m.id) && L.pieceA(plan, m.niveau, m.x, m.y) === piece;
    })[0];
    if (!prise) return panne("repeteur-non-relie", ou(plan, borne), L.TEXTES_PANNES["repeteur-non-relie"]);
    var c = cheminPrise(plan, etat, scenario, prise);
    return c.ok ? { ok: true, maillons: [borne.id].concat(c.maillons), panne: null } : c;
  }
  /* Le Wi-Fi de la maison = la box + les répéteurs : l'appareil se connecte à la meilleure borne qui fonctionne. */
  L.cheminWifi = function (plan, etat, scenario, point) {
    var bornes = etat.materiel.filter(function (m) { return m.type === "box" || m.type === "repeteur"; })
      .map(function (b) { return { b: b, s: L.signal(plan, b, point) }; })
      .filter(function (x) { return L.niveauSignal(x.s) !== "aucun"; })
      .sort(function (u, v) { return v.s - u.s; });
    if (!bornes.length) return panne("hors-portee", { niveau: point.niveau, x: point.x, y: point.y, piece: point.piece || L.pieceA(plan, point.niveau, point.x, point.y) }, L.TEXTES_PANNES["hors-portee"]);
    var premier = null;
    for (var i = 0; i < bornes.length; i++) {
      var c = cheminBorne(plan, etat, scenario, bornes[i].b);
      if (c.ok) { c.signal = bornes[i].s; return c; }
      if (!premier) premier = c;
    }
    return premier;
  };
  L.positionAppareil = function (plan, scenario, id) {
    if (id === "tablette") { var t = scenario.trajet[0]; return { niveau: t.niveau, x: t.x, y: t.y, piece: t.piece }; }
    var a = plan.appareils.filter(function (q) { return q.id === id; })[0];
    return { niveau: a.niveau, x: a.x, y: a.y, piece: a.piece };
  };
  L.chemin = function (plan, etat, scenario, id) {
    var def = scenario.appareils.filter(function (a) { return a.id === id; })[0];
    var pos = L.positionAppareil(plan, scenario, id), lien = etat.liaisons[id];
    if (!lien || !lien.type) return panne("non-relie", pos, L.TEXTES_PANNES["non-relie"]);
    var suite;
    if (def && def.vers) {                                   // ascenseur → box domotique
      if (lien.type !== "filaire" || lien.vers !== def.vers) return panne("ascenseur-sans-box-domotique", pos, L.TEXTES_PANNES["ascenseur-sans-box-domotique"]);
      suite = L.chemin(plan, etat, scenario, def.vers);
    } else if (lien.type === "wifi") {
      suite = L.cheminWifi(plan, etat, scenario, pos);
    } else {
      var prise = lien.vers ? objet(etat, lien.vers) : null;
      if (!prise || prise.type !== "prise") return panne("pas-de-prise", pos, L.TEXTES_PANNES["pas-de-prise"]);
      if (L.pieceA(plan, prise.niveau, prise.x, prise.y) !== pos.piece) return panne("prise-autre-piece", pos, L.TEXTES_PANNES["prise-autre-piece"]);
      suite = cheminPrise(plan, etat, scenario, prise);
    }
    return suite.ok ? { ok: true, maillons: [id].concat(suite.maillons), panne: null, signal: suite.signal } : suite;
  };
  /* Prises posées qui ne servent à rien (le bilan les signale) ; la première prise d'une pièce obligatoire est utile. */
  L.prisesInutiles = function (plan, etat, scenario) {
    var utiles = {};
    Object.keys(etat.liaisons).forEach(function (k) { if (etat.liaisons[k] && etat.liaisons[k].vers) utiles[etat.liaisons[k].vers] = 1; });
    etat.cables.forEach(function (c) { utiles[c.de] = utiles[c.vers] = 1; });
    var vues = {};
    return etat.materiel.filter(function (m) {
      if (m.type !== "prise") return false;
      var piece = L.pieceA(plan, m.niveau, m.x, m.y);
      if (scenario.prisesObligatoires.indexOf(piece) >= 0 && !vues[piece]) { vues[piece] = 1; return false; }
      return !utiles[m.id];
    }).map(function (m) { return m.id; });
  };

  return L;
});
