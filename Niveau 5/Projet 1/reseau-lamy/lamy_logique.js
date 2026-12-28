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

  /* Prise murale : un clic près d'un mur (ou sur le mur) est ramené contre ce mur, du bon côté. Viser une bande de
     30 cm sur un plan de 14 m demandait une précision inutile (dyspraxie, écran tactile) ; il faut toujours viser un mur. */
  L.PORTEE_AIMANT = 0.9;
  L.aimanter = function (plan, niveau, x, y) {
    var ici = L.pieceA(plan, niveau, x, y), essais = [];
    plan.murs.forEach(function (m) {
      if (m.niveau !== niveau) return;
      var dx = m.b[0] - m.a[0], dy = m.b[1] - m.a[1], l = Math.hypot(dx, dy); if (!l) return;
      var t = Math.max(0, Math.min(1, ((x - m.a[0]) * dx + (y - m.a[1]) * dy) / (l * l)));
      var px = m.a[0] + t * dx, py = m.a[1] + t * dy, nx = -dy / l, ny = dx / l, d = Math.hypot(x - px, y - py) - m.ep / 2;
      if (d > L.PORTEE_AIMANT) return;
      var cote = (x - px) * nx + (y - py) * ny >= 0 ? 1 : -1;
      [cote, -cote].forEach(function (c, i) {
        var q = { x: +(px + nx * c * (m.ep / 2 + 0.12)).toFixed(3), y: +(py + ny * c * (m.ep / 2 + 0.12)).toFixed(3) };
        essais.push({ q: q, cout: Math.max(0, d) + i * 0.5 + Math.hypot(q.x - x, q.y - y) * 0.2, piece: L.pieceA(plan, niveau, q.x, q.y) });
      });
    });
    essais = essais.filter(function (e) { return e.piece && (!ici || e.piece === ici) && L.contreUnMur(plan, niveau, e.q.x, e.q.y); })
      .sort(function (a, b) { return a.cout - b.cout; });
    return essais.length ? essais[0].q : { x: x, y: y };
  };

  /* Pose au clavier : point de la pièce le plus « en haut / en bas / à gauche / à droite » (ou le plus central).
     Une prise prend un point réellement contre un mur ; les autres objets un point dégagé des murs (0,5 m) quand il existe.
     Remplace le calcul sur le rectangle englobant, faux pour les pièces en L ou ouvertes (palier, chambre de l'étage). */
  L.pointDePose = function (plan, nomPiece, niveau, type, cote) {
    var p = plan.pieces.filter(function (q) { return q.nom === nomPiece && q.niveau === niveau; })[0];
    if (!p) return null;
    var xs = p.poly.map(function (q) { return q[0]; }), ys = p.poly.map(function (q) { return q[1]; });
    var pts = [], dedans = [];
    for (var x = Math.min.apply(null, xs) + 0.05; x < Math.max.apply(null, xs); x += 0.1)
      for (var y = Math.min.apply(null, ys) + 0.05; y < Math.max.apply(null, ys); y += 0.1)
        if (L.pieceA(plan, niveau, x, y) === nomPiece) dedans.push({ x: +x.toFixed(2), y: +y.toFixed(2) });
    if (!dedans.length) return null;
    var murs = plan.murs.filter(function (m) { return m.niveau === niveau; });
    function dmur(q) { var d = 99; murs.forEach(function (m) { d = Math.min(d, distSegment(q.x, q.y, m.a, m.b) - m.ep / 2); }); return d; }
    if (type === "prise") pts = dedans.filter(function (q) { return L.contreUnMur(plan, niveau, q.x, q.y); });
    else { pts = dedans.filter(function (q) { return dmur(q) >= 0.5; }); if (!pts.length) pts = dedans; }
    if (!pts.length) return null;
    var cx = dedans.reduce(function (s, q) { return s + q.x; }, 0) / dedans.length, cy = dedans.reduce(function (s, q) { return s + q.y; }, 0) / dedans.length;
    var cle = {
      centre: function (q) { return Math.hypot(q.x - cx, q.y - cy); },
      haut: function (q) { return Math.round(q.y * 10) * 1000 + Math.abs(q.x - cx); },
      bas: function (q) { return -Math.round(q.y * 10) * 1000 + Math.abs(q.x - cx); },
      gauche: function (q) { return Math.round(q.x * 10) * 1000 + Math.abs(q.y - cy); },
      droite: function (q) { return -Math.round(q.x * 10) * 1000 + Math.abs(q.y - cy); }
    }[cote] || function (q) { return Math.hypot(q.x - cx, q.y - cy); };
    return pts.reduce(function (best, q) { return cle(q) < cle(best) ? q : best; });
  };

  /* ── Pose du matériel (§7 mission 1, §16.3) ────────────────────────────── */
  var NOMS = { box: "box Internet", "switch": "commutateur", prise: "prise murale RJ45", repeteur: "répéteur Wi-Fi" };
  L.NOMS_MATERIEL = NOMS;
  /* Compteur de la palette : objets posés et maximum autorisé (null = sans limite). */
  L.compteMateriel = function (etat, scenario, type) {
    var max = type === "repeteur" ? scenario.repeteurMax : (type === "box" || type === "switch") ? 1 : null;
    return { poses: etat.materiel.filter(function (m) { return m.type === type; }).length, max: max };
  };
  L.poserPossible = function (plan, etat, scenario, type, niveau, x, y) {
    if (!L.pieceA(plan, niveau, x, y)) {
      var dessous = niveau !== "level0" && L.pieceA(plan, "level0", x, y);
      return { ok: false, raison: dessous
        ? "Il n'y a pas de plancher ici : c'est le vide au-dessus du rez-de-chaussée (" + dessous + "). Posez-le dans une pièce de l'étage."
        : "Posez-le à l'intérieur de la maison, dans une pièce." };
    }
    var memes = etat.materiel.filter(function (m) { return m.type === type; });
    if ((type === "box" || type === "switch") && memes.length)
      return { ok: false, raison: type === "box" ? "Il n'y a qu'une seule box Internet : déplacez celle qui est déjà posée." : "Il n'y a qu'un seul commutateur : déplacez celui qui est déjà posé." };
    if (type === "repeteur" && memes.length >= scenario.repeteurMax) {
      var autre = memes.every(function (m) { return m.niveau !== niveau; });   // tous sur l'autre niveau ?
      return { ok: false, raison: autre
        ? "Les " + scenario.repeteurMax + " répéteurs autorisés sont déjà posés, tous au " + (niveau === "level1" ? "rez-de-chaussée" : "premier étage")
          + ". Retirez-en un (liste « Matériel posé ») pour le poser ici : un seul bien placé suffit par niveau."
        : "Pas plus de " + scenario.repeteurMax + " répéteurs : déplacez-en un plutôt que d'en ajouter." };
    }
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
      if (!premier) { premier = c; premier.borne = bornes[i].b; }   // la borne la plus forte, pour dessiner la chaîne
    }
    return premier;
  };
  /* Bornes posées qui n'émettent rien (répéteur non câblé, ou box / chaîne en panne) — et celles qui émettent. */
  /* Contrôle immédiat (à la validation d'une liaison) : la raison choisie défend-elle la liaison choisie ?
     Ne dit pas quelle liaison est juste : seulement que les deux choix du binôme se contredisent. */
  L.coherence = function (scenario, id, type, justif) {
    var a = scenario.appareils.filter(function (x) { return x.id === id; })[0];
    var s = a && a.suggere ? a.suggere[justif] : null;
    if (!s || !type || s === type) return null;
    return type === "filaire"
      ? "Votre raison décrit un appareil qui se relie sans fil (il bouge, ou il n'a pas de prise près de lui), mais vous avez choisi un câble. Changez la liaison ou la raison."
      : "Votre raison décrit un appareil fixe qui a besoin d'une liaison stable, mais vous avez choisi le Wi-Fi. Changez la liaison ou la raison.";
  };
  L.bornesNonReliees = function (plan, etat, scenario) {
    return etat.materiel.filter(function (m) { return (m.type === "box" || m.type === "repeteur") && !cheminBorne(plan, etat, scenario, m).ok; });
  };
  L.bornesActives = function (plan, etat, scenario) {
    return etat.materiel.filter(function (m) { return (m.type === "box" || m.type === "repeteur") && cheminBorne(plan, etat, scenario, m).ok; });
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
  /* ── Chaîne de liaison, maillon par maillon, pour la montrer à l'élève ──────
     noeuds : { type, nom, id } de l'appareil à Internet ; liens[i] : « cable » ou « wifi » entre i et i + 1 ;
     coupe : indice du lien où l'information s'arrête (-1 : elle passe). */
  L.chaine = function (plan, etat, scenario, id) {
    var def = scenario.appareils.filter(function (a) { return a.id === id; })[0], lien = etat.liaisons[id], c = L.chemin(plan, etat, scenario, id);
    var NOM = { box: "Box Internet", "switch": "Commutateur", prise: "Prise murale", repeteur: "Répéteur Wi-Fi", internet: "Internet", box_domotique: "Box domotique", borne: "Borne Wi-Fi" };
    function n(type, idObj) { return { type: type, nom: NOM[type], id: idObj || null }; }
    var tete = { type: id, nom: nomAppareil(plan, id), id: id }, code = c.ok ? null : c.panne.code;
    function rendre(types, coupes, premierLien) {
      var noeuds = [tete].concat(types.map(function (t) { return n(t); }));
      return { ok: false, code: code, noeuds: noeuds, liens: types.map(function (t, i) { return i ? "cable" : premierLien; }), coupe: coupes[code] || 0 };
    }
    if (!lien || !lien.type) return rendre(["internet"], {}, "cable");
    if (def && def.vers) {
      if (code === "ascenseur-sans-box-domotique") return rendre([def.vers, "internet"], {}, "cable");
      var s = L.chaine(plan, etat, scenario, def.vers);
      return { ok: s.ok, code: s.code, noeuds: [tete].concat(s.noeuds), liens: ["cable"].concat(s.liens), coupe: s.coupe < 0 ? -1 : s.coupe + 1 };
    }
    if (c.ok) {
      var m = c.maillons.slice(1).map(function (k) { var o = objet(etat, k); return o ? n(o.type, o.id) : n("internet"); });
      return { ok: true, code: null, noeuds: [tete].concat(m), liens: m.map(function (x, i) { return i || lien.type !== "wifi" ? "cable" : "wifi"; }), coupe: -1 };
    }
    if (lien.type === "wifi") {
      if (code === "hors-portee") return rendre(["borne", "internet"], {}, "wifi");
      if (c.borne && c.borne.type === "box") return rendre(["box", "internet"], { "box-loin-fibre": 1 }, "wifi");
      return rendre(["repeteur", "prise", "switch", "box", "internet"], { "repeteur-non-relie": 1, "pas-de-switch": 2, "switch-non-relie": 3, "pas-de-box": 3, "box-loin-fibre": 4 }, "wifi");
    }
    return rendre(["prise", "switch", "box", "internet"], { "pas-de-switch": 1, "switch-non-relie": 2, "pas-de-box": 2, "box-loin-fibre": 3 }, "cable");
  };

  /* ── Avancement : ce qui est FAIT, sans dire si c'est juste (le test, mission 4, s'en charge) ── */
  L.avancement = function (plan, etat, scenario) {
    function pose(t, niv) { return etat.materiel.some(function (m) { return m.type === t && (!niv || m.niveau === niv); }); }
    var sw = etat.materiel.filter(function (m) { return m.type === "switch"; })[0], box = etat.materiel.filter(function (m) { return m.type === "box"; })[0];
    var s = etat.securite || {}, r = s.reseaux || {};
    function change(id) { var x = s[id] || {}; return !!(x.identifiants && x.majs); }
    function relie(a) { var l = etat.liaisons[a.id]; return !!(l && l.type && l.justif != null && (l.type === "wifi" || l.vers)); }
    var m1 = [pose("box"), pose("switch"), pose("prise"), pose("repeteur", "level0") && pose("repeteur", "level1")];
    var m3 = [!!(s.wifiProtege && s.mdpRobuste), change("camera"), change("box_domotique"),
      !!s.reseauObjets && scenario.appareils.every(function (a) { return !a.reseau || r[a.id]; })];
    var oui = function (x) { return x; };
    return {
      m1: { etapes: m1, fait: m1.filter(oui).length, total: m1.length },
      m2: { restants: scenario.appareils.filter(function (a) { return !relie(a); }).map(function (a) { return a.id; }),
        fait: scenario.appareils.filter(relie).length, total: scenario.appareils.length,
        commutateur: !!(sw && box && relies(etat, sw.id, box.id)),
        repeteurs: etat.materiel.filter(function (m) { return m.type === "repeteur" && !etat.cables.some(function (c) { return c.de === m.id || c.vers === m.id; }); }).length },
      m3: { etapes: m3, fait: m3.filter(oui).length, total: m3.length }
    };
  };
  /* La prochaine chose à faire, en une phrase : l'élève qui décroche ou revient sait où reprendre. */
  L.prochaineEtape = function (plan, etat, scenario) {
    var a = L.avancement(plan, etat, scenario), k = a.m1.etapes.indexOf(false);
    if (k >= 0) return { mission: "m1", texte: ["Posez la box Internet.", "Posez le commutateur.", "Posez les prises murales RJ45.", "Posez un répéteur Wi-Fi à chaque niveau."][k] };
    if (!a.m2.commutateur) return { mission: "m2", texte: "Reliez le commutateur à la box." };
    if (a.m2.repeteurs) return { mission: "m2", texte: a.m2.repeteurs > 1 ? "Reliez les répéteurs à une prise." : "Reliez le répéteur à une prise." };
    if (a.m2.restants.length) return { mission: "m2", appareil: a.m2.restants[0], texte: a.m2.restants.length > 1 ? "Reliez les appareils : il en reste " + a.m2.restants.length + "." : "Reliez le dernier appareil." };
    if (a.m3.fait < a.m3.total) return { mission: "m3", texte: ["Protégez le Wi-Fi.", "Sécurisez la caméra d'entrée.", "Sécurisez la box domotique.", "Rangez les appareils dans le bon réseau."][a.m3.etapes.indexOf(false)] };
    return { mission: "m4", texte: "Testez votre installation." };
  };

  /* Prises posées qui ne servent à rien (le bilan les signale) ; la première prise d'une pièce obligatoire est utile. */
  L.prisesInutiles = function (plan, etat, scenario) {
    var utiles = {};
    Object.keys(etat.liaisons).forEach(function (k) { if (etat.liaisons[k] && etat.liaisons[k].vers) utiles[etat.liaisons[k].vers] = 1; });
    etat.cables.forEach(function (c) { utiles[c.de] = utiles[c.vers] = 1; });
    // une pièce obligatoire garde une prise « utile » même vide, mais seulement si aucune de ses prises ne sert
    var prises = etat.materiel.filter(function (m) { return m.type === "prise"; });
    var pieceDe = {}, servie = {}, gardee = {};
    prises.forEach(function (m) { pieceDe[m.id] = L.pieceA(plan, m.niveau, m.x, m.y); if (utiles[m.id]) servie[pieceDe[m.id]] = 1; });
    return prises.filter(function (m) {
      if (utiles[m.id]) return false;
      var piece = pieceDe[m.id];
      if (scenario.prisesObligatoires.indexOf(piece) >= 0 && !servie[piece] && !gardee[piece]) { gardee[piece] = 1; return false; }
      return true;
    }).map(function (m) { return m.id; });
  };

  /* ── Sécurité (§7 mission 3) ───────────────────────────────────────────── */
  L.REGLE_MDP = "Au moins 12 caractères, avec au moins une lettre, un chiffre et un caractère spécial (! ? # @ espace…).";
  L.robustesse = function (mdp) {
    var c = Array.from(String(mdp || "").normalize("NFC")), manque = [];   // « é » décomposé = 1 caractère
    if (c.length < 12) manque.push("longueur");
    if (!c.some(function (x) { return /\p{L}/u.test(x); })) manque.push("lettre");
    if (!c.some(function (x) { return /\p{Nd}/u.test(x); })) manque.push("chiffre");
    if (!c.some(function (x) { return !/[\p{L}\p{Nd}]/u.test(x); })) manque.push("special");
    return { ok: !manque.length, manque: manque };
  };
  L.TEXTES_MDP = { longueur: "il est trop court (12 caractères au moins)", lettre: "il manque une lettre",
    chiffre: "il manque un chiffre", special: "il manque un caractère spécial (! ? # @ ou une espace…)" };

  /* ── Contrôle final « fonctionnel en tout point » (§8) ─────────────────── */
  function nomAppareil(plan, id) {
    var a = plan.appareils.filter(function (q) { return q.id === id; })[0];
    return a ? a.nom : id;
  }
  L.pointsWifi = function (plan, scenario) {   // tout ce qui doit capter : appareils sans fil + trajet de la tablette
    var pts = [];
    scenario.appareils.forEach(function (a) {
      if (a.attendu !== "wifi") return;
      if (a.id === "tablette") scenario.trajet.forEach(function (t) { pts.push({ id: "tablette", niveau: t.niveau, x: t.x, y: t.y, piece: t.piece }); });
      else { var p = L.positionAppareil(plan, scenario, a.id); p.id = a.id; pts.push(p); }
    });
    return pts;
  };
  L.controler = function (plan, etat, scenario) {
    var points = [];
    // 1. chemins
    var pannes = scenario.appareils.map(function (a) { var c = L.chemin(plan, etat, scenario, a.id); return { id: a.id, nom: nomAppareil(plan, a.id), r: c }; })
      .filter(function (x) { return !x.r.ok; });
    points.push({ id: "chemins", titre: "Chaque appareil atteint Internet", etat: pannes.length ? "a-revoir" : "valide",
      explication: pannes.length ? pannes.map(function (x) { return x.nom + " : " + x.r.panne.texte; }).join(" ") : "Le chemin de chaque appareil va jusqu'à la box et à la fibre.",
      details: pannes.map(function (x) { return { id: x.id, code: x.r.panne.code, ou: x.r.panne.ou }; }) });
    // 2. signal Wi-Fi (seuls les appareils réglés en Wi-Fi ; « bon » exigé)
    var faibles = L.pointsWifi(plan, scenario).filter(function (p) {
      var lien = etat.liaisons[p.id]; if (!lien || lien.type !== "wifi") return false;
      var c = L.cheminWifi(plan, etat, scenario, p);
      return !c.ok || L.niveauSignal(c.signal) !== "bon";
    }).map(function (p) {
      // un répéteur posé mais non relié donnerait-il un bon signal ? C'est alors la vraie cause.
      var r = L.bornesNonReliees(plan, etat, scenario).filter(function (b) { return L.niveauSignal(L.signal(plan, b, p)) === "bon"; })[0];
      return { id: p.id, piece: p.piece, ou: { niveau: p.niveau, x: p.x, y: p.y }, code: r ? "repeteur-non-relie" : "wifi-faible", repeteur: r ? r.id : null };
    });
    var nonRelies = faibles.filter(function (d) { return d.code === "repeteur-non-relie"; });
    // Rien à juger tant que des appareils ne sont pas reliés : « incomplet », et non « validé » (une maison vide affichait deux points validés).
    var sansLien = scenario.appareils.filter(function (a) { var l = etat.liaisons[a.id]; return !l || !l.type; });
    var wifiAttend = sansLien.some(function (a) { return a.attendu === "wifi"; });
    points.push({ id: "wifi", titre: "Le Wi-Fi est bon partout où il le faut", etat: faibles.length ? "a-revoir" : wifiAttend ? "incomplet" : "valide",
      explication: faibles.length ? "Signal trop faible : " + faibles.map(function (p) { return nomAppareil(plan, p.id) + " (" + p.piece + ")"; }).join(", ") + ". "
        + (nonRelies.length ? "Un répéteur est posé tout près, mais il n'est pas relié par câble à une prise : il n'émet donc rien." : "Rapprochez une borne ou ajoutez un répéteur.")
        : wifiAttend ? "Rien à signaler pour l'instant, mais tous les appareils ne sont pas encore reliés (mission 2)."
        : "Chaque appareil sans fil capte bien, y compris tout au long du trajet de l'enfant.",
      details: nonRelies.concat(faibles.filter(function (d) { return d.code !== "repeteur-non-relie"; })) });
    // 3. type de liaison et justification
    var mal = [];
    scenario.appareils.forEach(function (a) {
      var lien = etat.liaisons[a.id];
      if (!lien || !lien.type) return;                     // déjà compté dans « chemins »
      if (lien.type !== a.attendu) mal.push({ id: a.id, code: "liaison-inadaptee" });
      else if (lien.justif !== a.bonne) mal.push({ id: a.id, code: "justification" });
    });
    points.push({ id: "liaisons", titre: "Chaque liaison est adaptée et justifiée", etat: mal.length ? "a-revoir" : sansLien.length ? "incomplet" : "valide",
      explication: mal.length ? mal.map(function (m) {
        return nomAppareil(plan, m.id) + (m.code === "liaison-inadaptee"
          ? " : cette liaison ne convient pas. Demandez-vous s'il reste à sa place ou s'il se déplace."
          : " : la raison choisie ne correspond pas à cet appareil. Relisez les propositions en pensant à ce qu'il fait.");
      }).join(" ") : sansLien.length ? (sansLien.length === scenario.appareils.length ? "Aucun appareil n'est encore relié (mission 2)."
        : "Les liaisons déjà choisies conviennent. Il reste " + sansLien.length + (sansLien.length > 1 ? " appareils" : " appareil") + " à relier (mission 2).")
        : "Toutes les liaisons sont adaptées et bien justifiées.", details: mal });
    // 4. sécurité
    var s = etat.securite || {}, manques = [];
    if (!s.wifiProtege) manques.push("le Wi-Fi n'est pas protégé");
    else {
      // l'interface ne garde pas le mot de passe (poste partagé) : seulement son résultat
      var rob = s.mdp != null ? L.robustesse(s.mdp) : { ok: !!s.mdpRobuste, manque: s.mdpManque || ["longueur"] };
      if (!rob.ok) manques.push("le mot de passe Wi-Fi n'est pas robuste : " + rob.manque.map(function (m) { return L.TEXTES_MDP[m]; }).join(", "));
    }
    ["camera", "box_domotique"].forEach(function (id) {
      var x = s[id] || {};
      if (!x.identifiants) manques.push(nomAppareil(plan, id) + " garde ses identifiants d'usine (admin / 1234)");
      if (!x.majs) manques.push(nomAppareil(plan, id) + " : mises à jour non activées");
    });
    if (!s.reseauObjets) manques.push("le réseau séparé « Objets connectés » n'est pas activé");
    else scenario.appareils.forEach(function (a) {
      if (a.reseau && (s.reseaux || {})[a.id] !== a.reseau)
        manques.push(nomAppareil(plan, a.id) + (a.reseau === "objets" ? " devrait être rangé avec les objets connectés" : " appartient au réseau de la famille"));
    });
    points.push({ id: "securite", titre: "Le réseau est sécurisé", etat: manques.length ? "a-revoir" : "valide",
      explication: manques.length ? "À revoir : " + manques.join(" ; ") + "." : "Wi-Fi protégé, identifiants changés, mises à jour activées, objets connectés à part.", details: manques });
    // 5. scénario de vie
    var v = L.scenarioDeVie(plan, etat, scenario);
    points.push({ id: "scenario", titre: "L'enfant peut prendre l'ascenseur seul", etat: v.arret ? "a-revoir" : "valide",
      explication: v.arret ? "Le scénario s'arrête à l'étape " + v.arret.etape + " : " + v.arret.explication : "De sa chambre à l'étage, puis le soir : tout fonctionne.", details: v });
    return { fonctionnel: points.every(function (p) { return p.etat === "valide"; }), points: points };
  };

  /* ── État, sauvegarde, aides (§12, §13, §16.8-10) ───────────────────────── */
  L.VERSION_ETAT = 1;
  L.nouvelEtat = function (scenario) {
    var d = JSON.parse(JSON.stringify(scenario.etatDepart || {}));
    return { scenario: scenario.id, binome: { classe: "", noms: "" }, aide: "autonome", essais: 0,
      materiel: d.materiel || [], cables: d.cables || [], liaisons: d.liaisons || {}, securite: d.securite || {} };
  };
  L.serialiser = function (etat) {
    return JSON.stringify({ application: "reseau-lamy", version: L.VERSION_ETAT, enregistre: new Date().toISOString(), etat: etat });
  };
  L.restaurer = function (texte, scenario) {
    var o;
    try { o = JSON.parse(texte); } catch (e) { return { ok: false, message: "Ce fichier n'est pas une sauvegarde du simulateur (il est illisible)." }; }
    if (!o || o.application !== "reseau-lamy" || !o.etat) return { ok: false, message: "Ce fichier n'est pas une sauvegarde du simulateur de la maison LAMY." };
    if (o.etat.scenario !== scenario.id) return { ok: false, message: "Cette sauvegarde appartient à une autre activité (« " + o.etat.scenario + " ») : ouvrez la bonne activité pour la reprendre." };
    /* Fichier abîmé ou modifié à la main : on complète ce qui manque et on écarte ce que le plan ne sait pas dessiner,
       au lieu de laisser la page s'arrêter en plein milieu. */
    var e = o.etat, neuf = L.nouvelEtat(scenario), k;
    for (k in neuf) if (e[k] == null || typeof e[k] !== typeof neuf[k] || Array.isArray(e[k]) !== Array.isArray(neuf[k])) e[k] = neuf[k];
    e.binome = { classe: String(e.binome.classe || ""), noms: String(e.binome.noms || "") };
    if (["autonome", "guide", "accompagne"].indexOf(e.aide) < 0) e.aide = "autonome";
    e.materiel = e.materiel.filter(function (m) { return m && m.id && NOMS[m.type] && /^level[01]$/.test(m.niveau) && isFinite(m.x) && isFinite(m.y); });
    var la = {}; e.materiel.forEach(function (m) { la[m.id] = 1; });
    e.cables = e.cables.filter(function (c) { return c && la[c.de] && la[c.vers]; });
    return { ok: true, etat: e };
  };
  L.indice = function (scenario, code, rang) {
    var l = (scenario.indices || {})[code] || [];
    return l[Math.max(0, Math.min(rang, l.length - 1))] || "";
  };

  /* ── Commandes de la tablette (visite 3D) : un ordre ou une alerte passe si la tablette capte le Wi-Fi
     là où se trouve l'enfant ET si l'appareil visé atteint Internet. Sinon, on dit lequel des deux bloque. */
  L.ordreTablette = function (plan, etat, scenario, pos, id) {
    var lien = etat.liaisons.tablette, piece = L.pieceA(plan, pos.niveau, pos.x, pos.y) || "cet endroit";
    if (!lien || lien.type !== "wifi") return { ok: false, ou: "tablette", code: "non-relie", texte: "la tablette n'est pas réglée en Wi-Fi." };
    var w = L.cheminWifi(plan, etat, scenario, pos);
    if (!w.ok) return { ok: false, ou: "tablette", code: w.panne.code, texte: w.panne.code === "hors-portee"
      ? "la tablette ne capte pas le Wi-Fi ici (" + piece + ")." : "la tablette capte une borne qui n'est pas reliée à Internet : " + w.panne.texte };
    var c = L.chemin(plan, etat, scenario, id);
    if (!c.ok) return { ok: false, ou: "appareil", code: c.panne.code, texte: nomAppareil(plan, id) + " : " + c.panne.texte };
    return { ok: true };
  };

  /* ── Scénario de vie (§8 point 5) : s'arrête là où l'information ne passe plus ── */
  L.scenarioDeVie = function (plan, etat, scenario) {
    function lieu(id) { return scenario.trajet.filter(function (t) { return t.id === id; })[0]; }
    function capte(id) {
      var t = lieu(id), lien = etat.liaisons.tablette;
      if (!lien || lien.type !== "wifi") return { ok: false, code: "non-relie", texte: "La tablette n'est pas réglée en Wi-Fi : elle ne peut rien commander en roulant." };
      var c = L.cheminWifi(plan, etat, scenario, t);
      if (!c.ok) return { ok: false, code: c.panne.code, texte: c.panne.code === "hors-portee"
        ? "la tablette ne capte pas le Wi-Fi " + (t.piece === "Chambre de l'enfant" ? "dans la chambre" : "dans la pièce « " + t.piece + " »") + "."
        : "la tablette capte une borne qui n'est pas reliée à Internet : " + c.panne.texte };
      return { ok: true };
    }
    function appareil(id) {
      var c = L.chemin(plan, etat, scenario, id);
      return c.ok ? { ok: true } : { ok: false, code: c.panne.code, texte: nomAppareil(plan, id) + " ne reçoit pas l'ordre : " + c.panne.texte };
    }
    var ETAPES = [
      { texte: "Depuis sa chambre, l'enfant appelle l'ascenseur avec sa tablette.", tests: [function () { return capte("chambre"); }, function () { return appareil("ascenseur"); }] },
      { texte: "Il traverse le séjour jusqu'au hall, la tablette toujours connectée.", tests: [function () { return capte("sejour"); }] },
      { texte: "Il entre dans la cabine et choisit l'étage.", tests: [function () { return appareil("ascenseur"); }] },
      { texte: "Il sort sur le palier de l'étage.", tests: [function () { return capte("palier"); }] },
      { texte: "Le soir, depuis son lit, il ferme les volets de sa chambre.", tests: [function () { return capte("chambre"); }, function () { return appareil("volet_chambre"); }] },
      { texte: "Il éteint la lumière de sa chambre.", tests: [function () { return appareil("lumiere_chambre"); }] }
    ];
    var etapes = [], arret = null;
    ETAPES.forEach(function (E, i) {
      if (arret) { etapes.push({ n: i + 1, texte: E.texte, ok: false, joue: false }); return; }
      var echec = null;
      for (var k = 0; k < E.tests.length && !echec; k++) { var r = E.tests[k](); if (!r.ok) echec = r; }
      etapes.push({ n: i + 1, texte: E.texte, ok: !echec, joue: true });
      if (echec) arret = { etape: i + 1, code: echec.code, explication: echec.texte };
    });
    return { etapes: etapes, arret: arret };
  };

  return L;
});
