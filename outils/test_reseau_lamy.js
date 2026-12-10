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

/* ── exécution ──────────────────────────────────────────────────────────── */
let ok = 0, ko = 0;
for (const [nom, f] of tests) {
  try { f(); ok++; console.log("  ok   " + nom); }
  catch (e) { ko++; console.log("  ÉCHEC " + nom + "\n         " + (e.message || e).toString().split("\n")[0]); }
}
console.log(`\n${ok}/${ok + ko} tests réussis`);
process.exit(ko ? 1 : 0);
