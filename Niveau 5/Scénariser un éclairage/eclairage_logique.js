/* ════════════════════════════════════════════════════════════════════
   Capsule 5e « Scénariser l'éclairage d'une maison » (cap eclairage5e)
   Logique sans DOM : vérification par empreintes, parcours, travaux.
   Même fichier dans la page (window.ECL) et dans les tests Node.

   Vérification côté navigateur (dérogation documentée dans CLAUDE.md §1) :
   la page ne contient que des empreintes SHA-256(sel + ":" + forme canonique).
   Elles empêchent de LIRE les réponses dans le source, pas de les retrouver
   par essais systématiques : la capsule est formative et non notée.
   ════════════════════════════════════════════════════════════════════ */
(function (racine) {
  "use strict";
  var ECL = {};
  var subtle = (racine.crypto && racine.crypto.subtle) || null;

  /* ── Normalisation ─────────────────────────────────────────────────── */
  ECL.normaliser = function (s) {
    return String(s == null ? "" : s).normalize("NFC").replace(/[’‘`´]/g, "'")
      .replace(/\s+/g, " ").trim().toLowerCase();
  };

  /* Une option s'écrit « texte » ou {v: valeur enregistrée, t: texte affiché}. */
  ECL.valeur = function (o) { return o && typeof o === "object" ? o.v : o; };

  /* Forme canonique d'une réponse.
     - cases : {id: valeur} ; un groupe commutatif ["c1","c2"] devient la case
       virtuelle "c1+c2" dont les valeurs sont triées (l'ordre n'y compte pas).
     - ensemble : {lignes: [...]} ; l'ordre des lignes ne compte pas. */
  ECL.canon = function (def, rep) {
    rep = rep || {};
    if (def.ensemble) {
      /* lignes données telles quelles, ou recomposées depuis les cases (lignesDe) */
      var brutes = rep.lignes || (def.lignesDe || []).map(function (cols) {
        return cols.map(function (c) { return rep[c] == null ? "" : rep[c]; }).join(",");
      });
      var lignes = brutes.map(ECL.normaliser);
      return { global: lignes.slice().sort().join("|"), lignes: lignes };
    }
    var v = {};
    (def.cases || []).forEach(function (c) { v[c.id] = ECL.normaliser(rep[c.id]); });
    (def.groupes || []).forEach(function (g) {
      var vals = g.map(function (id) { return v[id]; }).sort();
      g.forEach(function (id) { delete v[id]; });
      v[g.join("+")] = vals.join("&");
    });
    return {
      global: Object.keys(v).sort().map(function (k) { return k + "=" + v[k]; }).join("|"),
      cases: v
    };
  };

  /* ── Empreinte ─────────────────────────────────────────────────────── */
  function base64(buf) {
    var o = new Uint8Array(buf), s = "";
    for (var i = 0; i < o.length; i++) s += String.fromCharCode(o[i]);
    return typeof btoa === "function" ? btoa(s) : Buffer.from(s, "binary").toString("base64");
  }
  ECL.empreinte = function (sel, texte) {
    return subtle.digest("SHA-256", new TextEncoder().encode(sel + ":" + texte))
      .then(function (b) { return base64(b).slice(0, 16); });
  };
  function empreintesDe(sel, paires) {
    return Promise.all(paires.map(function (p) { return ECL.empreinte(sel, p); }));
  }
  function uniques(t) { return t.filter(function (x, i) { return t.indexOf(x) === i; }); }

  /* Fabrique l'empreinte d'une étape depuis sa clé (générateur Node seulement).
     cle = {sel, rep, erreurs: [{cases: {...}, code} | {lignes: [...], code}]}.
     Une erreur décrit la réponse juste dont on change quelques cases. */
  ECL.fabriquer = function (def, cle) {
    var sel = cle.sel, juste = ECL.canon(def, cle.rep), emp = { sel: sel, e: {} };
    var travaux = [];
    if (def.ensemble) {
      travaux.push(empreintesDe(sel, juste.lignes.map(function (l) { return "l=" + l; }))
        .then(function (h) { emp.c = h; emp.n = uniques(juste.lignes).length; }));
      (cle.erreurs || []).forEach(function (er) {
        travaux.push(empreintesDe(sel, er.lignes.map(function (l) { return "l=" + ECL.normaliser(l); }))
          .then(function (h) { h.forEach(function (x) { emp.e[x] = er.code; }); }));
      });
    } else {
      emp.c = {};
      Object.keys(juste.cases).forEach(function (k) {
        travaux.push(ECL.empreinte(sel, k + "=" + juste.cases[k]).then(function (h) { emp.c[k] = h; }));
      });
      (cle.erreurs || []).forEach(function (er) {
        var r = {}; Object.keys(cle.rep).forEach(function (k) { r[k] = cle.rep[k]; });
        Object.keys(er.cases).forEach(function (k) { r[k] = er.cases[k]; });
        var faux = ECL.canon(def, r).cases;
        Object.keys(faux).forEach(function (k) {
          if (faux[k] !== juste.cases[k]) travaux.push(ECL.empreinte(sel, k + "=" + faux[k]).then(function (h) { emp.e[h] = er.code; }));
        });
      });
    }
    return Promise.all(travaux).then(function () { return emp; });
  };

  /* Vérifie une réponse : {ok, justes, fausses, codes}. Cases (virtuelles) ou lignes. */
  ECL.verifier = function (def, rep, emp) {
    var cn = ECL.canon(def, rep);
    if (def.ensemble) {
      return empreintesDe(emp.sel, cn.lignes.map(function (l) { return "l=" + l; })).then(function (h) {
        var justes = [], fausses = [], codes = [];
        h.forEach(function (x, i) {
          var dejaVue = h.indexOf(x) < i;
          if (emp.c.indexOf(x) >= 0 && !dejaVue) justes.push(i); else fausses.push(i);
          if (emp.e[x]) codes.push(emp.e[x]);
        });
        return { ok: !fausses.length && justes.length === emp.n, justes: justes, fausses: fausses, codes: uniques(codes) };
      });
    }
    var cles = Object.keys(emp.c).sort();
    return Promise.all(cles.map(function (k) {
      var v = cn.cases[k];
      return (v === undefined || v === "" || /(^|&)(&|$)/.test(v)) ? Promise.resolve(null) : ECL.empreinte(emp.sel, k + "=" + v);
    })).then(function (h) {
      var justes = [], fausses = [], codes = [];
      cles.forEach(function (k, i) {
        if (h[i] && h[i] === emp.c[k]) justes.push(k); else fausses.push(k);
        if (h[i] && emp.e[h[i]]) codes.push(emp.e[h[i]]);
      });
      return { ok: !fausses.length, justes: justes, fausses: fausses, codes: uniques(codes) };
    });
  };

  /* Aide graduée : pour chaque case, la (les) bonne(s) option(s) et quelques
     leurres, dans l'ordre de la définition (stable d'un affichage à l'autre).
     niveau 2 → 2 leurres, niveau 3 → 1 leurre. Calculé par essais d'empreintes. */
  ECL.optionsReduites = function (def, emp, niveau) {
    var nLeurres = niveau >= 3 ? 1 : 2, membres = {}, res = {};
    (def.groupes || []).forEach(function (g) { g.forEach(function (id) { membres[id] = g; }); });
    var parCase = {};
    (def.cases || []).forEach(function (c) { parCase[c.id] = (c.options || []).map(ECL.valeur); });
    var travaux = [];
    var faits = {};
    (def.cases || []).forEach(function (c) {
      var g = membres[c.id];
      if (g) {
        var cle = g.join("+");
        if (faits[cle]) return; faits[cle] = true;
        var opts = parCase[g[0]], paires = [];
        opts.forEach(function (a) { opts.forEach(function (b) { paires.push([a, b]); }); });
        travaux.push(Promise.all(paires.map(function (p) {
          return ECL.empreinte(emp.sel, cle + "=" + p.map(ECL.normaliser).sort().join("&"));
        })).then(function (h) {
          var bonnes = [];
          h.forEach(function (x, i) { if (x === emp.c[cle]) paires[i].forEach(function (o) { if (bonnes.indexOf(o) < 0) bonnes.push(o); }); });
          g.forEach(function (id) { res[id] = garder(parCase[id], bonnes, nLeurres); });
        }));
      } else {
        travaux.push(Promise.all(parCase[c.id].map(function (o) {
          return ECL.empreinte(emp.sel, c.id + "=" + ECL.normaliser(o));
        })).then(function (h) {
          var bonnes = parCase[c.id].filter(function (o, i) { return h[i] === emp.c[c.id]; });
          res[c.id] = garder(parCase[c.id], bonnes, nLeurres);
        }));
      }
    });
    return Promise.all(travaux).then(function () { return res; });
  };
  function garder(options, bonnes, nLeurres) {
    var leurres = options.filter(function (o) { return bonnes.indexOf(o) < 0; }).slice(0, nLeurres);
    return options.filter(function (o) { return bonnes.indexOf(o) >= 0 || leurres.indexOf(o) >= 0; });
  }

  /* ── Parcours ──────────────────────────────────────────────────────────
     Une étape s'ouvre quand la précédente est validée ET recopiée sur la fiche.
     ids : ordre des étapes (ECL_CONTENU.etapes), plafond : dernière partie ouverte. */
  ECL.partieDe = function (id) { return parseInt(String(id), 10) || 0; };
  ECL.nouvelEtat = function (ident, ids) {
    return { v: 1, ident: ident || {}, courant: ids[0], etapes: {}, fragiles: {}, appels: [], adapte: false, fini: false, maj: 0 };
  };
  ECL.etapeDe = function (etat, id) {
    return etat.etapes[id] || (etat.etapes[id] = { essais: 0, echecs: 0, ok: false, aide: 0, bis: "", appel: false, recopie: false, rep: {}, libre: "" });
  };
  ECL.ouverte = function (etat, ids, id, plafond) {
    var i = ids.indexOf(id);
    if (i < 0) return false;
    if (plafond != null && ECL.partieDe(id) > plafond) return false;
    if (i === 0) return true;
    var prec = etat.etapes[ids[i - 1]];
    return !!(prec && prec.ok && prec.recopie);
  };
  /* Échafaudage : sans parcours bis, aide 1 au 2e échec, 2 au 3e, appel + aide 3 au 4e.
     Avec une notion : bis proposé au seuil ; au retour du bis, aide 2 ; l'échec
     suivant appelle le professeur et donne l'aide 3 (deux choix par case). */
  ECL.noterEssai = function (etat, id, ok, codes, cfg, notion) {
    var e = ECL.etapeDe(etat, id), r = { proposerBis: false, appel: false, aide: e.aide };
    if (e.ok) return r;
    e.essais++;
    if (ok) { e.ok = true; e.appel = false; return r; }
    e.echecs++;
    var seuil = (cfg && cfg.seuilBis) || 2;
    if (e.bis === "fait") {
      e.aide = 3; e.appel = true;
    } else {
      if (notion && !e.bis && e.echecs >= seuil) { e.bis = "propose"; r.proposerBis = true; }
      e.aide = Math.min(3, Math.max(e.aide, e.echecs - seuil + 1));
      if (e.aide >= 3) e.appel = true;
    }
    if (e.appel && etat.appels.indexOf(id) < 0) etat.appels.push(id);
    r.appel = e.appel; r.aide = e.aide;
    return r;
  };
  ECL.demanderBis = function (etat, id) { var e = ECL.etapeDe(etat, id); if (e.bis !== "fait") e.bis = "propose"; };
  ECL.finirBis = function (etat, id, notion) {
    var e = ECL.etapeDe(etat, id);
    e.bis = "fait"; e.aide = Math.max(e.aide, 2);
    if (notion) etat.fragiles[notion] = 1;
  };
  ECL.recopier = function (etat, ids, id) {
    var e = etat.etapes[id];
    if (!e || !e.ok) return false;
    e.recopie = true;
    var i = ids.indexOf(id);
    if (i === ids.length - 1) etat.fini = true; else if (etat.courant === id) etat.courant = ids[i + 1];
    return true;
  };

  /* ── Résumé envoyé au professeur (fields._av) ─────────────────────────── */
  ECL.resume = function (etat, ids) {
    var essais = {}, bis = [], valides = 0, appelEnCours = "";
    ids.forEach(function (id) {
      var e = etat.etapes[id];
      if (!e) return;
      if (e.essais) essais[id] = e.essais;
      if (e.ok) valides++;
      if (e.bis === "fait") bis.push(id);
      if (e.appel && !e.ok) appelEnCours = id;
    });
    var ident = etat.ident || {};
    return {
      v: 1, etape: etat.courant, partie: ECL.partieDe(etat.courant), valides: valides, total: ids.length,
      essais: essais, bis: bis, fragiles: Object.keys(etat.fragiles || {}), appels: (etat.appels || []).slice(),
      appelEnCours: appelEnCours, adapte: etat.adapte ? 1 : 0, impose: etat.impose ? 1 : 0,
      prenoms: ident.prenoms || "", binome: ident.binome || "", fini: etat.fini ? 1 : 0, maj: etat.maj || 0,
      panne: etat.panne || "", testSur: etat.testSur || ""
    };
  };
  ECL.versFields = function (etat, ids) {
    var libres = {};
    ids.forEach(function (id) { var e = etat.etapes[id]; if (e && e.libre) libres[id] = e.libre; });
    return { _av: JSON.stringify(ECL.resume(etat, ids)), _libre: JSON.stringify(libres) };
  };
  ECL.depuisFields = function (f) {
    try { var r = f && f._av ? JSON.parse(f._av) : null; return r && r.v ? r : null; } catch (e) { return null; }
  };
  /* La copie locale peut partir si elle n'est pas moins avancée que la distante
     (à avancement égal : si elle est plus récente). */
  ECL.plusAvance = function (local, distant) {
    if (!distant) return true;
    if (local.valides !== distant.valides) return local.valides > distant.valides;
    return (local.maj || 0) >= (distant.maj || 0);
  };

  /* ── Programme Codecraft (puzzle 4.1) et simulateur de la platine ───────
     Câblage réel de la platine : détecteur PIR sur D2, LED sur D3, capteur de
     luminosité sur A0. Une lecture sur une autre broche renvoie 0 ; un ordre sur
     une autre broche que D3 ne change pas la LED. Le simulateur exécute donc le
     programme de l'élève tel qu'il est, juste ou faux. */
  ECL.programme = function (r) {
    r = r || {};
    return {
      setup: { br: r.setup_br, etat: r.setup_etat }, baud: Number(r.baud) || 9600,
      pir: { br: r.pir_br, op: r.pir_op, val: Number(r.pir_val) }, et: r.et === "ou" ? "ou" : "et",
      lum: { br: r.lum_br, op: r.lum_op, val: Number(r.lum_val) },
      alors: { br: r.alors_br, etat: r.alors_etat }, sinon: { br: r.sinon_br, etat: r.sinon_etat },
      plot: [r.plot1, r.plot2], delai: Number(r.delai) || 100
    };
  };
  function comparer(a, op, b) { return op === "<" ? a < b : op === ">" ? a > b : a === b; }
  function lirePir(br, e) { return br === "D2" ? (e.pir ? 1 : 0) : 0; }
  function lireLum(br, e) { return br === "A0" ? Math.round(e.lum) : 0; }
  /* LED (D3) au démarrage, après le bloc setup. */
  ECL.demarrer = function (p) { return p.setup.br === "D3" ? p.setup.etat === "ON" : false; };
  /* Un tour de boucle : entrées {pir: 0|1, lum: 0..1023}, LED avant le tour. */
  ECL.executer = function (p, e, ledAvant) {
    var c1 = comparer(lirePir(p.pir.br, e), p.pir.op, p.pir.val);
    var c2 = comparer(lireLum(p.lum.br, e), p.lum.op, p.lum.val);
    var cond = p.et === "ou" ? (c1 || c2) : (c1 && c2);
    var ordre = cond ? p.alors : p.sinon, led = !!ledAvant;
    if (ordre.br === "D3") led = ordre.etat === "ON";
    return { led: led, condition: cond, branche: cond ? "alors" : "sinon", c1: c1, c2: c2,
      trace: [lirePir(p.plot[0], e), lireLum(p.plot[1], e)] };
  };

  /* ── Travaux par binôme (repris de materiautheque/app/travaux.js) ───────
     - index par compte : « eclairage5e-travaux:<compte> » (compte du site, ou
       « classe:5B » en accès par code) : un compte ne voit que ses travaux ;
     - données d'un travail : clés « eclairage5e@<id>: » ;
     - travail ouvert dans l'onglet : sessionStorage (recharger le garde, un
       navigateur relancé revient à l'écran d'entrée) ;
     - un travail non modifié depuis 3 semaines est effacé (tous comptes). */
  ECL.CONSERVATION_MS = 21 * 24 * 3600 * 1000;
  var PFX_INDEX = "eclairage5e-travaux:", CLE_COURANT = "eclairage5e-travail-courant";
  function sur(f, def) { try { return f(); } catch (e) { return def; } }
  ECL.creerTravaux = function (ls, ss, compte, maintenant) {
    maintenant = maintenant || function () { return Date.now(); };
    var CLE_INDEX = PFX_INDEX + compte, enMemoire = null;
    function lireIx(cle) { return sur(function () { return JSON.parse(ls.getItem(cle || CLE_INDEX)) || {}; }, {}); }
    function ecrireIx(ix, cle) { sur(function () { ls.setItem(cle || CLE_INDEX, JSON.stringify(ix)); }); }
    function cles() { return sur(function () { var t = []; for (var i = 0; i < ls.length; i++) t.push(ls.key(i)); return t; }, []); }
    function prefixeDe(id) { return "eclairage5e@" + id + ":"; }
    function courant() {
      var id = sur(function () { return ss.getItem(CLE_COURANT); }, enMemoire);
      if (id == null) id = enMemoire;
      return id && lireIx()[id] ? id : null;
    }
    function ouvrir(id) { enMemoire = id; sur(function () { ss.setItem(CLE_COURANT, id); }); }
    function fermer() { enMemoire = null; sur(function () { ss.removeItem(CLE_COURANT); }); }
    function creer(infos) {
      var id = maintenant().toString(36) + Math.random().toString(36).slice(2, 6), ix = lireIx();
      ix[id] = { prenoms: infos.prenoms, classe: infos.classe, cree: maintenant(), maj: maintenant(), avancement: "Pas encore commencé" };
      ecrireIx(ix); ouvrir(id);
      return id;
    }
    function toucher(infos) {
      var id = courant(); if (!id) return;
      var ix = lireIx(), t = ix[id];
      Object.keys(infos || {}).forEach(function (k) { t[k] = infos[k]; });
      t.maj = maintenant(); ecrireIx(ix);
    }
    function effacer(id, cleIndex) {
      var p = prefixeDe(id);
      cles().filter(function (k) { return k && k.indexOf(p) === 0; }).forEach(function (k) { sur(function () { ls.removeItem(k); }); });
      var ix = lireIx(cleIndex); delete ix[id]; ecrireIx(ix, cleIndex);
    }
    function supprimer(id) { effacer(id, CLE_INDEX); if (courant() === id || enMemoire === id) fermer(); }
    function purger() {
      var limite = maintenant() - ECL.CONSERVATION_MS;
      cles().filter(function (k) { return k && k.indexOf(PFX_INDEX) === 0; }).forEach(function (cleIx) {
        var ix = lireIx(cleIx);
        Object.keys(ix).forEach(function (id) { if (!(ix[id].maj > limite)) effacer(id, cleIx); });
      });
    }
    function liste() {
      var ix = lireIx();
      return Object.keys(ix).map(function (id) { var t = { id: id }; Object.keys(ix[id]).forEach(function (k) { t[k] = ix[id][k]; }); return t; })
        .sort(function (a, b) { return b.maj - a.maj; });
    }
    function prefixe() { var id = courant(); return id ? prefixeDe(id) : ""; }
    return { courant: courant, ouvrir: ouvrir, fermer: fermer, creer: creer, toucher: toucher, supprimer: supprimer,
      purger: purger, liste: liste, prefixe: prefixe };
  };

  if (typeof module === "object" && module.exports) module.exports = ECL;
  else racine.ECL = ECL;
})(typeof window !== "undefined" ? window : globalThis);
