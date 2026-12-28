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

/* Corrections du 28 décembre 2026 : portes murées, box dans l'embrasure, sanitaires non adaptés. */
const auMur = (x, y, w) => {
  const [ax, ay] = w.a, dx = w.b[0] - ax, dy = w.b[1] - ay, l2 = dx * dx + dy * dy, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
  return Math.hypot(x - ax - t * dx, y - ay - t * dy) - w.ep / 2;
};
test("plan : chaque porte est dans un mur (sinon le mur reste plein derrière elle)", () => {
  const P = charger("maison_plan.js");
  for (const p of P.portes) {
    const d = Math.min(...P.murs.filter((w) => w.niveau === p.niveau).map((w) => auMur(p.x, p.y, w)));
    assert.ok(d < 0.12, `${p.nom} (${p.x} ; ${p.y}) à ${d.toFixed(2)} m du mur`);
  }
});
test("plan : la fibre et la box domotique sont fixées à un mur, hors du passage des portes", () => {
  const P = charger("maison_plan.js"), box = P.appareils.find((a) => a.id === "box_domotique");
  for (const o of [P.fibre, box]) {
    assert.ok(Math.min(...P.murs.filter((w) => w.niveau === o.niveau).map((w) => Math.abs(auMur(o.x, o.y, w)))) < 0.05, "pas contre un mur");
    for (const p of P.portes) if (p.niveau === o.niveau) assert.ok(Math.hypot(p.x - o.x, p.y - o.y) > p.l / 2 + 0.5, "devant une porte");
  }
});
test("maison 3D : sanitaires PMR présents, objets pris dans l'ascenseur retirés, taille annoncée juste", () => {
  const fs = require("fs"), glb = fs.readFileSync(path.join(DOSSIER, "3d", "maison_lamy.glb"));
  const noms = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString("utf8")).nodes.map((n) => n.name || "");
  for (const n of ["WC suspendu PMR", "Barre d'appui coudée PMR", "Barre de relevage PMR", "Lavabo suspendu PMR", "Douche de plain-pied PMR"]) assert.ok(noms.includes("Meubles Rez-de-chaussée|" + n), n + " absent");
  for (const n of ["Rez-de-chaussée|WC.002", "Rez-de-chaussée|Suspension.003", "Étage|Table carrée.005"]) assert.ok(!noms.includes("Meubles " + n), n + " encore là");
  for (const n of ["Couette et oreillers", "Barre d'appui de lit PMR", "Bureau adapté au fauteuil", "Penderie basse", "Casiers bas", "Tapis ras"]) assert.ok(noms.some((m) => m.endsWith("|" + n)), "manque : " + n);
  assert.ok(fs.readFileSync(path.join(DOSSIER, "lamy_3d.js"), "utf8").includes("e.total || " + glb.length), "taille du glb à mettre à jour dans lamy_3d.js");
});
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

/* ── Task 3 : pose, liaisons, chemin ────────────────────────────────────── */
/* Installation correcte de référence (sert aussi aux tâches 4 et 5). */
function reference() {
  const m = (id, type, niveau, x, y) => ({ id, type, niveau, x, y });
  const L = (type, vers, justif) => ({ type, vers, justif });
  const S = charger("scenario_formatif.js").formatif;
  const bonne = (id) => S.appareils.find((a) => a.id === id).bonne;
  const liaisons = {};
  for (const [id, vers] of [["ordinateur", "pr_bureau"], ["box_domotique", "pr_bureau"], ["tv", "pr_sejour"], ["camera", "pr_porche"]]) liaisons[id] = L("filaire", vers, bonne(id));
  liaisons.ascenseur = L("filaire", "box_domotique", bonne("ascenseur"));
  for (const a of S.appareils) if (a.attendu === "wifi") liaisons[a.id] = L("wifi", null, a.bonne);
  return {
    scenario: "formatif", binome: { classe: "5A", noms: "Test" }, aide: "autonome", essais: 0,
    materiel: [m("box", "box", "level0", 9.9, 5.6), m("switch", "switch", "level0", 10.3, 5.6),
      m("pr_bureau", "prise", "level0", 9.2, 6.5), m("pr_sejour", "prise", "level0", 5.7, 9.55),
      m("pr_porche", "prise", "level0", 9.3, 0.9), m("pr_chambre", "prise", "level0", -0.3, 8.0),
      m("pr_palier", "prise", "level1", 10.45, 3.0),
      m("rep_rdc", "repeteur", "level0", 3.0, 7.0), m("rep_etage", "repeteur", "level1", 11.0, 3.0)],
    cables: [{ de: "switch", vers: "box" }, { de: "rep_rdc", vers: "pr_sejour" }, { de: "rep_etage", vers: "pr_palier" }],
    liaisons,
    securite: { wifiProtege: true, mdp: "MaisonLamy2026!", camera: { identifiants: true, majs: true },
      box_domotique: { identifiants: true, majs: true }, reseauObjets: true,
      reseaux: Object.fromEntries(S.appareils.filter((a) => a.reseau).map((a) => [a.id, a.reseau])) }
  };
}
const ctx = () => ({ P: charger("maison_plan.js"), L: charger("lamy_logique.js"), S: charger("scenario_formatif.js").formatif });
function panneDe(etat, id) { const { P, L, S } = ctx(); return L.chemin(P, etat, S, id).panne; }

