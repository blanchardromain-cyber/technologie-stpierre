/* Tests du simulateur « Réseau de la maison LAMY » (reseau-lamy, 5e Projet 1).
   Lancer : node outils/test_reseau_lamy.js   (aucune dépendance) */
"use strict";
const assert = require("assert");
const path = require("path");
const DOSSIER = path.join(__dirname, "..", "Niveau 5", "Projet 1", "reseau-lamy");
const charger = (f) => require(path.join(DOSSIER, f));

const tests = [];
function test(nom, f) { tests.push([nom, f]); }

function aire(poly) {
  let s = 0;
  for (let i = 0; i < poly.length; i++) { const [x1, y1] = poly[i], [x2, y2] = poly[(i + 1) % poly.length]; s += x1 * y2 - x2 * y1; }
  return Math.abs(s) / 2;
}
function dans(pt, poly) {
  let c = false; const [x, y] = pt;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/* ── Task 1 : plan extrait du .sh3d ─────────────────────────────────────── */
test("plan : 2 niveaux, pièces nommées en français", () => {
  const P = charger("maison_plan.js");
  assert.deepStrictEqual(P.niveaux.map((n) => n.nom), ["Rez-de-chaussée", "Étage"]);
  const noms = P.pieces.map((p) => p.nom);
  for (const n of ["Bureau", "Séjour", "Chambre de l'enfant", "Salle d'eau PMR", "Hall d'entrée", "Palier"]) assert.ok(noms.includes(n), n);
  const ch = P.pieces.find((p) => p.nom === "Chambre de l'enfant");
  assert.ok(Math.abs(aire(ch.poly) - 12.18) < 0.05, "aire " + aire(ch.poly));
  assert.ok(!noms.some((n) => /Bedroom|Bedrom|Kitchen|Office|Living|^Hall$/.test(n)), noms.join(","));
});

test("plan : la gaine de l'ascenseur et la fibre", () => {
  const P = charger("maison_plan.js");
  for (const niv of ["level0", "level1"]) {
    assert.ok(P.murs.some((m) => m.niveau === niv && Math.abs(m.a[0] - 11.77) < 0.01 && Math.abs(m.b[0] - 11.77) < 0.01), "gaine " + niv);
  }
  const bureau = P.pieces.find((p) => p.nom === "Bureau");
  assert.ok(dans([P.fibre.x, P.fibre.y], bureau.poly), "fibre hors du bureau");
});

/* ── Task 2 : modèle Wi-Fi ──────────────────────────────────────────────── */
function centre(P, nom) {
  const p = P.pieces.find((q) => q.nom === nom);
  const xs = p.poly.map((q) => q[0]), ys = p.poly.map((q) => q[1]);
  // centre de la boîte englobante, ramené dans la pièce si la pièce est en L
  let c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
  if (!dans(c, p.poly)) c = [p.poly.reduce((s, q) => s + q[0], 0) / p.poly.length, p.poly.reduce((s, q) => s + q[1], 0) / p.poly.length];
  return { niveau: p.niveau, x: c[0], y: c[1] };
}
const BOX = { niveau: "level0", x: 9.9, y: 5.6 };          // dans le bureau, près de la fibre

test("signal : la box seule (bureau) ne couvre pas la chambre de l'enfant ni la chambre de l'étage", () => {
  const P = charger("maison_plan.js"), L = charger("lamy_logique.js");
  for (const nom of ["Chambre de l'enfant", "Chambre de la sœur"]) {
    const n = L.niveauSignal(L.signal(P, BOX, centre(P, nom)));
    assert.ok(n !== "bon", nom + " : " + n);
  }
});
test("signal : un répéteur au milieu du séjour couvre la chambre de l'enfant (bon)", () => {
  const P = charger("maison_plan.js"), L = charger("lamy_logique.js");
  assert.strictEqual(L.niveauSignal(L.signal(P, centre(P, "Séjour"), centre(P, "Chambre de l'enfant"))), "bon");
});
test("signal : un répéteur sur le palier couvre la chambre de la sœur (bon)", () => {
  const P = charger("maison_plan.js"), L = charger("lamy_logique.js");
  assert.strictEqual(L.niveauSignal(L.signal(P, centre(P, "Palier"), centre(P, "Chambre de la sœur"))), "bon");
});
test("signal : 3 m sans mur = bon", () => {
  const P = charger("maison_plan.js"), L = charger("lamy_logique.js");
  const a = { niveau: "level0", x: 3, y: 6 }, b = { niveau: "level0", x: 6, y: 6 };
  assert.strictEqual(L.murEntre(P, "level0", a, b), 0);
  assert.strictEqual(L.niveauSignal(L.signal(P, a, b)), "bon");
});
test("signal : traverser le plancher fait chuter de 55 en plus de la distance", () => {
  const P = charger("maison_plan.js"), L = charger("lamy_logique.js");
  const R = L.REGLAGES_WIFI;
  const a = { niveau: "level0", x: 9.9, y: 0.9 }, b = { niveau: "level1", x: 9.9, y: 0.9 };   // mezzanine au-dessus du porche
  assert.ok(Math.abs(L.signal(P, a, b) - (100 - 100 * 2.62 / R.portee - R.plancher)) < 0.01);
});
test("signal : niveaux bon / faible / aucun aux seuils", () => {
  const L = charger("lamy_logique.js"), R = L.REGLAGES_WIFI;
  assert.strictEqual(L.niveauSignal(R.bon), "bon"); assert.strictEqual(L.niveauSignal(R.bon - 0.1), "faible");
  assert.strictEqual(L.niveauSignal(R.faible), "faible"); assert.strictEqual(L.niveauSignal(R.faible - 0.1), "aucun");
});
test("signal : la box seule laisse la chambre de l'enfant sans Wi-Fi (« aucun »)", () => {
  const P = charger("maison_plan.js"), L = charger("lamy_logique.js");
  assert.strictEqual(L.niveauSignal(L.signal(P, BOX, centre(P, "Chambre de l'enfant"))), "aucun");
});

/* ── exécution ──────────────────────────────────────────────────────────── */
let ok = 0, ko = 0;
for (const [nom, f] of tests) {
  try { f(); ok++; console.log("  ok   " + nom); }
  catch (e) { ko++; console.log("  ÉCHEC " + nom + "\n         " + (e.message || e).toString().split("\n")[0]); }
}
console.log(`\n${ok}/${ok + ko} tests réussis`);
process.exit(ko ? 1 : 0);
