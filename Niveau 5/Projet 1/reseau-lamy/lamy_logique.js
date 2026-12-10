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

  return L;
});