test("chemin : installation de référence → les 13 appareils atteignent Internet", () => {
  const { P, L, S } = ctx(), e = reference();
  for (const a of S.appareils) { const r = L.chemin(P, e, S, a.id); assert.ok(r.ok, a.id + " : " + JSON.stringify(r.panne)); }
  assert.deepStrictEqual(L.chemin(P, e, S, "ordinateur").maillons, ["ordinateur", "pr_bureau", "switch", "box", "fibre"]);
});
test("chemin : box hors du bureau → box-loin-fibre, montrée à la box", () => {
  const e = reference(); Object.assign(e.materiel[0], { x: 4.5, y: 6.9 });
  const p = panneDe(e, "ordinateur"); assert.strictEqual(p.code, "box-loin-fibre"); assert.deepStrictEqual([p.ou.x, p.ou.y], [4.5, 6.9]);
});
test("chemin : pas de box → pas-de-box", () => {
  const e = reference(); e.materiel = e.materiel.filter((m) => m.type !== "box");
  assert.strictEqual(panneDe(e, "ordinateur").code, "pas-de-box");
});
test("chemin : pas de commutateur → pas-de-switch, montrée à la prise", () => {
  const e = reference(); e.materiel = e.materiel.filter((m) => m.type !== "switch");
  const p = panneDe(e, "tv"); assert.strictEqual(p.code, "pas-de-switch"); assert.strictEqual(p.ou.x, 5.7);
});
test("chemin : commutateur non relié à la box → switch-non-relie", () => {
  const e = reference(); e.cables = e.cables.filter((c) => c.de !== "switch");
  assert.strictEqual(panneDe(e, "ordinateur").code, "switch-non-relie");
});
test("chemin : appareil filaire sans prise → pas-de-prise", () => {
  const e = reference(); e.liaisons.tv.vers = null;
  assert.strictEqual(panneDe(e, "tv").code, "pas-de-prise");
});
test("chemin : câble vers la prise d'une autre pièce → prise-autre-piece", () => {
  const e = reference(); e.liaisons.ordinateur.vers = "pr_sejour";
  assert.strictEqual(panneDe(e, "ordinateur").code, "prise-autre-piece");
});
test("chemin : appareil sans liaison → non-relie, montrée à l'appareil", () => {
  const e = reference(); delete e.liaisons.camera;
  const p = panneDe(e, "camera"); assert.strictEqual(p.code, "non-relie"); assert.ok(Math.abs(p.ou.x - 9.25) < 0.01);
});
test("chemin : répéteur posé non câblé → repeteur-non-relie (Review Focus 3)", () => {
  const e = reference(); e.cables = e.cables.filter((c) => c.de !== "rep_rdc");
  const p = panneDe(e, "tablette"); assert.strictEqual(p.code, "repeteur-non-relie");
});
test("chemin : sans répéteur au RDC → hors-portee dans la chambre de l'enfant", () => {
  const e = reference(); e.materiel = e.materiel.filter((m) => m.id !== "rep_rdc"); e.cables = e.cables.filter((c) => c.de !== "rep_rdc");
  const p = panneDe(e, "tablette"); assert.strictEqual(p.code, "hors-portee"); assert.strictEqual(p.ou.piece, "Chambre de l'enfant");
});
test("chemin : ascenseur relié ailleurs qu'à la box domotique → ascenseur-sans-box-domotique", () => {
  const e = reference(); e.liaisons.ascenseur.vers = "pr_bureau";
  assert.strictEqual(panneDe(e, "ascenseur").code, "ascenseur-sans-box-domotique");
});
test("chemin : la panne de la box domotique bloque l'ascenseur", () => {
  const e = reference(); delete e.liaisons.box_domotique;
  assert.strictEqual(panneDe(e, "ascenseur").code, "non-relie");
});
test("bilan : prise sans appareil signalée inutile, deux appareils sur une prise acceptés (Review Focus 2)", () => {
  const { P, L, S } = ctx(), e = reference();
  e.materiel.push({ id: "pr_cuisine", type: "prise", niveau: "level0", x: 0.3, y: 2.0 });
  assert.deepStrictEqual(L.prisesInutiles(P, e, S), ["pr_cuisine"]);
  assert.ok(L.chemin(P, e, S, "box_domotique").ok && L.chemin(P, e, S, "ordinateur").ok);
});
test("pose : 4e répéteur refusé (« trois au plus »)", () => {
  const { P, L, S } = ctx(), e = reference();
  e.materiel.push({ id: "r3", type: "repeteur", niveau: "level0", x: 7, y: 2.5 });
  const r = L.poserPossible(P, e, S, "repeteur", "level0", 1.0, 2.0);
  assert.strictEqual(r.ok, false); assert.ok(/pas plus de 3 répéteurs/i.test(r.raison), r.raison);
});
test("pose : prise RJ45 seulement contre un mur", () => {
  const { P, L, S } = ctx(), e = reference();
  assert.strictEqual(L.poserPossible(P, e, S, "prise", "level0", 4.5, 6.9).ok, false);
  assert.strictEqual(L.poserPossible(P, e, S, "prise", "level0", 5.0, 9.55).ok, true);
});
test("pose : hors de la maison refusé ; box hors du bureau acceptée (panne au test)", () => {
  const { P, L, S } = ctx(), e = reference(); e.materiel = e.materiel.filter((m) => m.type !== "box");
  assert.strictEqual(L.poserPossible(P, e, S, "repeteur", "level0", -8, 20).ok, false);
  assert.strictEqual(L.poserPossible(P, e, S, "box", "level0", 4.5, 6.9).ok, true);
  assert.strictEqual(L.pieceA(P, "level0", 4.5, 6.9), "Séjour");
});
test("pose : une seule box et un seul commutateur", () => {
  const { P, L, S } = ctx(), e = reference();
  assert.strictEqual(L.poserPossible(P, e, S, "switch", "level0", 10.5, 7).ok, false);
});

