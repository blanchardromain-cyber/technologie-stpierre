/* Simulateur « Réseau de la maison LAMY » — interface 2D (plans, missions, test, bilan).
   Dépend de LAMY_PLAN (maison_plan.js), LAMY_SCENARIOS (scenario_formatif.js), LAMY (lamy_logique.js) et LAMY_ICONES.
   Tout se fait à la souris, au doigt ET au clavier ; aucun envoi au serveur (sauvegarde dans le navigateur et par fichier). */
(function () {
  "use strict";
  var P = window.LAMY_PLAN, SC = window.LAMY_SCENARIOS.formatif, L = window.LAMY, IC = window.LAMY_ICONES;
  var SVGNS = "http://www.w3.org/2000/svg";
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, att, txt) { var e = document.createElement(tag); for (var k in att || {}) e.setAttribute(k, att[k]); if (txt != null) e.textContent = txt; return e; }
  function sv(tag, att, txt) { var e = document.createElementNS(SVGNS, tag); for (var k in att || {}) e.setAttribute(k, att[k]); if (txt != null) e.textContent = txt; return e; }
  function icone(nom, taille) { var s = el("span"); s.innerHTML = IC.html(nom, taille); return s.firstChild; }
  function bouton(texte, quand, classe) { var b = el("button", { type: "button" }, texte); if (classe) b.className = classe; b.addEventListener("click", quand); return b; }
  function liste(x) { return Array.prototype.slice.call(x); }

  var etat = L.nouvelEtat(SC);
  var ui = { niveau: "level0", outil: null, appareil: null, mission: "m1", indices: {}, resultat: null, marque: null, chemin: null,
    selection: null, survol: null, histo: [], zoom: 1, cx: null, cy: null, choixPrise: null };

  /* ── Appareils et matériel ──────────────────────────────────────────────── */
  var TYPES = [
    { type: "box", nom: "Box Internet", court: "Box" }, { type: "switch", nom: "Commutateur (switch)", court: "Switch" },
    { type: "prise", nom: "Prise murale RJ45", court: "RJ45" }, { type: "repeteur", nom: "Répéteur Wi-Fi", court: "Répéteur" }];
  function type(t) { return TYPES.filter(function (x) { return x.type === t; })[0]; }
  function nomType(t) { return type(t).nom; }
  function app(id) { return P.appareils.filter(function (a) { return a.id === id; })[0]; }
  function def(id) { return SC.appareils.filter(function (a) { return a.id === id; })[0]; }
  function objet(id) { return etat.materiel.filter(function (m) { return m.id === id; })[0]; }
  function piece(o) { return L.pieceA(P, o.niveau, o.x, o.y) || "?"; }
  function lieu(o) { return piece(o) + (o.niveau === "level1" ? " (étage)" : ""); }
  function decrire(m) { return nomType(m.type) + " — " + lieu(m); }
  /* « Volet roulant (séjour) » dans « Séjour » : le nom seul suffit, la pièce est écrite dessous. */
  function nomCourt(id) { return app(id).nom.replace(/\s*\((chambre de l'enfant|séjour|salle d'eau|hall|porte d'entrée)\)$/, ""); }
  function pieceApp(id) { return id === "tablette" ? "Suit l'enfant partout" : id === "detecteur_porte" ? "Porte d'entrée" : app(id).piece; }

  /* ── Sauvegarde ─────────────────────────────────────────────────────────── */
  /* Clé de sauvegarde : « Tom et léa » retrouve « Léa et Tom » (ordre, casse, accents, espaces). */
  function normNoms(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
      .split(/\s+et\s+|\s*[,&\/+]\s*/).map(function (x) { return x.trim().replace(/\s+/g, " "); }).filter(Boolean).sort().join("+");
  }
  function cleDe(classe, nomsB) { return "reseau-lamy:" + String(classe || "").trim().toUpperCase().replace(/\s+/g, "") + ":" + normNoms(nomsB); }
  function cle() { return cleDe(etat.binome.classe, etat.binome.noms); }
  /* Garde le focus clavier sur l'élément équivalent quand un bloc est reconstruit. */
  function signature(x) {
    var lab = x.closest("label");
    return [x.tagName, x.type || "", x.name || "", x.type === "radio" ? x.value : "", (lab || x).textContent.trim().slice(0, 60)].join("|");
  }
  function avecFocus(zone, reconstruire) {
    var a = document.activeElement, s = a && zone.contains(a) ? signature(a) : null;
    reconstruire();
    if (!s) return;
    var c = Array.prototype.filter.call(zone.querySelectorAll("input, select, button"), function (x) { return signature(x) === s; })[0];
    if (c) c.focus();
  }
  function sauver() {
    etat.modifie = Date.now();
    try { localStorage.setItem(cle(), L.serialiser(etat)); localStorage.setItem("reseau-lamy:dernier", JSON.stringify({ cle: cle() })); } catch (e) {}
  }
  function message(t, fort) { var m = $("message"); m.textContent = t; m.className = "message" + (fort ? " alerte-m" : ""); }

  /* ── Annuler : chaque action sur le matériel, les câbles ou les liaisons se défait (bouton ou Ctrl + Z) ── */
  function memoriser(quoi) {
    ui.histo.push({ quoi: quoi, etat: JSON.stringify({ materiel: etat.materiel, cables: etat.cables, liaisons: etat.liaisons }) });
    if (ui.histo.length > 40) ui.histo.shift();
    $("b-annuler").disabled = false;
  }
  function annuler() {
    var h = ui.histo.pop(); if (!h) return;
    var e = JSON.parse(h.etat); etat.materiel = e.materiel; etat.cables = e.cables; etat.liaisons = e.liaisons;
    $("b-annuler").disabled = !ui.histo.length;
    ui.marque = ui.chemin = null; if (!objet(ui.selection)) ui.selection = null;
    sauver(); toutMettreAJour(); if (ui.appareil && !$("fiche-appareil").hidden) choisirAppareil(ui.appareil, true);
    message("Annulé : " + h.quoi + ".");
  }

  /* ── Rôles pilote / vérificateur (§2, §11) ──────────────────────────────── */
  function noms() { return (etat.binome.noms || "").split(/\s+et\s+|\s*[,&\/]\s*/i).filter(Boolean); }
  function majRoles(annonce) {
    var n = noms(), p = etat.pilote || 0, z = $("roles"); z.textContent = ""; z.classList.toggle("bandeau", !!annonce);
    if (annonce && n.length > 1) z.appendChild(el("span", { "class": "sr" }, "Changez de rôle ! "));
    // L'annonce s'affiche dans la barre « À faire maintenant » (dans l'en-tête, elle poussait tout le plan vers le bas), puis s'efface.
    clearTimeout(ui.finAnnonce); $("suite-t").textContent = annonce && n.length > 1 ? "Changez de rôle : " + n[p % 2] + " pilote, " + n[(p + 1) % 2] + " vérifie." : "À faire maintenant";
    if (annonce) ui.finAnnonce = setTimeout(function () { majRoles(false); }, 45000);
    [["Pilote", n.length > 1 ? n[p % 2] : "manipule"], ["Vérification", n.length > 1 ? n[(p + 1) % 2] : "relit et valide"]].forEach(function (r) {
      var s = el("span", { "class": "role" }, r[0] + " "); s.appendChild(el("b", {}, r[1])); z.appendChild(s);
    });
  }
  function changerRoles() { etat.pilote = ((etat.pilote || 0) + 1) % 2; majRoles(true); sauver(); }

  /* ── Plan : géométrie fixe (cadre, places des pictogrammes et des noms de pièces) ── */
  var R = 0.47, GAINE = { x0: 11.82, y0: 2.16, x1: 13.83, y1: 4.16 };
  var B = (function () {
    var xs = [], ys = [];
    P.pieces.forEach(function (p) { p.poly.forEach(function (q) { xs.push(q[0]); ys.push(q[1]); }); });
    var b = { x0: Math.min.apply(null, xs) - 0.6, y0: Math.min.apply(null, ys) - 0.3, x1: Math.max.apply(null, xs) + 0.4 };
    // Le bas de la terrasse ne sert à rien au rez-de-chaussée : le couper agrandit tout le reste d'un cinquième.
    return { x0: b.x0, x1: b.x1, y0: b.y0, level0: 11.9, level1: Math.max.apply(null, ys) + 0.35 };
  })();
  function bas(niveau) { return B[niveau || ui.niveau]; }
  /* Certains appareils sont à 30 cm l'un de l'autre (détecteur et caméra de la porte), la tablette est exactement sous le
     plafonnier, et une prise se pose souvent juste derrière son appareil ; la box domotique, fixée au mur du bureau, se dessine côté bureau : on écarte les pictogrammes des appareils (jamais le
     matériel posé par l'élève), avec un trait vers la vraie position. */
  function placer() {
    var pts = P.appareils.map(function (a) { var q = L.positionAppareil(P, SC, a.id); return { id: a.id, niveau: q.niveau, x: q.x + (a.id === "tablette" ? 0.35 : a.id === "box_domotique" ? 0.56 : 0), y: q.y + (a.id === "tablette" ? 0.35 : 0), r: R }; });
    pts.push({ id: "fibre", niveau: P.fibre.niveau, x: P.fibre.x, y: P.fibre.y, r: 0.3, fixe: true });
    etat.materiel.forEach(function (m) { pts.push({ niveau: m.niveau, x: m.x, y: m.y, r: m.type === "prise" ? 0.36 : 0.48, fixe: true }); });
    for (var t = 0; t < 60; t++) pts.forEach(function (a, i) {
      pts.forEach(function (b, j) {
        if (j <= i || a.niveau !== b.niveau || (a.fixe && b.fixe)) return;
        var dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d < 0.02) { dx = -0.02; dy = 0.01; d = 0.022; }
        var manque = a.r + b.r + 0.08 - d; if (manque <= 0) return;
        var ka = a.fixe ? 0 : b.fixe ? 1 : 0.5, kb = 1 - ka;
        a.x -= dx / d * manque * ka; a.y -= dy / d * manque * ka; b.x += dx / d * manque * kb; b.y += dy / d * manque * kb;
      });
    });
    var o = {}; pts.forEach(function (p) { if (p.id) o[p.id] = { x: +p.x.toFixed(2), y: +p.y.toFixed(2), niveau: p.niveau }; }); return o;
  }
  var PLACE = placer(), placeDe = "";
  function majPlaces() { var k = etat.materiel.map(function (m) { return [m.type, m.niveau, m.x, m.y].join(); }).join(";"); if (k !== placeDe) { placeDe = k; PLACE = placer(); } }
  /* Nom de pièce écrit là où il y a de la place : dans la pièce, loin des pictogrammes, sur une ou deux lignes. */
  var ETIQUETTES = P.pieces.map(function (p) {
    var mots = p.nom.split(" "), coupes = [[p.nom]], T = 0.46;
    for (var i = 1; i < mots.length; i++) coupes.push([mots.slice(0, i).join(" "), mots.slice(i).join(" ")]);
    var obst = Object.keys(PLACE).map(function (k) { return PLACE[k]; }).filter(function (o) { return o.niveau === p.niveau; });
    var xs = p.poly.map(function (q) { return q[0]; }), ys = p.poly.map(function (q) { return q[1]; });
    var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.min(Math.max.apply(null, ys), B[p.niveau]), best = null;
    [T, 0.41, 0.36, 0.3].forEach(function (taille, essai) {
      if (best) return;
      coupes.forEach(function (lignes) {
        var w = Math.max.apply(null, lignes.map(function (l) { return l.length; })) * taille * 0.54, h = lignes.length * taille * 1.12;
        for (var x = x0 + w / 2; x <= x1 - w / 2 + 0.01; x += 0.2) for (var y = y0 + h / 2; y <= y1 - h / 2 + 0.01; y += 0.2) {
          var dedans = [[-1, -1], [0, -1], [1, -1], [-1, 1], [0, 1], [1, 1], [0, 0]].every(function (c) { return L.pieceA(P, p.niveau, x + c[0] * (w / 2 + 0.04), y + c[1] * (h / 2 + 0.04)) === p.nom; });
          if (!dedans) continue;
          if (x + w / 2 > GAINE.x0 && y - h / 2 < GAINE.y1 && y + h / 2 > GAINE.y0 && x - w / 2 < GAINE.x1) continue;
          var d = 1.1; obst.forEach(function (o) { d = Math.min(d, Math.hypot(Math.max(0, Math.abs(o.x - x) - w / 2), Math.max(0, Math.abs(o.y - y) - h / 2)) - R); });
          if (d < 0.05 && essai < 3) continue;
          var score = d * 3 - Math.hypot(x - (x0 + x1) / 2, y - (y0 + y1) / 2) * 0.25 - (lignes.length - 1) * 0.6;
          if (!best || score > best.score) best = { score: score, x: x, y: y, lignes: lignes, taille: taille };
        }
      });
    });
    return best && { niveau: p.niveau, x: best.x, y: best.y, lignes: best.lignes, taille: best.taille };
  }).filter(Boolean);
  function sol(nom) { return /Terrasse|Balcon|Porche/.test(nom) ? "#e4eadb" : /Salle d'eau|Salle de bain|WC/.test(nom) ? "#e0edf3" : "#f7f0e3"; }

  function motifs(svg) {
    var d = sv("defs");
    function motif(id, pas, tourne, forme) { var p = sv("pattern", { id: id, width: pas, height: pas, patternUnits: "userSpaceOnUse", patternTransform: tourne ? "rotate(45)" : "" }); forme.forEach(function (f) { p.appendChild(f); }); d.appendChild(p); }
    motif("p-bon", 0.36, false, [sv("rect", { width: 0.36, height: 0.36, fill: "#2b5797", "fill-opacity": 0.16 }), sv("circle", { cx: 0.18, cy: 0.18, r: 0.055, fill: "#2b5797", "fill-opacity": 0.7 })]);
    motif("p-faible", 0.36, true, [sv("rect", { width: 0.36, height: 0.36, fill: "#f0a500", "fill-opacity": 0.2 }), sv("line", { x1: 0.18, y1: 0, x2: 0.18, y2: 0.36, stroke: "#9a5a00", "stroke-width": 0.06, "stroke-opacity": 0.75 })]);
    motif("p-aucun", 0.44, false, [sv("rect", { width: 0.44, height: 0.44, fill: "#7a4250", "fill-opacity": 0.14 }), sv("path", { d: "M.1,.1 L.34,.34 M.34,.1 L.1,.34", stroke: "#6b2f3e", "stroke-width": 0.05, "stroke-opacity": 0.75 })]);
    svg.appendChild(d);
  }
  function versPlan(svg, ev) {
    var pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    var q = pt.matrixTransform(svg.getScreenCTM().inverse()); return { x: q.x, y: q.y };
  }
  function picto(nom, x, y, t, coul) {
    var g = sv("g", { transform: "translate(" + (x - t / 2) + "," + (y - t / 2) + ") scale(" + t / 24 + ")", fill: "none", stroke: coul || "#1b2430", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", "pointer-events": "none" });
    g.innerHTML = IC.dessin(nom); return g;
  }
  function texte(x, y, t, taille, att) { return sv("text", Object.assign({ x: x, y: y, "font-size": taille, "text-anchor": "middle", "class": "halo", fill: "#1b2430", "pointer-events": "none" }, att || {}), t); }
  function formeMateriel(t, x, y, trait) {
    if (t === "box") return sv("rect", Object.assign({ x: x - 0.45, y: y - 0.45, width: 0.9, height: 0.9, rx: 0.2, fill: "#ffdc7a" }, trait));
    if (t === "switch") return sv("rect", Object.assign({ x: x - 0.45, y: y - 0.45, width: 0.9, height: 0.9, rx: 0.06, fill: "#c4dbff" }, trait));
    if (t === "prise") return sv("rect", Object.assign({ x: x - 0.32, y: y - 0.32, width: 0.64, height: 0.64, rx: 0.06, fill: "#fff" }, trait));
    return sv("circle", Object.assign({ cx: x, cy: y, r: 0.46, fill: "#c6ecd0" }, trait));
  }

  /* Nom du matériel : dessous, sinon dessus, à droite ou à gauche — là où il ne recouvre aucun pictogramme. */
  function placeEtiquette(m, niveau) {
    var r = m.type === "prise" ? 0.32 : 0.46, l = type(m.type).court.length * 0.36 * 0.56, best = null;
    var obst = Object.keys(PLACE).map(function (k) { return { x: PLACE[k].x, y: PLACE[k].y, r: k === "fibre" ? 0.2 : R, n: PLACE[k].niveau }; })
      .concat(etat.materiel.filter(function (o) { return o !== m; }).map(function (o) { return { x: o.x, y: o.y, r: o.type === "prise" ? 0.32 : 0.46, n: o.niveau }; }));
    [[0, r + 0.38], [0, -r - 0.12], [r + 0.08 + l / 2, 0.12], [-r - 0.08 - l / 2, 0.12]].forEach(function (d, i) {
      var x = m.x + d[0], y = m.y + d[1], gene = i * 0.1;
      if (y > bas(niveau) - 0.05 || y < B.y0 + 0.42 || x - l / 2 < B.x0 || x + l / 2 > B.x1) gene += 5;
      obst.forEach(function (o) { if (o.n !== niveau) return; gene += Math.max(0, o.r - Math.hypot(Math.max(0, Math.abs(o.x - x) - l / 2), Math.max(0, Math.abs(o.y - (y - 0.12)) - 0.15))) * 3; });
      if (!best || gene < best.gene) best = { gene: gene, x: x, y: y };
    });
    return best;
  }

  /* Structure de la maison : pièces, murs, ouvertures (commune au plan, au bilan et au petit plan de la visite). */
  function dessinerMaison(gP, gM, gT, niveau, zones, noms) {
    P.pieces.filter(function (p) { return p.niveau === niveau; }).forEach(function (p) {
      var zone = zones && zones.indexOf(p.nom) >= 0;
      gP.appendChild(sv("polygon", { points: p.poly.map(function (q) { return q.join(","); }).join(" "), fill: zone ? "#ffeaa8" : sol(p.nom), stroke: zone ? "#d99200" : "#cfc8b8", "stroke-width": zone ? 0.09 : 0.02, "stroke-dasharray": zone ? "0.3 0.18" : "" }));
    });
    var G = GAINE, l = G.x1 - G.x0, h = G.y1 - G.y0;   // gaine de l'ascenseur, au signe habituel des plans : un rectangle barré d'une croix
    gP.appendChild(sv("path", { d: "M" + G.x0 + "," + G.y0 + "h" + l + "v" + h + "h" + -l + "z M" + G.x0 + "," + G.y0 + "l" + l + "," + h + " M" + G.x1 + "," + G.y0 + "l" + -l + "," + h, fill: "#e8e6e0", stroke: "#b3ae9f", "stroke-width": 0.03 }));
    P.murs.filter(function (m) { return m.niveau === niveau; }).forEach(function (m) {
      gM.appendChild(sv("line", { x1: m.a[0], y1: m.a[1], x2: m.b[0], y2: m.b[1], stroke: "#3d4754", "stroke-width": Math.max(0.07, m.ep * (m.exterieur ? 0.95 : 0.85)), "stroke-linecap": "square" }));
    });
    function ouverture(o, coul, ep) {
      var dx = Math.cos(o.angle) * o.l / 2, dy = Math.sin(o.angle) * o.l / 2;
      gM.appendChild(sv("line", { x1: o.x - dx, y1: o.y - dy, x2: o.x + dx, y2: o.y + dy, stroke: coul, "stroke-width": ep }));
    }
    P.portes.filter(function (o) { return o.niveau === niveau; }).forEach(function (o) { ouverture(o, "#f7f0e3", o.nom === "Porte palière ascenseur" ? 0.14 : 0.3); });
    P.fenetres.filter(function (o) { return o.niveau === niveau; }).forEach(function (o) { ouverture(o, "#fff", 0.2); ouverture(o, "#7fb4dd", 0.1); });
    if (!noms) return;
    gT.appendChild(texte((G.x0 + G.x1) / 2, (G.y0 + G.y1) / 2 + 0.12, "Ascenseur", 0.36, { fill: "#4e5a67" }));
    if (niveau === "level1") ["Vide au-dessus", "du séjour"].forEach(function (t, i) { gT.appendChild(texte(4.68, 6.8 + i * 0.42, t, 0.33, { fill: "#6d7b8a" })); });
    ETIQUETTES.filter(function (e) { return e.niveau === niveau; }).forEach(function (e) {
      e.lignes.forEach(function (t, i) { gT.appendChild(texte(e.x, e.y + (i - (e.lignes.length - 1) / 2) * e.taille * 1.12 + e.taille * 0.35, t, e.taille, { fill: "#4e5a67" })); });
    });
  }
  function vue() {
    var w = (B.x1 - B.x0) / ui.zoom, h = (bas() - B.y0) / ui.zoom;
    if (ui.zoom === 1) return [B.x0, B.y0, w, h];
    ui.cx = Math.max(B.x0 + w / 2, Math.min(B.x1 - w / 2, ui.cx)); ui.cy = Math.max(B.y0 + h / 2, Math.min(bas() - h / 2, ui.cy));
    return [ui.cx - w / 2, ui.cy - h / 2, w, h];
  }
  function dessinerNiveau(svg, niveau, options) {
    options = options || {};
    var actif = !options.bilan;
    while (svg.lastChild && svg.lastChild.nodeName !== "title") svg.removeChild(svg.lastChild);
    svg.setAttribute("viewBox", (actif ? vue() : [B.x0, B.y0, B.x1 - B.x0, bas(niveau) - B.y0]).join(" "));
    motifs(svg);
    var gP = sv("g"), gC = sv("g", { "pointer-events": "none" }), gM = sv("g"), gL = sv("g", { "pointer-events": "none" }), gT = sv("g", { "pointer-events": "none" }), gA = sv("g"), gS = sv("g", { "pointer-events": "none" });
    dessinerMaison(gP, gM, gT, niveau, actif ? ui.zones : null, true);   // le bilan imprimé ne garde pas l'aide
    if (options.couverture) dessinerCouverture(gC, niveau);
    if (P.fibre.niveau === niveau) {
      gT.appendChild(sv("rect", { x: P.fibre.x - 0.05, y: P.fibre.y - 0.2, width: 0.4, height: 0.4, rx: 0.05, fill: "#1b2430" }));
      gT.appendChild(sv("circle", { cx: P.fibre.x + 0.15, cy: P.fibre.y, r: 0.08, fill: "#ffd35a" }));
      gT.appendChild(texte(P.fibre.x + 0.47, P.fibre.y + 0.13, "Arrivée fibre", 0.38, { "font-weight": 700, "text-anchor": "start" }));
    }
    // liaisons : câble (trait plein, à angle droit) ou Wi-Fi (pointillés vers la meilleure borne)
    function trait(a, b, wifi, fort) {
      var d = wifi ? "M" + a.x + "," + a.y + " L" + b.x + "," + b.y : "M" + a.x + "," + a.y + " L" + b.x + "," + a.y + " L" + b.x + "," + b.y;
      var att = { d: d, fill: "none", "stroke-linejoin": "round", "stroke-linecap": "round" };
      if (fort) gL.appendChild(sv("path", Object.assign({}, att, { stroke: "#ffc02e", "stroke-width": 0.26 })));
      gL.appendChild(sv("path", Object.assign({}, att, { stroke: wifi ? "#2b5797" : "#3d4754", "stroke-width": wifi ? 0.09 : 0.08, "stroke-dasharray": wifi ? "0.02 0.2" : "" })));
      if (fort) gL.appendChild(sv("path", Object.assign({}, att, { stroke: "#1b2430", "stroke-width": 0.1, "class": "flux" })));
    }
    var chemin = ui.chemin && ui.chemin.ok && actif ? ui.chemin.maillons : [];
    etat.cables.forEach(function (c) {
      var a = objet(c.de), b = objet(c.vers);
      if (a && b && a.niveau === niveau && b.niveau === niveau) trait(a, b, false, chemin.indexOf(a.id) >= 0 && chemin.indexOf(b.id) >= 0);
    });
    Object.keys(etat.liaisons).forEach(function (id) {
      var lien = etat.liaisons[id]; if (!lien || !lien.type || !app(id)) return;
      var pos = PLACE[id]; if (pos.niveau !== niveau) return;
      var k = chemin.indexOf(id), fort = k >= 0;
      if (lien.type === "filaire") {
        var b = lien.vers === "box_domotique" ? PLACE.box_domotique : objet(lien.vers);
        if (b && b.niveau === niveau) trait(pos, b, false, fort);
      } else {
        var c = L.cheminWifi(P, etat, SC, L.positionAppareil(P, SC, id)), borne = c.ok ? objet(c.maillons[0]) : null;
        if (borne && borne.niveau === niveau) trait(pos, borne, true, fort);
      }
    });
    // appareils de la maison : contour plein = relié, contour en tirets = à relier
    P.appareils.forEach(function (a) {
      var pos = PLACE[a.id], vraie = L.positionAppareil(P, SC, a.id); if (pos.niveau !== niveau) return;
      if (a.id !== "tablette" && Math.hypot(pos.x - vraie.x, pos.y - vraie.y) > 0.2) { gL.appendChild(sv("line", { x1: vraie.x, y1: vraie.y, x2: pos.x, y2: pos.y, stroke: "#51606f", "stroke-width": 0.05 })); gL.appendChild(sv("circle", { cx: vraie.x, cy: vraie.y, r: 0.09, fill: "#51606f" })); }
      var lien = etat.liaisons[a.id], relie = lien && lien.type, sel = actif && (ui.appareil === a.id || ui.survol === a.id);
      var g = sv("g", { "class": "appareil", "data-id": a.id });
      g.appendChild(sv("circle", { cx: pos.x, cy: pos.y, r: R, fill: sel ? "#fff1c2" : "#fff", stroke: sel ? "#d99200" : "#2b5797", "stroke-width": sel ? 0.13 : 0.06, "stroke-dasharray": relie || sel ? "" : "0.16 0.12" }));
      g.appendChild(picto(a.id, pos.x, pos.y, 0.6, "#1d3f70"));
      g.appendChild(sv("title", {}, a.nom + (relie ? " — relié" : " — à relier")));
      if (actif) g.addEventListener("click", function (ev) { if (ui.outil || ui.glisse) return; ev.stopPropagation(); ouvrirMission("m2"); choisirAppareil(a.id); });
      gA.appendChild(g);
    });
    // trajet de l'enfant, avec le signal reçu à chaque endroit, quand on règle sa tablette
    if (actif && ui.appareil === "tablette") SC.trajet.filter(function (t) { return t.niveau === niveau; }).forEach(function (t) {
      var c = L.cheminWifi(P, etat, SC, t), mot = c.ok ? "signal " + L.niveauSignal(c.signal) : c.panne.code === "hors-portee" ? "aucun signal" : "borne sans Internet";
      if (t.id !== "chambre") { gS.appendChild(sv("circle", { cx: t.x, cy: t.y, r: 0.3, fill: "#fff1c2", stroke: "#d99200", "stroke-width": 0.07 })); gS.appendChild(picto("tablette", t.x, t.y, 0.4)); }
      gS.appendChild(texte(t.x, t.y + (t.id === "chambre" ? 1.25 : 0.72), (c.ok && L.niveauSignal(c.signal) === "bon" ? "✔ " : "✖ ") + mot, 0.36, { "font-weight": 700 }));
    });
    // matériel posé
    etat.materiel.filter(function (m) { return m.niveau === niveau; }).forEach(function (m) {
      var g = sv("g", { "class": "materiel", "data-id": m.id });
      var surl = chemin.indexOf(m.id) >= 0, sel = actif && (ui.selection === m.id || ui.survol === m.id);
      g.appendChild(formeMateriel(m.type, m.x, m.y, { stroke: sel ? "#d99200" : "#1b2430", "stroke-width": sel ? 0.14 : surl ? 0.11 : 0.06 }));
      g.appendChild(picto(m.type, m.x, m.y, m.type === "prise" ? 0.46 : 0.62));
      var ou = placeEtiquette(m, niveau); g.appendChild(texte(ou.x, ou.y, type(m.type).court, 0.36, { "font-weight": 600 }));
      g.appendChild(sv("title", {}, decrire(m) + (actif ? " — glissez pour déplacer" : "")));
      if (actif) brancherDeplacement(g, m);
      gA.appendChild(g);
    });
    if (ui.marque && ui.marque.niveau === niveau && actif) {
      var k = ui.marque, haut = k.y > B.y0 + 1.6;
      gS.appendChild(sv("circle", { cx: k.x, cy: k.y, r: 0.8, fill: "none", stroke: "#fff", "stroke-width": 0.24 }));
      gS.appendChild(sv("circle", { cx: k.x, cy: k.y, r: 0.8, fill: "none", stroke: "#9a3d12", "stroke-width": 0.12, "stroke-dasharray": "0.24 0.14" }));
      gS.appendChild(texte(Math.max(B.x0 + 1.8, Math.min(B.x1 - 1.8, k.x)), k.y + (haut ? -1 : 1.35), k.texte || "Ici", 0.44, { "font-weight": 700, fill: "#9a3d12" }));
    }
    [gP, gC, gM, gL, gT, gA, gS].forEach(function (g) { svg.appendChild(g); });
    if (actif) { ui.gC = gC; ui.gS = gS; ui.fantome = null; svg.setAttribute("class", (ui.outil ? "pose " : "") + (ui.zoom > 1 ? "zoome" : "")); }
    svg.querySelector("title").textContent = "Plan " + (niveau === "level0" ? "du rez-de-chaussée" : "de l'étage") + " avec le matériel posé";
  }
  /* Couverture : cases de 25 cm, regroupées par bandes de même signal (dix fois moins d'éléments à dessiner). */
  function signalEn(bornes, niveau, x, y) { var s = -999, pt = { niveau: niveau, x: x, y: y }; bornes.forEach(function (b) { s = Math.max(s, L.signal(P, b, pt)); }); return s; }
  function dessinerCouverture(g, niveau) {
    var bornes = L.bornesActives(P, etat, SC), pas = 0.25; g.textContent = "";   // une borne non reliée n'émet rien
    for (var y = Math.floor(B.y0 / pas) * pas; y < bas(niveau); y += pas) {
      var debut = null, sorte = null;
      for (var x = Math.floor(B.x0 / pas) * pas; x < B.x1 + pas; x += pas) {
        var n = L.pieceA(P, niveau, x + pas / 2, y + pas / 2) ? L.niveauSignal(signalEn(bornes, niveau, x + pas / 2, y + pas / 2)) : null;
        if (n === sorte) continue;
        if (sorte) g.appendChild(sv("rect", { x: debut, y: y, width: x - debut, height: pas, fill: "url(#p-" + sorte + ")" }));
        debut = x; sorte = n;
      }
    }
  }
  function dessiner() {
    majPlaces();
    dessinerNiveau($("plan"), ui.niveau, { couverture: $("couverture").checked });
    var lg = $("legende"), items = [["Câble", "<path d='M1 6h24' stroke='#3d4754' stroke-width='3'/>"], ["Wi-Fi", "<path d='M2 6h24' stroke='#2b5797' stroke-width='3.5' stroke-linecap='round' stroke-dasharray='.1 6'/>"]];
    if ($("couverture").checked) items = items.concat([["Signal bon", "<rect width='26' height='12' fill='#d5deec'/><path d='M4 6h20' stroke='#2b5797' stroke-width='3.5' stroke-linecap='round' stroke-dasharray='.1 6'/>"],
      ["Signal faible", "<rect width='26' height='12' fill='#fbe6b8'/><path d='M2 12L14 0M9 12L21 0M16 12L28 0' stroke='#9a5a00' stroke-width='1.8'/>"],
      ["Aucun signal", "<rect width='26' height='12' fill='#e6dadd'/><path d='M3 3l6 6M9 3l-6 6M16 3l6 6M22 3l-6 6' stroke='#6b2f3e' stroke-width='1.5'/>"]]);
    lg.innerHTML = items.map(function (i) { return "<span><svg width='26' height='12' aria-hidden='true'>" + i[1] + "</svg>" + i[0] + "</span>"; }).join("");
    $("z-moins").disabled = ui.zoom === 1; $("z-tout").hidden = ui.zoom === 1; $("z-plus").disabled = ui.zoom >= 4;
    barreSelection();
  }
  function zoomer(k, autour) {
    var v = vue(), z = Math.max(1, Math.min(4, ui.zoom * k)); if (z === ui.zoom) return;
    var a = autour || ui.marque || objet(ui.selection) || (ui.appareil && PLACE[ui.appareil]) || { x: v[0] + v[2] / 2, y: v[1] + v[3] / 2 };
    var fx = autour ? (a.x - v[0]) / v[2] : 0.5, fy = autour ? (a.y - v[1]) / v[3] : 0.5;
    ui.zoom = z < 1.05 ? 1 : z;
    var w = (B.x1 - B.x0) / ui.zoom, h = (bas() - B.y0) / ui.zoom; ui.cx = a.x + (0.5 - fx) * w; ui.cy = a.y + (0.5 - fy) * h;
    dessiner();
  }

  /* ── Mission 1 : pose (souris, doigt, glisser-déposer, clavier) ─────────── */
  function nouvelId(t) { var n = 1; while (objet(t + n)) n++; return t + n; }
  function pointPose(t, x, y) { return t === "prise" ? L.aimanter(P, ui.niveau, x, y) : { x: x, y: y }; }
  function poser(t, niveau, x, y, sauf) {
    var copie = { materiel: etat.materiel.filter(function (m) { return m.id !== sauf; }) };
    var r = L.poserPossible(P, copie, SC, t, niveau, x, y);
    if (!r.ok) { ui.marque = { niveau: niveau, x: x, y: y, texte: "impossible ici" }; dessiner(); $("mesure").hidden = true; message(r.raison, true); return false; }   // refus visible à l'endroit du clic
    ui.marque = null; ui.chemin = null;
    if (sauf) {
      memoriser("déplacement (" + nomType(t) + ")");
      var o = objet(sauf); o.x = +x.toFixed(2); o.y = +y.toFixed(2); o.niveau = niveau; ui.selection = sauf; message("Déplacé : " + decrire(o) + ".");
    } else {
      memoriser("pose (" + nomType(t) + ")");
      var m = { id: nouvelId(t), type: t, niveau: niveau, x: +x.toFixed(2), y: +y.toFixed(2) };
      etat.materiel.push(m); ui.selection = m.id; message("Posé : " + decrire(m) + ".");
      var c = L.compteMateriel(etat, SC, t);
      if (ui.outil === t && c.max && c.poses >= c.max) choisirOutil(null);   // plus rien à poser : l'outil se range tout seul
    }
    sauver(); toutMettreAJour(); return true;
  }
  function retirer(id) {
    var m = objet(id); if (!m) return;
    memoriser("retrait (" + nomType(m.type) + ")"); var d = decrire(m);
    etat.materiel = etat.materiel.filter(function (x) { return x.id !== id; });
    etat.cables = etat.cables.filter(function (c) { return c.de !== id && c.vers !== id; });
    Object.keys(etat.liaisons).forEach(function (k) { if (etat.liaisons[k] && etat.liaisons[k].vers === id) etat.liaisons[k].vers = null; });
    ui.selection = ui.survol = ui.marque = ui.chemin = null; sauver(); toutMettreAJour();
    if (ui.appareil && !$("fiche-appareil").hidden) choisirAppareil(ui.appareil, true);   // la fiche ouverte ne garde pas une prise disparue
    message("Retiré : " + d + ". Une erreur ? Bouton « Annuler ».");
  }
  function brancherDeplacement(g, m) {
    g.addEventListener("pointerdown", function (ev) {
      if (ev.button) return; ev.preventDefault(); ev.stopPropagation();
      var svg = $("plan"), d0 = versPlan(svg, ev), bouge = false, dernier = null, attente = 0; g.setPointerCapture(ev.pointerId);
      function suivre(e2) {
        var q = versPlan(svg, e2); if (!bouge && Math.hypot(q.x - d0.x, q.y - d0.y) < 0.18) return;
        bouge = ui.glisse = true; var c = pointPose(m.type, m.x + q.x - d0.x, m.y + q.y - d0.y); dernier = c;
        g.setAttribute("transform", "translate(" + (c.x - m.x) + "," + (c.y - m.y) + ")");
        var ok = L.poserPossible(P, { materiel: etat.materiel.filter(function (x) { return x.id !== m.id; }) }, SC, m.type, ui.niveau, c.x, c.y).ok;
        g.style.opacity = ok ? 1 : 0.45; mesurer(e2, c, ok ? L.pieceA(P, ui.niveau, c.x, c.y) : "impossible ici");
        if ($("couverture").checked && (m.type === "box" || m.type === "repeteur") && Date.now() - attente > 90) {   // la carte suit la borne : on voit l'effet avant de lâcher
          attente = Date.now(); var x = m.x, y = m.y; m.x = c.x; m.y = c.y; dessinerCouverture(ui.gC, ui.niveau); m.x = x; m.y = y;
        }
      }
      function fin(e2) {
        g.removeEventListener("pointermove", suivre); g.removeEventListener("pointerup", fin); g.removeEventListener("pointercancel", fin); $("mesure").hidden = true;
        setTimeout(function () { ui.glisse = false; }, 0);
        if (bouge && dernier && e2.type === "pointerup") { poser(m.type, ui.niveau, dernier.x, dernier.y, m.id); return; }
        if (ui.choixPrise && m.type === "prise") { ui.choixPrise(m.id); return; }
        ui.selection = ui.selection === m.id && !bouge ? null : m.id; ui.marque = null; dessiner(); listeMateriel();
        if (ui.selection) message(decrire(m) + ". Glissez-le pour le déplacer.");
      }
      g.addEventListener("pointermove", suivre); g.addEventListener("pointerup", fin); g.addEventListener("pointercancel", fin);
    });
  }
  /* Actions sur l'objet choisi, à côté du message : pas besoin de le retrouver dans la liste. */
  function barreSelection() {
    var z = $("plan-sel"), m = objet(ui.selection); z.textContent = ""; z.hidden = !m; if (!m) return;
    if (m.type !== "prise") z.appendChild(bouton("Câbles", function () { ouvrirMission("m2"); fermerFiche(); var c = $("cables-materiel"); c.scrollIntoView({ block: "center" }); var f = c.querySelector("select, button"); if (f) f.focus(); }));
    z.appendChild(bouton("Retirer", function () { retirer(m.id); }));
  }
  /* Bulle près du pointeur : la pièce survolée pendant la pose, ou le signal sous le pointeur quand la carte est affichée. */
  function mesurer(ev, q, texteLibre) {
    var b = $("mesure"), cadre = b.parentNode.getBoundingClientRect(), t = texteLibre;
    if (t == null && $("couverture").checked) {
      var p = L.pieceA(P, ui.niveau, q.x, q.y);
      if (p) t = p + " : " + { bon: "signal bon", faible: "signal faible", aucun: "aucun signal" }[L.niveauSignal(signalEn(L.bornesActives(P, etat, SC), ui.niveau, q.x, q.y))];
    }
    b.hidden = !t; if (!t) return; b.textContent = t;
    var k = cadre.width / (b.parentNode.offsetWidth || 1), x = (ev.clientX - cadre.left) / k + 16, y = (ev.clientY - cadre.top) / k - 34;
    b.style.transform = "translate(" + Math.max(4, Math.min(b.parentNode.offsetWidth - b.offsetWidth - 4, x)) + "px," + Math.max(4, y) + "px)";
  }
  function survolerPlan(ev) {
    if (ui.glisse || ev.target.closest(".materiel")) return;
    var svg = $("plan"), q = versPlan(svg, ev);
    if (!ui.outil) { mesurer(ev, q); return; }
    var c = pointPose(ui.outil, q.x, q.y), ok = L.poserPossible(P, etat, SC, ui.outil, ui.niveau, c.x, c.y).ok;   // aperçu de l'objet avant de cliquer
    if (ui.fantome) ui.fantome.remove();
    ui.fantome = sv("g", { opacity: ok ? 0.85 : 0.4, "pointer-events": "none" });
    ui.fantome.appendChild(formeMateriel(ui.outil, c.x, c.y, { stroke: ok ? "#17693b" : "#9a3d12", "stroke-width": 0.12, "stroke-dasharray": ok ? "" : "0.16 0.12" }));
    ui.fantome.appendChild(picto(ui.outil, c.x, c.y, ui.outil === "prise" ? 0.46 : 0.62)); ui.gS.appendChild(ui.fantome);
    mesurer(ev, q, ok ? L.pieceA(P, ui.niveau, c.x, c.y) : "impossible ici");
  }
  function sortirPlan() { $("mesure").hidden = true; if (ui.fantome) { ui.fantome.remove(); ui.fantome = null; } }
  function zonesGuidees(t) {
    if (etat.aide === "autonome" || !t) return null;
    if (t === "box" || t === "switch") return [SC.pieceFibre];
    if (t === "prise") return SC.prisesObligatoires.concat(["Palier"]);
    var actives = L.bornesActives(P, etat, SC);
    return P.pieces.filter(function (p) {
      if (p.niveau !== ui.niveau) return false;
      var xs = p.poly.map(function (q) { return q[0]; }), ys = p.poly.map(function (q) { return q[1]; });
      return L.niveauSignal(signalEn(actives, p.niveau, (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2)) !== "bon";
    }).map(function (p) { return p.nom; });
  }
  function choisirOutil(t) {
    ui.outil = ui.outil === t ? null : t; ui.marque = null; if (ui.outil) ui.selection = null;
    liste($("palette").children).forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.type === ui.outil)); });
    ui.zones = zonesGuidees(ui.outil);
    if (ui.outil) message("Cliquez sur le plan pour poser : " + nomType(ui.outil) + (ui.outil === "prise" ? ", près d'un mur" : "") + (ui.zones ? ". Les pièces possibles sont surlignées en jaune." : "."));
    else if (/^Cliquez sur le plan/.test($("message").textContent)) message("");
    var sel = $("pk-type"); if (sel && ui.outil && sel.value !== ui.outil) { sel.value = ui.outil; sel.dispatchEvent(new Event("change")); }
    dessiner();
  }
  function construirePalette() {
    var p = $("palette");
    TYPES.forEach(function (t) {
      var b = el("button", { type: "button", "data-type": t.type, draggable: "true", "aria-pressed": "false" });
      var s = el("span", { "class": "pastille " + t.type }); s.appendChild(icone(t.type, 24)); b.appendChild(s);
      b.appendChild(el("span", {}, t.nom)); b.appendChild(el("span", { "class": "compte", "data-compte": t.type }));   // « 2/3 » : posés / maximum
      b.addEventListener("click", function () { choisirOutil(t.type); });
      b.addEventListener("dragstart", function (ev) { ev.dataTransfer.setData("text/plain", t.type); });
      p.appendChild(b);
    });
    var svg = $("plan");
    svg.addEventListener("click", function (ev) {
      if (ui.glisse || ev.target.closest(".materiel")) return;
      if (!ui.outil) { if (ui.selection || ui.marque) { ui.selection = ui.marque = null; dessiner(); listeMateriel(); } return; }
      var q = versPlan(svg, ev), c = pointPose(ui.outil, q.x, q.y); poser(ui.outil, ui.niveau, c.x, c.y);
    });
    svg.addEventListener("pointermove", survolerPlan); svg.addEventListener("pointerleave", sortirPlan);
    svg.addEventListener("wheel", function (ev) { if (ev.ctrlKey || Math.abs(ev.deltaY) < 2) return; if (ui.zoom === 1 && ev.deltaY > 0) return; ev.preventDefault(); zoomer(ev.deltaY < 0 ? 1.25 : 0.8, versPlan(svg, ev)); }, { passive: false });
    svg.addEventListener("pointerdown", function (ev) {   // plan agrandi : on le fait glisser par le fond
      if (ui.zoom === 1 || ui.outil || ev.button || ev.target.closest(".materiel, .appareil")) return;
      var x = ev.clientX, y = ev.clientY, cx = ui.cx, cy = ui.cy, k = svg.getScreenCTM().a;
      function suivre(e2) { if (!ui.glisse && Math.hypot(e2.clientX - x, e2.clientY - y) < 5) return; ui.glisse = true; ui.cx = cx - (e2.clientX - x) / k; ui.cy = cy - (e2.clientY - y) / k; svg.setAttribute("viewBox", vue().join(" ")); }
      function fin() { removeEventListener("pointermove", suivre); removeEventListener("pointerup", fin); removeEventListener("pointercancel", fin); setTimeout(function () { ui.glisse = false; }, 0); }
      addEventListener("pointermove", suivre); addEventListener("pointerup", fin); addEventListener("pointercancel", fin);
    });
    svg.addEventListener("dragover", function (ev) { ev.preventDefault(); });
    svg.addEventListener("drop", function (ev) { ev.preventDefault(); var t = ev.dataTransfer.getData("text/plain"); if (type(t)) { var q = versPlan(svg, ev), c = pointPose(t, q.x, q.y); poser(t, ui.niveau, c.x, c.y); } });
    // pose au clavier : objet → pièce → emplacement
    var f = $("pose-clavier");
    var lt = el("label", {}, "Objet "), st = el("select", { id: "pk-type" });
    TYPES.forEach(function (t) { st.appendChild(el("option", { value: t.type }, t.nom)); }); lt.appendChild(st);
    var lp = el("label", {}, "Pièce "), sp = el("select", { id: "pk-piece" });
    P.pieces.forEach(function (p, i) { sp.appendChild(el("option", { value: i }, p.nom + (p.niveau === "level1" ? " (étage)" : ""))); }); lp.appendChild(sp);
    var le = el("label", {}, "Emplacement "), se = el("select", { id: "pk-lieu" }); le.appendChild(se);
    function lieux() {
      se.textContent = "";
      (st.value === "prise" ? ["contre le mur du haut du plan", "contre le mur du bas du plan", "contre le mur de gauche", "contre le mur de droite"] : ["au centre de la pièce", "côté haut du plan", "côté bas du plan", "côté gauche", "côté droit"])
        .forEach(function (t, i) { se.appendChild(el("option", { value: i }, t)); });
    }
    st.addEventListener("change", lieux); lieux();
    var bp = bouton("Poser", function () {
      var p = P.pieces[+sp.value], i = +se.value;
      var cote = st.value === "prise" ? ["haut", "bas", "gauche", "droite"][i] : ["centre", "haut", "bas", "gauche", "droite"][i];
      var q = L.pointDePose(P, p.nom, p.niveau, st.value, cote);   // vrai point de mur (pièces en L, palier ouvert)
      montrerNiveau(p.niveau);
      if (!q) { message("Aucun mur où poser une prise dans cette pièce : choisissez une autre pièce.", true); return; }
      poser(st.value, p.niveau, q.x, q.y);
    }, "primaire");
    [lt, lp, le, bp].forEach(function (x) { f.appendChild(x); });
  }
  function majCompteurs() {
    liste(document.querySelectorAll("#palette .compte")).forEach(function (s) {
      var c = L.compteMateriel(etat, SC, s.dataset.compte);
      s.textContent = c.max ? c.poses + "/" + c.max : c.poses ? String(c.poses) : "";
      s.title = c.poses + " posé" + (c.poses > 1 ? "s" : "") + (c.max ? " sur " + c.max + " autorisé" + (c.max > 1 ? "s" : "") : "");
      s.closest("button").classList.toggle("plein", !!c.max && c.poses >= c.max);
    });
  }
  function survolable(li, id) {   // passer sur une ligne montre l'objet sur le plan
    li.addEventListener("mouseenter", function () { ui.survol = id; dessiner(); });
    li.addEventListener("mouseleave", function () { if (ui.survol === id) { ui.survol = null; dessiner(); } });
  }
  function listeMateriel() {
    majCompteurs();
    var ul = $("liste-materiel"); ul.textContent = "";
    if (!etat.materiel.length) { ul.appendChild(el("li", { "class": "vide" }, "Rien n'est encore posé.")); return; }
    var ordre = TYPES.map(function (t) { return t.type; });
    etat.materiel.slice().sort(function (a, b) { return ordre.indexOf(a.type) - ordre.indexOf(b.type); }).forEach(function (m) {
      var li = el("li", { "class": ui.selection === m.id ? "actif" : "" });
      var b = bouton("", function () { ui.selection = m.id; ui.marque = null; montrerNiveau(m.niveau); listeMateriel(); message(decrire(m) + ". Glissez-le sur le plan pour le déplacer."); }, "ouvrir");
      b.appendChild(icone(m.type)); var s = el("span"); s.appendChild(el("b", {}, nomType(m.type))); s.appendChild(el("small", {}, lieu(m))); b.appendChild(s);
      b.setAttribute("aria-label", "Montrer sur le plan : " + decrire(m));
      var r = bouton("Retirer", function () { retirer(m.id); var suiv = $("liste-materiel").querySelector("button") || $("palette").querySelector("button"); if (suiv) suiv.focus(); });   // focus gardé pour le clavier
      r.setAttribute("aria-label", "Retirer : " + decrire(m));
      li.appendChild(b); li.appendChild(r); if (ui.niveau === m.niveau) survolable(li, m.id); ul.appendChild(li);
    });
  }

  /* ── Mission 2 : câbles du matériel et liaisons des appareils ───────────── */
  function cablesMateriel() { var z = $("cables-materiel"); avecFocus(z, function () { cablesMateriel0(z); }); }
  function cablesMateriel0(z) {
    z.textContent = "";
    var sw = etat.materiel.filter(function (m) { return m.type === "switch"; })[0], box = etat.materiel.filter(function (m) { return m.type === "box"; })[0];
    var d = el("div", { "class": "cable" }); z.appendChild(d);
    if (!sw || !box) { d.appendChild(el("span", {}, "Posez d'abord la box et le commutateur.")); d.appendChild(bouton("Mission 1", function () { ouvrirMission("m1"); })); }
    else {
      var entre = function (c) { return (c.de === sw.id && c.vers === box.id) || (c.de === box.id && c.vers === sw.id); }, lie = etat.cables.some(entre);
      d.classList.toggle("ok", lie);
      d.appendChild(el("span", {}, "Commutateur – box Internet"));
      d.appendChild(bouton(lie ? "Débrancher" : "Relier par un câble", function () {
        memoriser(lie ? "câble débranché" : "câble commutateur – box"); ui.chemin = null;
        etat.cables = lie ? etat.cables.filter(function (c) { return !entre(c); }) : etat.cables.concat([{ de: sw.id, vers: box.id }]);
        sauver(); toutMettreAJour(); message(lie ? "Câble retiré." : "Commutateur relié à la box.");
        var b = $("cables-materiel").querySelector("button"); if (b) b.focus();
      }));
      d.appendChild(el("span", { "class": "etat" }, lie ? "✔ relié" : "✖ pas relié"));
    }
    etat.materiel.filter(function (m) { return m.type === "repeteur"; }).forEach(function (r) {
      var c = el("div", { "class": "cable" }), lab = el("label"), s = el("select"); lab.appendChild(el("span", {}, decrire(r)));
      s.appendChild(el("option", { value: "" }, "— aucune prise —"));
      etat.materiel.filter(function (m) { return m.type === "prise"; }).forEach(function (pr) { s.appendChild(el("option", { value: pr.id }, "prise — " + lieu(pr))); });
      var act = etat.cables.filter(function (x) { return x.de === r.id; })[0]; s.value = act ? act.vers : "";
      s.addEventListener("change", function () {
        memoriser("câble du répéteur"); ui.chemin = null;
        etat.cables = etat.cables.filter(function (x) { return x.de !== r.id; });
        if (s.value) etat.cables.push({ de: r.id, vers: s.value });
        sauver(); toutMettreAJour(); message(s.value ? "Répéteur relié : prise — " + lieu(objet(s.value)) + "." : "Câble du répéteur retiré.");
      });
      lab.appendChild(s); c.appendChild(lab); c.classList.toggle("ok", !!act);
      c.appendChild(el("span", { "class": "etat" }, act ? "✔ câble branché" : "✖ pas relié")); z.appendChild(c);
    });
  }
  function etatLien(id) {
    var l = etat.liaisons[id];
    if (!l || !l.type) return "à relier";
    if (l.type === "wifi") return "Wi-Fi (pointillés)";
    var o = l.vers === "box_domotique" ? { nom: "box domotique" } : objet(l.vers);
    return "câble → " + (o ? (o.nom || "prise " + piece(o)) : "aucune prise");
  }
  function ordreAppareils() {
    var ordre = SC.appareils.map(function (a) { return a.id; });
    if (etat.aide !== "accompagne") return ordre;   // pas à pas : un appareil à la fois
    var suivant = ordre.filter(function (id) { var l = etat.liaisons[id]; return !l || !l.type || l.justif == null; })[0];
    return ordre.filter(function (id) { var l = etat.liaisons[id]; return (l && l.type && l.justif != null) || id === suivant; });
  }
  function listeAppareils() {
    var ul = $("liste-appareils"), av = L.avancement(P, etat, SC).m2, z = $("avance-m2"); ul.textContent = ""; z.textContent = "";
    z.appendChild(el("span", {}, av.fait + " sur " + av.total + " reliés" + (etat.aide === "accompagne" && av.restants.length ? " : on avance un appareil à la fois" : "")));
    var b0 = el("div", { "class": "barre", "aria-hidden": "true" }), b1 = el("span"); b1.style.width = 100 * av.fait / av.total + "%"; b0.appendChild(b1); z.appendChild(b0);
    ordreAppareils().forEach(function (id) {
      var l = etat.liaisons[id], li = el("li", { "class": ui.appareil === id ? "actif" : "" });
      var b = bouton("", function () { choisirAppareil(id); }, "ouvrir"); b.dataset.id = id;
      b.appendChild(icone(id)); var s = el("span"); s.appendChild(el("b", {}, nomCourt(id))); s.appendChild(el("small", {}, pieceApp(id))); b.appendChild(s);
      var manque = l && l.type === "filaire" && !l.vers;
      b.appendChild(el("span", { "class": "puce etat-lien" + (l && l.type && !manque ? " relie" : "") }, !l || !l.type ? "à relier" : manque ? "prise à choisir" : l.type === "wifi" ? "Wi-Fi" : "câble"));
      li.appendChild(b); survolable(li, id); ul.appendChild(li);
    });
  }
  function fermerFiche() {
    var id = ui.appareil; ui.appareil = ui.chemin = ui.choixPrise = null; $("fiche-appareil").hidden = true; $("m2-liste").hidden = false; dessiner(); listeAppareils();
    var b = id && $("liste-appareils").querySelector('[data-id="' + id + '"]'); if (b) b.focus();
  }
  /* La liaison, maillon par maillon : l'élève voit où passe l'information, et où elle s'arrête. */
  function blocChaine(id) {
    var c = L.chaine(P, etat, SC, id), r = L.chemin(P, etat, SC, id), z = el("div", { "class": "chaine " + (c.ok ? "ok" : "ko") });
    z.appendChild(el("p", {}, c.ok ? "✔ L'information va jusqu'à Internet." : "✖ " + r.panne.texte));
    var ol = el("ol"); z.appendChild(ol);
    c.noeuds.forEach(function (n, i) {
      var li = el("li", { "class": c.coupe >= 0 && i > c.coupe ? "apres" : "" });
      if (i) { var coupe = c.coupe === i - 1, m = el("span", { "class": "maille " + (coupe ? "coupe" : c.coupe >= 0 && i > c.coupe ? "vide" : "m-" + c.liens[i - 1]) }, coupe ? "✖" : ""); m.appendChild(el("span", { "class": "sr" }, coupe ? "coupure" : c.liens[i - 1] === "wifi" ? "Wi-Fi" : "câble")); li.appendChild(m); }
      var g = el("span", { "class": "noeud" }); g.appendChild(icone(n.type, 34)); g.appendChild(document.createTextNode(n.id === id ? nomCourt(id) : n.nom)); li.appendChild(g); ol.appendChild(li);
    });
    if (c.ok && r.signal != null) { var n = L.niveauSignal(r.signal), s = el("span", { "class": "signal " + n }); s.innerHTML = "<i aria-hidden='true'><span></span></i>"; s.appendChild(document.createTextNode("Signal Wi-Fi : " + n)); z.appendChild(s); }
    return z;
  }
  function choisirAppareil(id, sansFocus) {
    ui.appareil = id; ui.selection = ui.marque = ui.survol = null; if (ui.outil) choisirOutil(null);
    var d = def(id), a = app(id), f = $("fiche-appareil"), lien = etat.liaisons[id] || {}, ordre = ordreAppareils(), rang = ordre.indexOf(id);
    f.hidden = false; $("m2-liste").hidden = true; f.textContent = "";
    var nav = el("div", { "class": "fiche-nav" }); nav.appendChild(bouton("← Tous les appareils", fermerFiche, "lien"));
    nav.appendChild(el("span", {}, (SC.appareils.indexOf(d) + 1) + " / " + SC.appareils.length));
    [["Précédent", -1], ["Suivant", 1]].forEach(function (x) { var c = ordre[rang + x[1]], b = bouton(x[1] < 0 ? "‹" : "›", function () { choisirAppareil(c); }); b.setAttribute("aria-label", "Appareil " + x[0].toLowerCase()); b.title = "Appareil " + x[0].toLowerCase(); b.disabled = rang < 0 || !c; nav.appendChild(b); });
    f.appendChild(nav);
    var tete = el("div", { "class": "fiche-tete" }), h = el("h3", { tabindex: "-1" }, nomCourt(id)), dt = el("div"); tete.appendChild(icone(id, 44)); dt.appendChild(h);
    dt.appendChild(el("p", { "class": "petit" }, id === "tablette" ? "Fixée au fauteuil, elle suit l'enfant : chambre, salle d'eau, séjour, palier de l'étage." : "Pièce : " + a.piece + (id === "detecteur_porte" ? " (porte d'entrée)" : ""))); tete.appendChild(dt); f.appendChild(tete);
    if (lien.type) f.appendChild(blocChaine(id));
    var choix = { type: lien.type || null, vers: lien.vers || null, justif: lien.justif != null ? lien.justif : null, fixe: lien.type ? true : null };
    var zl = el("div"), zj = el("div");
    function radio(nom, valeur, coche, titre, quand) { var lab = el("label"), r = el("input", { type: "radio", name: nom, value: valeur }); r.checked = !!coche; r.addEventListener("change", quand); lab.appendChild(r); lab.appendChild(el("span", {}, titre)); return lab; }
    if (etat.aide === "accompagne" && !lien.type) {
      var q = el("fieldset", { "class": "cartes-choix" }), retour = el("p", { "aria-live": "polite" }); q.appendChild(el("legend", {}, "D'abord : cet appareil reste-t-il au même endroit, ou se déplace-t-il ?"));
      [["fixe", "Il reste toujours au même endroit"], ["mobile", "Il se déplace (ou il est loin de toute prise)"]].forEach(function (o) {
        q.appendChild(radio("q-fixe", o[0], false, o[1], function () { choix.fixe = o[0]; retour.textContent = (o[0] === "fixe") === (d.attendu === "filaire") ? "Bonne observation. Choisissez maintenant la liaison." : "Regardez encore où il se trouve et s'il bouge. Vous pouvez quand même essayer une liaison."; rendreLiaison(); }));
      });
      q.appendChild(retour); f.appendChild(q);
    }
    f.appendChild(zl); f.appendChild(zj);
    function refus(t) {   // dit à côté du bouton ET sous le plan
      var al = f.querySelector(".alerte"); if (al) al.remove(); if (!t) return;
      al = el("p", { "class": "alerte", role: "alert" }, t); var bv = zj.querySelector(".valider"); bv.before(al); bv.scrollIntoView({ block: "nearest" }); message(t.replace(/^↻ /, ""), true);
    }
    function rendreLiaison() {
      zl.textContent = ""; zj.textContent = ""; ui.choixPrise = null;
      if (etat.aide === "accompagne" && choix.fixe == null) return;
      var fs = el("fieldset", { "class": "cartes-choix deux" }); fs.appendChild(el("legend", {}, "Quelle liaison ?"));
      [["filaire", "Filaire", "câble RJ45"], ["wifi", "Sans fil", "Wi-Fi"]].forEach(function (o) {
        var lab = radio("q-lien", o[0], choix.type === o[0], "", function () { choix.type = o[0]; avecFocus(f, rendreLiaison); }), s = lab.lastChild; s.appendChild(el("b", {}, o[1])); s.appendChild(document.createTextNode(o[2])); fs.appendChild(lab);
      });
      zl.appendChild(fs);
      if (choix.type === "filaire") {
        var lab = el("label", { "class": "vers" }), s = el("select"), prises = etat.materiel.filter(function (m) { return m.type === "prise"; }); lab.appendChild(el("span", {}, "Le câble arrive à"));
        s.appendChild(el("option", { value: "" }, prises.length ? "— choisir ici, ou cliquer la prise sur le plan —" : "— choisir —"));
        if (id === "ascenseur") s.appendChild(el("option", { value: "box_domotique" }, "la box domotique"));
        prises.forEach(function (pr) { s.appendChild(el("option", { value: pr.id }, "prise RJ45 — " + lieu(pr))); });
        s.value = choix.vers || ""; s.addEventListener("change", function () { choix.vers = s.value || null; });
        ui.choixPrise = function (pid) { choix.vers = pid; s.value = pid; message("Prise choisie : " + lieu(objet(pid)) + "."); };
        lab.appendChild(s); zl.appendChild(lab);
        if (!prises.length && id !== "ascenseur") { var np = el("p", { "class": "alerte" }, "Aucune prise murale n'est posée. "); np.appendChild(bouton("Poser une prise (mission 1)", function () { ouvrirMission("m1"); choisirOutil("prise"); })); zl.appendChild(np); }
      }
      if (!choix.type) return;
      var fj = el("fieldset", { "class": "cartes-choix" }); fj.appendChild(el("legend", {}, "Pourquoi ce choix ?"));
      d.justifs.forEach(function (t, i) { fj.appendChild(radio("q-justif", i, choix.justif === i, t, function () { choix.justif = i; })); });
      zj.appendChild(fj);
      var za = el("div", { "class": "valider" }); zj.appendChild(za);
      za.appendChild(bouton("Valider cette liaison", function () {
        if (choix.type === "filaire" && !choix.vers) { refus("Choisissez la prise où arrive le câble."); return; }
        if (choix.justif == null) { refus("Choisissez aussi la raison de votre choix."); return; }
        var contradiction = L.coherence(SC, id, choix.type, choix.justif);   // contrôle immédiat : liaison et raison se contredisent
        if (contradiction) { refus("↻ " + contradiction); return; }
        memoriser("liaison (" + a.nom + ")");
        etat.liaisons[id] = { type: choix.type, vers: choix.type === "filaire" ? choix.vers : null, justif: choix.justif };
        sauver(); toutMettreAJour();
        var r = L.chemin(P, etat, SC, id), reste = L.avancement(P, etat, SC).m2.restants;
        choisirAppareil(id); $("panneau").scrollTop = 0;
        message(r.ok ? a.nom + " est relié jusqu'à Internet (chemin surligné)." : a.nom + " : " + r.panne.texte, !r.ok);
        var suite = el("div", { "class": "valider" });
        suite.appendChild(reste.length ? bouton("Appareil suivant : " + nomCourt(reste[0]).toLowerCase() + " →", function () { choisirAppareil(reste[0]); }, "primaire") : bouton("Tout est relié : passer à la mission 3 →", function () { ouvrirMission("m3"); }, "primaire"));
        f.querySelector(".chaine").after(suite); suite.firstChild.focus();
      }, "primaire grand"));
    }
    rendreLiaison();
    ui.chemin = lien.type ? L.chemin(P, etat, SC, id) : null;
    montrerNiveau(PLACE[id].niveau); listeAppareils(); listeMateriel();
    if (!sansFocus) { $("panneau").scrollTop = 0; h.focus({ preventScroll: !defile() }); }
  }

  /* ── Mission 3 : sécurité ───────────────────────────────────────────────── */
  function construireSecurite() { var z = $("securite"); avecFocus(z, function () { construireSecurite0(z); }); majAvancement(); }
  function criteres(mdp) {   // les quatre critères se cochent pendant la frappe
    var r = L.robustesse(mdp), ul = el("ul", { "class": "criteres" });
    [["longueur", "12 caractères"], ["lettre", "une lettre"], ["chiffre", "un chiffre"], ["special", "un caractère spécial : ! ? # @ espace"]].forEach(function (c) { var ok = r.manque.indexOf(c[0]) < 0; ul.appendChild(el("li", { "class": ok ? "ok" : "" }, (ok ? "✔ " : "○ ") + c[1])); });
    return ul;
  }
  function construireSecurite0(z) {
    z.textContent = ""; var s = etat.securite, av = L.avancement(P, etat, SC).m3.etapes;
    function bloc(titre, ic, i) {
      var f = el("fieldset", { "class": av[i] ? "fait" : "" }), t = el("div", { "class": "sec-t" }), l = el("legend", { "class": "sr" }, titre);
      t.appendChild(icone(ic)); t.appendChild(el("span", { "aria-hidden": "true" }, titre)); t.appendChild(el("span", { "class": "puce" }, av[i] ? "✔ fait" : "à faire")); f.appendChild(l); f.appendChild(t); z.appendChild(f); return f;
    }
    function caseACocher(t, valeur, quand) {
      var lab = el("label", { "class": "case" }), c = el("input", { type: "checkbox" }); c.checked = !!valeur;
      c.addEventListener("change", function () { quand(c.checked); sauver(); construireSecurite(); });
      lab.appendChild(c); lab.appendChild(el("span", {}, t)); return lab;
    }
    var f1 = bloc("Le Wi-Fi de la maison", "borne", 0);
    f1.appendChild(caseACocher("Protéger le Wi-Fi par un mot de passe", s.wifiProtege, function (v) { s.wifiProtege = v; }));
    if (s.wifiProtege) {
      // Poste partagé : le mot de passe n'est jamais enregistré, seulement le résultat du contrôle.
      delete s.mdp;
      f1.appendChild(el("p", { "class": "petit" }, "Inventez-en un : n'écrivez jamais un vrai mot de passe."));
      var lab = el("label", { "class": "champ" }, "Mot de passe du Wi-Fi "), i = el("input", { type: "text", autocomplete: "off", spellcheck: "false" }), zc = el("div"), t = el("p", { "class": "sr", "aria-live": "polite" });
      if (s.mdpRobuste) zc.appendChild(el("p", {}, "✔ Un mot de passe robuste a été choisi (il n'est pas enregistré, par sécurité)."));
      else zc.appendChild(criteres(""));
      i.addEventListener("input", function () {
        var r = L.robustesse(i.value), avant = s.mdpRobuste; s.mdpRobuste = r.ok; s.mdpManque = r.manque; zc.textContent = ""; zc.appendChild(criteres(i.value)); if (r.ok) zc.appendChild(el("p", {}, "✔ Mot de passe robuste."));
        t.textContent = r.ok ? "Mot de passe robuste." : ""; sauver();
        if (avant !== r.ok) { f1.className = r.ok ? "fait" : ""; f1.querySelector(".puce").textContent = r.ok ? "✔ fait" : "à faire"; majAvancement(); }
      });
      lab.appendChild(i); f1.appendChild(lab); f1.appendChild(zc); f1.appendChild(t);
    }
    ["camera", "box_domotique"].forEach(function (id, k) {
      s[id] = s[id] || {}; var f = bloc(app(id).nom, id, k + 1);
      if (!s[id].identifiants) {
        f.appendChild(el("p", {}, "Identifiants d'usine, connus de tous : admin / 1234."));
        var lab = el("label", { "class": "champ" }, "Nouveau mot de passe "), i = el("input", { type: "text", autocomplete: "off", spellcheck: "false" }), zc = el("div");
        i.addEventListener("input", function () { zc.textContent = ""; if (i.value) zc.appendChild(criteres(i.value)); });
        lab.appendChild(i); f.appendChild(lab); f.appendChild(zc);
        var pb = el("p"); pb.style.margin = "8px 0"; f.appendChild(pb);
        pb.appendChild(bouton("Remplacer les identifiants d'usine", function () {
          var r = L.robustesse(i.value), al = f.querySelector(".alerte"); if (al) al.remove();
          if (!r.ok) { f.insertBefore(el("p", { "class": "alerte", role: "alert" }, "Pas encore robuste : " + r.manque.map(function (m) { return L.TEXTES_MDP[m]; }).join(", ") + "."), pb); i.focus(); return; }
          s[id].identifiants = true; sauver(); construireSecurite(); message("Identifiants remplacés : " + app(id).nom + ".");
        }));
      } else f.appendChild(el("p", {}, "✔ Identifiants d'usine remplacés."));
      f.appendChild(caseACocher("Activer les mises à jour automatiques", s[id].majs, function (v) { s[id].majs = v; }));
    });
    var f3 = bloc("Un réseau à part pour les objets connectés", "internet", 3);
    f3.appendChild(caseACocher("Activer le réseau séparé « Objets connectés »", s.reseauObjets, function (v) { s.reseauObjets = v; }));
    if (s.reseauObjets) {
      s.reseaux = s.reseaux || {};
      f3.appendChild(el("p", { "class": "petit" }, "Rangez chaque appareil : avec la famille, ou avec les objets connectés ?"));
      var zr = el("div", { "class": "reseaux" }); f3.appendChild(zr);
      SC.appareils.filter(function (a) { return a.reseau; }).forEach(function (a) {
        var lig = el("div", { "class": "reseau-l", role: "radiogroup", "aria-label": app(a.id).nom }), n = el("span"); n.appendChild(icone(a.id, 20)); n.appendChild(document.createTextNode(app(a.id).nom)); lig.appendChild(n);
        var duo = el("span", { "class": "duo" });
        [["principal", "Famille"], ["objets", "Objets"]].forEach(function (o) {
          var lab = el("label"), r = el("input", { type: "radio", name: "res-" + a.id, value: o[0] }); r.checked = s.reseaux[a.id] === o[0];
          r.addEventListener("change", function () { s.reseaux[a.id] = o[0]; sauver(); var fait = L.avancement(P, etat, SC).m3.etapes[3]; f3.className = fait ? "fait" : ""; f3.querySelector(".puce").textContent = fait ? "✔ fait" : "à faire"; majAvancement(); });
          lab.appendChild(r); lab.appendChild(document.createTextNode(o[1])); duo.appendChild(lab);
        });
        lig.appendChild(duo); zr.appendChild(lig);
      });
    }
  }

  /* ── Mission 4 : test, indices, résultats ──────────────────────────────── */
  function codeDuPoint(p) {
    if (p.etat !== "a-revoir") return null;
    if (p.id === "wifi") return p.details[0].code || "wifi-faible";
    if (p.id === "securite") return "securite";
    if (p.id === "scenario") return p.details.arret.code === "non-relie" ? "liaison-inadaptee" : p.details.arret.code;
    return p.details[0].code;
  }
  function lieuDuPoint(p) {
    if (p.id === "chemins" || p.id === "wifi") return p.details[0] && p.details[0].ou;
    if (p.id === "liaisons" && p.details[0]) return L.positionAppareil(P, SC, p.details[0].id);
    return null;
  }
  function tester() {
    etat.essais = (etat.essais || 0) + 1; sauver();
    ui.resultat = L.controler(P, etat, SC); afficherResultats();
    var v = $("resultats").firstChild; if (v) v.scrollIntoView({ block: "nearest" });
  }
  function ouvrirDepuisTest(id) { ouvrirMission("m2"); choisirAppareil(id); }
  /* Un point à revoir : une cause par ligne, et les appareils concernés en boutons qui ouvrent leur fiche. */
  function corpsDuPoint(p) {
    var z = el("div");
    if (p.etat !== "a-revoir") { z.appendChild(el("p", {}, p.explication)); return z; }
    if (p.id === "securite") { var ul = el("ul"); p.details.forEach(function (t) { ul.appendChild(el("li", {}, t.charAt(0).toUpperCase() + t.slice(1))); }); z.appendChild(ul); return z; }
    if (p.id === "scenario") { z.appendChild(el("p", {}, "Étape " + p.details.arret.etape + " : " + p.details.arret.explication)); var ol = el("ol", { "class": "etapes-scenario" }); remplirScenario(ol, p.details, true); z.appendChild(ol); return z; }
    var groupes = {}, TXT = { "liaison-inadaptee": "Cette liaison ne convient pas : reste-t-il à sa place, ou se déplace-t-il ?", "justification": "La raison choisie ne correspond pas à cet appareil : relisez les propositions.",
      "wifi-faible": "Signal trop faible : rapprochez une borne ou ajoutez un répéteur." };
    if (p.id === "wifi") TXT["repeteur-non-relie"] = "Un répéteur est posé tout près, mais il n'est pas relié par câble à une prise : il n'émet rien.";
    TXT["non-relie"] = "Pas encore de liaison : ouvrez l'appareil pour en choisir une.";
    p.details.forEach(function (d) { (groupes[d.code] = groupes[d.code] || []).push(d); });
    Object.keys(groupes).forEach(function (code) {
      z.appendChild(el("p", {}, TXT[code] || L.TEXTES_PANNES[code]));
      var ch = el("div", { "class": "puces" });
      groupes[code].forEach(function (d) { var b = bouton("", function () { ouvrirDepuisTest(d.id); }); b.appendChild(icone(d.id, 17)); b.appendChild(document.createTextNode(app(d.id).nom + (d.id === "tablette" && d.piece ? " — " + d.piece : ""))); ch.appendChild(b); });
      z.appendChild(ch);
    });
    return z;
  }
  function afficherResultats() {
    var z = $("resultats"), r = ui.resultat; z.textContent = "";
    $("essais").textContent = etat.essais ? "Essais : " + etat.essais : ""; majAvancement();
    if (!r) return;
    var nb = r.points.filter(function (p) { return p.etat === "valide"; }).length;
    z.appendChild(el("p", { "class": "verdict " + (r.fonctionnel ? "ok" : "ko") }, r.fonctionnel ? "✔ Installation fonctionnelle en tout point. Bravo ! Faites maintenant la visite 3D." : "↻ L'installation n'est pas encore fonctionnelle : " + nb + (nb > 1 ? " points validés" : " point validé") + " sur " + r.points.length + "."));
    var pv = el("div", { "class": "points-v", "aria-hidden": "true" }); r.points.forEach(function (p) { pv.appendChild(el("span", { "class": p.etat })); }); z.appendChild(pv);
    r.points.forEach(function (p) {
      var MOT = { valide: ["✔", "validé"], "a-revoir": ["↻", "à revoir"], incomplet: ["…", "à compléter"] }[p.etat];
      var d = el("div", { "class": "resultat " + p.etat }), t = el("div", { "class": "tete" }), c = el("div", { "class": "corps" });
      t.appendChild(el("span", { "class": "symbole", "aria-hidden": "true" }, MOT[0])); t.appendChild(el("span", {}, p.titre)); t.appendChild(el("span", { "class": "etat" }, MOT[1])); d.appendChild(t); d.appendChild(c); c.appendChild(corpsDuPoint(p));
      var code = codeDuPoint(p);
      if (code) {
        var zi = el("div", { "aria-live": "polite" }), za = el("div", { "class": "actions" }), rang = ui.indices[code] == null ? (etat.aide === "accompagne" ? 0 : -1) : ui.indices[code];
        var montrerIndices = function () { zi.textContent = ""; for (var k = 0; k <= rang; k++) zi.appendChild(el("p", { "class": "indice" }, (k === 2 ? "Solution : " : "Indice " + (k + 1) + " : ") + L.indice(SC, code, k))); };
        montrerIndices();
        if (rang < 2) { var bi = bouton(rang < 0 ? "Un indice" : "Un autre indice", function () { rang = Math.min(2, rang + 1); ui.indices[code] = rang; montrerIndices(); if (rang >= 2) bi.remove(); else bi.textContent = "Un autre indice"; }); za.appendChild(bi); }
        var ou = lieuDuPoint(p);
        if (ou) za.appendChild(bouton("Montrer sur le plan", function () { ui.marque = { niveau: ou.niveau, x: ou.x, y: ou.y, texte: "à revoir ici" }; if (ui.zoom > 1) { ui.cx = ou.x; ui.cy = ou.y; } montrerNiveau(ou.niveau); $("plan").scrollIntoView({ block: "nearest" }); }));
        if (p.id === "securite") za.appendChild(bouton("Ouvrir la mission 3", function () { ouvrirMission("m3"); }));
        c.appendChild(za); c.appendChild(zi);
      }
      z.appendChild(d);
    });
  }

  /* ── Bilan imprimable (§8) ──────────────────────────────────────────────── */
  function montrerVue(v) {   // « plan » (missions), « visite » ou « bilan » : une seule vue à la fois, sur tout l'écran
    document.body.dataset.vue = v; $("visite").hidden = v !== "visite"; $("bilan").hidden = v !== "bilan";
    $("b-bilan").setAttribute("aria-pressed", String(v === "bilan")); if (v !== "bilan") adapterPage();
    if (v !== "visite") window.dispatchEvent(new CustomEvent("lamy:visite-fermee"));
  }
  function bilan() {
    if (document.body.dataset.vue === "bilan") { montrerVue("plan"); return; }
    montrerVue("bilan"); var z = $("bilan"); z.textContent = ""; z.scrollTop = 0;
    var r = L.controler(P, etat, SC), pz = el("p", { "class": "bilan-actions" });
    pz.appendChild(bouton("← Retour au plan", function () { montrerVue("plan"); $("b-bilan").focus(); })); pz.appendChild(bouton("Imprimer le bilan", function () { window.print(); }, "primaire")); z.appendChild(pz);
    z.appendChild(el("h2", {}, "Bilan — Le réseau de la maison LAMY"));
    z.appendChild(el("p", {}, "Binôme : " + (etat.binome.noms || "—") + " · Classe : " + (etat.binome.classe || "—") + " · " + new Date().toLocaleDateString("fr-FR") + " · Essais du test : " + (etat.essais || 0)));
    z.appendChild(el("p", { "class": "verdict " + (r.fonctionnel ? "ok" : "ko") }, r.fonctionnel ? "✔ Installation fonctionnelle en tout point" : "↻ Installation à terminer"));
    var plans = el("div", { "class": "plans page" });
    ["level0", "level1"].forEach(function (n) {
      var fig = el("figure"), s = document.createElementNS(SVGNS, "svg"); s.appendChild(sv("title", {}, "")); dessinerNiveau(s, n, { bilan: true });
      fig.appendChild(s); fig.appendChild(el("figcaption", {}, n === "level0" ? "Rez-de-chaussée" : "Étage")); plans.appendChild(fig);
    });
    z.appendChild(plans);
    function tableau(titre, tetes, lignes, classe) {
      z.appendChild(el("h3", {}, titre)); var t = el("table", classe ? { "class": classe } : {}), th = el("tr"), tete = el("thead"), tb = el("tbody");   // sécable : en-tête répété sur la page suivante
      tetes.forEach(function (h) { th.appendChild(el("th", { scope: "col" }, h)); }); tete.appendChild(th); t.appendChild(tete); t.appendChild(tb);
      lignes.forEach(function (l) { var tr = el("tr"); l.forEach(function (c) { tr.appendChild(el("td", {}, c)); }); tb.appendChild(tr); }); z.appendChild(t);
    }
    tableau("Liaisons et justifications", ["Appareil", "Pièce", "Liaison", "Raison choisie"], SC.appareils.map(function (a) { var l = etat.liaisons[a.id]; return [app(a.id).nom, a.id === "tablette" ? "suit l'enfant" : app(a.id).piece, etatLien(a.id), l && l.justif != null ? a.justifs[l.justif] : "—"]; }));
    tableau("Contrôle de l'installation", ["Point vérifié", "État", "Explication"], r.points.map(function (p) { return [p.titre, { valide: "✔ validé", "a-revoir": "↻ à revoir", incomplet: "… à compléter" }[p.etat], p.explication]; }), "page");
    var inutiles = L.prisesInutiles(P, etat, SC);
    if (inutiles.length) z.appendChild(el("p", {}, "Prises murales qui ne servent à rien : " + inutiles.map(function (id) { return piece(objet(id)); }).join(", ") + "."));
  }

  /* ── Navigation ─────────────────────────────────────────────────────────── */
  function montrerNiveau(n) {
    ui.niveau = n;
    liste(document.querySelectorAll(".niv")).forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.niveau === n)); });
    ui.zones = zonesGuidees(ui.outil); dessiner();
  }
  function ouvrirMission(id) {
    if (document.body.dataset.vue !== "plan") montrerVue("plan");
    var change = ui.mission !== id; ui.mission = id;
    ["m1", "m2", "m3", "m4"].forEach(function (m) { $(m).hidden = m !== id; var t = $("t-" + m); t.setAttribute("aria-selected", String(m === id)); t.tabIndex = m === id ? 0 : -1; });
    if (id === "m2" && !etat.rolesChanges) { etat.rolesChanges = true; changerRoles(); }
    if (id !== "m1" && ui.outil) choisirOutil(null);
    if (id !== "m2" && ui.appareil) fermerFiche();
    if (change) { $("panneau").scrollTop = 0; message(""); if (defile()) $(id).querySelector("h2").scrollIntoView({ block: "nearest" }); }
  }
  function majAvancement() {
    var a = L.avancement(P, etat, SC), s = L.prochaineEtape(P, etat, SC), r = ui.resultat, n = etat.materiel.length;
    var v = r ? r.points.filter(function (p) { return p.etat === "valide"; }).length : 0;
    var T = { m1: [n + (n > 1 ? " objets posés" : " objet posé"), a.m1.fait === a.m1.total], m2: [a.m2.fait + " sur " + a.m2.total + " reliés", a.m2.fait === a.m2.total && a.m2.commutateur && !a.m2.repeteurs],
      m3: [a.m3.fait + " sur " + a.m3.total + " faits", a.m3.fait === a.m3.total], m4: [r ? v + " sur " + r.points.length + " validés" : "pas encore testé", !!(r && r.fonctionnel)] };
    Object.keys(T).forEach(function (m) { $("av-" + m).textContent = T[m][0]; var t = $("t-" + m); t.classList.toggle("fait", T[m][1]); t.querySelector(".num").textContent = T[m][1] ? "✔" : m.slice(1); });
    liste(document.querySelectorAll(".etapes-m1 .etape")).forEach(function (e, i) { e.classList.toggle("fait", a.m1.etapes[i]); e.querySelector(".coche").textContent = a.m1.etapes[i] ? "✔" : ""; });
    if (r && r.fonctionnel) s = { mission: "m4", texte: "Tout fonctionne : faites la visite 3D.", visite: true };
    $("suite-txt").textContent = s.texte + " →"; ui.suite = s;
  }
  function toutMettreAJour() {
    listeMateriel(); cablesMateriel(); listeAppareils(); dessiner();
    if (ui.resultat) { ui.resultat = L.controler(P, etat, SC); afficherResultats(); } else majAvancement();
    window.dispatchEvent(new CustomEvent("lamy:etat", { detail: etat }));
  }

  /* Tout tient à l'écran si la place suffit ; sinon la page défile. On mesure pour de vrai : taille de la fenêtre, zoom du
     confort de lecture, police et espacement choisis. */
  function adapterPage() {
    var h = document.documentElement, zoom = parseFloat(document.querySelector("main").style.zoom) || 1, l = innerWidth / zoom, haut = innerHeight / zoom;
    h.classList.toggle("etroit", l <= 640); h.classList.remove("defile");
    var cadre = document.querySelector(document.body.dataset.vue === "visite" ? ".visite-cadre" : ".plan-cadre"), place = cadre.offsetHeight;
    h.classList.toggle("defile", l <= 900 || haut <= 400 || (place > 0 && place < 200) || document.querySelector(".route").offsetHeight > 95);
  }
  function defile() { return document.documentElement.classList.contains("defile"); }

  /* ── Démarrage ──────────────────────────────────────────────────────────── */
  function sansVisite3D() { $("visite-vue").innerHTML = "<p class='sans3d'>La visite 3D ne peut pas s'afficher sur ce poste ; le reste du simulateur fonctionne. Le scénario se lit étape par étape ci-contre.</p>"; panneauDroit("scenario"); $("d-tablette").disabled = true; }
  function panneauDroit(q) { var s = q === "scenario"; $("scenario-zone").hidden = !s; $("tablette").hidden = s || !window.LAMY3D; $("d-scenario").setAttribute("aria-pressed", String(s)); $("d-tablette").setAttribute("aria-pressed", String(!s)); }
  function demarrer() {
    document.body.dataset.vue = "plan"; construirePalette();
    addEventListener("resize", adapterPage); document.addEventListener("confort-lecture", function () { setTimeout(adapterPage, 0); }); addEventListener("load", adapterPage);
    ["m1", "m2", "m3", "m4"].forEach(function (m) { $("t-" + m).addEventListener("click", function () { ouvrirMission(m); }); });
    document.querySelector(".missions").addEventListener("keydown", function (ev) {
      if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft") return;
      var l = ["m1", "m2", "m3", "m4"], i = l.indexOf(ui.mission) + (ev.key === "ArrowRight" ? 1 : -1); i = (i + 4) % 4; ouvrirMission(l[i]); $("t-" + l[i]).focus();
    });
    $("b-suite").addEventListener("click", function () {
      var s = ui.suite; ouvrirMission(s.mission); if (s.visite) { $("b-visite").click(); return; }
      if (s.appareil) choisirAppareil(s.appareil); else if (s.mission === "m2" && ui.appareil) fermerFiche();
    });
    liste(document.querySelectorAll(".niv")).forEach(function (b) { b.addEventListener("click", function () { ui.marque = null; montrerNiveau(b.dataset.niveau); }); });
    $("couverture").addEventListener("change", function () {
      dessiner(); if (!this.checked) { message(""); $("mesure").hidden = true; return; }
      var n = L.bornesNonReliees(P, etat, SC).length, m = L.bornesActives(P, etat, SC).length;
      message(m ? "Passez sur le plan pour lire le signal." + (n ? " Attention : " + (n > 1 ? n + " bornes ne sont pas reliées et n'émettent" : "une borne n'est pas reliée et n'émet") + " rien." : "") : "Aucune borne ne fonctionne encore : il n'y a pas de Wi-Fi dans la maison.", !m);
    });
    $("z-plus").addEventListener("click", function () { zoomer(1.5); }); $("z-moins").addEventListener("click", function () { zoomer(1 / 1.5); });
    $("z-tout").addEventListener("click", function () { ui.zoom = 1; dessiner(); }); $("b-annuler").addEventListener("click", annuler);
    document.addEventListener("keydown", function (ev) {
      var saisie = /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName) && !/^(checkbox|radio)$/.test(ev.target.type);
      if (saisie || document.querySelector("dialog[open]") || document.body.dataset.vue !== "plan") return;
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "z") { ev.preventDefault(); annuler(); }
      else if (ev.key === "Delete" && ui.selection) retirer(ui.selection);
      else if (ev.key === "Escape") { if (ui.outil) choisirOutil(null); else if (ui.selection || ui.marque) { ui.selection = ui.marque = null; dessiner(); listeMateriel(); } }
    });
    $("aide-niveau").addEventListener("change", function () { etat.aide = $("aide-niveau").value; sauver(); ui.zones = zonesGuidees(ui.outil); toutMettreAJour(); if (ui.appareil) choisirAppareil(ui.appareil, true); });
    $("b-lexique").addEventListener("click", function () { $("d-lexique").showModal(); $("d-lexique").scrollTop = 0; });
    /* La vidéo porte la voix du professeur : un seul clic suffit pour l'entendre. Si le navigateur refuse de la lancer, ses commandes restent là. */
    function ouvrirProjet() { $("d-projet").showModal(); $("d-projet").scrollTop = 0; }
    $("b-projet").addEventListener("click", ouvrirProjet);
    ["b-voir-video", "b-revoir-video"].forEach(function (b) { $(b).addEventListener("click", function () {
      var v = $("video-lamy"); ouvrirProjet(); v.focus(); if (v.ended) v.currentTime = 0;
      var lecture = v.play(); if (lecture) lecture.catch(function () {});
    }); });
    $("d-projet").addEventListener("close", function () { $("video-lamy").pause(); });
    var ap = $("b-app-plein");
    if (document.fullscreenEnabled) {
      ap.hidden = false; ap.addEventListener("click", function () { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(function () {}); });
      document.addEventListener("fullscreenchange", function () { var p = !!document.fullscreenElement; ap.setAttribute("aria-pressed", String(p)); ap.title = p ? "Quitter le plein écran" : "Plein écran"; });
    }
    $("b-enregistrer").addEventListener("click", function () {
      var a = el("a", { href: URL.createObjectURL(new Blob([L.serialiser(etat)], { type: "application/json" })), download: "reseau-lamy-" + (etat.binome.classe || "classe") + "-" + (etat.binome.noms || "binome").replace(/[^\p{L}\p{Nd}]+/gu, "-") + ".json" });
      document.body.appendChild(a); a.click(); a.remove(); message("Fichier de sauvegarde téléchargé : rangez-le dans le dossier du binôme.");
    });
    $("b-reprendre").addEventListener("click", function () { $("f-reprendre").click(); });
    $("f-reprendre").addEventListener("change", function () {
      var f = this.files[0]; if (!f) return;
      f.text().then(function (t) {
        var r = L.restaurer(t, SC); montrerVue("plan");
        if (!r.ok) { message(r.message, true); return; }
        etat = r.etat; etat.pilote = (etat.pilote || 0) + 1;
        fermerFiche(); ui.selection = ui.marque = null; ui.indices = {}; ui.histo = []; $("b-annuler").disabled = true;   // rien de l'ancien état
        sauver(); initialiserVues(); majRoles(true); message("Progression reprise depuis le fichier. Nouvelle séance : changez de rôle.");
      });
      this.value = "";
    });
    $("b-bilan").addEventListener("click", bilan);
    $("b-tester").addEventListener("click", tester);
    $("d-tablette").addEventListener("click", function () { panneauDroit("tablette"); }); $("d-scenario").addEventListener("click", function () { panneauDroit("scenario"); });
    function ouvrir3D() { if (!window.LAMY3D) return; $("d-tablette").disabled = false; panneauDroit("tablette"); window.dispatchEvent(new CustomEvent("lamy:visite", { detail: etat })); }
    $("b-visite").addEventListener("click", function () {
      montrerVue("visite"); remplirScenario($("scenario-etapes"), null);
      if (window.LAMY3D) ouvrir3D(); else if (window.LAMY3D_ECHEC) sansVisite3D(); else $("visite-vue").innerHTML = "<p class='sans3d'>Chargement de la visite 3D…</p>";
      $("b-visite-fermer").focus();
    });
    window.addEventListener("lamy:3d-prete", function () { if (!$("visite").hidden) ouvrir3D(); });   // module 3D arrivé après le clic (réseau lent)
    window.addEventListener("lamy:3d-absente", function () { if (!$("visite").hidden) sansVisite3D(); });
    $("b-visite-fermer").addEventListener("click", function () { if (document.fullscreenElement === $("visite")) document.exitFullscreen(); montrerVue("plan"); $("b-visite").focus(); });
    $("b-scenario").addEventListener("click", function () { var v = L.scenarioDeVie(P, etat, SC); panneauDroit("scenario"); window.dispatchEvent(new CustomEvent("lamy:scenario", { detail: v })); if (!window.LAMY3D) afficherScenario(v); });
    accueil();
  }
  /* Les étapes du scénario : à venir (v = null), ou avec leur résultat. */
  function remplirScenario(ol, v, court) {
    ol.textContent = "";
    (v || { etapes: L.scenarioDeVie(P, etat, SC).etapes.map(function (e) { return { texte: e.texte }; }) }).etapes.forEach(function (e) {
      var li = el("li", { "class": e.joue ? (e.ok ? "ok" : "ko") : "" }, e.texte); li.appendChild(el("span", { "class": "sr" }, e.joue ? (e.ok ? " — réussi" : " — arrêt") : " — non joué"));
      var s = el("span"); while (li.firstChild) s.appendChild(li.firstChild); li.appendChild(s); ol.appendChild(li);
    });
    if (v && !court) finScenario(ol, v);
  }
  function finScenario(ol, v) { var li = el("li", { "class": "fin" + (v.arret ? " ko" : "") }); li.appendChild(el("span", {}, v.arret ? "Pourquoi : " + v.arret.explication : "Tout fonctionne : l'enfant se déplace seul dans la maison.")); ol.appendChild(li); li.scrollIntoView({ block: "nearest" }); }
  function afficherScenario(v) { remplirScenario($("scenario-etapes"), v); }
  /* Petit plan de la visite : murs, pièces et matériel posé, sans texte. */
  function petitPlan(svg, niveau) {
    while (svg.lastChild && svg.lastChild.nodeName !== "title") svg.removeChild(svg.lastChild);
    svg.setAttribute("viewBox", [B.x0, B.y0, B.x1 - B.x0, bas(niveau) - B.y0].join(" "));
    var gP = sv("g"), gM = sv("g"); dessinerMaison(gP, gM, null, niveau, null, false); svg.appendChild(gP); svg.appendChild(gM);
    etat.materiel.filter(function (m) { return m.niveau === niveau; }).forEach(function (m) { svg.appendChild(formeMateriel(m.type, m.x, m.y, { stroke: "#1b2430", "stroke-width": 0.1 })); });
  }
  window.LAMY_UI = { afficherScenario: afficherScenario, remplirScenario: remplirScenario, finScenario: finScenario, petitPlan: petitPlan, versPlan: versPlan, icone: IC.html, panneauDroit: panneauDroit,
    etat: function () { return etat; }, plan: P, scenario: SC };
  function initialiserVues() { $("aide-niveau").value = etat.aide; $("binome-aff").textContent = noms().length > 1 ? etat.binome.classe : etat.binome.noms + " (" + etat.binome.classe + ")"; construireSecurite(); ui.resultat = null; afficherResultats(); toutMettreAJour(); majRoles(false); }
  function accueil() {
    var d = $("d-accueil");
    var classeCompte = "";
    try { var u = window.parent !== window && window.parent.user; if (u && u.c) classeCompte = $("a-classe").value = u.c; } catch (e) {}   // site : classe de l'élève connecté
    // dernier binôme du poste : proposé seulement s'il est de la même classe que le compte connecté
    try {
      var der = JSON.parse(localStorage.getItem("reseau-lamy:dernier") || "null");
      if (der && der.cle) { var r0 = L.restaurer(localStorage.getItem(der.cle) || "", SC);
        if (r0.ok && (!classeCompte || r0.etat.binome.classe.trim().toUpperCase() === classeCompte.trim().toUpperCase())) {
          $("a-classe").value = r0.etat.binome.classe; $("a-noms").value = r0.etat.binome.noms;
          $("a-reprise").textContent = "Dernier binôme sur ce poste : " + r0.etat.binome.noms + ". Changez les prénoms si ce n'est pas vous."; } }
    } catch (e) {}
    // Échap ne ferme pas l'accueil : il faut la classe et les prénoms (Chrome n'annule pas toujours « cancel »)
    var accueilFait = false, choixAide = false;
    liste(document.querySelectorAll("input[name=a-aide]")).forEach(function (x) { x.addEventListener("change", function () { choixAide = true; }); });
    d.addEventListener("cancel", function (ev) { ev.preventDefault(); });
    d.addEventListener("close", function () { if (!accueilFait) setTimeout(function () { if (!d.open) d.showModal(); $("a-classe").focus(); }, 0); });
    $("form-accueil").addEventListener("submit", function () {
      var classe = $("a-classe").value.trim(), nomsB = $("a-noms").value.trim(); accueilFait = true;
      var aide = (document.querySelector("input[name=a-aide]:checked") || {}).value || "autonome";
      etat.binome = { classe: classe, noms: nomsB };
      var r = L.restaurer(localStorage.getItem(cle()) || "", SC);
      if (r.ok) {
        etat = r.etat; if (choixAide) etat.aide = aide; if (etat.modifie && Date.now() - etat.modifie > 90 * 60000) { etat.pilote = (etat.pilote || 0) + 1; setTimeout(function () { majRoles(true); }, 50); }
        message("Progression reprise. Bon travail !");
      } else { etat.aide = aide; sauver(); message("Aucune progression enregistrée sur ce poste pour ce binôme : nouvelle installation. (Vous avez un fichier ? Bouton « Reprendre ».)"); }
      initialiserVues();
    });
    adapterPage(); dessiner(); majRoles(false); majAvancement();   // la maison est déjà là derrière la fenêtre d'accueil
    if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
    ($("a-noms").value ? $("form-accueil").querySelector(".primaire") : $("a-classe").value ? $("a-noms") : $("a-classe")).focus();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer); else demarrer();
})();
