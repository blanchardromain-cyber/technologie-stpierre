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
      var lignes = (rep.lignes || []).map(ECL.normaliser);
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

  if (typeof module === "object" && module.exports) module.exports = ECL;
  else racine.ECL = ECL;
})(typeof window !== "undefined" ? window : globalThis);