/* ── Task 4 : sécurité, contrôle final, scénario de vie ─────────────────── */
test("robustesse : règle des 12 caractères, lettre, chiffre, spécial", () => {
  const { L } = ctx();
  assert.deepStrictEqual(L.robustesse("lamy").manque.sort(), ["chiffre", "longueur", "special"]);
  assert.strictEqual(L.robustesse("MaisonLamy2026!").ok, true);
  assert.strictEqual(L.robustesse("Été2026 !lamy").ok, true);                    // Review Focus 5
  assert.deepStrictEqual(L.robustesse("Été2026lamyab").manque, ["special"]);    // l'accent est une lettre
  assert.deepStrictEqual(L.robustesse("123456789012!").manque, ["lettre"]);
});
test("controler : référence → fonctionnel, 5 points validés", () => {
  const { P, L, S } = ctx(), r = L.controler(P, reference(), S);
  assert.deepStrictEqual(r.points.map((p) => p.id), ["chemins", "wifi", "liaisons", "securite", "scenario"]);
  assert.ok(r.fonctionnel, JSON.stringify(r.points.filter((p) => p.etat !== "valide")));
});
test("controler : identifiants par défaut de la caméra → sécurité à revoir", () => {
  const { P, L, S } = ctx(), e = reference(); e.securite.camera.identifiants = false;
  const r = L.controler(P, e, S);
  assert.strictEqual(r.points.find((p) => p.id === "securite").etat, "a-revoir"); assert.strictEqual(r.fonctionnel, false);
});
test("controler : volet sur le réseau principal → sécurité à revoir", () => {
  const { P, L, S } = ctx(), e = reference(); e.securite.reseaux.volet_chambre = "principal";
  assert.strictEqual(L.controler(P, e, S).points.find((p) => p.id === "securite").etat, "a-revoir");
});
test("controler : justification inadaptée → liaisons à revoir, explication sans sanction", () => {
  const { P, L, S } = ctx(), e = reference(); e.liaisons.tv.justif = 0;
  const pt = L.controler(P, e, S).points.find((p) => p.id === "liaisons");
  assert.strictEqual(pt.etat, "a-revoir");
  assert.ok(!/\bfaux\b|\bfausse\b|\berreur\b|\bnul\b/i.test(pt.explication), pt.explication);
});
test("controler : tablette câblée → liaison inadaptée", () => {
  const { P, L, S } = ctx(), e = reference(); e.liaisons.tablette = { type: "filaire", vers: "pr_chambre", justif: 0 };
  const pt = L.controler(P, e, S).points.find((p) => p.id === "liaisons");
  assert.strictEqual(pt.etat, "a-revoir"); assert.ok(pt.details.some((d) => d.id === "tablette" && d.code === "liaison-inadaptee"));
});
test("controler : signal faible sur le palier → Wi-Fi à revoir", () => {
  const { P, L, S } = ctx(), e = reference();
  e.materiel = e.materiel.filter((m) => m.id !== "rep_etage"); e.cables = e.cables.filter((c) => c.de !== "rep_etage");
  const pt = L.controler(P, e, S).points.find((p) => p.id === "wifi");
  assert.strictEqual(pt.etat, "a-revoir"); assert.ok(pt.details.some((d) => d.piece === "Palier"), JSON.stringify(pt.details));
});
test("scenarioDeVie : référence → 6 étapes réussies", () => {
  const { P, L, S } = ctx(), r = L.scenarioDeVie(P, reference(), S);
  assert.strictEqual(r.etapes.length, 6); assert.ok(r.etapes.every((e) => e.ok)); assert.strictEqual(r.arret, null);
});
test("scenarioDeVie : pas de répéteur au RDC → arrêt à l'étape 1, la tablette ne capte pas dans la chambre", () => {
  const { P, L, S } = ctx(), e = reference();
  e.materiel = e.materiel.filter((m) => m.id !== "rep_rdc"); e.cables = e.cables.filter((c) => c.de !== "rep_rdc");
  const r = L.scenarioDeVie(P, e, S);
  assert.strictEqual(r.arret.etape, 1); assert.ok(/tablette/i.test(r.arret.explication) && /chambre/i.test(r.arret.explication), r.arret.explication);
});
test("scenarioDeVie : ascenseur non relié à la box domotique → arrêt à l'étape 1 sur ce maillon", () => {
  const { P, L, S } = ctx(), e = reference(); e.liaisons.ascenseur.vers = "pr_bureau";
  const r = L.scenarioDeVie(P, e, S);
  assert.strictEqual(r.arret.etape, 1); assert.strictEqual(r.arret.code, "ascenseur-sans-box-domotique");
});

