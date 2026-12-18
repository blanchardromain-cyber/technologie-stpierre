/* Simulateur « Réseau de la maison LAMY » — interface 2D (plans, missions, test, bilan).
   Dépend de LAMY_PLAN (maison_plan.js), LAMY_SCENARIOS (scenario_formatif.js) et LAMY (lamy_logique.js).
   Tout se fait à la souris ET au clavier ; aucun envoi au serveur (sauvegarde dans le navigateur et par fichier). */
(function () {
  "use strict";
  var P = window.LAMY_PLAN, SC = window.LAMY_SCENARIOS.formatif, L = window.LAMY;
  var SVGNS = "http://www.w3.org/2000/svg";
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, att, txt) { var e = document.createElement(tag); for (var k in att || {}) e.setAttribute(k, att[k]); if (txt != null) e.textContent = txt; return e; }
  function sv(tag, att, txt) { var e = document.createElementNS(SVGNS, tag); for (var k in att || {}) e.setAttribute(k, att[k]); if (txt != null) e.textContent = txt; return e; }
  function fmt(n) { return String(n).replace(".", ","); }

  var etat = L.nouvelEtat(SC);
  var ui = { niveau: "level0", outil: null, appareil: null, mission: "m1", indices: {}, resultat: null, marque: null, chemin: null };

  /* ── Appareils et matériel : noms et pictogrammes ───────────────────────── */
  var ICONES = { ordinateur: "💻", tv: "📺", camera: "📷", box_domotique: "🏠", ascenseur: "🛗", tablette: "📱",
    volet_chambre: "🪟", volet_sejour: "🪟", lumiere_chambre: "💡", lumiere_sde: "💡", lumiere_hall: "💡", detecteur_porte: "🚪", detecteur_hall: "👣" };
  var TYPES = [
    { type: "box", nom: "Box Internet", court: "BOX" }, { type: "switch", nom: "Commutateur (switch)", court: "SW" },
    { type: "prise", nom: "Prise murale RJ45", court: "RJ" }, { type: "repeteur", nom: "Répéteur Wi-Fi", court: "R" }];
  function nomType(t) { return TYPES.filter(function (x) { return x.type === t; })[0].nom; }
  function app(id) { return P.appareils.filter(function (a) { return a.id === id; })[0]; }
  function def(id) { return SC.appareils.filter(function (a) { return a.id === id; })[0]; }
  function objet(id) { return etat.materiel.filter(function (m) { return m.id === id; })[0]; }
  function piece(o) { return L.pieceA(P, o.niveau, o.x, o.y) || "?"; }
  function nomNiveau(n) { return n === "level0" ? "RDC" : "étage"; }
  function decrire(m) { return nomType(m.type) + " — " + piece(m) + (m.niveau === "level1" ? " (étage)" : ""); }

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
  function message(t, fort) { var m = $("message"); m.textContent = t; m.style.color = fort ? "var(--revoir)" : ""; }

  /* ── Rôles pilote / vérificateur (§2, §11) ──────────────────────────────── */
  function noms() { return (etat.binome.noms || "").split(/\s+et\s+|\s*[,&\/]\s*/i).filter(Boolean); }
  function majRoles(annonce) {
    var n = noms(), p = etat.pilote || 0, z = $("roles"); z.textContent = "";
    if (n.length < 2) { z.textContent = "Pilote : manipule · Vérification : relit et valide"; return; }
    var t = "Pilote : " + n[p % 2] + " · Vérification : " + n[(p + 1) % 2];
    var b = el("div", { "class": annonce ? "bandeau" : "" }, (annonce ? "Changez de rôle ! " : "") + t);
    z.appendChild(b);
  }
  function changerRoles() { etat.pilote = ((etat.pilote || 0) + 1) % 2; majRoles(true); sauver(); }

  /* ── Plan SVG ───────────────────────────────────────────────────────────── */
  var B = (function () {
    var xs = [], ys = [];
    P.pieces.forEach(function (p) { p.poly.forEach(function (q) { xs.push(q[0]); ys.push(q[1]); }); });
    return { x0: Math.min.apply(null, xs) - 0.7, y0: Math.min.apply(null, ys) - 0.7, x1: Math.max.apply(null, xs) + 0.7, y1: Math.max.apply(null, ys) + 0.7 };
  })();
  function motifs(svg) {
    var d = sv("defs");
    var p1 = sv("pattern", { id: "p-bon", width: 0.3, height: 0.3, patternUnits: "userSpaceOnUse" });
    p1.appendChild(sv("circle", { cx: 0.15, cy: 0.15, r: 0.06, fill: "#2b5797", "fill-opacity": 0.55 }));
    var p2 = sv("pattern", { id: "p-faible", width: 0.3, height: 0.3, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" });
    p2.appendChild(sv("line", { x1: 0, y1: 0, x2: 0, y2: 0.3, stroke: "#a4461a", "stroke-width": 0.06 }));
    var p3 = sv("pattern", { id: "p-aucun", width: 0.4, height: 0.4, patternUnits: "userSpaceOnUse" });
    p3.appendChild(sv("path", { d: "M0,0 L0.4,0.4 M0.4,0 L0,0.4", stroke: "#555", "stroke-width": 0.03 }));
    d.appendChild(p1); d.appendChild(p2); d.appendChild(p3); svg.appendChild(d);
  }
  function versPlan(svg, ev) {
    var pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    var q = pt.matrixTransform(svg.getScreenCTM().inverse()); return { x: q.x, y: q.y };
  }
  function dessinerNiveau(svg, niveau, options) {
    options = options || {};
    while (svg.lastChild && svg.lastChild.nodeName !== "title") svg.removeChild(svg.lastChild);
    svg.setAttribute("viewBox", [B.x0, B.y0, B.x1 - B.x0, B.y1 - B.y0].join(" "));
    motifs(svg);
    var gP = sv("g"), gC = sv("g"), gM = sv("g"), gL = sv("g"), gA = sv("g"), gT = sv("g");
    P.pieces.filter(function (p) { return p.niveau === niveau; }).forEach(function (p) {
      var zone = !options.bilan && ui.zones && ui.zones.indexOf(p.nom) >= 0;   // le bilan imprimé ne garde pas l'aide
      gP.appendChild(sv("polygon", { points: p.poly.map(function (q) { return q.join(","); }).join(" "), fill: zone ? "#fff1c2" : "#f3efe6", stroke: zone ? "#f0a500" : "#ccc", "stroke-width": zone ? 0.08 : 0.02 }));
      var xs = p.poly.map(function (q) { return q[0]; }), ys = p.poly.map(function (q) { return q[1]; });
      gT.appendChild(sv("text", { x: (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, y: Math.min.apply(null, ys) + 0.45, "font-size": 0.34, "text-anchor": "middle", fill: "#55606c", "font-family": "Segoe UI, sans-serif" }, p.nom));
    });
    if (options.couverture) dessinerCouverture(gC, niveau);
    P.murs.filter(function (m) { return m.niveau === niveau; }).forEach(function (m) {
      gM.appendChild(sv("line", { x1: m.a[0], y1: m.a[1], x2: m.b[0], y2: m.b[1], stroke: "#2d3238", "stroke-width": Math.max(0.06, m.ep), "stroke-linecap": "square" }));
    });
    function ouverture(o, coul, ep) {
      var dx = Math.cos(o.angle) * o.l / 2, dy = Math.sin(o.angle) * o.l / 2;
      gM.appendChild(sv("line", { x1: o.x - dx, y1: o.y - dy, x2: o.x + dx, y2: o.y + dy, stroke: coul, "stroke-width": ep }));
    }
    P.portes.filter(function (o) { return o.niveau === niveau && o.nom !== "Porte palière ascenseur"; }).forEach(function (o) { ouverture(o, "#f3efe6", 0.3); });
    P.portes.filter(function (o) { return o.niveau === niveau && o.nom === "Porte palière ascenseur"; }).forEach(function (o) { ouverture(o, "#f3efe6", 0.14); });
    P.fenetres.filter(function (o) { return o.niveau === niveau; }).forEach(function (o) { ouverture(o, "#9cc3e6", 0.1); });
    if (P.fibre.niveau === niveau) {
      gA.appendChild(sv("rect", { x: P.fibre.x - 0.14, y: P.fibre.y - 0.14, width: 0.28, height: 0.28, fill: "#111" }));
      gT.appendChild(sv("text", { x: P.fibre.x + 0.22, y: P.fibre.y + 0.45, "font-size": 0.28, "font-weight": 700, "font-family": "Segoe UI, sans-serif" }, "Arrivée fibre"));
    }
    // liaisons : câble (trait plein, à angle droit) ou Wi-Fi (pointillés vers la meilleure borne)
    function trait(a, b, wifi, fort) {
      var d = wifi ? "M" + a.x + "," + a.y + " L" + b.x + "," + b.y : "M" + a.x + "," + a.y + " L" + b.x + "," + a.y + " L" + b.x + "," + b.y;
      gL.appendChild(sv("path", { d: d, fill: "none", stroke: fort ? "#f0a500" : (wifi ? "#2b5797" : "#2d3238"), "stroke-width": fort ? 0.12 : 0.06, "stroke-dasharray": wifi ? "0.12 0.12" : "" }));
    }
    var chemin = ui.chemin && !options.bilan ? ui.chemin.maillons : [];
    etat.cables.forEach(function (c) {
      var a = objet(c.de), b = objet(c.vers);
      if (a && b && a.niveau === niveau && b.niveau === niveau) trait(a, b, false, chemin.indexOf(a.id) >= 0 && chemin.indexOf(b.id) >= 0);
    });
    Object.keys(etat.liaisons).forEach(function (id) {
      var lien = etat.liaisons[id]; if (!lien || !lien.type) return;
      var pos = L.positionAppareil(P, SC, id); if (pos.niveau !== niveau) return;
      var fort = chemin[0] === id;
      if (lien.type === "filaire") {
        var b = lien.vers === "box_domotique" ? app("box_domotique") : objet(lien.vers);
        if (b && b.niveau === niveau) trait(pos, b, false, fort);
      } else {
        var c = L.cheminWifi(P, etat, SC, pos);
        var borne = c.ok ? objet(c.maillons[0]) : null;
        if (borne && borne.niveau === niveau) trait(pos, borne, true, fort);
      }
    });
    // appareils pré-placés
    P.appareils.forEach(function (a) {
      var pos = a.id === "tablette" ? L.positionAppareil(P, SC, "tablette") : a;
      if (pos.niveau !== niveau) return;
      var g = sv("g", { "class": "appareil", "data-id": a.id, cursor: "pointer" });
      var sel = !options.bilan && ui.appareil === a.id;
      g.appendChild(sv("circle", { cx: pos.x, cy: pos.y, r: 0.3, fill: "#fff", stroke: sel ? "#f0a500" : "#5a6470", "stroke-width": sel ? 0.1 : 0.04 }));
      g.appendChild(sv("text", { x: pos.x, y: pos.y + 0.12, "font-size": 0.34, "text-anchor": "middle" }, ICONES[a.id]));
      g.appendChild(sv("title", {}, a.nom));
      if (!options.bilan) g.addEventListener("click", function () { ouvrirMission("m2"); choisirAppareil(a.id); });
      gA.appendChild(g);
    });
    // matériel posé
    etat.materiel.filter(function (m) { return m.niveau === niveau; }).forEach(function (m) {
      var g = sv("g", { "class": "materiel", "data-id": m.id, cursor: options.bilan ? "default" : "grab" });
      var surl = chemin.indexOf(m.id) >= 0;
      var trait2 = { stroke: surl ? "#f0a500" : "#1d232b", "stroke-width": surl ? 0.09 : 0.05 };
      if (m.type === "box") g.appendChild(sv("rect", Object.assign({ x: m.x - 0.35, y: m.y - 0.22, width: 0.7, height: 0.44, rx: 0.08, fill: "#ffe08a" }, trait2)));
      if (m.type === "switch") g.appendChild(sv("rect", Object.assign({ x: m.x - 0.35, y: m.y - 0.16, width: 0.7, height: 0.32, fill: "#cfe3ff" }, trait2)));
      if (m.type === "prise") g.appendChild(sv("rect", Object.assign({ x: m.x - 0.18, y: m.y - 0.18, width: 0.36, height: 0.36, fill: "#fff" }, trait2)));
      if (m.type === "repeteur") g.appendChild(sv("polygon", Object.assign({ points: [m.x, m.y - 0.32, m.x + 0.3, m.y + 0.22, m.x - 0.3, m.y + 0.22].join(" "), fill: "#d6f0dc" }, trait2)));
      g.appendChild(sv("text", { x: m.x, y: m.y + 0.09, "font-size": 0.22, "font-weight": 700, "text-anchor": "middle", "font-family": "Segoe UI, sans-serif" }, TYPES.filter(function (t) { return t.type === m.type; })[0].court));
      g.appendChild(sv("title", {}, decrire(m)));
      if (!options.bilan) brancherDeplacement(g, m);
      gA.appendChild(g);
    });
    if (ui.marque && ui.marque.niveau === niveau && !options.bilan) {
      gA.appendChild(sv("circle", { cx: ui.marque.x, cy: ui.marque.y, r: 0.55, fill: "none", stroke: "#a4461a", "stroke-width": 0.1, "stroke-dasharray": "0.2 0.1" }));
      gT.appendChild(sv("text", { x: ui.marque.x, y: ui.marque.y - 0.7, "font-size": 0.32, "font-weight": 700, "text-anchor": "middle", fill: "#a4461a", "font-family": "Segoe UI, sans-serif" }, "↓ " + (ui.marque.texte || "Ici")));
    }
    [gP, gC, gM, gL, gA, gT].forEach(function (g) { svg.appendChild(g); });
    svg.querySelector("title").textContent = "Plan " + (niveau === "level0" ? "du rez-de-chaussée" : "de l'étage") + " avec le matériel posé";
  }
  function dessinerCouverture(g, niveau) {
    var bornes = L.bornesActives(P, etat, SC);   // une borne non reliée n'émet rien
    P.pieces.filter(function (p) { return p.niveau === niveau; }).forEach(function (p) {
      var xs = p.poly.map(function (q) { return q[0]; }), ys = p.poly.map(function (q) { return q[1]; });
      for (var x = Math.floor(Math.min.apply(null, xs) * 2) / 2; x < Math.max.apply(null, xs); x += 0.5)
        for (var y = Math.floor(Math.min.apply(null, ys) * 2) / 2; y < Math.max.apply(null, ys); y += 0.5) {
          if (L.pieceA(P, niveau, x + 0.25, y + 0.25) !== p.nom) continue;
          var s = -999, pt = { niveau: niveau, x: x + 0.25, y: y + 0.25 };
          bornes.forEach(function (b) { s = Math.max(s, L.signal(P, b, pt)); });
          g.appendChild(sv("rect", { x: x, y: y, width: 0.5, height: 0.5, fill: "url(#p-" + L.niveauSignal(s) + ")" }));
        }
    });
  }
  function dessiner() {
    dessinerNiveau($("plan"), ui.niveau, { couverture: $("couverture").checked });
    var lg = $("legende"); lg.textContent = "";
    var items = [["Câble", "<line x1='0' y1='6' x2='26' y2='6' stroke='#2d3238' stroke-width='3'/>"], ["Wi-Fi", "<line x1='0' y1='6' x2='26' y2='6' stroke='#2b5797' stroke-width='3' stroke-dasharray='4 4'/>"]];
    if ($("couverture").checked) items = items.concat([["Signal bon", "<rect width='26' height='12' fill='url(#lg-bon)'/>"], ["Signal faible", "<rect width='26' height='12' fill='url(#lg-faible)'/>"], ["Aucun signal", "<rect width='26' height='12' fill='url(#lg-aucun)'/>"]]);
    var defs = "<defs><pattern id='lg-bon' width='6' height='6' patternUnits='userSpaceOnUse'><circle cx='3' cy='3' r='1.3' fill='#2b5797'/></pattern><pattern id='lg-faible' width='6' height='6' patternUnits='userSpaceOnUse' patternTransform='rotate(45)'><line x1='0' y1='0' x2='0' y2='6' stroke='#a4461a' stroke-width='1.5'/></pattern><pattern id='lg-aucun' width='8' height='8' patternUnits='userSpaceOnUse'><path d='M0,0 L8,8 M8,0 L0,8' stroke='#555' stroke-width='.8'/></pattern></defs>";
    items.forEach(function (i) { var s = el("span"); s.innerHTML = "<svg width='26' height='12' aria-hidden='true'>" + defs + i[1] + "</svg> " + i[0]; lg.appendChild(s); });
  }

  /* ── Mission 1 : pose (souris, glisser-déposer, clavier) ───────────────── */
  function nouvelId(type) { var n = 1; while (objet(type + n)) n++; return type + n; }
  function poser(type, niveau, x, y, sauf) {
    var copie = { materiel: etat.materiel.filter(function (m) { return m.id !== sauf; }) };
    var r = L.poserPossible(P, copie, SC, type, niveau, x, y);
    if (!r.ok) {   // refus visible à l'endroit du clic, et message ramené à l'écran (souvent sous le plan, hors de vue)
      ui.marque = { niveau: niveau, x: x, y: y, texte: "impossible ici" }; dessiner(); message(r.raison, true);
      try { $("message").scrollIntoView({ block: "nearest" }); } catch (e) {}
      return false;
    }
    ui.marque = null;
    if (sauf) { var o = objet(sauf); o.x = +x.toFixed(2); o.y = +y.toFixed(2); o.niveau = niveau; message("Déplacement : " + nomType(type) + " — " + piece(o) + "."); }
    else {
      var m = { id: nouvelId(type), type: type, niveau: niveau, x: +x.toFixed(2), y: +y.toFixed(2) };
      etat.materiel.push(m); message("Pose : " + nomType(type) + " — " + piece(m) + ".");
    }
    sauver(); toutMettreAJour(); return true;
  }
  function brancherDeplacement(g, m) {
    g.addEventListener("pointerdown", function (ev) {
      ev.preventDefault(); var svg = $("plan"); g.setPointerCapture(ev.pointerId);
      function fin(e2) {
        g.removeEventListener("pointerup", fin);
        var q = versPlan(svg, e2); if (Math.hypot(q.x - m.x, q.y - m.y) > 0.15) poser(m.type, ui.niveau, q.x, q.y, m.id);
      }
      g.addEventListener("pointerup", fin);
    });
  }
  function zonesGuidees(type) {
    if (etat.aide === "autonome" || !type) return null;
    if (type === "box" || type === "switch") return [SC.pieceFibre];
    if (type === "prise") return SC.prisesObligatoires.concat(["Palier"]);
    var faibles = P.pieces.filter(function (p) {
      if (p.niveau !== ui.niveau) return false;
      var xs = p.poly.map(function (q) { return q[0]; }), ys = p.poly.map(function (q) { return q[1]; });
      var pt = { niveau: p.niveau, x: (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, y: (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2 };
      var s = -999; L.bornesActives(P, etat, SC).forEach(function (b) { s = Math.max(s, L.signal(P, b, pt)); });
      return L.niveauSignal(s) !== "bon";
    });
    return faibles.map(function (p) { return p.nom; });
  }
  function choisirOutil(type) {
    ui.outil = ui.outil === type ? null : type;
    Array.prototype.forEach.call($("palette").children, function (b) { b.setAttribute("aria-pressed", String(b.dataset.type === ui.outil)); });
    ui.zones = zonesGuidees(ui.outil);
    message(ui.outil ? "Cliquez sur le plan pour poser : " + nomType(ui.outil) + (ui.zones ? ". Les pièces possibles sont surlignées." : ".") : "");
    var sel = $("pk-type"); if (sel && ui.outil && sel.value !== ui.outil) { sel.value = ui.outil; sel.dispatchEvent(new Event("change")); }
    dessiner();
  }
  function construirePalette() {
    var p = $("palette");
    TYPES.forEach(function (t) {
      var b = el("button", { type: "button", "data-type": t.type, draggable: "true", "aria-pressed": "false" });
      b.innerHTML = "<svg width='34' height='24' aria-hidden='true' viewBox='0 0 34 24'>" + {
        box: "<rect x='3' y='4' width='28' height='16' rx='3' fill='#ffe08a' stroke='#1d232b' stroke-width='2'/>",
        "switch": "<rect x='3' y='7' width='28' height='10' fill='#cfe3ff' stroke='#1d232b' stroke-width='2'/>",
        prise: "<rect x='10' y='5' width='14' height='14' fill='#fff' stroke='#1d232b' stroke-width='2'/>",
        repeteur: "<polygon points='17,2 30,22 4,22' fill='#d6f0dc' stroke='#1d232b' stroke-width='2'/>" }[t.type] + "</svg>";
      b.appendChild(document.createTextNode(t.nom));
      b.appendChild(el("span", { "class": "compte", "data-compte": t.type }));   // « 2/3 » : posés / maximum
      b.addEventListener("click", function () { choisirOutil(t.type); });
      b.addEventListener("dragstart", function (ev) { ev.dataTransfer.setData("text/plain", t.type); });
      p.appendChild(b);
    });
    var svg = $("plan");
    svg.addEventListener("click", function (ev) {
      if (!ui.outil || ev.target.closest(".appareil, .materiel")) return;
      var q = versPlan(svg, ev); poser(ui.outil, ui.niveau, q.x, q.y);
    });
    svg.addEventListener("dragover", function (ev) { ev.preventDefault(); });
    svg.addEventListener("drop", function (ev) { ev.preventDefault(); var t = ev.dataTransfer.getData("text/plain"); if (t) { var q = versPlan(svg, ev); poser(t, ui.niveau, q.x, q.y); } });
    // pose au clavier : objet → pièce → emplacement
    var f = $("pose-clavier");
    f.innerHTML = "<strong>Poser sans la souris</strong>";
    var lt = el("label", {}, "Objet "), st = el("select", { id: "pk-type" });
    TYPES.forEach(function (t) { st.appendChild(el("option", { value: t.type }, t.nom)); }); lt.appendChild(st);
    var lp = el("label", {}, "Pièce "), sp = el("select", { id: "pk-piece" });
    P.pieces.forEach(function (p, i) { sp.appendChild(el("option", { value: i }, p.nom + (p.niveau === "level1" ? " (étage)" : ""))); }); lp.appendChild(sp);
    var le = el("label", {}, "Emplacement "), se = el("select", { id: "pk-lieu" }); le.appendChild(se);
    function lieux() {
      se.textContent = "";
      var murs = st.value === "prise";
      (murs ? ["contre le mur du haut du plan", "contre le mur du bas du plan", "contre le mur de gauche", "contre le mur de droite"] : ["au centre de la pièce", "côté haut du plan", "côté bas du plan", "côté gauche", "côté droit"])
        .forEach(function (t, i) { se.appendChild(el("option", { value: i }, t)); });
    }
    st.addEventListener("change", lieux); lieux();
    var bp = el("button", { type: "button", "class": "primaire" }, "Poser");
    bp.addEventListener("click", function () {
      var p = P.pieces[+sp.value], i = +se.value;
      var cote = st.value === "prise" ? ["haut", "bas", "gauche", "droite"][i] : ["centre", "haut", "bas", "gauche", "droite"][i];
      var q = L.pointDePose(P, p.nom, p.niveau, st.value, cote);   // vrai point de mur (pièces en L, palier ouvert)
      montrerNiveau(p.niveau);
      if (!q) { message("Aucun mur où poser une prise dans cette pièce : choisissez une autre pièce.", true); return; }
      poser(st.value, p.niveau, q.x, q.y);
    });
    [lt, lp, le, bp].forEach(function (x) { f.appendChild(x); });
  }
  function majCompteurs() {
    Array.prototype.forEach.call(document.querySelectorAll("#palette .compte"), function (s) {
      var c = L.compteMateriel(etat, SC, s.dataset.compte);
      s.textContent = c.max ? " (" + c.poses + "/" + c.max + ")" : "";
      s.title = c.max ? c.poses + " posé" + (c.poses > 1 ? "s" : "") + " sur " + c.max + " autorisé" + (c.max > 1 ? "s" : "") : "";
      s.closest("button").classList.toggle("plein", !!c.max && c.poses >= c.max);
    });
  }
  function listeMateriel() {
    majCompteurs();
    var ul = $("liste-materiel"); ul.textContent = "";
    if (!etat.materiel.length) { ul.appendChild(el("li", {}, "Rien n'est encore posé.")); return; }
    etat.materiel.forEach(function (m) {
      var li = el("li"), s = el("span", {}, decrire(m));
      var b = el("button", { type: "button", "aria-label": "Retirer : " + decrire(m) }, "Retirer");
      b.addEventListener("click", function () {
        etat.materiel = etat.materiel.filter(function (x) { return x.id !== m.id; });
        etat.cables = etat.cables.filter(function (c) { return c.de !== m.id && c.vers !== m.id; });
        Object.keys(etat.liaisons).forEach(function (k) { if (etat.liaisons[k] && etat.liaisons[k].vers === m.id) etat.liaisons[k].vers = null; });
        message("Retrait : " + nomType(m.type) + " — " + piece(m) + "."); sauver(); toutMettreAJour();
        if (ui.appareil && !$("fiche-appareil").hidden) choisirAppareil(ui.appareil);   // la fiche ouverte ne garde pas une prise disparue
        var suiv = $("liste-materiel").querySelector("button") || $("palette").querySelector("button"); if (suiv) suiv.focus();   // focus gardé pour le clavier
      });
      li.appendChild(s); li.appendChild(b); ul.appendChild(li);
    });
  }

  /* ── Mission 2 : câbles du matériel et liaisons des appareils ───────────── */
  function cablesMateriel() {
    var z = $("cables-materiel"); z.textContent = "";
    var sw = etat.materiel.filter(function (m) { return m.type === "switch"; })[0], box = etat.materiel.filter(function (m) { return m.type === "box"; })[0];
    var p1 = el("p");
    if (!sw || !box) p1.textContent = "Posez d'abord la box et le commutateur (mission 1).";
    else {
      var lie = etat.cables.some(function (c) { return (c.de === sw.id && c.vers === box.id) || (c.de === box.id && c.vers === sw.id); });
      var b = el("button", { type: "button" }, lie ? "Débrancher le câble commutateur – box" : "Relier le commutateur à la box par un câble");
      b.addEventListener("click", function () {
        etat.cables = lie ? etat.cables.filter(function (c) { return !((c.de === sw.id && c.vers === box.id) || (c.de === box.id && c.vers === sw.id)); }) : etat.cables.concat([{ de: sw.id, vers: box.id }]);
        sauver(); toutMettreAJour(); message(lie ? "Câble retiré." : "Commutateur relié à la box.");
      });
      p1.appendChild(el("span", {}, (lie ? "✔ relié · " : "✖ pas relié · "))); p1.appendChild(b);
    }
    z.appendChild(p1);
    etat.materiel.filter(function (m) { return m.type === "repeteur"; }).forEach(function (r) {
      var lab = el("label", {}, decrire(r) + " : câble vers "), s = el("select");
      s.appendChild(el("option", { value: "" }, "— aucune prise —"));
      etat.materiel.filter(function (m) { return m.type === "prise"; }).forEach(function (pr) { s.appendChild(el("option", { value: pr.id }, "prise RJ45 — " + piece(pr) + (pr.niveau === "level1" ? " (étage)" : ""))); });
      var act = etat.cables.filter(function (c) { return c.de === r.id; })[0]; s.value = act ? act.vers : "";
      s.addEventListener("change", function () {
        etat.cables = etat.cables.filter(function (c) { return c.de !== r.id; });
        if (s.value) etat.cables.push({ de: r.id, vers: s.value });
        sauver(); toutMettreAJour();
      });
      lab.appendChild(s); z.appendChild(el("p")).appendChild(lab);
    });
  }
  function etatLien(id) {
    var l = etat.liaisons[id];
    if (!l || !l.type) return "à relier";
    if (l.type === "wifi") return "Wi-Fi (pointillés)";
    var o = l.vers === "box_domotique" ? { nom: "box domotique" } : objet(l.vers);
    return "câble → " + (o ? (o.nom || "prise " + piece(o)) : "aucune prise");
  }
  function listeAppareils() {
    var ul = $("liste-appareils"); ul.textContent = "";
    var ordre = SC.appareils.map(function (a) { return a.id; });
    if (etat.aide === "accompagne") {   // pas à pas : un appareil à la fois
      var suivant = ordre.filter(function (id) { var l = etat.liaisons[id]; return !l || !l.type || l.justif == null; })[0];
      ordre = ordre.filter(function (id) { var l = etat.liaisons[id]; return (l && l.type && l.justif != null) || id === suivant; });
    }
    ordre.forEach(function (id) {
      var a = app(id), li = el("li", { "class": ui.appareil === id ? "actif" : "" });
      var b = el("button", { type: "button", "class": "ouvrir" }); b.appendChild(el("span", { "aria-hidden": "true" }, ICONES[id] + " ")); b.appendChild(document.createTextNode(a.nom + " — " + (id === "tablette" ? "suit l'enfant" : a.piece)));
      b.addEventListener("click", function () { choisirAppareil(id); });
      li.appendChild(b); li.appendChild(el("span", { "class": "etat-lien" }, etatLien(id))); ul.appendChild(li);
    });
  }
  function choisirAppareil(id) {
    ui.appareil = id; var d = def(id), a = app(id), f = $("fiche-appareil"), lien = etat.liaisons[id] || {};
    f.hidden = false; f.textContent = "";
    var pos = L.positionAppareil(P, SC, id); montrerNiveau(pos.niveau);
    f.appendChild(el("h3", {}, a.nom));
    f.appendChild(el("p", {}, id === "tablette" ? "Elle est fixée au fauteuil et suit l'enfant partout : chambre, salle d'eau, séjour, palier de l'étage." : "Pièce : " + a.piece + "."));
    var choix = { type: lien.type || null, vers: lien.vers || null, justif: lien.justif != null ? lien.justif : null, fixe: lien.type ? true : null };
    var zl = el("div"), zj = el("div");
    if (etat.aide === "accompagne" && !lien.type) {
      var q = el("fieldset"); q.appendChild(el("legend", {}, "D'abord : cet appareil reste-t-il au même endroit, ou se déplace-t-il ?"));
      [["fixe", "Il reste toujours au même endroit"], ["mobile", "Il se déplace (ou il est loin de toute prise)"]].forEach(function (o) {
        var lab = el("label"), r = el("input", { type: "radio", name: "q-fixe", value: o[0] });
        r.addEventListener("change", function () { choix.fixe = o[0]; retour.textContent = (o[0] === "fixe") === (d.attendu === "filaire") ? "Bonne observation. Choisissez maintenant la liaison." : "Regardez encore où il se trouve et s'il bouge. Vous pouvez quand même essayer une liaison."; rendreLiaison(); });
        lab.appendChild(r); lab.appendChild(document.createTextNode(" " + o[1])); q.appendChild(lab);
      });
      var retour = el("p", { "aria-live": "polite" }); q.appendChild(retour); f.appendChild(q);
    }
    f.appendChild(zl); f.appendChild(zj);
    function rendreLiaison() {
      zl.textContent = ""; zj.textContent = "";
      if (etat.aide === "accompagne" && choix.fixe == null) return;
      var fs = el("fieldset"); fs.appendChild(el("legend", {}, "Liaison"));
      [["filaire", "Liaison filaire (câble RJ45)"], ["wifi", "Liaison sans fil (Wi-Fi)"]].forEach(function (o) {
        var lab = el("label"), r = el("input", { type: "radio", name: "q-lien", value: o[0] }); if (choix.type === o[0]) r.checked = true;
        r.addEventListener("change", function () { choix.type = o[0]; avecFocus(f, rendreLiaison); });
        lab.appendChild(r); lab.appendChild(document.createTextNode(" " + o[1])); fs.appendChild(lab);
      });
      if (choix.type === "filaire") {
        var lab = el("label", {}, "Le câble arrive à : "), s = el("select");
        s.appendChild(el("option", { value: "" }, "— choisir —"));
        if (id === "ascenseur") s.appendChild(el("option", { value: "box_domotique" }, "la box domotique"));
        etat.materiel.filter(function (m) { return m.type === "prise"; }).forEach(function (pr) { s.appendChild(el("option", { value: pr.id }, "prise RJ45 — " + piece(pr) + (pr.niveau === "level1" ? " (étage)" : ""))); });
        s.value = choix.vers || ""; s.addEventListener("change", function () { choix.vers = s.value || null; });
        lab.appendChild(s); fs.appendChild(lab);
        if (!etat.materiel.some(function (m) { return m.type === "prise"; }) && id !== "ascenseur") fs.appendChild(el("p", { "class": "petit" }, "Aucune prise murale n'est posée : retournez à la mission 1."));
      }
      zl.appendChild(fs);
      if (!choix.type) return;
      var fj = el("fieldset"); fj.appendChild(el("legend", {}, "Pourquoi ce choix ?"));
      d.justifs.forEach(function (t, i) {
        var lab = el("label"), r = el("input", { type: "radio", name: "q-justif", value: i }); if (choix.justif === i) r.checked = true;
        r.addEventListener("change", function () { choix.justif = i; });
        lab.appendChild(r); lab.appendChild(document.createTextNode(" " + t)); fj.appendChild(lab);
      });
      zj.appendChild(fj);
      var v = el("button", { type: "button", "class": "primaire" }, "Valider cette liaison");
      v.addEventListener("click", function () {
        if (choix.justif == null) { message("Choisissez aussi la raison de votre choix.", true); return; }
        if (choix.type === "filaire" && !choix.vers) { message("Choisissez la prise où arrive le câble.", true); return; }
        var contradiction = L.coherence(SC, id, choix.type, choix.justif);   // contrôle immédiat : liaison et raison se contredisent
        var al = f.querySelector(".alerte"); if (al) al.remove();
        if (contradiction) {
          al = el("p", { "class": "alerte", role: "alert" }, "↻ " + contradiction); v.before(al);
          message(contradiction, true); return;
        }
        etat.liaisons[id] = { type: choix.type, vers: choix.type === "filaire" ? choix.vers : null, justif: choix.justif };
        sauver(); ui.chemin = L.chemin(P, etat, SC, id);
        message(ui.chemin.ok ? a.nom + " est relié jusqu'à Internet (chemin surligné)." : a.nom + " : " + ui.chemin.panne.texte, !ui.chemin.ok);
        toutMettreAJour();
        if (etat.aide === "accompagne") { var prochain = SC.appareils.filter(function (x) { var l = etat.liaisons[x.id]; return !l || !l.type; })[0]; if (prochain) choisirAppareil(prochain.id); }
      });
      zj.appendChild(v);
    }
    rendreLiaison();
    ui.chemin = lien.type ? L.chemin(P, etat, SC, id) : null;
    listeAppareils(); dessiner();
  }

  /* ── Mission 3 : sécurité ───────────────────────────────────────────────── */
  function construireSecurite() { var z = $("securite"); avecFocus(z, function () { construireSecurite0(z); }); }
  function construireSecurite0(z) {
    z.textContent = ""; var s = etat.securite;
    function caseACocher(texte, valeur, quand) {
      var lab = el("label"), c = el("input", { type: "checkbox" }); c.checked = !!valeur;
      c.addEventListener("change", function () { quand(c.checked); sauver(); });
      lab.appendChild(c); lab.appendChild(document.createTextNode(" " + texte)); return lab;
    }
    var f1 = el("fieldset"); f1.appendChild(el("legend", {}, "Le Wi-Fi de la maison"));
    f1.appendChild(caseACocher("Protéger le Wi-Fi par un mot de passe", s.wifiProtege, function (v) { s.wifiProtege = v; construireSecurite(); }));
    if (s.wifiProtege) {
      var m = el("div", { "class": "mdp" });
      m.appendChild(el("p", { "class": "petit" }, "Règle : " + L.REGLE_MDP + " Inventez-en un : n'écrivez jamais un vrai mot de passe."));
      // Poste partagé : le mot de passe n'est jamais enregistré, seulement le résultat du contrôle.
      delete s.mdp;
      var lab = el("label", {}, "Mot de passe du Wi-Fi "), i = el("input", { type: "text", autocomplete: "off", spellcheck: "false" });
      var j = el("div", { "class": "jauge", "aria-hidden": "true" }), jb = el("span"); j.appendChild(jb);
      var t = el("p", { "aria-live": "polite" });
      function maj(premier) {
        if (premier && !i.value && s.mdpRobuste) { jb.style.width = "100%"; t.textContent = "✔ Un mot de passe robuste a été choisi (il n'est pas enregistré, par sécurité)."; return; }
        var r = L.robustesse(i.value); jb.style.width = (25 * (4 - r.manque.length)) + "%";
        t.textContent = r.ok ? "✔ Mot de passe robuste." : "↻ Pas encore robuste : " + r.manque.map(function (k) { return L.TEXTES_MDP[k]; }).join(", ") + ".";
      }
      i.addEventListener("input", function () { var r = L.robustesse(i.value); s.mdpRobuste = r.ok; s.mdpManque = r.manque; maj(); sauver(); });
      lab.appendChild(i); m.appendChild(lab); m.appendChild(j); m.appendChild(t); maj(true); f1.appendChild(m);
    }
    z.appendChild(f1);
    ["camera", "box_domotique"].forEach(function (id) {
      s[id] = s[id] || {}; var f = el("fieldset"); f.appendChild(el("legend", {}, app(id).nom));
      if (!s[id].identifiants) {
        f.appendChild(el("p", {}, "Identifiants d'usine : admin / 1234."));
        var lab = el("label", {}, "Nouveau mot de passe "), i = el("input", { type: "text", autocomplete: "off" });
        var b = el("button", { type: "button" }, "Remplacer les identifiants d'usine");
        b.addEventListener("click", function () {
          var r = L.robustesse(i.value);
          if (!r.ok) { message("Ce mot de passe n'est pas robuste : " + r.manque.map(function (k) { return L.TEXTES_MDP[k]; }).join(", ") + ".", true); return; }
          s[id].identifiants = true; sauver(); construireSecurite(); message("Identifiants de " + app(id).nom + " remplacés.");
        });
        lab.appendChild(i); f.appendChild(lab); f.appendChild(b);
      } else f.appendChild(el("p", {}, "✔ Identifiants d'usine remplacés."));
      f.appendChild(caseACocher("Activer les mises à jour automatiques", s[id].majs, function (v) { s[id].majs = v; }));
      z.appendChild(f);
    });
    var f3 = el("fieldset"); f3.appendChild(el("legend", {}, "Réseau séparé pour les objets connectés"));
    f3.appendChild(caseACocher("Activer le réseau séparé « Objets connectés »", s.reseauObjets, function (v) { s.reseauObjets = v; construireSecurite(); }));
    if (s.reseauObjets) {
      s.reseaux = s.reseaux || {};
      SC.appareils.filter(function (a) { return a.reseau; }).forEach(function (a) {
        var lab = el("label", {}, app(a.id).nom + " : "), sel = el("select");
        [["", "— choisir —"], ["principal", "réseau de la famille"], ["objets", "objets connectés"]].forEach(function (o) { sel.appendChild(el("option", { value: o[0] }, o[1])); });
        sel.value = s.reseaux[a.id] || "";
        sel.addEventListener("change", function () { s.reseaux[a.id] = sel.value; sauver(); });
        lab.appendChild(sel); f3.appendChild(lab);
      });
    }
    z.appendChild(f3);
  }

  /* ── Mission 4 : test, indices, résultats ──────────────────────────────── */
  function codeDuPoint(p) {
    if (p.etat === "valide") return null;
    if (p.id === "chemins") return p.details[0].code;
    if (p.id === "wifi") return p.details[0].code || "wifi-faible";
    if (p.id === "liaisons") return p.details[0].code;
    if (p.id === "securite") return "securite";
    if (p.id === "scenario") return p.details.arret.code === "non-relie" ? "liaison-inadaptee" : p.details.arret.code;
  }
  function lieuDuPoint(p) {
    if (p.id === "chemins" || p.id === "wifi") return p.details[0] && p.details[0].ou;
    if (p.id === "liaisons") return L.positionAppareil(P, SC, p.details[0].id);
    return null;
  }
  function tester() {
    etat.essais = (etat.essais || 0) + 1; sauver();
    ui.resultat = L.controler(P, etat, SC); afficherResultats();
  }
  function afficherResultats() {
    var z = $("resultats"), r = ui.resultat; z.textContent = "";
    $("essais").textContent = etat.essais ? "Essais : " + etat.essais : "";
    if (!r) return;
    var v = el("p", { "class": "verdict " + (r.fonctionnel ? "ok" : "ko") }, r.fonctionnel ? "✔ Installation fonctionnelle en tout point. Bravo !" : "↻ L'installation n'est pas encore fonctionnelle : regardez les points à revoir.");
    z.appendChild(v);
    r.points.forEach(function (p) {
      var d = el("div", { "class": "resultat " + p.etat });
      var t = el("div", { "class": "tete" }); t.appendChild(el("span", { "class": "symbole", "aria-hidden": "true" }, p.etat === "valide" ? "✔" : "↻"));
      t.appendChild(el("span", {}, p.titre + " — " + (p.etat === "valide" ? "validé" : "à revoir"))); d.appendChild(t);
      d.appendChild(el("p", {}, p.explication));
      var code = codeDuPoint(p);
      if (code) {
        var zi = el("div"), rang = ui.indices[code] == null ? (etat.aide === "accompagne" ? 0 : -1) : ui.indices[code];
        function montrerIndices() { zi.textContent = ""; for (var k = 0; k <= rang; k++) zi.appendChild(el("p", { "class": "indice" }, (k === 2 ? "Solution : " : "Indice " + (k + 1) + " : ") + L.indice(SC, code, k))); }
        montrerIndices();
        if (rang < 2) {
          var bi = el("button", { type: "button" }, rang < 0 ? "Un indice" : "Un autre indice");
          bi.addEventListener("click", function () { rang = Math.min(2, rang + 1); ui.indices[code] = rang; montrerIndices(); if (rang >= 2) bi.remove(); else bi.textContent = "Un autre indice"; });
          d.appendChild(bi);
        }
        var lieu = lieuDuPoint(p);
        if (lieu) {
          var bm = el("button", { type: "button" }, "Montrer sur le plan");
          bm.addEventListener("click", function () { ui.marque = { niveau: lieu.niveau, x: lieu.x, y: lieu.y, texte: "à revoir ici" }; montrerNiveau(lieu.niveau); $("plan").scrollIntoView({ block: "center" }); });
          d.appendChild(el("span", {}, " ")); d.appendChild(bm);
        }
        d.appendChild(zi);
      }
      z.appendChild(d);
    });
  }

  /* ── Bilan imprimable (§8) ──────────────────────────────────────────────── */
  function bilan() {
    var z = $("bilan"); z.hidden = false; z.textContent = "";
    var r = L.controler(P, etat, SC);
    z.appendChild(el("h2", {}, "Bilan — Le réseau de la maison LAMY"));
    z.appendChild(el("p", {}, "Binôme : " + (etat.binome.noms || "—") + " · Classe : " + (etat.binome.classe || "—") + " · " + new Date().toLocaleDateString("fr-FR") + " · Essais du test : " + (etat.essais || 0)));
    z.appendChild(el("p", { "class": "verdict " + (r.fonctionnel ? "ok" : "ko") }, r.fonctionnel ? "✔ Installation fonctionnelle en tout point" : "↻ Installation à terminer"));
    var plans = el("div", { "class": "plans page" });
    ["level0", "level1"].forEach(function (n) {
      var fig = el("figure"), s = document.createElementNS(SVGNS, "svg"); s.appendChild(sv("title", {}, "")); dessinerNiveau(s, n, { bilan: true });
      fig.appendChild(s); fig.appendChild(el("figcaption", {}, n === "level0" ? "Rez-de-chaussée" : "Étage")); plans.appendChild(fig);
    });
    z.appendChild(plans);
    var t = el("table"), th = el("tr"), tete = el("thead");   // sécable : 13 lignes, en-tête répété sur la page suivante
    ["Appareil", "Pièce", "Liaison", "Raison choisie"].forEach(function (h) { th.appendChild(el("th", {}, h)); }); tete.appendChild(th); t.appendChild(tete);
    SC.appareils.forEach(function (a) {
      var tr = el("tr"), l = etat.liaisons[a.id];
      [app(a.id).nom, a.id === "tablette" ? "suit l'enfant" : app(a.id).piece, etatLien(a.id), l && l.justif != null ? a.justifs[l.justif] : "—"].forEach(function (c) { tr.appendChild(el("td", {}, c)); });
      t.appendChild(tr);
    });
    z.appendChild(el("h3", {}, "Liaisons et justifications")); z.appendChild(t);
    var t2 = el("table", { "class": "page" }); var th2 = el("tr"); ["Point vérifié", "État", "Explication"].forEach(function (h) { th2.appendChild(el("th", {}, h)); }); var tete2 = el("thead"); tete2.appendChild(th2); t2.appendChild(tete2);
    r.points.forEach(function (p) { var tr = el("tr"); [p.titre, p.etat === "valide" ? "✔ validé" : "↻ à revoir", p.explication].forEach(function (c) { tr.appendChild(el("td", {}, c)); }); t2.appendChild(tr); });
    z.appendChild(el("h3", {}, "Contrôle de l'installation")); z.appendChild(t2);
    var inutiles = L.prisesInutiles(P, etat, SC);
    if (inutiles.length) z.appendChild(el("p", {}, "Prises murales qui ne servent à rien : " + inutiles.map(function (id) { return piece(objet(id)); }).join(", ") + "."));
    var bi = el("button", { type: "button", "class": "primaire" }, "Imprimer le bilan"); bi.addEventListener("click", function () { window.print(); });
    var bf = el("button", { type: "button" }, "Fermer le bilan"); bf.addEventListener("click", function () { z.hidden = true; });
    var pz = el("p", { "class": "bilan-actions" }); pz.appendChild(bi); pz.appendChild(document.createTextNode(" ")); pz.appendChild(bf); z.insertBefore(pz, z.children[1]);
    z.scrollIntoView({ block: "start" });
  }

  /* ── Navigation ─────────────────────────────────────────────────────────── */
  function montrerNiveau(n) {
    ui.niveau = n;
    Array.prototype.forEach.call(document.querySelectorAll(".niv"), function (b) { b.setAttribute("aria-pressed", String(b.dataset.niveau === n)); });
    ui.zones = zonesGuidees(ui.outil); dessiner();
  }
  function ouvrirMission(id) {
    ui.mission = id;
    ["m1", "m2", "m3", "m4"].forEach(function (m) { $(m).hidden = m !== id; $("t-" + m).setAttribute("aria-selected", String(m === id)); });
    if (id === "m2" && !etat.rolesChanges) { etat.rolesChanges = true; changerRoles(); }
    if (id !== "m1" && ui.outil) choisirOutil(ui.outil);
  }
  function toutMettreAJour() { listeMateriel(); cablesMateriel(); listeAppareils(); dessiner(); if (ui.resultat) { ui.resultat = L.controler(P, etat, SC); afficherResultats(); } window.dispatchEvent(new CustomEvent("lamy:etat", { detail: etat })); }

  /* ── Démarrage ──────────────────────────────────────────────────────────── */
  function demarrer() {
    construirePalette();
    ["m1", "m2", "m3", "m4"].forEach(function (m) { $("t-" + m).addEventListener("click", function () { ouvrirMission(m); }); });
    document.querySelector(".missions").addEventListener("keydown", function (ev) {
      if (ev.key !== "ArrowRight" && ev.key !== "ArrowLeft") return;
      var l = ["m1", "m2", "m3", "m4"], i = l.indexOf(ui.mission) + (ev.key === "ArrowRight" ? 1 : -1); i = (i + 4) % 4; ouvrirMission(l[i]); $("t-" + l[i]).focus();
    });
    Array.prototype.forEach.call(document.querySelectorAll(".niv"), function (b) { b.addEventListener("click", function () { montrerNiveau(b.dataset.niveau); }); });
    $("couverture").addEventListener("change", dessiner);
    $("aide-niveau").addEventListener("change", function () { etat.aide = $("aide-niveau").value; sauver(); ui.zones = zonesGuidees(ui.outil); toutMettreAJour(); if (ui.appareil) choisirAppareil(ui.appareil); });
    $("b-lexique").addEventListener("click", function () { $("d-lexique").showModal(); });
    $("b-enregistrer").addEventListener("click", function () {
      var a = el("a", { href: URL.createObjectURL(new Blob([L.serialiser(etat)], { type: "application/json" })), download: "reseau-lamy-" + (etat.binome.classe || "classe") + "-" + (etat.binome.noms || "binome").replace(/[^\p{L}\p{Nd}]+/gu, "-") + ".json" });
      document.body.appendChild(a); a.click(); a.remove(); message("Fichier de sauvegarde téléchargé : rangez-le dans le dossier du binôme.");
    });
    $("b-reprendre").addEventListener("click", function () { $("f-reprendre").click(); });
    $("f-reprendre").addEventListener("change", function () {
      var f = this.files[0]; if (!f) return;
      f.text().then(function (t) {
        var r = L.restaurer(t, SC);
        if (!r.ok) { message(r.message, true); return; }
        etat = r.etat; etat.pilote = (etat.pilote || 0) + 1;
        ui.appareil = ui.chemin = ui.marque = null; ui.indices = {}; $("fiche-appareil").hidden = true;   // rien de l'ancien état
        sauver(); initialiserVues(); majRoles(true); message("Progression reprise depuis le fichier. Nouvelle séance : changez de rôle.");
      });
      this.value = "";
    });
    $("b-bilan").addEventListener("click", bilan);
    $("b-tester").addEventListener("click", tester);
    $("b-visite").addEventListener("click", function () {
      $("visite").hidden = false; $("visite").scrollIntoView({ block: "start" });
      if (!window.LAMY3D) { $("visite-vue").innerHTML = "<p class='sans3d'>La visite 3D ne peut pas s'afficher sur ce poste ; le reste du simulateur fonctionne. Le scénario se lit étape par étape ci-contre.</p>"; }
      window.dispatchEvent(new CustomEvent("lamy:visite", { detail: etat }));
    });
    $("b-visite-fermer").addEventListener("click", function () { $("visite").hidden = true; window.dispatchEvent(new CustomEvent("lamy:visite-fermee")); });
    $("b-scenario").addEventListener("click", function () { window.dispatchEvent(new CustomEvent("lamy:scenario", { detail: L.scenarioDeVie(P, etat, SC) })); if (!window.LAMY3D) afficherScenario(L.scenarioDeVie(P, etat, SC)); });
    accueil();
  }
  function afficherScenario(v) {
    var ol = $("scenario-etapes"); ol.textContent = "";
    v.etapes.forEach(function (e) { ol.appendChild(el("li", { "class": e.joue ? (e.ok ? "ok" : "ko") : "" }, e.texte + (e.joue ? (e.ok ? " — réussi" : " — arrêt") : " — non joué"))); });
    if (v.arret) ol.appendChild(el("li", { "class": "ko" }, "Pourquoi : " + v.arret.explication));
  }
  window.LAMY_UI = { afficherScenario: afficherScenario, etat: function () { return etat; }, plan: P, scenario: SC };
  function initialiserVues() { $("aide-niveau").value = etat.aide; $("binome-aff").textContent = "Projet 1 · étape 4 · " + etat.binome.noms + " (" + etat.binome.classe + ")"; construireSecurite(); ui.resultat = null; afficherResultats(); toutMettreAJour(); majRoles(false); }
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
    var accueilFait = false;
    d.addEventListener("cancel", function (ev) { ev.preventDefault(); });
    d.addEventListener("close", function () { if (!accueilFait) setTimeout(function () { if (!d.open) d.showModal(); $("a-classe").focus(); }, 0); });
    $("form-accueil").addEventListener("submit", function () {
      var classe = $("a-classe").value.trim(), nomsB = $("a-noms").value.trim(); accueilFait = true;
      var aide = (document.querySelector("input[name=a-aide]:checked") || {}).value || "autonome";
      etat.binome = { classe: classe, noms: nomsB };
      var r = L.restaurer(localStorage.getItem(cle()) || "", SC);
      if (r.ok) {
        etat = r.etat; if (etat.modifie && Date.now() - etat.modifie > 90 * 60000) { etat.pilote = (etat.pilote || 0) + 1; setTimeout(function () { majRoles(true); }, 50); }
        message("Progression reprise. Bon travail !");
      } else { etat.aide = aide; sauver(); message("Aucune progression enregistrée sur ce poste pour ce binôme : nouvelle installation. (Vous avez un fichier ? Bouton « Reprendre ».)"); }
      initialiserVues();
    });
    if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer); else demarrer();
})();
