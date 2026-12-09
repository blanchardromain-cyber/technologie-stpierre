/* Test hors Google du patch « réglages d'une capsule » (apps-script-reglages.gs).
   Le VRAI apps-script-backend.gs reçoit les DEUX lignes de branchement exactement comme le
   professeur les insère (PATCH-BACKEND-REGLAGES.md), puis le nouveau fichier est chargé dans
   le même faux Google (classeur en mémoire, PropertiesService, LockService). Aucun réseau.

   Lancer : node outils/test_reglages_backend.js */
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var RACINE = path.join(__dirname, "..");
var SOURCE_GS = fs.readFileSync(path.join(RACINE, "apps-script-backend.gs"), "utf8");
var SOURCE_REG = fs.readFileSync(path.join(RACINE, "apps-script-reglages.gs"), "utf8");

/* Les deux lignes du patch, insérées par ancre : l'ancre doit exister une seule fois. */
var LIGNE_POST = "    if (body.action === 'capsule_reglages') return _reglagesPost(body);\n";
var LIGNE_GET = "  if (p.action === 'capsule_reglages') return _reglagesGet(p);\n";
function inserer(src, ancre, ligne) {
  var n = src.split(ancre).length - 1;
  if (n !== 1) throw new Error("ancre « " + ancre.trim() + " » trouvée " + n + " fois");
  return src.replace(ancre, ligne + ancre);
}
function branche(src) {
  var t = src.replace(/\r\n/g, "\n");
  t = inserer(t, "    var sub = body.sub;\n", LIGNE_POST);
  t = inserer(t, "  // VERROU — Copies d'UN eleve", LIGNE_GET);
  return t;
}

function fauxGoogle(codes, props0) {
  var g = [["dateISO", "date", "eid", "ename", "ename2", "ecls", "cap", "caplbl", "score", "qcmTot", "scoreDT", "scorePR", "scorePG",
    "open", "fields_json", "status", "id", "locked", "lockedAt", "lockedBy", "appreciation", "bareme", "adjustedScore", "adjustedPts_json", "scoreBrut"]];
  function plage(r0, c0, nr, nc) {
    return {
      getValues: function () { var o = []; for (var r = 0; r < nr; r++) { var l = []; for (var c = 0; c < nc; c++) { var v = (g[r0 + r] || [])[c0 + c]; l.push(v == null ? "" : v); } o.push(l); } return o; },
      setValues: function (v) { for (var r = 0; r < nr; r++) { while (g.length <= r0 + r) g.push([]); for (var c = 0; c < nc; c++) g[r0 + r][c0 + c] = v[r][c]; } }
    };
  }
  var largeur = function () { return g.reduce(function (m, l) { return Math.max(m, l.length); }, 0); };
  var feuille = { getLastRow: function () { return g.length; }, getMaxColumns: largeur, getLastColumn: largeur, insertColumnsAfter: function () {},
    getRange: function (r, c, nr, nc) { return plage(r - 1, c - 1, nr || 1, nc || 1); }, getDataRange: function () { return plage(0, 0, g.length, largeur()); },
    appendRow: function (row) { g.push(row.slice()); }, deleteRow: function (r) { g.splice(r - 1, 1); }, setFrozenRows: function () {} };
  var props = Object.assign({}, props0 || {}), verrous = { pris: 0, rendus: 0 };
  var ctx = {
    SpreadsheetApp: { getActiveSpreadsheet: function () { return { getSheetByName: function () { return feuille; }, insertSheet: function () { return feuille; } }; } },
    LockService: { getScriptLock: function () { return { waitLock: function () { verrous.pris++; }, releaseLock: function () { verrous.rendus++; } }; } },
    PropertiesService: { getScriptProperties: function () { return {
      getProperty: function (k) { return Object.prototype.hasOwnProperty.call(props, k) ? props[k] : null; },
      setProperty: function (k, v) { props[k] = String(v); }, getProperties: function () { return Object.assign({}, props); } }; } },
    ContentService: { MimeType: { JSON: "json" }, createTextOutput: function (t) { return { texte: t, setMimeType: function () { return this; } }; } },
    MailApp: { sendEmail: function () {} }, Utilities: { formatDate: function () { return ""; } }, Session: { getScriptTimeZone: function () { return "Europe/Paris"; } },
    console: { log: function (m) { ctx.journal.push(String(m)); }, error: function (m) { ctx.journal.push("ERREUR " + m); } }, journal: [], JSON: JSON
  };
  vm.createContext(ctx);
  codes.forEach(function (c) { vm.runInContext(c[1], ctx, { filename: c[0] }); });
  var SECRET = ctx.SHARED_SECRET;
  return {
    props: props, verrous: verrous, journal: ctx.journal, ctx: ctx,
    post: function (corps) { corps.secret = SECRET; return JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(corps) } }).texte); },
    get: function (p, sansSecret) { if (!sansSecret) p.secret = SECRET; return JSON.parse(ctx.doGet({ parameter: p }).texte); }
  };
}