/* ── Task 5 : scénario en données, sauvegarde, aides ────────────────────── */
test("nouvelEtat : scénario formatif → installation vide", () => {
  const { L, S } = ctx(), e = L.nouvelEtat(S);
  assert.strictEqual(e.scenario, "formatif"); assert.deepStrictEqual(e.materiel, []); assert.deepStrictEqual(e.liaisons, {});
  assert.strictEqual(e.essais, 0);
});
test("nouvelEtat : un état de départ non vide est chargé tel quel, sans partager l'objet du scénario", () => {
  const { L, S } = ctx(), r = reference();
  const eval1 = Object.assign({}, S, { id: "eval1", etatDepart: { materiel: r.materiel, cables: r.cables, liaisons: r.liaisons, securite: r.securite } });
  const e = L.nouvelEtat(eval1);
  assert.deepStrictEqual(e.materiel, r.materiel); assert.strictEqual(e.scenario, "eval1");
  e.materiel.pop(); assert.strictEqual(eval1.etatDepart.materiel.length, r.materiel.length);
});
test("serialiser / restaurer : aller-retour champ à champ (Review Focus 1)", () => {
  const { L, S } = ctx(), e = reference(); e.essais = 3; e.aide = "guide";
  const r = L.restaurer(L.serialiser(e), S);
  assert.ok(r.ok, r.message); assert.deepStrictEqual(r.etat, e);
});
test("restaurer : fichier d'un autre scénario ou illisible refusé avec un message", () => {
  const { L, S } = ctx(), e = reference(); e.scenario = "eval1";
  const r = L.restaurer(L.serialiser(e), S); assert.strictEqual(r.ok, false); assert.ok(r.message.length > 10);
  assert.strictEqual(L.restaurer("pas du JSON", S).ok, false);
});
test("indice : les deux premiers indices ne donnent pas la réponse, le troisième oui", () => {
  const { L, S } = ctx();
  for (const code of Object.keys(S.indices)) {
    assert.strictEqual(S.indices[code].length, 3, code);
    for (const a of S.appareils) for (const rang of [0, 1]) assert.ok(!L.indice(S, code, rang).includes(a.justifs[a.bonne]), code);
  }
  assert.ok(L.indice(S, "hors-portee", 2).length > 0);
  for (const code of Object.keys(charger("lamy_logique.js").TEXTES_PANNES)) assert.ok(S.indices[code], "indices manquants : " + code);
});
test("référence : chaque objet respecte les règles de pose (une installation correcte existe)", () => {
  const { P, L, S } = ctx(), ref = reference(), e = L.nouvelEtat(S);
  for (const m of ref.materiel) {
    const r = L.poserPossible(P, e, S, m.type, m.niveau, m.x, m.y); assert.ok(r.ok, m.id + " : " + r.raison); e.materiel.push(m);
  }
  for (const piece of S.prisesObligatoires) assert.ok(ref.materiel.some((m) => m.type === "prise" && L.pieceA(P, m.niveau, m.x, m.y) === piece), piece);
});

