/* ════════════════════════════════════════════════════════════════════
   Capsule 5e « Scénariser l'éclairage » — INTERFACE
   Identité (site ou code de classe), entrée « Nous commençons / Nous
   reprenons notre travail », déroulé des étapes, interactions (glisser,
   clic-clic, clavier), vérification, remédiation, « À reporter sur ta
   fiche », envoi de l'avancement (repris de la synthèse P11).
   ════════════════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  var C = window.ECL_CONTENU, EMP = window.ECL_EMPREINTES || {}, CFG = window.ECLAIRAGE_CONFIG, V = window.ECL_VUES;
  var IDS = C.etapes.map(function (d) { return d.id; });
  var DEFS = {}; C.etapes.forEach(function (d) { DEFS[d.id] = d; });
  var ls = window.localStorage, ss = window.sessionStorage;
  function $(id) { return document.getElementById(id); }
  function slug(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  function lireJSON(cle, def) { try { var v = JSON.parse(ls.getItem(cle)); return v == null ? def : v; } catch (e) { return def; } }

  /* ═════════════ Identité ═════════════ */
  var USER = { id: "", p: "", n: "", c: "" }, MODE = "", COMPTE = "", T = null, etat = null;
  function identiteSite() {
    if (window.parent === window) return false;    /* lien direct : on ne reprend pas le dernier élève du site */
    var d = lireJSON(CFG.cleIdentite, null);
    if (d && d.p && d.n) { USER = { id: d.id || "", p: d.p, n: d.n, c: d.c || "" }; MODE = "site"; return true; }
    return false;
  }
  function identiteLibre() {
    try {
      var d = JSON.parse(ss.getItem(CFG.cleLibre) || "null");
      if (d && d.p && d.n && d.c) { USER = { id: "", p: d.p, n: d.n, c: d.c }; MODE = "libre"; return true; }
    } catch (e) {}
    return false;
  }
  function eid() { return USER.id || (CFG.cap + "." + (slug(USER.c) || "5x") + "." + (slug(USER.p + " " + USER.n) || "eleve")); }
  function nomEleve() { return (USER.p + " " + USER.n).trim(); }

  /* ═════════════ Écrans ═════════════ */
  function montrer(nom) {
    ["acces", "entree", "parcours", "verrou"].forEach(function (e) { $("ecran-" + e).hidden = e !== nom; });
    document.documentElement.setAttribute("data-ecran", nom);
    $("outils").hidden = nom !== "parcours";
    $("btn-binome").hidden = nom !== "parcours";
    try { if (window.ConfortLecture) ConfortLecture.placer(); } catch (e) {}
    try { if (window.LectureImmersive) LectureImmersive.placer(); } catch (e) {}
  }
  function majQui() {
    var b = etat && etat.ident ? etat.ident.prenoms : nomEleve();
    $("qui").innerHTML = "<b>" + V.esc(b || nomEleve()) + (USER.c ? " · " + V.esc(USER.c) : "") + "</b>"
      + (MODE === "site" ? '<span class="qui-compte">compte de ' + V.esc(nomEleve()) + "</span>" : "");
  }

  /* — Accès par code de classe (lien direct, sans compte) — */
  function ecranAcces(msg) {
    var classes = Object.keys(CFG.codesClasses || {}).sort();
    var h = '<div class="carte acces"><h2>Accès à l\'activité</h2>';
    if (!classes.length) {
      h += "<p>Ouvre cette activité depuis le site de Technologie du collège, avec ton compte.</p></div>";
    } else {
      h += "<p>Écris ton prénom, ton nom, ta classe et le code donné par ton professeur.</p>"
        + '<form id="f-acces" novalidate><label>Prénom<input id="a-p" autocomplete="off" maxlength="30" required></label>'
        + '<label>Nom<input id="a-n" autocomplete="off" maxlength="30" required></label>'
        + '<label>Classe<select id="a-c"><option value="">— choisis —</option>' + classes.map(function (c) { return '<option>' + V.esc(c) + "</option>"; }).join("") + "</select></label>"
        + '<label>Code de la classe<input id="a-code" autocomplete="off" maxlength="20" required></label>'
        + (msg ? '<p class="retour ko" role="alert">' + V.esc(msg) + "</p>" : "")
        + '<button type="submit" class="bouton">Entrer</button></form></div>';
    }
    $("ecran-acces").innerHTML = h;
    montrer("acces");
    var f = $("f-acces");
    if (f) f.addEventListener("submit", function (ev) { ev.preventDefault(); validerAcces(); });
  }
  function octets(t) { return new TextEncoder().encode(t); }
  function b64(buf) { var s = "", o = new Uint8Array(buf); for (var i = 0; i < o.length; i++) s += String.fromCharCode(o[i]); return btoa(s); }
  /* = empreinteCode() d'index.html (sel « stp-techno:code: », 100 000 itérations, majuscules). */
  function empreinteCode(seqId, code) {
    return crypto.subtle.importKey("raw", octets(code.toUpperCase()), "PBKDF2", false, ["deriveBits"]).then(function (k) {
      return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: octets("stp-techno:code:" + seqId), iterations: 100000 }, k, 256);
    }).then(function (b) { return "#" + b64(b); });
  }
  function validerAcces() {
    var p = $("a-p").value.trim(), n = $("a-n").value.trim(), c = $("a-c").value, code = $("a-code").value.trim();
    if (!p || !n || !c || !code) { ecranAcces("Remplis les quatre cases."); return; }
    empreinteCode(CFG.cap + ":" + c, code).then(function (h) {
      if (h !== CFG.codesClasses[c]) { ecranAcces("Ce code ne correspond pas à cette classe."); return; }
      try { ss.setItem(CFG.cleLibre, JSON.stringify({ p: p, n: n.toUpperCase(), c: c })); } catch (e) {}
      demarrer();
    });
  }

  /* — Entrée : commencer ou reprendre — */
  function ecranEntree(msg) {
    var travaux = T.liste();
    var jour = function (ms) { return new Date(ms).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }); };
    var h = '<div class="entree"><div class="entree-tete"><div><p class="sur">Séquence 3 · Activité · Situation problème</p><h2>' + V.t(C.fiche.situation) + "</h2>"
      + "<p>On part de l'éclairage public des villes pour arriver à l'éclairage extérieur de notre maison. Gardez votre fiche à côté de vous : vous y recopierez chaque réponse validée.</p></div>"
      + '<div class="entree-maison" aria-hidden="true">' + V.maison(0) + "</div></div>"
      + '<div class="entree-choix">'
      + '<form class="carte entree-bloc" id="f-commencer" novalidate><h3>Nous commençons</h3>'
      + '<p>Élève connecté : <b>' + V.esc(nomEleve()) + "</b>" + (USER.c ? " (" + V.esc(USER.c) + ")" : "") + "</p>"
      + '<label for="e-binome">Prénom de ton binôme</label><input id="e-binome" autocomplete="off" maxlength="30" placeholder="Prénom">'
      + '<label class="case"><input type="checkbox" id="e-seul"> Je travaille seul aujourd\'hui</label>'
      + (msg ? '<p class="retour ko" role="alert">' + V.esc(msg) + "</p>" : "")
      + '<button type="submit" class="bouton">Commencer</button></form>'
      + '<div class="carte entree-bloc"><h3>Nous reprenons notre travail</h3>';
    if (travaux.length) {
      h += "<p>Choisis votre travail, enregistré sur cet ordinateur :</p><ul class=\"travaux\">"
        + travaux.map(function (t) {
          return '<li><button type="button" class="travail" data-reprendre="' + V.esc(t.id) + '"><span class="tr-nom"><b>' + V.esc(t.prenoms) + "</b></span>"
            + '<span class="tr-etat">' + V.esc(t.avancement || "") + " · " + V.esc(jour(t.maj)) + "</span></button></li>";
        }).join("") + "</ul>";
    } else h += '<p class="aide">Aucun travail enregistré pour ton compte sur cet ordinateur.</p>';
    h += '<p class="aide">Un travail reste sur cet ordinateur 3 semaines après sa dernière modification.</p></div></div></div>';
    $("ecran-entree").innerHTML = h;
    montrer("entree");
    majQui();
    $("f-commencer").addEventListener("submit", function (ev) { ev.preventDefault(); commencer(); });
    Array.prototype.forEach.call(document.querySelectorAll("[data-reprendre]"), function (b) {
      b.addEventListener("click", function () { T.ouvrir(b.getAttribute("data-reprendre")); chargerTravail(); });
    });
  }
  function commencer() {
    var bin = $("e-binome").value.trim().replace(/\s+/g, " "), seul = $("e-seul").checked;
    if (!bin && !seul) { ecranEntree("Écris le prénom de ton binôme, ou coche « Je travaille seul aujourd'hui »."); $("e-binome").focus(); return; }
    bin = seul ? "" : bin.charAt(0).toUpperCase() + bin.slice(1);
    var prenoms = bin ? USER.p + " et " + bin : USER.p;
    T.creer({ prenoms: prenoms, classe: USER.c });
    etat = ECL.nouvelEtat({ prenoms: prenoms, binome: bin, classe: USER.c }, IDS);
    sauver(true);
    ouvrirParcours();
  }
  function chargerTravail() {
    var brut = lireJSON(T.prefixe() + "etat", null);
    if (!brut || !brut.v) { T.fermer(); ecranEntree(); return; }
    etat = brut;
    ouvrirParcours();
  }
  function changerBinome() {
    sauver(false);
    envoyer(true);
    T.fermer(); etat = null; VUE = null;
    ecranEntree();
    var e = $("e-binome"); if (e) e.focus();
  }

  /* ═════════════ Enregistrement ═════════════ */
  function avancementTexte() {
    if (!etat) return "";
    if (etat.fini) return "Activité terminée";
    var d = DEFS[etat.courant];
    return "Partie " + d.partie + " · Question " + d.question;
  }
  function sauver(envoi) {
    if (!etat || !T.courant()) return;
    etat.maj = Date.now();
    try { ls.setItem(T.prefixe() + "etat", JSON.stringify(etat)); } catch (e) {}
    T.toucher({ avancement: avancementTexte(), prenoms: etat.ident.prenoms });
    if (envoi) envoyer(envoi === "vite");
  }

  /* ═════════════ Parcours ═════════════ */
  var VUE = null;            /* étape affichée (peut être une étape déjà validée, en relecture) */
  var CHOIX = null;          /* sélection en cours pour le clic-clic : {opt: v} ou {carte: id} */
  var MARQUES = {};          /* cases à revoir après un essai : {etape: {case: true}} */
  var REDUITES = {};         /* options réduites (aide 2 et 3, mode adapté) : {etape: {case: [v]}} */
  var BIS = null;            /* parcours d'entraînement en cours */
  var RETOUR = null;         /* dernier retour affiché : {id, html, ton} */
  var verifEnCours = false;

  /* ═════════════ Réglages du professeur (plafond, pause de la classe, mode adapté imposé) ═════════════
     Action « capsule_reglages » du serveur (PATCH-BACKEND-REGLAGES.md). Lus à l'ouverture et à
     chaque changement de partie. Serveur pas encore à jour ou réseau absent : rien ne change. */
  var PLAFOND = CFG.plafondDefaut == null ? null : CFG.plafondDefaut, PAUSE = false;
  function lireReglages(fini) {
    var q = "?action=capsule_reglages&cap=" + CFG.cap + "&cls=" + encodeURIComponent(USER.c || "") + "&eid=" + encodeURIComponent(eid())
      + "&secret=" + encodeURIComponent(CFG.secret) + "&t=" + Date.now();
    fetch(urlLecture() + q).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.ok) { try { console.info("[eclairage5e] réglages indisponibles : " + (d && d.error || "?")); } catch (e) {} if (fini) fini(); return; }
      PLAFOND = d.plafond == null || d.plafond === "" ? (CFG.plafondDefaut == null ? null : CFG.plafondDefaut) : Number(d.plafond);
      PAUSE = d.bloque === true;
      if (etat && !!etat.impose !== (d.adapte === true)) {
        etat.impose = d.adapte === true;
        document.documentElement.classList.toggle("adapte", !!(etat.adapte || etat.impose));
        $("btn-adapte").setAttribute("aria-pressed", String(!!(etat.adapte || etat.impose)));
        if (etat.impose) confortAdapte();
        sauver(false);
      }
      if (fini) fini();
    }).catch(function () { if (fini) fini(); });
  }
  function appliquerReglages() {
    if (!etat || VERROU) return;
    if (PAUSE) {
      $("ecran-verrou").innerHTML = '<div class="carte verrou"><h2>Activité en pause</h2><p>Ton professeur a mis l\'activité en pause pour la classe. Ton travail est gardé sur cet ordinateur : tu le retrouveras quand elle reprendra.</p></div>';
      montrer("verrou"); return;
    }
    if (document.documentElement.getAttribute("data-ecran") === "parcours") rendre(false);
  }
  /* Mode adapté : consignes une par une, police Luciole, interligne (module de confort partagé). */
  function confortAdapte() {
    try { if (window.ConfortLecture && ConfortLecture.imposer) ConfortLecture.imposer({ fraction: true, police: "luciole", interligne: 1 }); } catch (e) {}
  }

  function ouvrirParcours() {
    lireReglages(appliquerReglages);
    montrer("parcours");
    document.documentElement.classList.toggle("adapte", !!(etat.adapte || etat.impose));
    $("btn-adapte").setAttribute("aria-pressed", String(!!(etat.adapte || etat.impose)));
    majQui();
    VUE = etat.fini ? IDS[IDS.length - 1] : etat.courant;
    rendre(true);
  }
  function niveauOptions(id) {
    var e = etat.etapes[id] || { aide: 0 };
    var n = e.aide >= 3 ? 3 : e.aide >= 2 ? 2 : 0;
    if ((etat.adapte || etat.impose) && n < 2) n = 2;
    return n;
  }
  /* Amorce d'un tableau (aide 2 et plus, mode adapté) : les colonnes d'entrées sont
     données, la colonne de sortie reste à trouver. Une ligne modifiée perd sa sortie. */
  function amorceActive(d) { return !!(d.amorce && niveauOptions(d.id) >= 2 && !lectureSeule(d.id)); }
  function appliquerAmorce(d) {
    if (!amorceActive(d)) return;
    var rep = repDe(d.id);
    (d.lignesDe || []).forEach(function (cols) {
      var change = false;
      cols.forEach(function (c) { if (d.amorce[c] != null && rep[c] !== d.amorce[c]) { rep[c] = d.amorce[c]; change = true; } });
      if (change) cols.forEach(function (c) { if (d.amorce[c] == null) delete rep[c]; });
    });
  }
  function preparerOptions(id) {
    var d = DEFS[id], n = niveauOptions(id);
    if (d.ensemble) { appliquerAmorce(d); delete REDUITES[id]; return Promise.resolve(); }
    if (!n || d.type === "tri" || !EMP[id]) { delete REDUITES[id]; return Promise.resolve(); }
    if (REDUITES[id] && REDUITES[id]._n === n) return Promise.resolve();
    return ECL.optionsReduites(d, EMP[id], n).then(function (r) { r._n = n; REDUITES[id] = r; });
  }
  function caseDef(d, cid) { for (var i = 0; i < d.cases.length; i++) if (d.cases[i].id === cid) return d.cases[i]; return null; }
  function optionsDe(d, cid) {
    var c = caseDef(d, cid), opts = c ? c.options : [];
    var red = REDUITES[d.id] && REDUITES[d.id][cid];
    return red ? opts.filter(function (o) { return red.indexOf(ECL.valeur(o)) >= 0; }) : opts;
  }
  function texteOption(d, cid, v) {
    var c = caseDef(d, cid);
    if (!c) return v;
    for (var i = 0; i < c.options.length; i++) if (ECL.valeur(c.options[i]) === v) return c.options[i].t || c.options[i];
    return v;
  }
  function estBascule(d, cid) { var c = caseDef(d, cid); return !!c && c.options.length === 2 && d.type !== "tri" && !d.pasDeBascule; }
  function repDe(id) { return ECL.etapeDe(etat, id).rep; }
  function lectureSeule(id) { return !!(etat.etapes[id] && etat.etapes[id].ok); }

  /* — Rendu général — */
  function rendre(focusTitre) {
    var actif = document.activeElement, cleFocus = actif && actif.getAttribute ? actif.getAttribute("data-f") : null;
    rendreCarteParcours();
    rendreAside();
    majProgression();
    var d = DEFS[VUE];
    $("repere").innerHTML = "<b>Partie " + d.partie + " · Question " + d.question + "</b><span> — " + V.t(C.parties[d.partie - 1].titre) + "</span>";
    if (etat.fini && VUE === IDS[IDS.length - 1] && etat.etapes[VUE].recopie) { rendreFin(); return; }
    if (!(etat.etapes[VUE] && etat.etapes[VUE].ok) && PLAFOND != null && d.partie > PLAFOND) {
      $("etape").innerHTML = '<div class="fin"><div class="fin-maison" aria-hidden="true">' + V.maison(partiesValidees()) + "</div>"
        + '<h2 id="etape-titre" tabindex="-1">La partie ' + d.partie + " s'ouvrira bientôt</h2>"
        + "<p>Ton professeur ouvrira la partie " + d.partie + " après la mise en commun. En attendant, vérifie que ta fiche est complète : tu peux relire les étapes validées dans « Le parcours ».</p></div>";
      if (focusTitre) { var tp = $("etape-titre"); if (tp) tp.focus(); }
      return;
    }
    preparerOptions(VUE).then(function () {
      $("etape").innerHTML = htmlEtape(d);
      brancherEtape(d);
      apresRendu();
      if (focusTitre) { var t = $("etape-titre"); if (t) t.focus(); }
      else if (cleFocus) { var el = document.querySelector('#etape [data-f="' + cleFocus + '"]'); if (el) el.focus(); }
      if (focusTitre && (etat.adapte || etat.impose)) lireAHauteVoix(d);
    });
  }
  function majProgression() {
    var r = ECL.resume(etat, IDS);
    $("pcount").textContent = r.valides + " / " + r.total + " étapes";
    $("pbar-in").style.width = Math.round(100 * r.valides / r.total) + "%";
    $("pbar").setAttribute("aria-valuenow", String(r.valides));
    $("pbar").setAttribute("aria-valuemax", String(r.total));
  }
  function partiesValidees() {
    var n = 0;
    for (var p = 1; p <= 4; p++) {
      var ids = IDS.filter(function (id) { return ECL.partieDe(id) === p; });
      if (ids.length && ids.every(function (id) { return etat.etapes[id] && etat.etapes[id].recopie; })) n = p; else break;
    }
    return n;
  }
  function rendreAside() {
    var d = DEFS[VUE];
    $("maison").innerHTML = V.maison(partiesValidees());
    $("mini").innerHTML = V.miniature(C, d.page, d.zone)
      + '<p class="mini-leg">Ta fiche, page ' + d.page + ' sur 6 : la zone surlignée est celle de la question.</p>';
  }
  function rendreCarteParcours() {
    var h = "";
    C.parties.forEach(function (p) {
      var ids = IDS.filter(function (id) { return ECL.partieDe(id) === p.n; });
      if (!ids.length) {
        h += '<li class="cp-partie verrou"><span class="cp-n">' + p.n + '</span><span class="cp-t">' + V.t(p.titre) + '</span><span class="cp-bientot">bientôt</span></li>';
        return;
      }
      h += '<li class="cp-partie"><span class="cp-n">' + p.n + '</span><span class="cp-t">' + V.t(p.titre) + '</span><ol class="cp-etapes">';
      ids.forEach(function (id) {
        var e = etat.etapes[id], d = DEFS[id], ouverte = ECL.ouverte(etat, IDS, id, PLAFOND);
        var cl = e && e.ok ? "ok" : ouverte ? "cours" : "verrou";
        if (e && e.bis && !e.ok) cl += " remed";
        if (e && e.appel && !e.ok) cl += " appel";
        var lib = "Question " + d.question + (/[a-d]$/.test(id) ? " " + id.slice(-1) : "");
        var etatTxt = e && e.ok ? "validée" : ouverte ? "en cours" : "verrouillée";
        h += '<li><button type="button" class="cp-e ' + cl + (id === VUE ? " vue" : "") + '" data-aller="' + id + '"' + (ouverte || (e && e.ok) ? "" : ' aria-disabled="true"')
          + ' aria-label="Partie ' + d.partie + ", " + lib + " : " + etatTxt + '"' + (id === VUE ? ' aria-current="step"' : "") + ">"
          + '<span aria-hidden="true">' + (e && e.ok ? "✓" : d.question + (/[a-d]$/.test(id) ? id.slice(-1) : "")) + "</span></button></li>";
      });
      h += "</ol></li>";
    });
    $("carte-parcours").innerHTML = h;
  }

  /* — Une étape — */
  function htmlEtape(d) {
    var e = ECL.etapeDe(etat, d.id), fait = e.ok, partie = C.parties[d.partie - 1];
    var premiere = IDS.indexOf(d.id) === IDS.findIndex(function (id) { return ECL.partieDe(id) === d.partie; });
    var h = "";
    if (premiere) h += '<div class="bandeau" data-secondaire><p class="sur">Partie ' + d.partie + "</p><h2>" + V.t(partie.titre) + "</h2>"
      + (partie.intro ? "<p>" + V.t(partie.intro) + "</p>" : "") + '<p class="objectif"><b>Objectif :</b> ' + V.t(partie.objectif) + "</p></div>";
    if (d.intro) h += '<p class="intro-q">' + V.t(d.intro) + "</p>";
    h += '<h2 id="etape-titre" tabindex="-1" class="q-titre"><span class="q-num">' + d.question + ".</span> " + V.t(d.titre) + "</h2>";
    h += '<div class="consigne" data-etapes>'
      + '<div class="etape" data-consigne><span class="consigne-picto">' + V.picto(d.picto) + "</span><p>" + V.t(d.consigne) + "</p></div>"
      + (e.aide >= 1 && !fait ? '<div class="etape indice" data-consigne>' + V.picto("ampoule") + "<p><b>Indice :</b> " + V.t(d.indice) + "</p></div>" : "")
      + (d.aide ? '<div class="etape aide-fiche"><p>' + V.t(d.aide) + "</p></div>" : "")
      + "</div>";
    h += htmlMedia(d);
    if (e.appel && !fait) h += '<div class="appel" role="alert">' + V.picto("main", 28) + "<p><b>Appelle ton professeur</b> : il viendra voir avec vous. En attendant, il ne reste que deux choix par case.</p></div>";
    if (d.platine && !fait) h += htmlRotation(d, e);
    if (d.platine && !fait && e.platine === "autre") h += htmlAttente(d);
    else if (d.type === "guide") h += htmlGuide(d, e, fait);
    else if (d.type === "simulateur") h += htmlSimulateur({ checklist: true, prog: programmeValide() });
    else h += BIS && BIS.id === d.id ? htmlBis() : '<div class="zone" id="zone">' + htmlZone(d, fait) + "</div>";
    if (d.libre && !BIS) h += '<label class="libre"><span>' + V.t(d.libre) + '</span><textarea id="libre" data-f="libre" rows="3" maxlength="600">' + V.esc(e.libre || "") + "</textarea></label>";
    if (!BIS && !(d.platine && !fait && e.platine === "autre")) {
      if (!fait && d.type !== "guide") {
        if (d.vue === "test") h += htmlTestSur(e);
        h += '<div class="actions"><button type="button" class="bouton" id="btn-verifier" data-f="verifier">Vérifier</button>';
        if (d.notion && e.bis !== "fait") h += '<button type="button" class="bouton-2" id="btn-bis" data-f="bis">Je veux m\'entraîner d\'abord</button>';
        h += "</div>";
      }
      h += '<div id="retour" class="retour-zone" aria-live="polite">' + (RETOUR && RETOUR.id === d.id ? '<div class="retour ' + RETOUR.ton + '">' + RETOUR.html + "</div>" : "") + "</div>";
      if (e.bis === "propose" && !fait) h += htmlPropositionBis(d);
      if (fait) h += htmlReport(d, e);
    }
    return h;
  }
  function htmlMedia(d) {
    if (d.media === "photos") return '<div class="media photos" data-secondaire><figure><img src="img/ville-nuit-1.webp" width="310" height="234" alt="Une grande ville la nuit, vue d\'avion : des milliers de lampadaires allumés dessinent les rues."><figcaption>Une ville la nuit</figcaption></figure>'
      + '<figure><img src="img/ville-nuit-2.webp" width="631" height="235" alt="Une ville au pied des montagnes, la nuit : toutes les rues sont éclairées."><figcaption>Une agglomération la nuit</figcaption></figure></div>';
    if (d.media === "illustrations") return '<div class="media illus"><figure><img src="img/eclairage-avant.webp" width="256" height="241" alt="Avant : rue vide. Le lampadaire est en veille, à 20 %."><figcaption>Avant</figcaption></figure>'
      + '<figure><img src="img/eclairage-apres.webp" width="256" height="241" alt="Après : un piéton et un cycliste passent. Le lampadaire éclaire à 100 %."><figcaption>Après</figcaption></figure></div>';
    if (d.media === "video") return '<div class="media video"><div class="video-cadre"><iframe src="https://www.youtube-nocookie.com/embed/' + C.rappel.youtube.id + '?rel=0" title="Vidéo : ' + V.esc(C.rappel.youtube.titre) + '" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen"></iframe></div>'
      + '<p class="video-lien"><a href="' + C.rappel.youtube.url + '" target="_blank" rel="noopener">Ouvrir la vidéo sur YouTube</a> (si elle ne s\'affiche pas ici).</p></div>';
    return "";
  }
  function htmlZone(d, fait) {
    var lu = fait;
    if (d.type === "tri") return htmlTri(d, lu);
    var slot = function (cid) { return htmlCase(d, cid, lu); };
    var banque = lu ? "" : htmlBanque(d);
    if (d.vue === "diagramme") {
      if (d.type === "phrase") return banque + V.diagramme({ principale: '<span class="df-phrase">' + htmlMorceaux(d, slot) + "</span>" });
      return banque + V.diagramme({ principale: phraseValidee("2.1"), technique: slot });
    }
    if (d.vue === "chaines") return banque + '<div class="schema">' + V.chaines({ cases: function (cid) { return caseChaines(d, cid, lu); } }) + "</div>";
    if (d.vue === "cartes") return '<details class="rappel-schema" data-secondaire><summary>Revoir le schéma de la question 4 (pastilles ① à ⑤)</summary><div class="schema">'
      + V.chaines({ cases: function (cid) { return caseChaines(DEFS[cid.charAt(0) === "e" ? "2.4b" : "2.4a"], cid, true); } }) + "</div></details>"
      + banque + V.cartes({ cases: slot });
    if (d.vue === "programme") return '<div class="schema-cc">' + V.programme({ cases: slot }) + "</div>"
      + (lu ? "" : '<details class="essai-sim" id="essai-sim"' + (SIM.ouvert ? " open" : "") + '><summary>Essayer mon programme dans le simulateur</summary>'
        + (programmeComplet(d) ? htmlSimulateur({ prog: ECL.programme(repDe(d.id)) }) : '<p class="aide">Complète toutes les cases du programme pour le lancer sur la platine virtuelle.</p>') + "</details>");
    if (d.vue === "test") return '<table class="tab-fiche tab-test"><thead><tr><th scope="col">Présence</th><th scope="col">Luminosité</th><th scope="col">Jour/Nuit</th><th scope="col">Lampe</th></tr></thead><tbody>'
      + d.lignesTest.map(function (l) { return "<tr><td>" + V.t(l[0]) + "</td><td>" + V.esc(l[1]) + "</td><td>" + slot(l[2]) + "</td><td>" + slot(l[3]) + "</td></tr>"; }).join("") + "</tbody></table>";
    if (d.vue === "frise") return '<div class="schema">' + V.frise({ cases: slot }) + "</div>";
    if (d.vue === "chrono") return htmlChrono(d, lu);
    if (d.vue === "logigramme") return '<div class="lg-cadre">' + (lu ? "" : htmlBanqueLogigramme(d)) + '<div class="lg-schema">' + V.logigramme({ cases: slot }) + "</div></div>";
    if (d.vue === "broches") return htmlBroches(d, lu);
    if (d.vue === "scenario") return banque + '<div class="scenario">' + d.cases.map(function (c) {
      return '<p class="sc-l"><span class="sc-m">' + V.t(c.t) + "</span>" + slot(c.id) + "</p>";
    }).join("") + "</div>";
    if (d.type === "phrase") return banque + '<p class="phrase">' + htmlMorceaux(d, slot) + "</p>";
    if (d.type === "liste") return banque + '<ul class="liste">' + d.cases.map(function (c) {
      return '<li><span class="liste-l">' + V.t(c.t) + "</span><span class=\"liste-fl\" aria-hidden=\"true\">→</span>" + slot(c.id) + "</li>";
    }).join("") + "</ul>";
    return banque + '<div class="grille-cases">' + d.cases.map(function (c) { return '<label class="gc"><span>' + V.t(c.t) + "</span>" + slot(c.id) + "</label>"; }).join("") + "</div>";
  }
  /* — Partie 4 : guide Codecraft, rotation des binômes, simulateur — */
  function programmeComplet(d) { var r = repDe(d.id); return d.cases.every(function (c) { return !!r[c.id]; }); }
  function programmeValide() { var e = etat.etapes["4.1b"]; return e && e.ok ? ECL.programme(e.rep) : null; }
  function htmlGuide(d, e, fait) {
    var h = '<ol class="guide">', ouvert = true;
    d.guide.forEach(function (gid, i) {
      var g = C.guide[gid], v = e.rep[gid], choisi = null;
      g.options.forEach(function (o) { if (o.v === v) choisi = o; });
      var reussi = !!(choisi && choisi.ok);
      if (!ouvert && !fait) { h += '<li class="g-etape verrou"><span class="g-n">' + (i + 1) + '</span><span class="g-t">' + V.t(g.titre) + "</span></li>"; return; }
      h += '<li class="g-etape' + (reussi ? " ok" : "") + '"><span class="g-n">' + (reussi ? "✓" : i + 1) + '</span><div class="g-c"><h3 class="g-t">' + V.t(g.titre) + "</h3>"
        + '<p data-consigne>' + V.t(g.texte) + "</p>" + htmlIllustration(gid)
        + '<p class="g-q"><b>' + V.t(g.question) + '</b></p><span class="bascules g-opts" role="radiogroup" aria-label="' + V.esc(g.question) + '">'
        + g.options.map(function (o, j) {
          var sel = v === o.v;
          return '<button type="button" role="radio" class="bascule" aria-checked="' + sel + '" tabindex="' + (sel || (!v && j === 0) ? 0 : -1) + '" data-guide="' + gid + '" data-v="' + o.v + '" data-f="g-' + gid + "-" + o.v + '"' + (fait ? " disabled" : "") + ">"
            + '<span class="coche" aria-hidden="true">' + (sel ? "✓" : "") + "</span>" + V.t(o.t) + "</button>";
        }).join("") + "</span>";
      if (choisi && !choisi.ok && choisi.faq) h += htmlFaq([choisi.faq], true);
      h += "</div></li>";
      if (!reussi) ouvert = false;
    });
    h += "</ol>";
    return h + '<details class="faq-tout"><summary>Dépannage : toutes les questions fréquentes</summary>' + htmlFaq(C.faq.map(function (f) { return f.id; })) + "</details>";
  }
  function htmlFaq(ids, mise) {
    return '<dl class="faq' + (mise ? " mise" : "") + '">' + ids.map(function (id) {
      var f = C.faq.filter(function (x) { return x.id === id; })[0];
      return f ? "<dt>" + V.t(f.q) + "</dt><dd>" + V.t(f.r) + "</dd>" : "";
    }).join("") + "</dl>";
  }
  /* Repères visuels de Codecraft : le libellé réel de l'élément à trouver. */
  function htmlIllustration(gid) {
    var b = function (t, cls) { return '<span class="cc-bouton ' + (cls || "") + '">' + V.t(t) + "</span>"; };
    var m = {
      ouvrir: b("Codecraft-PC", "logo"), langue: b("🌐 Français", "menu"), carte: b("Choisir un appareil") + " → " + b("Arduino Uno", "carte"),
      port: b("Connecter l'appareil") + " → " + b("COM1", "barre") + b("COM4 ✓", "port"), reproduire: '<span class="cc-chapeau mini">setup</span> <span class="cc-chapeau mini">boucle</span>',
      televerser: b("Téléverser", "go") + " → " + b("Téléchargement réussi", "ok"), traceur: b("Moniteur Série") + " → " + b("Traceur série")
    };
    return m[gid] ? '<p class="g-illus" aria-hidden="true">' + m[gid] + "</p>" : "";
  }
  function htmlRotation(d, e) {
    var opts = [["nous", "Nous avons la platine"], ["autre", "L'autre binôme teste en ce moment"], ["panne", "La platine ne fonctionne pas"]];
    return '<div class="rotation"><p><b>La platine est partagée entre deux binômes.</b> Qui l\'a en ce moment ?</p><span class="bascules" role="radiogroup" aria-label="Qui a la platine ?">'
      + opts.map(function (o, j) {
        var sel = e.platine === o[0];
        return '<button type="button" role="radio" class="bascule" aria-checked="' + sel + '" tabindex="' + (sel || (!e.platine && j === 0) ? 0 : -1) + '" data-platine="' + o[0] + '" data-f="pl-' + o[0] + '">' + V.t(o[1]) + "</button>";
      }).join("") + "</span>"
      + (e.platine === "panne" ? '<p class="retour info">Préviens ton professeur. En attendant, le simulateur remplace la platine : ' + (d.type === "guide" ? '<button type="button" class="bouton-2" data-panne-suite data-f="panne-suite">Continuer avec le simulateur</button>' : "teste les situations sur la platine virtuelle, puis indique « simulateur » sous le tableau.") + "</p>" : "")
      + (e.platine === "panne" && d.type !== "guide" ? htmlSimulateur({ prog: programmeValide() }) : "")
      + "</div>";
  }
  function htmlAttente(d) {
    return '<section class="attente" aria-labelledby="attente-t"><h3 id="attente-t">Pendant que l\'autre binôme teste</h3>'
      + "<ol><li><b>Prédisez</b> le comportement : faites les quatre situations sur la platine virtuelle ci-dessous et notez ce que fait la lampe.</li>"
      + "<li><b>Relisez</b> le dépannage : vous gagnerez du temps sur la vraie platine.</li><li><b>Vérifiez</b> que votre fiche est à jour (parties 1 à 3).</li></ol>"
      + htmlSimulateur({ checklist: true, prog: programmeValide() })
      + '<details class="faq-tout"><summary>Dépannage : questions fréquentes</summary>' + htmlFaq(C.faq.map(function (f) { return f.id; })) + "</details>"
      + '<button type="button" class="bouton" data-tour data-f="tour">C\'est notre tour</button></section>';
  }
  function htmlTestSur(e) {
    var opts = [["platine", "la platine"], ["simulateur", "le simulateur (platine indisponible)"]];
    return '<div class="test-sur"><p><b>Nous avons fait le test sur :</b></p><span class="bascules" role="radiogroup" aria-label="Test fait sur">'
      + opts.map(function (o, j) {
        var sel = e.testSur === o[0];
        return '<button type="button" role="radio" class="bascule" aria-checked="' + sel + '" tabindex="' + (sel || (!e.testSur && j === 0) ? 0 : -1) + '" data-testsur="' + o[0] + '" data-f="ts-' + o[0] + '"><span class="coche" aria-hidden="true">' + (sel ? "✓" : "") + "</span>" + V.t(o[1]) + "</button>";
      }).join("") + "</span></div>";
  }

  /* Simulateur : platine virtuelle qui exécute le programme de l'élève. */
  var SIM = { pir: 0, jusqua: 0, rester: false, lum: 650, lumAvantMain: 650, main: false, led: false, hist: [], timer: null, vus: {}, prog: null, ouvert: false };
  var SITUATIONS = [["an", "Personne, nuit"], ["pn", "Présence, nuit"], ["aj", "Personne, jour"], ["pj", "Présence, jour"]];
  function htmlSimulateur(o) {
    SIM.prog = o.prog;
    if (!o.prog) return '<p class="aide">Le simulateur s\'ouvre quand le programme de la question 1 est validé.</p>';
    var e34 = etat.etapes["3.4"], lg = e34 && e34.ok ? e34.rep : null;
    return '<div class="sim">'
      + '<div class="sim-platine" id="sim-platine">' + V.platine({ led: SIM.led, pir: SIM.pir, lum: SIM.lum, main: SIM.main }) + "</div>"
      + '<div class="sim-ctrl"><button type="button" class="bouton-2" id="sim-passer" data-f="sim-passer">🚶 Passer devant le détecteur</button>'
      + '<label class="case"><input type="checkbox" id="sim-rester" data-f="sim-rester"' + (SIM.rester ? " checked" : "") + "> Rester devant</label>"
      + '<label for="sim-lum">Lumière de la salle</label><input type="range" id="sim-lum" min="0" max="1023" value="' + Math.round(SIM.main ? SIM.lumAvantMain : SIM.lum) + '" data-f="sim-lum">'
      + '<button type="button" class="bouton-2" id="sim-main" data-f="sim-main" aria-pressed="' + SIM.main + '">✋ ' + (SIM.main ? "Retirer la main" : "Cacher le capteur avec la main") + "</button>"
      + '<p class="sim-val" id="sim-val" aria-live="polite"></p></div>'
      + '<div class="sim-traceur"><p class="sim-t">Traceur série simulé (comme dans Codecraft)</p><div id="sim-traceur">' + V.traceur(SIM.hist) + "</div>"
      + '<p class="aide"><span class="leg leg-b"></span> détecteur (D2) · <span class="leg leg-o"></span> luminosité (A0) · pointillé : 400</p></div>'
      + (lg ? '<div class="sim-lg"><p class="sim-t">Ton logigramme (question 3.4)</p><div id="sim-lg">' + V.logigramme({ cases: function (cid) { return '<span class="slot-lu">' + V.t(texteOption(DEFS["3.4"], cid, lg[cid])) + "</span>"; } }) + "</div></div>" : "")
      + '<p class="sim-console" id="sim-console" aria-live="off"></p>'
      + (o.checklist ? '<ul class="sim-situations" id="sim-situations">' + htmlSituations() + "</ul>" : "")
      + "</div>";
  }
  function htmlSituations() {
    return SITUATIONS.map(function (s) {
      var v = SIM.vus[s[0]];
      return '<li class="' + (v !== undefined ? "vu" : "") + '"><span aria-hidden="true">' + (v !== undefined ? "✓" : "○") + "</span> " + V.t(s[1]) + (v !== undefined ? " : lampe " + (v ? "allumée" : "éteinte") : " : pas encore observée") + "</li>";
    }).join("");
  }
  function tourSim() {
    if (!SIM.prog || !$("sim-platine")) { clearInterval(SIM.timer); SIM.timer = null; return; }
    SIM.pir = (SIM.rester || Date.now() < SIM.jusqua) ? 1 : 0;
    var r = ECL.executer(SIM.prog, { pir: SIM.pir, lum: SIM.lum }, SIM.led);
    SIM.led = r.led;
    SIM.hist.push(r.trace); if (SIM.hist.length > 80) SIM.hist.shift();
    SIM.vus[(SIM.pir ? "p" : "a") + (SIM.lum < 400 ? "n" : "j")] = r.led;
    $("sim-platine").innerHTML = V.platine({ led: SIM.led, pir: SIM.pir, lum: SIM.lum, main: SIM.main });
    $("sim-traceur").innerHTML = V.traceur(SIM.hist);
    $("sim-val").textContent = "D2 = " + r.trace[0] + " · A0 = " + r.trace[1] + " · lampe " + (r.led ? "allumée" : "éteinte");
    var e34 = etat.etapes["3.4"], lg = e34 && e34.ok ? e34.rep : null, on = {};
    if (lg) {
      var rep = function (q) { return q === "presence" ? r.c1 : r.c2; };
      on.l1 = true; if (rep(lg.l1)) on.l2 = true;
      on[r.branche === "alors" ? "oui" : "non"] = true;
      Array.prototype.forEach.call(document.querySelectorAll("#sim-lg [data-lg]"), function (el) { el.classList.toggle("lg-on", !!on[el.getAttribute("data-lg")]); });
      var nom = function (q) { return q === "presence" ? "Présence ?" : "Nuit ?"; };
      $("sim-console").textContent = "Ton programme répond : " + nom(lg.l1) + (rep(lg.l1) ? " Oui → " + nom(lg.l2) + (rep(lg.l2) ? " Oui" : " Non") : " Non") + " → " + (r.branche === "alors" ? "programme : alors (LED " + SIM.prog.alors.etat + ")" : "programme : sinon (LED " + SIM.prog.sinon.etat + ")");
    }
    var ls = $("sim-situations"); if (ls) ls.innerHTML = htmlSituations();
  }
  function lancerSim() {
    clearInterval(SIM.timer); SIM.timer = null;
    if (!SIM.prog || !$("sim-platine")) return;
    SIM.led = ECL.demarrer(SIM.prog);
    SIM.timer = setInterval(tourSim, Math.max(80, Math.min(1000, SIM.prog.delai)));
    tourSim();
    $("sim-passer").addEventListener("click", function () { SIM.jusqua = Date.now() + 3000; tourSim(); });
    $("sim-rester").addEventListener("change", function () { SIM.rester = this.checked; tourSim(); });
    $("sim-lum").addEventListener("input", function () { SIM.main = false; SIM.lum = Number(this.value); var b = $("sim-main"); b.setAttribute("aria-pressed", "false"); b.textContent = "✋ Cacher le capteur avec la main"; tourSim(); });
    $("sim-main").addEventListener("click", function () {
      SIM.main = !SIM.main;
      if (SIM.main) { SIM.lumAvantMain = SIM.lum; SIM.lum = 40; } else SIM.lum = SIM.lumAvantMain;
      this.setAttribute("aria-pressed", String(SIM.main)); this.textContent = "✋ " + (SIM.main ? "Retirer la main" : "Cacher le capteur avec la main");
      tourSim();
    });
  }
  function validerLocal(d, ok, html) {
    if (ok) {
      ECL.noterEssai(etat, d.id, true, [], CFG, null);
      RETOUR = { id: d.id, ton: "ok", html: "<p><b>Validé.</b> " + (html || "") + "</p>" };
      sauver(true); rendre(false);
      var b = $("btn-recopie"); if (b) b.focus();
    } else { RETOUR = { id: d.id, ton: "info", html: "<p>" + html + "</p>" }; rendre(false); }
  }

  /* — Partie 3 : chronogramme à curseur + tableau 0 / 1 — */
  var CHRONO_T = 0, chronoAnim = null;
  function htmlChrono(d, lu) {
    var fait = lectureSeule(d.id);
    var h = '<div class="chrono-cadre"><div class="schema">' + V.chrono({ t: CHRONO_T, lampe: fait }) + "</div>"
      + '<div class="chrono-ctrl"><label for="chrono-t">Faire défiler le temps</label>'
      + '<input type="range" id="chrono-t" min="0" max="100" step="1" value="' + Math.round(CHRONO_T * 100) + '" data-f="chrono-t">'
      + '<button type="button" class="bouton-2" id="chrono-lire" data-f="chrono-lire">▶ Faire défiler</button></div>'
      + '<p id="chrono-lecture" class="chrono-lecture" aria-live="polite">' + lectureChrono(CHRONO_T, fait) + "</p></div>";
    var amorce = amorceActive(d), m = MARQUES[d.id] || {};
    h += '<table class="tab-fiche"><thead><tr>' + d.colonnes.map(function (c) { return "<th scope=\"col\">" + V.t(c) + "</th>"; }).join("") + "</tr></thead><tbody>"
      + d.lignesDe.map(function (cols, i) {
        return "<tr" + (m["ligne" + i] ? ' class="faux"' : "") + ">" + cols.map(function (cid) {
          var fixe = amorce && d.amorce[cid] != null;
          return "<td>" + (lu || fixe ? '<span class="slot-lu">' + V.esc(repDe(d.id)[cid] || "—") + "</span>" : htmlCase(d, cid, false)) + "</td>";
        }).join("") + "</tr>";
      }).join("") + "</tbody></table>";
    if (amorce) h += '<p class="aide">Aide : les colonnes des capteurs sont remplies ; à toi de trouver la lampe.</p>';
    return h;
  }
  function lectureChrono(t, lampe) {
    var nuit = V.nuit(t), p = V.presence(t);
    return "<b>À cet instant :</b> luminosité " + (nuit ? "sous la valeur limite : <b>nuit</b>" : "au-dessus de la valeur limite : <b>jour</b>")
      + " · présence : <b>" + p + "</b> (" + (p ? "quelqu'un" : "personne") + ")"
      + (lampe ? " · lampe : <b>" + (nuit && p ? "1 (allumée)" : "0 (éteinte)") + "</b>" : "");
  }
  function majChrono(t) {
    CHRONO_T = Math.max(0, Math.min(1, t));
    var d = DEFS[VUE], fait = lectureSeule(d.id), cur = document.querySelector(".chrono-curseur");
    if (cur) cur.setAttribute("transform", "translate(" + (110 + CHRONO_T * 870).toFixed(1) + " 0)");
    var r = $("chrono-t"); if (r && document.activeElement !== r) r.value = Math.round(CHRONO_T * 100);
    var l = $("chrono-lecture"); if (l) l.innerHTML = lectureChrono(CHRONO_T, fait);
  }
  function lireChrono() {
    clearInterval(chronoAnim);
    var reduit = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (CHRONO_T >= 1) CHRONO_T = 0;
    chronoAnim = setInterval(function () {
      majChrono(CHRONO_T + (reduit ? 0.05 : 0.005));
      if (CHRONO_T >= 1 || !document.querySelector(".chrono-curseur")) clearInterval(chronoAnim);
    }, reduit ? 500 : 40);
  }
  function htmlBanqueLogigramme(d) {
    function chip(v) { var o = caseDef(d, "l1").options.filter(function (x) { return x.v === v; })[0]; var sel = CHOIX && CHOIX.opt === v;
      return '<button type="button" class="chip' + (sel ? " sel" : "") + '" draggable="true" data-opt="' + v + '" data-f="o-' + v + '" aria-pressed="' + !!sel + '">' + V.t(o.t) + "</button>"; }
    return '<table class="tab-fiche lg-table" aria-label="Étiquettes : glisse-les dans le logigramme, ou clique une étiquette puis une case"><thead><tr><th scope="col">Évènements</th><th scope="col">Actions</th></tr></thead><tbody>'
      + "<tr><td>" + chip("presence") + "</td><td>" + chip("allumer") + "</td></tr><tr><td>" + chip("nuit") + "</td><td>" + chip("eteindre") + "</td></tr></tbody></table>";
  }
  function htmlBroches(d, lu) {
    var h = '<div class="broches"><table class="tab-fiche"><thead><tr><th scope="col">Nom du composant</th><th scope="col">Entrée/Sortie</th><th scope="col">N° de broche</th></tr></thead><tbody>'
      + d.lignesTableau.map(function (l) { return "<tr><th scope=\"row\">" + V.t(l[0]) + "</th><td>" + htmlCase(d, l[1], lu) + "</td><td>" + htmlCase(d, l[2], lu) + "</td></tr>"; }).join("")
      + '</tbody></table><div class="shield-cadre"><p class="aide">Vue du shield Grove : clique une prise, puis la case « N° de broche » ; ou glisse la prise dans la case.</p>'
      + V.shield({ port: lu ? null : function (nom) {
        var ok = caseDef(d, "br_det").options.some(function (o) { return o.v === nom; }); if (!ok) return "";
        var sel = CHOIX && CHOIX.opt === nom;
        return '<button type="button" class="chip port' + (sel ? " sel" : "") + '" draggable="true" data-opt="' + nom + '" data-f="o-' + nom + '" aria-pressed="' + !!sel + '" aria-label="Prise ' + nom + '">' + nom + "</button>";
      } }) + "</div></div>";
    return h;
  }
  function htmlMorceaux(d, slot) {
    return d.morceaux.map(function (m) { return m.charAt(0) === "@" ? slot(m.slice(1)) : V.t(m); }).join("");
  }
  function phraseValidee(id) {
    var d = DEFS[id], e = etat.etapes[id];
    if (!e || !e.ok) return "Doit permettre";
    return '<span class="df-phrase">' + htmlMorceaux(d, function (cid) { return '<span class="slot-lu">' + V.t(texteOption(d, cid, e.rep[cid])) + "</span>"; }) + "</span>";
  }
  function caseChaines(d, cid, lu) {
    if (!d || !caseDef(d, cid)) {
      /* case d'une autre étape : valeur validée, ou rien */
      var autre = DEFS[cid.charAt(0) === "e" ? "2.4b" : "2.4a"], ea = autre && etat.etapes[autre.id];
      if (ea && ea.ok) return '<span class="slot-lu' + (cid.charAt(0) === "e" ? " en" : "") + '">' + (cid.charAt(0) === "e" ? "Énergie : " : "") + V.t(texteOption(autre, cid, ea.rep[cid])) + "</span>";
      return cid.charAt(0) === "e" ? '<span class="slot-lu vide en">Énergie :</span>' : '<span class="slot-lu vide"></span>';
    }
    if (lu) { var e = etat.etapes[d.id]; return '<span class="slot-lu' + (cid.charAt(0) === "e" ? " en" : "") + '">' + (cid.charAt(0) === "e" ? "Énergie : " : "") + V.t(texteOption(d, cid, e.rep[cid])) + "</span>"; }
    return htmlCase(d, cid, false, cid.charAt(0) === "e" ? "Énergie : " : "");
  }
  function htmlCase(d, cid, lu, prefixe) {
    var c = caseDef(d, cid), v = repDe(d.id)[cid], faux = MARQUES[d.id] && MARQUES[d.id][cid];
    if (lu) return '<span class="slot-lu">' + (v ? V.t(texteOption(d, cid, v)) : "—") + "</span>";
    if (estBascule(d, cid)) {
      return '<span class="bascules' + (faux ? " faux" : "") + '" role="radiogroup" aria-label="' + V.esc(c.t) + (faux ? " (à revoir)" : "") + '">'
        + c.options.map(function (o, i) {
          var sel = v === o.v;
          return '<button type="button" role="radio" class="bascule" aria-checked="' + sel + '" tabindex="' + (sel || (!v && i === 0) ? 0 : -1) + '" data-case="' + cid + '" data-v="' + o.v + '" data-f="b-' + cid + "-" + o.v + '"'
            + (o.aria ? ' title="' + V.esc(o.aria) + '" aria-label="' + V.esc(o.t + " : " + o.aria) + '"' : "") + ">"
            + '<span class="coche" aria-hidden="true">' + (sel ? "✓" : "") + "</span>" + V.t(o.t) + "</button>";
        }).join("") + "</span>";
    }
    return '<button type="button" class="slot ' + (v ? "rempli" : "vide") + (faux ? " faux" : "") + '" data-case="' + cid + '" data-f="s-' + cid + '" aria-haspopup="listbox"'
      + ' aria-label="' + V.esc(c.t) + " : " + (v ? V.esc(texteOption(d, cid, v)) : "à compléter") + (faux ? ", à revoir" : "") + '">'
      + (prefixe ? '<span class="slot-pre">' + V.t(prefixe) + "</span>" : "")
      + (v ? V.t(texteOption(d, cid, v)) : '<span class="slot-ph">Choisir…</span>') + "</button>";
  }
  function htmlBanque(d) {
    var vus = {}, chips = [];
    d.cases.forEach(function (c) {
      if (estBascule(d, c.id)) return;
      optionsDe(d, c.id).forEach(function (o) { var v = ECL.valeur(o); if (!vus[v]) { vus[v] = 1; chips.push(o); } });
    });
    if (!chips.length) return "";
    return '<div class="banque" role="group" aria-label="Étiquettes : glisse-les dans les cases, ou clique une étiquette puis une case"><p class="banque-t">Étiquettes</p>'
      + chips.map(function (o) {
        var sel = CHOIX && CHOIX.opt === o.v;
        return '<button type="button" class="chip' + (sel ? " sel" : "") + '" draggable="true" data-opt="' + V.esc(o.v) + '" data-f="o-' + V.esc(o.v) + '" aria-pressed="' + !!sel + '">' + V.t(o.t) + "</button>";
      }).join("") + "</div>";
  }
  function htmlTri(d, lu) {
    var rep = repDe(d.id), faux = MARQUES[d.id] || {};
    function carte(c) {
      var sel = CHOIX && CHOIX.carte === c.id;
      if (lu) return '<span class="carte-t lu">' + V.t(c.t) + "</span>";
      return '<button type="button" class="carte-t' + (sel ? " sel" : "") + (faux[c.id] ? " faux" : "") + '" draggable="true" data-carte="' + c.id + '" data-f="c-' + c.id + '" aria-pressed="' + !!sel + '"'
        + ' aria-label="' + V.esc(c.t) + (rep[c.id] ? ", rangée dans « " + V.esc(texteCol(d, rep[c.id])) + " »" : ", à ranger") + (faux[c.id] ? ", à revoir" : "") + '">' + V.t(c.t) + "</button>";
    }
    var reserve = d.cases.filter(function (c) { return !rep[c.id]; });
    var h = '<div class="tri' + (d.aspect === "tableau" ? " tableau" : "") + (CHOIX && CHOIX.carte ? " en-choix" : "") + '">';
    if (!lu) h += '<div class="tri-reserve" data-col="" aria-label="Cartes à ranger">' + (reserve.length ? reserve.map(carte).join("") : '<p class="aide">Toutes les cartes sont rangées.</p>') + "</div>";
    if (!lu) h += '<p class="tri-aide">Glisse chaque carte dans une colonne, ou clique une carte puis le titre de sa colonne.</p>';
    var cols = d.colonnes.filter(function (k) { return !k.hors; }), hors = d.colonnes.filter(function (k) { return k.hors; });
    function colonne(k) {
      var dedans = d.cases.filter(function (c) { return rep[c.id] === k.v; });
      return '<div class="tri-col' + (k.hors ? " hors" : "") + '" data-col="' + k.v + '">'
        + (lu ? '<p class="tri-tete">' + V.t(k.t) + "</p>" : '<button type="button" class="tri-tete" data-col="' + k.v + '" data-f="k-' + k.v + '">' + V.t(k.t) + '<span class="tri-ici" aria-hidden="true"> ↓ Ranger ici</span></button>')
        + '<div class="tri-dedans">' + dedans.map(carte).join("") + "</div></div>";
    }
    h += '<div class="tri-cols" style="--n:' + cols.length + '">' + cols.map(colonne).join("") + "</div>";
    if (hors.length) h += hors.map(colonne).join("");
    return h + "</div>";
  }
  function texteCol(d, v) { for (var i = 0; i < d.colonnes.length; i++) if (d.colonnes[i].v === v) return d.colonnes[i].t; return v; }

  /* — À reporter sur ta fiche — */
  function htmlReport(d, e) {
    var r = d.report, valeurs = "";
    var texte = V.t(r.texte).replace(/\{([\w.]+)\}/g, function (m, k) {
      var p = k.split("."), id = p.length > 2 || /^\d/.test(k) ? p.slice(0, -1).join(".") : d.id, cid = p[p.length - 1];
      var ee = etat.etapes[id];
      return ee && ee.rep[cid] ? "<b>" + V.t(texteOption(DEFS[id], cid, ee.rep[cid])) + "</b>" : "…";
    });
    if (d.ensemble) {
      valeurs = '<table class="tab-fiche petit-tab"><thead><tr>' + d.colonnes.map(function (c) { return "<th>" + V.t(c) + "</th>"; }).join("") + "</tr></thead><tbody>"
        + d.lignesDe.map(function (cols) { return "<tr>" + cols.map(function (cid) { return "<td>" + V.esc(e.rep[cid]) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table>";
    } else if (d.lignesTest) {
      valeurs = '<table class="tab-fiche petit-tab"><thead><tr><th>Présence</th><th>Luminosité</th><th>Jour/Nuit</th><th>Lampe</th></tr></thead><tbody>'
        + d.lignesTest.map(function (l) { return "<tr><td>" + V.t(l[0]) + "</td><td>" + V.esc(l[1]) + "</td><td>" + V.t(texteOption(d, l[2], e.rep[l[2]])) + "</td><td>" + V.t(texteOption(d, l[3], e.rep[l[3]])) + "</td></tr>"; }).join("") + "</tbody></table>";
    } else if (d.lignesTableau) {
      valeurs = '<table class="tab-fiche petit-tab"><thead><tr><th>Nom du composant</th><th>Entrée/Sortie</th><th>N° de broche</th></tr></thead><tbody>'
        + d.lignesTableau.map(function (l) { return "<tr><td>" + V.t(l[0]) + "</td><td>" + V.t(texteOption(d, l[1], e.rep[l[1]])) + "</td><td>" + V.esc(e.rep[l[2]]) + "</td></tr>"; }).join("") + "</tbody></table>";
    } else if (d.type === "tri" && r.montrer) {
      valeurs = '<ul class="report-l">' + r.montrer.map(function (k) {
        var cartes = d.cases.filter(function (c) { return e.rep[c.id] === k; }).map(function (c) { return "<li>" + V.t(c.t) + "</li>"; });
        return "<li><b>" + V.t(texteCol(d, k)) + " :</b><ul class=\"report-sl\">" + cartes.join("") + "</ul></li>";
      }).join("") + "</ul>";
    } else if (!/\{/.test(r.texte) && !r.rien) {
      valeurs = '<ul class="report-l">' + d.cases.map(function (c) {
        return "<li><b>" + V.t(c.t) + " :</b> " + V.t(texteOption(d, c.id, e.rep[c.id])) + "</li>";
      }).join("") + "</ul>";
    }
    var h = '<section class="report" aria-labelledby="report-t"><div class="report-mini">' + V.miniature(C, d.page, d.zone) + "</div><div class=\"report-c\">"
      + '<h3 id="report-t">' + V.picto("completer") + (r.rien ? " Pour ta fiche" : " À reporter sur ta fiche") + "</h3>"
      + '<p class="report-ou">Partie ' + d.partie + " · Question " + d.question + " — " + V.t(r.ou) + "</p>"
      + "<p>" + texte + "</p>" + valeurs;
    if (!e.recopie) h += '<button type="button" class="bouton" id="btn-recopie" data-f="recopie">' + (r.rien ? "Continuer" : "C'est recopié") + "</button>";
    else if (IDS.indexOf(d.id) < IDS.length - 1) h += '<button type="button" class="bouton-2" id="btn-suite" data-f="suite">Aller à l\'étape en cours</button>';
    return h + "</div></section>";
  }

  /* — Parcours bis (entraînement) — */
  function htmlPropositionBis(d) {
    return '<div class="prop-bis" role="group" aria-label="Proposition d\'entraînement"><p>Deux essais sans réussir : un court entraînement sur la même notion, avec des objets du quotidien, peut t\'aider.</p>'
      + '<button type="button" class="bouton" data-bis-go data-f="bis-go">Faire l\'entraînement (2 exercices courts)</button>'
      + '<button type="button" class="bouton-2" data-bis-non data-f="bis-non">Réessayer d\'abord</button></div>';
  }
  function htmlBis() {
    var exos = C.bis[BIS.notion], ex = exos[BIS.k];
    var h = '<section class="bis" aria-labelledby="bis-t"><p class="sur">Entraînement · exercice ' + (BIS.k + 1) + " sur " + exos.length + "</p>"
      + '<h3 id="bis-t" tabindex="-1">' + V.t(ex.titre) + '</h3><p data-consigne>' + V.t(ex.consigne) + "</p><ul class=\"bis-items\">";
    ex.items.forEach(function (it, i) {
      var v = BIS.rep[i], faux = BIS.faux && BIS.faux[i];
      h += '<li class="' + (faux ? "faux" : "") + '"><span class="bis-txt">' + V.t(it.texte) + '</span><span class="bascules" role="radiogroup" aria-label="' + V.esc(it.texte) + (faux ? " (à revoir)" : "") + '">'
        + ex.colonnes.map(function (k, j) {
          var sel = v === k.id;
          return '<button type="button" role="radio" class="bascule" aria-checked="' + sel + '" tabindex="' + (sel || (!v && j === 0) ? 0 : -1) + '" data-bis-i="' + i + '" data-v="' + k.id + '" data-f="bi-' + i + "-" + k.id + '"><span class="coche" aria-hidden="true">' + (sel ? "✓" : "") + "</span>" + V.t(k.t) + "</button>";
        }).join("") + "</span></li>";
    });
    h += "</ul>";
    if (BIS.ok) h += '<div class="retour ok"><p><b>Juste.</b> ' + V.t(ex.bilan) + '</p></div><button type="button" class="bouton" data-bis-suite data-f="bis-suite">' + (BIS.k + 1 < exos.length ? "Exercice suivant" : "Retour à la question") + "</button>";
    else h += (BIS.msg ? '<div class="retour ko" role="alert"><p>' + V.t(BIS.msg) + "</p></div>" : "") + '<button type="button" class="bouton" data-bis-verif data-f="bis-verif">Vérifier</button>';
    return h + "</section>";
  }

  /* ═════════════ Interactions ═════════════ */
  function brancherEtape(d) {
    var z = $("etape");
    var libre = $("libre");
    if (libre) libre.addEventListener("input", function () { ECL.etapeDe(etat, d.id).libre = libre.value; sauverPlusTard(); });
    lancerSim();
    var es = $("essai-sim");
    if (es) es.addEventListener("toggle", function () { SIM.ouvert = es.open; });
    var rg = $("chrono-t");
    if (rg) {
      rg.addEventListener("input", function () { clearInterval(chronoAnim); majChrono(rg.value / 100); });
      $("chrono-lire").addEventListener("click", lireChrono);
    }
  }
  var minuterieSauver = null;
  function sauverPlusTard() { clearTimeout(minuterieSauver); minuterieSauver = setTimeout(function () { sauver(false); }, 600); }

  function poser(d, cid, v) {
    if (lectureSeule(d.id)) return;
    var rep = repDe(d.id);
    if (v === null || v === undefined || v === "") delete rep[cid]; else rep[cid] = v;
    if (MARQUES[d.id]) delete MARQUES[d.id][cid];
    if (RETOUR && RETOUR.id === d.id && RETOUR.ton === "ko") RETOUR = null;
    sauver(false);
  }
  function placerCarte(d, carte, col) {
    if (d.type !== "tri") return;
    var red = d.cases.length && REDUITES[d.id];
    poser(d, carte, col || null);
    CHOIX = null;
    rendre(false);
    var suiv = document.querySelector("#etape .tri-reserve .carte-t") || document.querySelector('#etape [data-f="c-' + carte + '"]');
    if (suiv) suiv.focus();
  }

  /* Menu d'une case : liste d'options au clavier (flèches, Entrée, Échap). */
  var MENU = null;
  function ouvrirMenu(d, slotEl) {
    fermerMenu();
    var cid = slotEl.getAttribute("data-case"), c = caseDef(d, cid), v = repDe(d.id)[cid];
    var m = document.createElement("div");
    m.className = "menu"; m.setAttribute("role", "listbox"); m.setAttribute("aria-label", c.t);
    m.innerHTML = optionsDe(d, cid).map(function (o) {
      return '<button type="button" role="option" class="menu-o" aria-selected="' + (v === o.v) + '" data-v="' + V.esc(o.v) + '">' + V.t(o.t) + "</button>";
    }).join("") + (v ? '<button type="button" role="option" class="menu-o vider" aria-selected="false" data-v="">Vider la case</button>' : "");
    document.body.appendChild(m);
    var r = slotEl.getBoundingClientRect();
    m.style.left = Math.max(8, Math.min(window.scrollX + r.left, window.scrollX + document.documentElement.clientWidth - m.offsetWidth - 8)) + "px";
    var bas = window.scrollY + r.bottom + 6;
    if (r.bottom + m.offsetHeight + 12 > window.innerHeight && r.top > m.offsetHeight + 12) bas = window.scrollY + r.top - m.offsetHeight - 6;
    m.style.top = bas + "px";
    MENU = { el: m, d: d, cid: cid, slot: slotEl.getAttribute("data-f") };
    slotEl.setAttribute("aria-expanded", "true");
    var cible = m.querySelector('[aria-selected="true"]') || m.querySelector(".menu-o");
    if (cible) cible.focus();
  }
  function fermerMenu(rendreFocus) {
    if (!MENU) return;
    var f = MENU.slot;
    MENU.el.remove(); MENU = null;
    if (rendreFocus) { var s = document.querySelector('#etape [data-f="' + f + '"]'); if (s) { s.setAttribute("aria-expanded", "false"); s.focus(); } }
  }

  document.addEventListener("click", function (ev) {
    var t = ev.target.closest ? ev.target.closest("button, [data-col]") : null;
    if (MENU && !(t && MENU.el.contains(t))) { var dans = MENU.el.contains(ev.target); if (!dans) fermerMenu(false); }
    if (!t || !etat) return;
    var d = VUE && DEFS[VUE];
    if (t.classList.contains("menu-o") && MENU) {
      var mm = MENU; poser(mm.d, mm.cid, t.getAttribute("data-v")); fermerMenu(false); rendre(false);
      var s = document.querySelector('#etape [data-f="' + mm.slot + '"]'); if (s) s.focus();
      return;
    }
    if (t.hasAttribute("data-aller")) { allerA(t.getAttribute("data-aller")); return; }
    if (!d) return;
    if (t.classList.contains("chip")) { var v = t.getAttribute("data-opt"); CHOIX = CHOIX && CHOIX.opt === v ? null : { opt: v }; rendre(false); return; }
    if (t.classList.contains("slot")) {
      if (CHOIX && CHOIX.opt) {
        var ok = optionsDe(d, t.getAttribute("data-case")).some(function (o) { return ECL.valeur(o) === CHOIX.opt; });
        if (ok) { poser(d, t.getAttribute("data-case"), CHOIX.opt); CHOIX = null; rendre(false); return; }
      }
      ouvrirMenu(d, t); return;
    }
    if (t.classList.contains("bascule") && t.hasAttribute("data-case")) { poser(d, t.getAttribute("data-case"), t.getAttribute("data-v")); rendre(false); return; }
    if (t.hasAttribute("data-guide") && !lectureSeule(d.id)) {
      var eg = ECL.etapeDe(etat, d.id); eg.rep[t.getAttribute("data-guide")] = t.getAttribute("data-v"); sauver(false);
      var fini = d.guide.every(function (gid) { return C.guide[gid].options.some(function (o) { return o.ok && o.v === eg.rep[gid]; }); });
      if (fini) validerLocal(d, true, d.id === "4.1a" ? "Codecraft est prêt." : "Ton programme tourne sur la platine.");
      else rendre(false);
      return;
    }
    if (t.hasAttribute("data-platine")) { ECL.etapeDe(etat, d.id).platine = t.getAttribute("data-platine"); sauver(false); rendre(false); return; }
    if (t.hasAttribute("data-tour")) { ECL.etapeDe(etat, d.id).platine = "nous"; sauver(false); rendre(false); var tt = $("etape-titre"); if (tt) tt.focus(); return; }
    if (t.hasAttribute("data-panne-suite")) { ECL.etapeDe(etat, d.id).panne = true; etat.panne = d.id; validerLocal(d, true, "La suite se fait au simulateur. Ton professeur verra que la platine était en panne."); return; }
    if (t.hasAttribute("data-testsur")) { var et = ECL.etapeDe(etat, d.id); et.testSur = t.getAttribute("data-testsur"); etat.testSur = et.testSur; sauver(false); rendre(false); return; }
    if (t.classList.contains("bascule") && t.hasAttribute("data-bis-i")) { BIS.rep[t.getAttribute("data-bis-i")] = t.getAttribute("data-v"); if (BIS.faux) delete BIS.faux[t.getAttribute("data-bis-i")]; BIS.msg = ""; rendre(false); return; }
    if (t.classList.contains("carte-t")) { var id = t.getAttribute("data-carte"); CHOIX = CHOIX && CHOIX.carte === id ? null : { carte: id }; rendre(false); return; }
    if (t.hasAttribute("data-col") && CHOIX && CHOIX.carte) { placerCarte(d, CHOIX.carte, t.getAttribute("data-col")); return; }
    if (t.id === "btn-verifier") { verifier(d); return; }
    if (t.id === "btn-bis" || t.hasAttribute("data-bis-go")) { lancerBis(d); return; }
    if (t.hasAttribute("data-bis-non")) { etat.etapes[d.id].bis = "refuse"; sauver(false); rendre(false); var bv = $("btn-verifier"); if (bv) bv.focus(); return; }
    if (t.hasAttribute("data-bis-verif")) { verifierBis(); return; }
    if (t.hasAttribute("data-bis-suite")) { suiteBis(d); return; }
    if (t.id === "btn-recopie") { recopier(d); return; }
    if (t.id === "btn-suite") { allerA(etat.courant); return; }
  });
  document.addEventListener("keydown", function (ev) {
    if (MENU) {
      var opts = Array.prototype.slice.call(MENU.el.querySelectorAll(".menu-o")), i = opts.indexOf(document.activeElement);
      if (ev.key === "ArrowDown") { ev.preventDefault(); opts[(i + 1) % opts.length].focus(); }
      else if (ev.key === "ArrowUp") { ev.preventDefault(); opts[(i - 1 + opts.length) % opts.length].focus(); }
      else if (ev.key === "Escape") { ev.preventDefault(); fermerMenu(true); }
      else if (ev.key === "Tab") { fermerMenu(true); }
      return;
    }
    var t = ev.target;
    if (ev.key === "Escape" && CHOIX) { CHOIX = null; rendre(false); return; }
    if (t.getAttribute && t.getAttribute("role") === "radio" && /^Arrow/.test(ev.key)) {
      ev.preventDefault();
      var grp = Array.prototype.slice.call(t.parentNode.querySelectorAll('[role="radio"]')), j = grp.indexOf(t);
      var n = grp[(j + (ev.key === "ArrowRight" || ev.key === "ArrowDown" ? 1 : grp.length - 1)) % grp.length];
      n.click(); var f = document.querySelector('#etape [data-f="' + n.getAttribute("data-f") + '"]'); if (f) f.focus();
    }
  });
  /* Glisser-déposer (souris) : cartes vers colonnes, étiquettes vers cases. */
  document.addEventListener("dragstart", function (ev) {
    var t = ev.target;
    if (!t.getAttribute) return;
    if (t.hasAttribute("data-carte")) ev.dataTransfer.setData("text/plain", "carte:" + t.getAttribute("data-carte"));
    else if (t.hasAttribute("data-opt")) ev.dataTransfer.setData("text/plain", "opt:" + t.getAttribute("data-opt"));
    else return;
    ev.dataTransfer.effectAllowed = "move";
    document.documentElement.classList.add("glisse");
  });
  document.addEventListener("dragend", function () { document.documentElement.classList.remove("glisse"); });
  document.addEventListener("dragover", function (ev) {
    var z = ev.target.closest && ev.target.closest(".tri-col, .tri-reserve, .slot");
    if (z) { ev.preventDefault(); ev.dataTransfer.dropEffect = "move"; }
  });
  document.addEventListener("drop", function (ev) {
    var z = ev.target.closest && ev.target.closest(".tri-col, .tri-reserve, .slot");
    if (!z || !VUE) return;
    ev.preventDefault();
    document.documentElement.classList.remove("glisse");
    var data = ev.dataTransfer.getData("text/plain") || "", d = DEFS[VUE];
    if (data.indexOf("carte:") === 0 && !z.classList.contains("slot")) placerCarte(d, data.slice(6), z.getAttribute("data-col"));
    else if (data.indexOf("opt:") === 0 && z.classList.contains("slot")) {
      var v = data.slice(4), cid = z.getAttribute("data-case");
      if (optionsDe(d, cid).some(function (o) { return ECL.valeur(o) === v; })) { poser(d, cid, v); CHOIX = null; rendre(false); }
    }
  });

  function allerA(id) {
    if (!DEFS[id]) return;
    var e = etat.etapes[id];
    if (!(e && e.ok) && !ECL.ouverte(etat, IDS, id, null)) return;   /* étape suivante d'une partie plafonnée : écran d'attente */
    CHOIX = null; BIS = null; RETOUR = null; fermerMenu(false);
    VUE = id; rendre(true);
  }

  /* ═════════════ Vérification ═════════════ */
  function casesManquantes(d) {
    var rep = repDe(d.id);
    return d.cases.filter(function (c) { return !rep[c.id]; }).length;
  }
  function verifier(d) {
    if (verifEnCours || lectureSeule(d.id)) return;
    if (d.type === "simulateur") {
      var manquent = SITUATIONS.filter(function (s) { return SIM.vus[s[0]] === undefined; }).map(function (s) { return s[1].toLowerCase(); });
      validerLocal(d, !manquent.length, manquent.length ? "Il te reste à observer : " + manquent.join(", ") + ". Utilise « Passer devant le détecteur » et la lumière de la salle." : "Tu as observé les quatre situations.");
      return;
    }
    if (d.vue === "test" && !ECL.etapeDe(etat, d.id).testSur) {
      RETOUR = { id: d.id, ton: "info", html: "<p>Indique d'abord si vous avez fait le test sur la platine ou sur le simulateur.</p>" };
      rendre(false); return;
    }
    var manque = casesManquantes(d);
    if (manque) {
      RETOUR = { id: d.id, ton: "info", html: "<p>" + (d.type === "tri" ? "Range d'abord toutes les cartes" : "Complète d'abord toutes les cases") + " : il en reste " + manque + ".</p>" };
      rendre(false); return;
    }
    if (!EMP[d.id]) { RETOUR = { id: d.id, ton: "info", html: "<p>Vérification indisponible pour cette étape (fichier d'empreintes manquant).</p>" }; rendre(false); return; }
    verifEnCours = true;
    ECL.verifier(d, repDe(d.id), EMP[d.id]).then(function (r) {
      verifEnCours = false;
      var res = ECL.noterEssai(etat, d.id, r.ok, r.codes, CFG, d.notion);
      if (r.ok) {
        MARQUES[d.id] = {};
        RETOUR = { id: d.id, ton: "ok", html: "<p><b>Juste.</b> " + (etat.etapes[d.id].essais === 1 ? "Du premier coup." : "Bien corrigé.") + " Il te reste à le reporter sur ta fiche.</p>" };
        sauver(true);
        rendre(false);
        var b = $("btn-recopie"); if (b) b.focus();
        return;
      }
      var m = {}, n;
      if (d.ensemble) {
        r.fausses.forEach(function (i) { m["ligne" + i] = true; d.lignesDe[i].forEach(function (cid) { m[cid] = true; }); });
        n = r.fausses.length;
      } else {
        r.fausses.forEach(function (k) { String(k).split("+").forEach(function (cid) { m[cid] = true; }); });
        n = Object.keys(m).length;
      }
      MARQUES[d.id] = m;
      var msg = r.codes.length ? C.messages[r.codes[0]] : null;
      var quoi = d.ensemble ? (n > 1 ? " lignes sont" : " ligne est") : (n > 1 ? " cases sont" : " case est");
      RETOUR = { id: d.id, ton: "ko", html: "<p>" + (msg ? V.t(msg) : "Pas encore.") + "</p><p class=\"petit\">" + n + quoi + " à revoir (bord rouge pointillé).</p>" };
      sauver(res.appel ? "vite" : false);
      rendre(false);
      var bv = $("btn-verifier"); if (bv) bv.focus();
    }).catch(function () { verifEnCours = false; });
  }
  function recopier(d) {
    var avantPartie = partiesValidees();
    if (!ECL.recopier(etat, IDS, d.id)) return;
    RETOUR = null; MARQUES[d.id] = {};
    sauver(etat.fini ? "vite" : true);
    var apres = partiesValidees();
    if (apres > avantPartie) annonce("Partie " + apres + " terminée : la maison s'éclaire un peu plus.");
    if (etat.fini) { rendreFin(); return; }
    VUE = etat.courant;
    if (ECL.partieDe(etat.courant) !== ECL.partieDe(d.id)) lireReglages(appliquerReglages);   /* nouvelle partie : plafond relu */
    rendre(true);
  }

  /* — Parcours bis — */
  function lancerBis(d) {
    ECL.demanderBis(etat, d.id);
    BIS = { id: d.id, notion: d.notion, k: 0, rep: {}, ok: false, msg: "" };
    sauver(false); rendre(false);
    var t = $("bis-t"); if (t) t.focus();
  }
  function verifierBis() {
    var ex = C.bis[BIS.notion][BIS.k], faux = {}, manque = 0;
    ex.items.forEach(function (it, i) { if (!BIS.rep[i]) manque++; else if (BIS.rep[i] !== it.va) faux[i] = true; });
    if (manque) { BIS.msg = "Range d'abord chaque élément."; rendre(false); return; }
    var n = Object.keys(faux).length;
    BIS.faux = faux;
    BIS.ok = !n;
    BIS.msg = n ? n + (n > 1 ? " éléments sont" : " élément est") + " à revoir : relis la consigne et le critère." : "";
    rendre(false);
    var b = document.querySelector("[data-bis-suite]") || document.querySelector("[data-bis-verif]"); if (b) b.focus();
  }
  function suiteBis(d) {
    var exos = C.bis[BIS.notion];
    if (BIS.k + 1 < exos.length) { BIS = { id: BIS.id, notion: BIS.notion, k: BIS.k + 1, rep: {}, ok: false, msg: "" }; rendre(false); var t = $("bis-t"); if (t) t.focus(); return; }
    ECL.finirBis(etat, d.id, d.notion);
    BIS = null;
    RETOUR = { id: d.id, ton: "info", html: "<p>Entraînement réussi. Retour à la question : tu as maintenant un indice et moins de choix par case.</p>" };
    sauver(false);
    rendre(false);
    var bv = $("btn-verifier"); if (bv) bv.focus();
  }

  /* — Fin — */
  function rendreFin() {
    rendreCarteParcours(); majProgression();
    $("maison").innerHTML = V.maison(partiesValidees());
    var derniereDispo = partiesValidees();
    var tout = derniereDispo >= 4;
    $("etape").innerHTML = '<div class="fin"><div class="fin-maison" aria-hidden="true">' + V.maison(derniereDispo) + "</div>"
      + '<h2 id="etape-titre" tabindex="-1">' + (tout ? "Activité terminée : la maison est éclairée" : "Les parties disponibles sont terminées") + "</h2>"
      + (tout ? "<p>Vous avez répondu à la situation problème : la lampe extérieure s'allume seulement la nuit, quand quelqu'un est là. Votre fiche est complète ; montrez-la à votre professeur.</p>"
        : "<p>Vous avez validé et recopié toutes les étapes ouvertes pour l'instant. Votre professeur ouvrira la suite de l'activité.</p>") + "</div>";
    var t = $("etape-titre"); if (t) t.focus();
  }

  /* ═════════════ Aides ═════════════ */
  /* Après chaque rendu : boutons 🔊 des nouvelles consignes, consignes une par une. */
  function apresRendu() {
    try { if (window.LectureImmersive) LectureImmersive.consignes(); } catch (e) {}
    try { if (window.ConfortLecture && ConfortLecture.appliquer) ConfortLecture.appliquer(); } catch (e) {}
  }
  function annonce(t) { var a = $("annonce"); a.textContent = ""; setTimeout(function () { a.textContent = t; }, 30); }
  function lireAHauteVoix(d) {
    try {
      if (!window.speechSynthesis) return;
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(d.titre + ". " + d.consigne);
      u.lang = "fr-FR"; u.rate = 0.95;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  function ouvrirDialogue(id) { var dl = $(id); if (dl && dl.showModal) dl.showModal(); }
  function remplirDialogues() {
    $("dlg-rappel-c").innerHTML = '<ul class="rappels"><li><a href="' + C.rappel.notebooklm.url + '" target="_blank" rel="noopener">' + V.picto("rappel") + "<span><b>Vidéo de rappel</b> « " + V.t(C.rappel.notebooklm.titre) + " » : tout le fil de l'activité.</span></a></li>"
      + '<li><a href="' + C.rappel.youtube.url + '" target="_blank" rel="noopener">' + V.picto("video") + "<span><b>Vidéo de la partie 1</b> « " + V.t(C.rappel.youtube.titre) + " ».</span></a></li></ul>";
    $("dlg-lexique-c").innerHTML = '<dl class="lexique">' + C.lexique.map(function (m) {
      return '<div class="lx"><dt>' + V.picto(m.picto, 26) + V.t(m.mot) + "</dt><dd>" + V.t(m.def) + '<span class="lx-ex">Exemple : ' + V.t(m.ex) + "</span></dd></div>";
    }).join("") + "</dl>";
  }
  function brancherOutils() {
    $("btn-binome").addEventListener("click", changerBinome);
    $("btn-rappel").addEventListener("click", function () { ouvrirDialogue("dlg-rappel"); });
    $("btn-lexique").addEventListener("click", function () { ouvrirDialogue("dlg-lexique"); });
    $("btn-adapte").addEventListener("click", function () {
      if (!etat) return;
      if (etat.impose) { annonce("Le mode adapté a été choisi par ton professeur."); return; }
      etat.adapte = !etat.adapte;
      if (etat.adapte) confortAdapte();
      document.documentElement.classList.toggle("adapte", etat.adapte);
      this.setAttribute("aria-pressed", String(etat.adapte));
      sauver(false); rendre(false);
    });
    $("btn-projection").addEventListener("click", function () {
      var on = !document.documentElement.classList.contains("projection");
      document.documentElement.classList.toggle("projection", on);
      this.setAttribute("aria-pressed", String(on));
      try { ss.setItem("eclairage5e-projection", on ? "1" : ""); } catch (e) {}
    });
    Array.prototype.forEach.call(document.querySelectorAll("dialog [data-fermer]"), function (b) {
      b.addEventListener("click", function () { b.closest("dialog").close(); });
    });
  }

  /* ═════════════ Envoi de l'avancement (repris de la synthèse P11) ═════════════ */
  var VERROU = false, LECTURE = { faite: false, enCours: false }, DISTANT = null, dernierEnvoi = 0, minuterieEnvoi = null;
  function hoteLocal(hn) { hn = String(hn || "").toLowerCase(); return hn === "localhost" || hn === "127.0.0.1" || hn === "::1" || hn === "[::1]" || hn === ""; }
  function urlLecture() {
    try { if (hoteLocal(location.hostname)) { var u = ls.getItem("apps_script_url_test") || ""; if (/^https:\/\/script\.google\.com\//.test(u)) return u; } } catch (e) {}
    return CFG.appsScriptUrl;
  }
  /* Règle 4 : une page servie en local n'écrit jamais dans le classeur de production. */
  function urlEcriture() {
    if (!hoteLocal(location.hostname)) return CFG.appsScriptUrl;
    try { var u = ls.getItem("apps_script_url_test") || ""; if (u && u !== CFG.appsScriptUrl && /^https:\/\/script\.google\.com\//.test(u)) return u; } catch (e) {}
    return "";
  }
  function sanitizeForSheet(sub) {
    try {
      var c = JSON.parse(JSON.stringify(sub));
      ["open", "caplbl", "ename", "ename2", "ecls"].forEach(function (k) { if (typeof c[k] === "string" && /^[=+@]/.test(c[k])) c[k] = " " + c[k]; });
      return c;
    } catch (e) { return sub; }
  }
  var DERNIER_ID = 0;
  function resumeTexte(r) {
    var lignes = ["— Avancement —", (r.fini ? "Activité terminée" : "Partie " + r.partie + " · étape " + r.etape) + " (" + r.valides + "/" + r.total + " étapes validées)", "Binôme : " + (r.prenoms || "—")];
    if (r.fragiles.length) lignes.push("Notions passées par l'entraînement : " + r.fragiles.join(", "));
    if (r.appelEnCours) lignes.push("Appelle le professeur : étape " + r.appelEnCours);
    if (r.adapte) lignes.push("Mode adapté");
    return lignes.join("\n");
  }
  function makeSub() {
    var r = ECL.resume(etat, IDS), m = new Date();
    DERNIER_ID = Math.max(m.getTime(), DERNIER_ID + 1);
    return sanitizeForSheet({
      id: DERNIER_ID, eid: eid(), ename: nomEleve() || "Élève", ename2: etat.ident.binome || "", ecls: USER.c,
      cap: CFG.cap, caplbl: CFG.caplbl, score: r.valides, qcmTot: r.total, open: resumeTexte(r),
      fields: ECL.versFields(etat, IDS), date: m.toLocaleDateString("fr-FR"), dateISO: m.toISOString(), status: "pending"
    });
  }
  function queueSub(sub) {
    try { var q = lireJSON(CFG.cleFile, []).filter(function (x) { return x && x.eid !== sub.eid; }); q.push(sub); ls.setItem(CFG.cleFile, JSON.stringify(q)); } catch (e) {}
  }
  function unqueueSub(sub) {
    try { var q = lireJSON(CFG.cleFile, []).filter(function (x) { return !(x && x.eid === sub.eid && x.id === sub.id); }); ls.setItem(CFG.cleFile, JSON.stringify(q)); } catch (e) {}
  }
  function storeLocalSub(sub) {
    try { var s = lireJSON("subs", []).filter(function (x) { return !(x.eid === sub.eid && x.cap === sub.cap); }); s.push(sub); ls.setItem("subs", JSON.stringify(s)); } catch (e) {}
  }
  function postSub(sub, fini) {
    queueSub(sub);
    var cible = urlEcriture();
    if (!cible) { try { console.warn("[eclairage5e] Page servie en local : envoi vers le classeur de production bloqué, copie gardée en file locale."); } catch (e) {} if (fini) fini(false); return; }
    try {
      fetch(cible, { method: "POST", mode: "no-cors", keepalive: true, headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify({ secret: CFG.secret, sub: sub }) })
        .then(function () { unqueueSub(sub); DISTANT = ECL.depuisFields(sub.fields); if (fini) fini(true); })
        .catch(function () { if (fini) fini(false); });
    } catch (e) { if (fini) fini(false); }
  }
  function envoiVerrouille(sub) { return !!sub && (sub.locked === true || sub.locked === "TRUE" || sub.locked === "true"); }
  function lireEnvois(id, fini) {
    if (!id) { fini(null); return; }
    var q = "&secret=" + encodeURIComponent(CFG.secret) + "&t=" + Date.now();
    fetch(urlLecture() + "?action=own&eid=" + encodeURIComponent(id) + q).then(function (r) { return r.json(); })
      .then(function (d) { fini(d && d.ok && d.subs ? d.subs : null); }).catch(function () { fini(null); });
  }
  function verrouiller() {
    VERROU = true;
    $("ecran-verrou").innerHTML = '<div class="carte verrou"><h2>Activité fermée</h2><p>Ton professeur a fermé cette activité pour toi. Ton travail est gardé sur cet ordinateur.</p></div>';
    montrer("verrou");
  }
  /* Verrou et copie distante AVANT tout envoi : une copie distante plus avancée (autre poste)
     n'est jamais écrasée (ECL.plusAvance). Tant que la lecture n'a pas abouti, on met en file. */
  function controlerVerrou() {
    if (VERROU || LECTURE.enCours) return;
    LECTURE.enCours = true;
    lireEnvois(eid(), function (liste) {
      LECTURE.enCours = false;
      if (!liste) return;
      var miens = liste.filter(function (x) { return x && x.eid === eid() && x.cap === CFG.cap; });
      for (var i = 0; i < miens.length; i++) if (envoiVerrouille(miens[i])) { verrouiller(); return; }
      miens.sort(function (a, b) { return new Date(b.dateISO || 0) - new Date(a.dateISO || 0); });
      DISTANT = miens[0] && miens[0].fields && typeof miens[0].fields === "object" ? ECL.depuisFields(miens[0].fields) : null;
      LECTURE.faite = true;
      viderFile();
    });
  }
  function viderFile() {
    if (VERROU || !urlEcriture()) return;
    lireJSON(CFG.cleFile, []).forEach(function (sub) {
      if (!sub) return;
      if (sub.eid === eid()) { if (ECL.plusAvance(ECL.depuisFields(sub.fields) || { valides: 0 }, DISTANT)) postSub(sub); else unqueueSub(sub); }
      else rejouerAutre(sub);
    });
  }
  /* Copie en file d'un autre élève (poste partagé) : jamais rejouée à l'aveugle. */
  function rejouerAutre(sub) {
    lireEnvois(sub.eid, function (liste) {
      if (!liste) return;
      var siens = liste.filter(function (x) { return x && x.eid === sub.eid && x.cap === CFG.cap; });
      for (var i = 0; i < siens.length; i++) if (envoiVerrouille(siens[i])) { unqueueSub(sub); return; }
      siens.sort(function (a, b) { return new Date(b.dateISO || 0) - new Date(a.dateISO || 0); });
      var d = siens[0] && siens[0].fields && typeof siens[0].fields === "object" ? ECL.depuisFields(siens[0].fields) : null;
      if (ECL.plusAvance(ECL.depuisFields(sub.fields) || { valides: 0 }, d)) postSub(sub); else unqueueSub(sub);
    });
  }
  /* La copie locale (tableau de bord du poste) suit chaque action ; l'envoi au classeur
     est regroupé : au plus un toutes les CFG.envoiRegroupeMs, immédiat si vite. */
  function envoyer(vite) {
    if (!etat || VERROU) return;
    var sub = makeSub();
    storeLocalSub(sub);
    try { if (window.parent && window.parent !== window && window.parent.renderDash) window.parent.renderDash(); } catch (e) {}
    clearTimeout(minuterieEnvoi); minuterieEnvoi = null;
    var attente = vite ? 0 : Math.max(0, dernierEnvoi + CFG.envoiRegroupeMs - Date.now());
    if (attente > 0) { minuterieEnvoi = setTimeout(function () { minuterieEnvoi = null; envoyer(true); }, attente); return; }
    dernierEnvoi = Date.now();
    if (!LECTURE.faite) { queueSub(sub); controlerVerrou(); return; }
    if (!ECL.plusAvance(ECL.depuisFields(sub.fields), DISTANT)) return;
    postSub(sub);
  }
  window.addEventListener("online", function () { if (LECTURE.faite) viderFile(); else controlerVerrou(); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden" && minuterieEnvoi) envoyer(true); });

  /* ═════════════ Démarrage ═════════════ */
  function demarrer() {
    if (!(identiteSite() || identiteLibre())) { ecranAcces(); return; }
    COMPTE = USER.id || ("eleve:" + slug(USER.c) + ":" + slug(nomEleve()));
    T = ECL.creerTravaux(ls, ss, COMPTE);
    T.purger();
    majQui();
    controlerVerrou();
    if (T.courant()) chargerTravail(); else ecranEntree();
  }
  if (/[?&]projection\b/.test(location.search) || (function () { try { return ss.getItem("eclairage5e-projection") === "1"; } catch (e) { return false; } })()) {
    document.documentElement.classList.add("projection");
  }
  remplirDialogues();
  brancherOutils();
  demarrer();
})();