var echecs = 0, total = 0;
function ok(cond, msg) { total++; if (!cond) echecs++; console.log((cond ? "  ok    " : "  ÉCHEC ") + msg); }
var PROF = "cle-professeur-longue-et-aleatoire", REGIS = "cle-collegue-regis-tres-longue";
var PROPS = { PROF_KEY: PROF, "COLLEGUE_regis.lucas": JSON.stringify({ cle: REGIS, classes: ["5B", "5C"] }) };
var CAP = "eclairage5e";

/* 0. Sans les deux lignes (serveur actuel) : la capsule reçoit « unknown_action » et s'en passe. */
var avant = fauxGoogle([["apps-script-backend.gs", SOURCE_GS], ["apps-script-reglages.gs", SOURCE_REG]], PROPS);
ok(avant.get({ action: "capsule_reglages", cap: CAP, cls: "5A" }).error === "unknown_action", "sans les deux lignes : « unknown_action » (la capsule tourne sans plafond)");

var G = fauxGoogle([["apps-script-backend.gs (branché)", branche(SOURCE_GS)], ["apps-script-reglages.gs", SOURCE_REG]], PROPS);
/* copies de deux élèves, une en 5A, une en 5B (pour les droits du collègue) */
ok(G.post({ sub: { id: 1, eid: "lea.martin", ename: "Léa MARTIN", ecls: "5A", cap: CAP, status: "pending", fields: { _av: "{}" } } }).ok === true, "non-régression : une copie d'élève s'enregistre toujours");
G.post({ sub: { id: 2, eid: "eclairage5e.5b.noe-durand", ename: "Noé DURAND", ecls: "5B", cap: CAP, status: "pending", fields: {} } });
ok((G.get({ action: "own", eid: "lea.martin" }).subs || []).length === 1, "non-régression : « own » rend la copie de l'élève");

var r = G.get({ action: "capsule_reglages", cap: CAP, cls: "5A", eid: "lea.martin" });
ok(r.ok && r.plafond === null && r.bloque === false && r.adapte === false, "élève, aucun réglage : plafond null, pas de pause, pas d'adapté");
ok(G.get({ action: "capsule_reglages", cap: CAP, cls: "5A" }, true).error === "bad_secret", "lecture sans la clé publique du site : refusée");

ok(G.post({ action: "capsule_reglages", cap: CAP, classe: "5A", plafond: 2, bloque: false }).error === "bad_prof_key", "écriture sans clé professeur : refusée");
ok(G.post({ action: "capsule_reglages", key: "mauvaise", cap: CAP, classe: "5A", plafond: 2 }).error === "bad_prof_key", "écriture avec une mauvaise clé : refusée");
ok(G.post({ action: "capsule_reglages", key: PROF, cap: CAP, classe: "5a", plafond: 2, bloque: false }).ok === true, "professeur : plafond « partie 2 » pour la 5A");
ok(G.verrous.pris === G.verrous.rendus, "verrou du script toujours rendu (" + G.verrous.pris + " pris, " + G.verrous.rendus + " rendus)");
r = G.get({ action: "capsule_reglages", cap: CAP, cls: "5A", eid: "lea.martin" });
ok(r.plafond === 2 && r.bloque === false, "élève de 5A : plafond 2 lu");
ok(G.get({ action: "capsule_reglages", cap: CAP, cls: "5B" }).plafond === null, "élève de 5B : pas concerné");
G.post({ action: "capsule_reglages", key: PROF, cap: CAP, classe: "5A", plafond: null, bloque: true });
r = G.get({ action: "capsule_reglages", cap: CAP, cls: "5A" });
ok(r.plafond === null && r.bloque === true, "professeur : pause de la 5A, plafond retiré");
G.post({ action: "capsule_reglages", key: PROF, cap: CAP, classe: "5C", plafond: 9 });
ok(G.get({ action: "capsule_reglages", cap: CAP, cls: "5C" }).plafond === null, "plafond hors limites (9) : ignoré");
ok(G.post({ action: "capsule_reglages", key: PROF, cap: "../X", classe: "5A" }).error === "bad_cap", "identifiant de capsule invalide : refusé");