/* ── Relecture finale : corrections ─────────────────────────────────────── */
test("relecture 3 : signal faible alors qu'un répéteur non câblé serait bon → cause nommée (repeteur-non-relie)", () => {
  const { P, L, S } = ctx(), e = reference();
  Object.assign(e.materiel.find((m) => m.id === "box"), { x: 13.3, y: 10.5 });
  e.materiel = e.materiel.filter((m) => m.id !== "rep_rdc"); e.cables = e.cables.filter((c) => c.de !== "rep_rdc");
  e.materiel.push({ id: "rep_hall", type: "repeteur", niveau: "level0", x: 7.0, y: 2.5 });
  const pt = L.controler(P, e, S).points.find((p) => p.id === "wifi");
  const d = pt.details.find((x) => x.id === "volet_sejour");
  assert.ok(d && d.code === "repeteur-non-relie", JSON.stringify(pt.details));
  assert.ok(/pas relié par câble/i.test(pt.explication), pt.explication);
});
test("relecture 4 : « prises inutiles » ne dépend pas de l'ordre de pose", () => {
  const { P, L, S } = ctx(), e = reference();
  e.materiel.unshift({ id: "pr_sejour_vide", type: "prise", niveau: "level0", x: 1.0, y: 9.55 });
  assert.deepStrictEqual(L.prisesInutiles(P, e, S), ["pr_sejour_vide"]);
});
test("relecture : mot de passe en forme décomposée compté en caractères visibles", () => {
  const { L } = ctx();
  assert.ok(L.robustesse("été a mer2!").manque.includes("longueur"));
});
test("relecture : messages de pose accordés et limite lue dans le scénario", () => {
  const { P, L, S } = ctx(), e = reference();
  assert.ok(/qu'une seule box Internet/.test(L.poserPossible(P, e, S, "box", "level0", 10.5, 7).raison));
  const S2 = Object.assign({}, S, { repeteurMax: 2 });
  assert.ok(/pas plus de 2 répéteurs/i.test(L.poserPossible(P, e, S2, "repeteur", "level0", 1.0, 2.0).raison));
});

test("relecture 8 : le mot de passe n'est pas gardé, seul son résultat l'est (mdpRobuste)", () => {
  const { P, L, S } = ctx(), e = reference(); delete e.securite.mdp; e.securite.mdpRobuste = true;
  assert.strictEqual(L.controler(P, e, S).points.find((p) => p.id === "securite").etat, "valide");
  e.securite.mdpRobuste = false; e.securite.mdpManque = ["chiffre"];
  const pt = L.controler(P, e, S).points.find((p) => p.id === "securite");
  assert.strictEqual(pt.etat, "a-revoir"); assert.ok(/chiffre/.test(pt.explication), pt.explication);
});

/* ── 11/12 : pose à l'étage et contrôle immédiat liaison / raison ──────── */
test("pose étage : clic dans le vide au-dessus du séjour → raison qui parle du vide", () => {
  const { P, L, S } = ctx();
  const r = L.poserPossible(P, L.nouvelEtat(S), S, "repeteur", "level1", 4.5, 6.9);
  assert.strictEqual(r.ok, false); assert.ok(/pas de plancher/i.test(r.raison), r.raison);
});
test("pose étage : répéteur au palier et prise dans la chambre de la sœur acceptés", () => {
  const { P, L, S } = ctx(), e = L.nouvelEtat(S);
  assert.ok(L.poserPossible(P, e, S, "repeteur", "level1", 11.0, 3.0).ok);
  assert.ok(L.poserPossible(P, e, S, "prise", "level1", 10.3, 6.86).ok);
});
test("cohérence : détecteur en filaire avec la raison « pas de prise » → contrôle immédiat", () => {
  const { L, S } = ctx();
  const t = L.coherence(S, "detecteur_porte", "filaire", 0);
  assert.ok(t && /câble/.test(t), t);
  assert.strictEqual(L.coherence(S, "detecteur_porte", "wifi", 0), null);
});
test("cohérence : ordinateur en Wi-Fi avec la raison « reste sur le bureau, débit stable » → contrôle immédiat", () => {
  const { L, S } = ctx();
  assert.ok(/Wi-Fi/.test(L.coherence(S, "ordinateur", "wifi", 0)));
  assert.strictEqual(L.coherence(S, "ordinateur", "filaire", 0), null);
});
test("cohérence : chaque raison du scénario porte la liaison qu'elle défend, la bonne raison défend la liaison attendue", () => {
  const { S } = ctx();
  for (const a of S.appareils) {
    assert.strictEqual(a.suggere.length, a.justifs.length, a.id);
    assert.strictEqual(a.suggere[a.bonne], a.attendu, a.id);
  }
});

test("pose au clavier : chaque côté de chaque pièce intérieure donne une prise posable (Palier, Chambre de la sœur compris)", () => {
  const { P, L, S } = ctx(), e = L.nouvelEtat(S), ko = [];
  for (const p of P.pieces) {
    if (/Terrasse|Balcon|Porche/.test(p.nom)) continue;
    for (const cote of ["haut", "bas", "gauche", "droite"]) {
      const q = L.pointDePose(P, p.nom, p.niveau, "prise", cote);
      if (!q || !L.poserPossible(P, e, S, "prise", p.niveau, q.x, q.y).ok || L.pieceA(P, p.niveau, q.x, q.y) !== p.nom) ko.push(p.nom + " " + cote);
    }
    for (const cote of ["centre", "haut", "bas", "gauche", "droite"]) {
      const q = L.pointDePose(P, p.nom, p.niveau, "repeteur", cote);
      if (!q || L.pieceA(P, p.niveau, q.x, q.y) !== p.nom) ko.push(p.nom + " répéteur " + cote);
    }
  }
  assert.deepStrictEqual(ko, []);
});
test("pose au clavier : « mur du haut » du palier = un vrai mur, du côté haut de la pièce", () => {
  const { P, L } = ctx(), q = L.pointDePose(P, "Palier", "level1", "prise", "haut");
  assert.ok(q && L.contreUnMur(P, "level1", q.x, q.y), JSON.stringify(q));
});

test("limite de répéteurs : tous au RDC, pose à l'étage → message qui dit où ils sont et quoi faire", () => {
  const { P, L, S } = ctx(), e = L.nouvelEtat(S);
  for (const [x, y] of [[3, 7], [6, 6], [7, 2.5]]) e.materiel.push({ id: "r" + x, type: "repeteur", niveau: "level0", x, y });
  const r = L.poserPossible(P, e, S, "repeteur", "level1", 11.0, 3.0);
  assert.strictEqual(r.ok, false);
  assert.ok(/3 répéteurs/.test(r.raison) && /tous au rez-de-chaussée/.test(r.raison) && /Retirez-en un/.test(r.raison), r.raison);
});
test("limite de répéteurs : répartis sur les deux niveaux → message général", () => {
  const { P, L, S } = ctx(), e = L.nouvelEtat(S);
  e.materiel.push({ id: "a", type: "repeteur", niveau: "level0", x: 3, y: 7 }, { id: "b", type: "repeteur", niveau: "level0", x: 6, y: 6 }, { id: "c", type: "repeteur", niveau: "level1", x: 11, y: 3 });
  const r = L.poserPossible(P, e, S, "repeteur", "level1", 10.3, 5.6);
  assert.ok(/3 répéteurs/.test(r.raison) && !/tous au/.test(r.raison), r.raison);
});
test("compteur de la palette : L.compteMateriel donne posés / maximum pour les répéteurs", () => {
  const { L, S } = ctx(), e = L.nouvelEtat(S);
  e.materiel.push({ id: "a", type: "repeteur", niveau: "level0", x: 3, y: 7 });
  assert.deepStrictEqual(L.compteMateriel(e, S, "repeteur"), { poses: 1, max: 3 });
  assert.deepStrictEqual(L.compteMateriel(e, S, "box"), { poses: 0, max: 1 });
  assert.deepStrictEqual(L.compteMateriel(e, S, "prise"), { poses: 0, max: null });
});

/* ── Tablette : commandes des objets connectés depuis la visite 3D ─────── */
test("tablette : installation de référence → chaque appareil reçoit l'ordre depuis la chambre et le palier", () => {
  const { P, L, S } = ctx(), e = reference();
  for (const pos of [{ niveau: "level0", x: -2.17, y: 7.71 }, { niveau: "level1", x: 11.0, y: 3.0 }])
    for (const id of ["ascenseur", "volet_chambre", "volet_sejour", "lumiere_chambre", "lumiere_sde", "lumiere_hall", "tv", "camera", "detecteur_porte", "detecteur_hall", "ordinateur"])
      assert.ok(L.ordreTablette(P, e, S, pos, id).ok, id + " depuis " + pos.niveau);
});
test("tablette : sans répéteur au RDC, l'ordre bloque côté tablette dans la chambre", () => {
  const { P, L, S } = ctx(), e = reference();
  e.materiel = e.materiel.filter((m) => m.id !== "rep_rdc"); e.cables = e.cables.filter((c) => c.de !== "rep_rdc");
  const r = L.ordreTablette(P, e, S, { niveau: "level0", x: -2.17, y: 7.71 }, "lumiere_chambre");
  assert.strictEqual(r.ou, "tablette"); assert.ok(/Chambre de l'enfant/.test(r.texte), r.texte);
});
test("tablette : TV non reliée → l'ordre bloque côté appareil et nomme la TV", () => {
  const { P, L, S } = ctx(), e = reference();
  delete e.liaisons.tv;
  const r = L.ordreTablette(P, e, S, { niveau: "level0", x: 4.5, y: 6.9 }, "tv");
  assert.strictEqual(r.ou, "appareil"); assert.ok(/^TV connectée/.test(r.texte), r.texte);
});

/* ── Refonte de décembre 2026 : aimantation, chaîne, avancement, points incomplets, reprise robuste ── */
test("aimanter : un clic à 60 cm d'un mur, ou sur le mur, donne une prise posable dans la même pièce", () => {
  const { P, L, S } = ctx(), vide = { materiel: [] };
  for (const [x, y, piece] of [[13.1, 9, "Bureau"], [5, 9.2, "Séjour"], [-0.6, 8.9, "Chambre de l'enfant"], [9.9, 0.5, "Porche"], [5, 9.75, null]]) {
    const q = L.aimanter(P, "level0", x, y);
    assert.ok(L.poserPossible(P, vide, S, "prise", "level0", q.x, q.y).ok, x + "," + y);
    if (piece) assert.strictEqual(L.pieceA(P, "level0", q.x, q.y), piece);
  }
});
test("aimanter : au milieu du séjour, loin de tout mur, rien ne bouge et la pose est refusée", () => {
  const { P, L, S } = ctx(), q = L.aimanter(P, "level0", 3.5, 7);
  assert.deepStrictEqual(q, { x: 3.5, y: 7 });
  assert.ok(!L.poserPossible(P, { materiel: [] }, S, "prise", "level0", q.x, q.y).ok);
});
test("chaîne : installation de référence → chaque appareil va jusqu'à Internet, sans coupure", () => {
  const { P, L, S } = ctx(), e = reference();
  for (const a of S.appareils) {
    const c = L.chaine(P, e, S, a.id);
    assert.ok(c.ok && c.coupe === -1, a.id); assert.strictEqual(c.noeuds[0].id, a.id);
    assert.strictEqual(c.noeuds[c.noeuds.length - 1].type, "internet"); assert.strictEqual(c.liens.length, c.noeuds.length - 1);
    assert.strictEqual(c.liens[0], a.attendu === "wifi" ? "wifi" : "cable");
  }
  assert.strictEqual(L.chaine(P, e, S, "ascenseur").noeuds[1].type, "box_domotique");
});
test("chaîne : la coupure est au bon maillon", () => {
  const { P, L, S } = ctx();
  const entre = (e, id) => { const c = L.chaine(P, e, S, id); assert.ok(!c.ok); return c.noeuds[c.coupe].type + ">" + c.noeuds[c.coupe + 1].type; };
  let e = reference(); const sw = e.materiel.find((m) => m.type === "switch").id, box = e.materiel.find((m) => m.type === "box").id;
  e.cables = e.cables.filter((c) => !([c.de, c.vers].includes(sw) && [c.de, c.vers].includes(box)));
  assert.strictEqual(entre(e, "ordinateur"), "switch>box"); assert.strictEqual(entre(e, "ascenseur"), "switch>box");
  e = reference(); e.liaisons.tv.vers = null; assert.strictEqual(entre(e, "tv"), "tv>prise");
  e = reference(); delete e.liaisons.tv; assert.strictEqual(entre(e, "tv"), "tv>internet");
  e = reference(); e.liaisons.ascenseur.vers = "x"; assert.strictEqual(entre(e, "ascenseur"), "ascenseur>box_domotique");
  e = reference(); e.materiel = e.materiel.filter((m) => m.type !== "switch"); assert.strictEqual(entre(e, "tv"), "prise>switch");
  e = reference(); e.materiel = e.materiel.filter((m) => m.type !== "repeteur"); assert.strictEqual(entre(e, "lumiere_chambre"), "lumiere_chambre>borne");
  e = reference(); e.cables = e.cables.filter((c) => c.de !== "rep_rdc" && c.vers !== "rep_rdc"); assert.strictEqual(entre(e, "lumiere_chambre"), "repeteur>prise");
});
test("chambre meublée : le fauteuil entre, tourne, longe le lit et passe sous le bureau", () => {
  const { P, L } = ctx(), js = require("fs").readFileSync(path.join(DOSSIER, "lamy_3d.js"), "utf8");
  const M = JSON.parse(/const MEUBLES = \{ level0: (\[.*?\]\]),/.exec(js)[1]);
  const ecart = (x, y) => Math.min(...M.map(([x0, x1, y0, y1]) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1))));
  for (const [x0, x1, y0, y1] of M) assert.strictEqual(L.pieceA(P, "level0", (x0 + x1) / 2, (y0 + y1) / 2), "Chambre de l'enfant");
  let tourne = false;   // aire de rotation de 1,50 m de diamètre, sans meuble ni mur
  for (let x = -4; x < 0; x += 0.05) for (let y = 6.3; y < 9.2; y += 0.05)
    if (ecart(x, y) >= 0.75 && x > -4.2 + 0.75 && x < -0.14 - 0.75 && y > 6.21 + 0.75 && y < 9.21 - 0.75) tourne = true;
  assert.ok(tourne, "plus de place pour faire demi-tour");
  const chemin = (nom, pts) => pts.slice(1).forEach(([x, y], i) => { const [a, b] = pts[i]; for (let t = 0; t <= 1; t += 0.05) assert.ok(ecart(a + (x - a) * t, b + (y - b) * t) >= 0.45, nom); });
  chemin("de la porte du séjour à la salle d'eau", [[-0.14, 7], [-1.05, 7], [-1.05, 6.2]]);
  chemin("de la porte au bord du lit (passage de 90 cm)", [[-0.14, 7], [-2.6, 7.3], [-3.2, 7.5]]);
  chemin("jusqu'aux casiers", [[-1.05, 7], [-1.05, 8.4]]);
  assert.ok(ecart(-3.48, 7.47) >= 0.3, "les genoux ne passent plus sous le bureau");
});
test("avancement et prochaine étape : de la maison vide au test", () => {
  const { P, L, S } = ctx(); let e = L.nouvelEtat(S);
  assert.strictEqual(L.prochaineEtape(P, e, S).texte, "Posez la box Internet.");
  assert.deepStrictEqual([L.avancement(P, e, S).m1.fait, L.avancement(P, e, S).m2.fait, L.avancement(P, e, S).m3.fait], [0, 0, 0]);
  e = reference(); const a = L.avancement(P, e, S);
  assert.strictEqual(a.m1.fait, 4); assert.strictEqual(a.m2.fait, 13); assert.strictEqual(a.m2.repeteurs, 0); assert.ok(a.m2.commutateur);
  delete e.liaisons.tv; assert.strictEqual(L.prochaineEtape(P, e, S).appareil, "tv");
  e.liaisons.tv = { type: "filaire", vers: null, justif: 1 };   // sa prise a été retirée : à refaire
  assert.strictEqual(L.prochaineEtape(P, e, S).appareil, "tv");
});
test("contrôle : maison vide → aucun point n'est annoncé « validé »", () => {
  const { P, L, S } = ctx(), r = L.controler(P, L.nouvelEtat(S), S);
  assert.deepStrictEqual(r.points.map((p) => p.etat), ["a-revoir", "incomplet", "incomplet", "a-revoir", "a-revoir"]);
});
test("reprise : un fichier incomplet ou abîmé est complété, jamais bloquant", () => {
  const { P, L, S } = ctx();
  const r = L.restaurer(JSON.stringify({ application: "reseau-lamy", version: 1, etat: { scenario: "formatif", materiel: [{ id: "a", type: "box", niveau: "level0", x: 9.9, y: 5.6 }, { id: "b", type: "fusée", niveau: "level0", x: 1, y: 1 }, null], cables: [{ de: "a", vers: "zz" }], liaisons: null } }), S);
  assert.ok(r.ok); assert.strictEqual(r.etat.materiel.length, 1); assert.deepStrictEqual(r.etat.cables, []); assert.deepStrictEqual(r.etat.liaisons, {});
  assert.strictEqual(r.etat.binome.noms, ""); L.controler(P, r.etat, S);
});

/* ── exécution ──────────────────────────────────────────────────────────── */
let ok = 0, ko = 0;
for (const [nom, f] of tests) {
  try { f(); ok++; console.log("  ok   " + nom); }
  catch (e) { ko++; console.log("  ÉCHEC " + nom + "\n         " + (e.message || e).toString().split("\n")[0]); }
}
console.log(`\n${ok}/${ok + ko} tests réussis`);
process.exit(ko ? 1 : 0);
