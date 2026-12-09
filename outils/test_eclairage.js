/* Tests de la capsule 5e « Scénariser l'éclairage » (eclairage5e).
   Lancer : node outils/test_eclairage.js   (aucune dépendance) */
"use strict";
const assert = require("assert");
const path = require("path");
const ECL = require(path.join(__dirname, "..", "Niveau 5", "Scénariser un éclairage", "eclairage_logique.js"));

const tests = [];
function test(nom, f) { tests.push([nom, f]); }

/* ── Vérification des réponses ─────────────────────────────────────────── */
const DEF_GROUPE = {
  id: "t-groupe",
  cases: [
    { id: "c1", options: ["Nuit", "Jour", "Présence", "Absence"] },
    { id: "c2", options: ["Nuit", "Jour", "Présence", "Absence"] },
    { id: "a", options: ["Allumer", "Éteindre", "Clignoter", "Attendre"] }
  ],
  groupes: [["c1", "c2"]]
};
const CLE_GROUPE = {
  sel: "selTest1",
  rep: { c1: "Nuit", c2: "Présence", a: "Allumer" },
  erreurs: [{ cases: { a: "Éteindre" }, code: "inverse" }]
};
const DEF_ENSEMBLE = { id: "t-ens", ensemble: true, lignes: 4 };
const CLE_ENSEMBLE = {
  sel: "selTest2",
  rep: { lignes: ["0,0,0", "0,1,1", "1,0,0", "1,1,0"] },
  erreurs: [{ lignes: ["1,1,1"], code: "jour-allume" }]
};

test("normaliser : casse, espaces, apostrophe typographique", () => {
  assert.strictEqual(ECL.normaliser("  L’Extérieur   de la Maison "), "l'extérieur de la maison");
});

test("canon trie un groupe commutatif en une case virtuelle", () => {
  const a = ECL.canon(DEF_GROUPE, { c1: "Nuit", c2: "Présence", a: "Allumer" });
  const b = ECL.canon(DEF_GROUPE, { c1: "présence", c2: "NUIT", a: "allumer" });
  assert.deepStrictEqual(a.cases, b.cases);
  assert.deepStrictEqual(Object.keys(a.cases).sort(), ["a", "c1+c2"]);
});

test("canon d'un ensemble ne dépend pas de l'ordre des lignes", () => {
  const a = ECL.canon(DEF_ENSEMBLE, { lignes: ["1,0,0", "0,1,1"] });
  const b = ECL.canon(DEF_ENSEMBLE, { lignes: ["0,1,1", "1,0,0"] });
  assert.strictEqual(a.global, b.global);
});

test("empreinte : 16 caractères base64, stable, dépend du sel", async () => {
  const h1 = await ECL.empreinte("s1", "x"), h2 = await ECL.empreinte("s1", "x"), h3 = await ECL.empreinte("s2", "x");
  assert.strictEqual(h1.length, 16);
  assert.strictEqual(h1, h2);
  assert.notStrictEqual(h1, h3);
});

test("verifier : la réponse de référence passe, dans les deux ordres du groupe", async () => {
  const emp = await ECL.fabriquer(DEF_GROUPE, CLE_GROUPE);
  assert.strictEqual((await ECL.verifier(DEF_GROUPE, { c1: "Nuit", c2: "Présence", a: "Allumer" }, emp)).ok, true);
  assert.strictEqual((await ECL.verifier(DEF_GROUPE, { c1: "Présence", c2: "Nuit", a: "Allumer" }, emp)).ok, true);
});

test("verifier : liste la case fausse et renvoie le code de l'erreur connue", async () => {
  const emp = await ECL.fabriquer(DEF_GROUPE, CLE_GROUPE);
  const r = await ECL.verifier(DEF_GROUPE, { c1: "Nuit", c2: "Présence", a: "Éteindre" }, emp);
  assert.strictEqual(r.ok, false);
  assert.deepStrictEqual(r.fausses, ["a"]);
  assert.deepStrictEqual(r.justes, ["c1+c2"]);
  assert.deepStrictEqual(r.codes, ["inverse"]);
});

test("verifier : une case vide est fausse, sans code", async () => {
  const emp = await ECL.fabriquer(DEF_GROUPE, CLE_GROUPE);
  const r = await ECL.verifier(DEF_GROUPE, { c1: "Nuit", c2: "Présence" }, emp);
  assert.strictEqual(r.ok, false);
  assert.deepStrictEqual(r.fausses, ["a"]);
  assert.deepStrictEqual(r.codes, []);
});

test("verifier un ensemble : ordre libre, lignes fausses et doublons refusés", async () => {
  const emp = await ECL.fabriquer(DEF_ENSEMBLE, CLE_ENSEMBLE);
  assert.strictEqual((await ECL.verifier(DEF_ENSEMBLE, { lignes: ["1,1,0", "0,0,0", "1,0,0", "0,1,1"] }, emp)).ok, true);
  const faux = await ECL.verifier(DEF_ENSEMBLE, { lignes: ["1,1,1", "0,0,0", "1,0,0", "0,1,1"] }, emp);
  assert.strictEqual(faux.ok, false);
  assert.deepStrictEqual(faux.codes, ["jour-allume"]);
  const doublon = await ECL.verifier(DEF_ENSEMBLE, { lignes: ["0,0,0", "0,0,0", "1,0,0", "0,1,1"] }, emp);
  assert.strictEqual(doublon.ok, false);
});

test("les empreintes fabriquées ne contiennent aucune valeur de la réponse", async () => {
  const emp = JSON.stringify(await ECL.fabriquer(DEF_GROUPE, CLE_GROUPE)).toLowerCase();
  ["nuit", "présence", "allumer", "éteindre"].forEach((v) => assert.ok(!emp.includes(v), v));
});

test("optionsReduites garde la bonne option : 3 choix au niveau 2, 2 au niveau 3", async () => {
  const emp = await ECL.fabriquer(DEF_GROUPE, CLE_GROUPE);
  const n2 = await ECL.optionsReduites(DEF_GROUPE, emp, 2);
  const n3 = await ECL.optionsReduites(DEF_GROUPE, emp, 3);
  assert.ok(n2.a.includes("Allumer") && n2.a.length === 3);
  assert.ok(n3.a.includes("Allumer") && n3.a.length === 2);
  assert.ok(n3.c1.includes("Nuit") || n3.c1.includes("Présence"));
  assert.deepStrictEqual(n3, await ECL.optionsReduites(DEF_GROUPE, emp, 3), "ordre stable");
});

/* ── Exécution ─────────────────────────────────────────────────────────── */
(async () => {
  let ok = 0, ko = 0;
  for (const [nom, f] of tests) {
    try { await f(); ok++; console.log("  ok   " + nom); }
    catch (e) { ko++; console.log("  ÉCHEC " + nom + "\n       " + (e && e.message)); }
  }
  console.log((ko ? "ÉCHEC" : "OK") + " : " + ok + "/" + (ok + ko) + " tests");
  process.exit(ko ? 1 : 0);
})();