ok(G.post({ action: "capsule_reglages", key: PROF, cap: CAP, eid: "lea.martin", adapte: true }).ok === true, "professeur : mode adapté imposé à Léa");
ok(G.get({ action: "capsule_reglages", cap: CAP, cls: "5A", eid: "lea.martin" }).adapte === true, "Léa lit « adapté imposé »");
ok(G.get({ action: "capsule_reglages", cap: CAP, cls: "5A", eid: "autre.eleve" }).adapte === false, "un autre élève ne le lit pas");
ok(!("adaptes" in G.get({ action: "capsule_reglages", cap: CAP, cls: "5A", eid: "lea.martin" })), "un élève ne reçoit jamais la liste des élèves en mode adapté");

ok(G.post({ action: "capsule_reglages", key: REGIS, cap: CAP, classe: "5A", plafond: 1 }).error === "classe_refusee", "collègue : la 5A (pas sa classe) est refusée");
ok(G.post({ action: "capsule_reglages", key: REGIS, cap: CAP, classe: "5B", plafond: 1 }).ok === true, "collègue : plafond sur la 5B (sa classe)");
ok(G.post({ action: "capsule_reglages", key: REGIS, cap: CAP, eid: "lea.martin", adapte: false }).error === "eleve_refuse", "collègue : un élève de 5A est refusé");
ok(G.post({ action: "capsule_reglages", key: REGIS, cap: CAP, eid: "eclairage5e.5b.noe-durand", adapte: true }).ok === true, "collègue : mode adapté pour un élève de 5B");

var tout = G.get({ action: "capsule_reglages", cap: CAP, key: PROF }).reglages;
ok(tout && tout.classes["5A"] && tout.classes["5B"] && tout.adaptes["lea.martin"] && tout.adaptes["eclairage5e.5b.noe-durand"], "page professeur : tous les réglages");
var vueRegis = G.get({ action: "capsule_reglages", cap: CAP, key: REGIS }).reglages;
ok(vueRegis && !vueRegis.classes["5A"] && vueRegis.classes["5B"] && !vueRegis.adaptes["lea.martin"] && vueRegis.adaptes["eclairage5e.5b.noe-durand"], "page du collègue : seulement ses classes et ses élèves");

G.post({ action: "capsule_reglages", key: PROF, cap: CAP, eid: "lea.martin", adapte: false });
ok(G.get({ action: "capsule_reglages", cap: CAP, cls: "5A", eid: "lea.martin" }).adapte === false, "professeur : mode adapté rendu au choix de l'élève");
ok(/^\{"classes":/.test(G.props["REGLAGES_" + CAP]) && Object.keys(G.props).filter(function (k) { return /^REGLAGES_/.test(k); }).length === 1, "stockage : une seule propriété REGLAGES_eclairage5e, en JSON");

/* Propriété abîmée à la main : lecture tolérante, erreur journalisée. */
G.props["REGLAGES_" + CAP] = "{abîmé";
r = G.get({ action: "capsule_reglages", cap: CAP, cls: "5A" });
ok(r.ok && r.plafond === null && G.journal.some(function (l) { return /illisible/.test(l); }), "propriété illisible : lecture neutre et erreur journalisée");

/* Diagnostic lançable depuis l'éditeur : ne montre jamais une clé. */
var d = G.ctx.diagnostiquerReglages().join("\n");
ok(/PROF_KEY : présente/.test(d) && /COLLEGUE_regis\.lucas/.test(d) && d.indexOf(PROF) < 0 && d.indexOf(REGIS) < 0, "diagnostiquerReglages() : état lisible, aucune clé affichée");
var sansCle = fauxGoogle([["apps-script-backend.gs (branché)", branche(SOURCE_GS)], ["apps-script-reglages.gs", SOURCE_REG]], {});
ok(/PROF_KEY : ABSENTE/.test(sansCle.ctx.diagnostiquerReglages().join("\n")), "diagnostic : signale une PROF_KEY absente");
ok(sansCle.post({ action: "capsule_reglages", key: "n-importe-quoi", cap: CAP, classe: "5A", plafond: 1 }).error === "bad_prof_key", "sans PROF_KEY sur le serveur : personne n'écrit de réglage");

console.log((echecs ? "ÉCHEC" : "OK") + " : " + (total - echecs) + "/" + total + " tests");
process.exit(echecs ? 1 : 0);
