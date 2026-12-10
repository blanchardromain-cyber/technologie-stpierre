/* Test hors navigateur de la correction automatique de l'évaluation n°3 de P2 5e
   (cap reseau5e-ev3). Exécute la VRAIE grille EVALUATIONS["reseau5e-ev3"], le vrai
   module RE3 et le vrai evalMot extraits d'index.html, avec la clé de correction en
   clair (hors dépôt) : tout juste, vide, tout faux, réponse unique partout, hasard,
   fautes d'orthographe, recopie de l'énoncé, version adaptée.

   Lancer : node outils/test_reseau5e_ev3.js
   La clé est lue dans « Niveau 5/Organiser un réseau numérique/corrige_evaluation3.cles.json »
   (poste du professeur seulement).
*/
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var RACINE = path.join(__dirname, "..");
var HTML = fs.readFileSync(path.join(RACINE, "index.html"), "utf8");
var CLES = path.join(RACINE, "Niveau 5", "Organiser un réseau numérique", "corrige_evaluation3.cles.json");
if (!fs.existsSync(CLES)) { console.error("Clé de correction absente (hors dépôt) : " + CLES); process.exit(1); }
var K = JSON.parse(fs.readFileSync(CLES, "utf8"));

/* Extrait un bloc équilibré en accolades à partir d'une ancre. */
function bloc(ancre) {
  var i = HTML.indexOf(ancre);
  if (i < 0) throw new Error("ancre introuvable : " + ancre);
  var j = HTML.indexOf("{", i), prof = 0;
  for (var k = j; k < HTML.length; k++) {
    if (HTML[k] === "{") prof++;
    else if (HTML[k] === "}" && --prof === 0) return HTML.slice(i, k + 1);
  }
  throw new Error("bloc non fermé : " + ancre);
}
var code = ["function fmtPts", "function evalNorm", "function evalMot", "function _p11norm", "function _p11phon", "function _p11lev"]
  .map(bloc).join("\n") + "\n" + bloc("var RE3 = (function () {") + ")();\n"
  + "var RE3_COR = null;\nvar G = {" + bloc('"reseau5e-ev3": {') + "};";
var ctx = {};
vm.createContext(ctx);
vm.runInContext(code + "\nthis.G = G; this.RE3 = RE3; this.ouvrir = function (k) { RE3_COR = k ? { cles: k } : null; };", ctx);
var G = ctx.G["reseau5e-ev3"];
ctx.ouvrir(K);

var echecs = 0;
function ok(cond, msg) { console.log((cond ? "  ok    " : "  ÉCHEC ") + msg); if (!cond) echecs++; }
function total(r) { var t = 0; G.sections.forEach(function (s) { t += r.points[s.cle] || 0; }); return Math.round(t * 100) / 100; }
function corr(f) { return G.corriger(f); }
function note(f) { return total(corr(f)); }
function ligne(f, re) { return corr(f).detail.filter(function (d) { return re.test(d.label); }); }
function avec(base, mod) { var c = JSON.parse(JSON.stringify(base)); for (var k in mod) c[k] = mod[k]; return c; }

/* Barème : 20 points, et la grille de la page élève est la même que celle d'index.html. */
var PAGE = fs.readFileSync(path.join(RACINE, "Niveau 5", "Organiser un réseau numérique", "evaluation3_eleve.html"), "utf8");
console.log("0. Barème");
var somme = G.sections.reduce(function (t, s) { return t + s.max; }, 0);
ok(somme === 20 && G.total === 20, "sections : " + somme + "/20");
G.sections.forEach(function (s) {
  ok(PAGE.indexOf('{ cle:"' + s.cle + '", label:"' + s.label + '", max:' + s.max + " }") >= 0, "page élève : même section " + s.cle);
});

var JUSTE = {
  "_adapte": "non",
  "e1-c1": "modem", "e1-c2": "routeur", "e1-c3": "passerelle",
  "e1-f1": "Il relie le réseau du collège à Internet en convertissant le signal de la ligne",
  "e1-f2": "Il oriente les données vers le bon ordinateur",
  "e1-f3": "Elle protège le réseau des attaques venant de l'extérieur",
  "e1-box": "La box Internet",
  "e1-o1": "un thermostat connecté", "e1-o2": "une ampoule connectée",
  "e2-m1": "Logiciel espion", "e2-m1-j": "un programme caché enregistre ses mots de passe et les envoie à un pirate",
  "e2-m2": "Rançongiciel", "e2-m2-j": "ses fichiers sont verrouillés et on lui demande 200 €",
  "e2-av": "Un antivirus", "e2-maj": "Le mettre à jour régulièrement",
  "e3-A": "modem", "e3-A-j": "Le réseau local marche mais rien ne passe vers Internet : le modem ne transmet plus vers la ligne",
  "e3-B": "passerelle", "e3-B-j": "C'est le point d'entrée du réseau, elle contrôle les accès depuis l'extérieur",
  "e3-C": "parefeu", "e3-C-j": "Il bloque le programme qui veut envoyer des données vers l'extérieur",
  "e4-f1": "l'usurpation d'identité avec un faux compte", "e4-f2": "des insultes",
  "e4-loi": "le droit à l'image",
  "e4-non": "Répondre aux insultes", "e4-oui": "En parler à un adulte et faire des captures d'écran",
  "e4-regle": "Ne jamais partager ses informations personnelles"
};
var JUSTE_AD = {
  "_adapte": "oui",
  "e1-c1": "modem", "e1-c2": "routeur", "e1-c3": "passerelle",
  "e1-f1": "internet", "e1-f2": "aiguiller", "e1-f3": "proteger", "e1-box": "box", "e1-o1": "enceinte", "e1-o2": "camera",
  "e2-m1": "troie", "e2-m1-j": "cache", "e2-m2": "rancon", "e2-m2-j": "verrou", "e2-av": "antivirus", "e2-maj": "maj",
  "e3-A": "modem", "e3-A-pas": "routeur", "e3-A-car": "local",
  "e3-B": "passerelle", "e3-B-pas": "parefeu", "e3-B-car": "entree",
  "e3-C": "parefeu", "e3-C-pas": "antivirus", "e3-C-car": "lance",
  "e4-f1": "montages", "e4-f2": "usurpation", "e4-loi": "image", "e4-non": "supprimer", "e4-oui": "signaler", "e4-regle": "perso"
};
/* Listes de la page élève (version adaptée), relues dans la page même. */
var LISTES = vm.runInNewContext("(" + /var LISTES = (\{[\s\S]*?\n\});/.exec(PAGE)[1] + ")");
var ETIQ = ["modem", "serveur", "routeur", "passerelle", "commutateur"];

console.log("1. Copies de référence");
var j = corr(JUSTE);
ok(total(j) === 20, "tout juste (standard) : 20/20 (obtenu " + total(j) + ")");
j.detail.filter(function (d) { return d.pts < d.max; }).forEach(function (d) { console.log("        manque : " + d.label + " — " + d.remarque); });
var ja = corr(JUSTE_AD);
ok(total(ja) === 20, "tout juste (version adaptée) : 20/20 (obtenu " + total(ja) + ")");
ja.detail.filter(function (d) { return d.pts < d.max; }).forEach(function (d) { console.log("        manque : " + d.label + " — " + d.remarque); });
ok(note({}) === 0 && note({ _adapte: "oui" }) === 0, "copie vide : 0 (deux versions)");
ok(G.corriger({}).detail.every(function (d) { return d.etat === "vide"; }), "copie vide : toutes les lignes « vide »");
var FAUX = {
  "e1-c1": "serveur", "e1-c2": "commutateur", "e1-c3": "modem",
  "e1-f1": "ça imprime les feuilles", "e1-f2": "ça stocke les fichiers", "e1-f3": "ça éclaire la salle",
  "e1-box": "le serveur", "e1-o1": "un ordinateur", "e1-o2": "un smartphone",
  "e2-m1": "un virus", "e2-m1-j": "il est méchant", "e2-m2": "un ver", "e2-m2-j": "il se copie",
  "e2-av": "le pare-feu", "e2-maj": "l'éteindre le soir",
  "e3-A": "routeur", "e3-A-j": "le routeur est cassé", "e3-B": "antivirus", "e3-B-j": "il protège", "e3-C": "passerelle", "e3-C-j": "elle bloque",
  "e4-f1": "il est triste", "e4-f2": "il a peur", "e4-loi": "le code de la route",
  "e4-non": "en parler à un adulte", "e4-oui": "répondre aux insultes", "e4-regle": "tout mettre en ligne"
};
ok(note(FAUX) === 0, "tout faux (standard) : 0 (obtenu " + note(FAUX) + ")");
corr(FAUX).detail.filter(function (d) { return d.pts > 0; }).forEach(function (d) { console.log("        compté : " + d.label + " — " + d.rep); });
var FAUX_AD = { "_adapte": "oui", "e1-c1": "serveur", "e1-c2": "commutateur", "e1-c3": "modem", "e1-f1": "stocker", "e1-f2": "stocker", "e1-f3": "stocker",
  "e1-box": "serveur", "e1-o1": "ordinateur", "e1-o2": "radio", "e2-m1": "pub", "e2-m1-j": "pub", "e2-m2": "pub", "e2-m2-j": "pub",
  "e2-av": "traitement", "e2-maj": "fond", "e3-A": "routeur", "e3-A-pas": "modem", "e3-A-car": "pirate", "e3-B": "antivirus", "e3-B-pas": "passerelle",
  "e3-B-car": "programme", "e3-C": "passerelle", "e3-C-pas": "parefeu", "e3-C-car": "pirate", "e4-f1": "virus", "e4-f2": "pub", "e4-loi": "route",
  "e4-non": "parler", "e4-oui": "repondre", "e4-regle": "public" };
ok(note(FAUX_AD) === 0, "tout faux (version adaptée) : 0 (obtenu " + note(FAUX_AD) + ")");

console.log("2. Réponse unique partout, hasard");
ETIQ.forEach(function (e) {
  var t = note({ "e1-c1": e, "e1-c2": e, "e1-c3": e, "e3-A": e, "e3-B": e, "e3-C": e });
  console.log("  info  « " + e + " » partout (schéma et incidents) : " + t + "/20");
  ok(t <= 2, "réponse unique « " + e + " » : au plus 2/20");
});
/* « Pare-feu » partout : 1 (incident C) + 0,5 (incident B, décision du 10/12). */
["parefeu", "antivirus", "passerelle"].forEach(function (e) {
  var t = note({ "e3-A": e, "e3-B": e, "e3-C": e });
  ok(t <= 1.5, "même protection « " + e + " » aux trois incidents : au plus 1,5/20 (obtenu " + t + ")");
});
/* Version adaptée : la première proposition de chaque liste, partout. */
var premier = { _adapte: "oui" };
document_listes();
function document_listes() {
  var champsListes = { "e1-f1": "fonction", "e1-f2": "fonction", "e1-f3": "fonction", "e1-box": "box", "e1-o1": "objet", "e1-o2": "objet",
    "e2-m1": "malware", "e2-m1-j": "justif", "e2-m2": "malware", "e2-m2-j": "justif", "e2-av": "antivirus", "e2-maj": "precaution",
    "e3-A-pas": "pasA", "e3-A-car": "carA", "e3-B-pas": "pasBC", "e3-B-car": "carB", "e3-C-pas": "pasBC", "e3-C-car": "carC",
    "e4-f1": "forme", "e4-f2": "forme", "e4-loi": "loi", "e4-non": "conseil", "e4-oui": "conseil", "e4-regle": "regle" };
  var choixCases = { "e3-A": ["routeur", "modem"], "e3-B": ["passerelle", "parefeu", "antivirus"], "e3-C": ["passerelle", "parefeu", "antivirus"] };
  Object.keys(champsListes).forEach(function (k) { premier[k] = LISTES[champsListes[k]][0][0]; });
  ["e1-c1", "e1-c2", "e1-c3"].forEach(function (k) { premier[k] = "modem"; });
  Object.keys(choixCases).forEach(function (k) { premier[k] = choixCases[k][0]; });
  var tp = note(premier);
  console.log("  info  version adaptée, 1re proposition partout : " + tp + "/20");
  ok(tp <= 6, "1re proposition partout : au plus 6/20");
  /* Hasard : 20 000 copies cochées au hasard (schéma : une étiquette par case, sans doublon). */
  function hasard(adapte) {
    var n = 20000, s = 0;
    for (var i = 0; i < n; i++) {
      var f = { _adapte: adapte ? "oui" : "non" }, pool = ETIQ.slice();
      [1, 2, 3].forEach(function (c) { f["e1-c" + c] = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; });
      Object.keys(choixCases).forEach(function (k) { var o = choixCases[k]; f[k] = o[Math.floor(Math.random() * o.length)]; });
      if (adapte) Object.keys(champsListes).forEach(function (k) { var o = LISTES[champsListes[k]]; f[k] = o[Math.floor(Math.random() * o.length)][0]; });
      s += note(f);
    }
    return Math.round(s / n * 10) / 10;
  }
  var hs = hasard(false), ha = hasard(true);
  console.log("  info  score du hasard : " + String(hs).replace(".", ",") + "/20 (standard, rien d'écrit) ; " + String(ha).replace(".", ",") + "/20 (version adaptée)");
  /* Version adaptée : quatre propositions par question, et « ce n'est pas … » accepte
     les deux autres équipements : le hasard y rapporte un tiers des points. */
  ok(hs <= 2.5 && ha <= 7, "hasard : au plus 2,5/20 (standard) et 7/20 (adaptée)");
}

console.log("3. Fautes d'orthographe (demi-points)");
function pts(mod, re) { return ligne(avec(JUSTE, mod), re)[0].pts; }
ok(pts({ "e2-av": "l'entivirus" }, /^2\.2/) === 0.5, "2.2 « l'entivirus » : 0,5");
ok(pts({ "e2-av": "un anti-virus" }, /^2\.2/) === 1, "2.2 « anti-virus » : 1");
ok(pts({ "e4-loi": "le droi a l'imaje" }, /^4\.2/) === 0.5, "4.2 « droi a l'imaje » : 0,5");
ok(pts({ "e2-maj": "faire les mises à jours" }, /^2\.3/) === 1, "2.3 « mises à jours » : 1");
ok(pts({ "e1-o1": "un termostat" }, /^1\.4 Objet connecté n°1/) === 0.25, "1.4 « termostat » : 0,25 sur 0,5");
ok(pts({ "e2-m2": "rensongiciel" }, /^2\.1 Malware n°2 : nom/) === 0.25, "2.1 « rensongiciel » : 0,25 sur 0,5");
ok(pts({ "e2-m1": "logiciel espiont" }, /^2\.1 Malware n°1 : nom/) === 0.5, "2.1 « espiont » contient « espion » : 0,5");
ok(pts({ "e1-box": "la livebox" }, /^1\.3/) === 1, "1.3 « la livebox » : 1");

console.log("4. Règles particulières");
var rec = ligne(avec(JUSTE, { "e3-A-j": "le réseau local fonctionne parfaitement (impressions et partage de dossiers internes OK), mais aucun fichier ne parvient à sortir" }), /^Incident A : justification/)[0];
ok(rec.pts === 0 && /recopie/.test(rec.remarque), "3 recopie de l'énoncé : 0, signalée");
var b = ligne(avec(JUSTE, { "e3-B": "parefeu" }), /^Incident B/);
ok(b[0].pts === 0.5 && /à confirmer/.test(b[0].remarque) && b[1].pts === 0 && /non comptée/.test(b[1].remarque), "incident B Pare-feu : 0,5 pour la case, justification non comptée");
var ba = ligne(avec(JUSTE_AD, { "e3-B": "parefeu" }), /^Incident B/);
ok(ba[0].pts === 0.5 && ba[1].pts === 0, "incident B Pare-feu (adaptée) : 0,5, justification non comptée");
var a = ligne(avec(JUSTE, { "e3-A": "routeur" }), /^Incident A/);
ok(a[0].pts === 0 && a[1].pts === 0, "incident A Routeur : 0, justification non comptée");
var dbl = ligne(avec(JUSTE, { "e2-m2": "un espion", "e2-m2-j": "il vole ses mots de passe" }), /^2\.1 Malware n°2/);
ok(dbl[0].pts === 0 && dbl[1].pts === 0 && /même malware/.test(dbl[0].remarque), "2.1 deux fois le même malware : le second vaut 0");
ok(note(avec(JUSTE, { "e2-m1": "Cheval de Troie", "e2-m1-j": "le logiciel gratuit du forum cachait un programme" })) === 20, "2.1 cheval de Troie + rançongiciel : accepté (deux parmi trois)");
var mj = ligne(avec(JUSTE, { "e2-m1-j": "ses fichiers sont verrouillés" }), /^2\.1 Malware n°1 : justification/)[0];
ok(mj.pts === 0, "2.1 justification d'un autre malware : 0 (obtenu " + mj.pts + ")");
var ex = ligne(avec(JUSTE, { "e1-o2": "une tablette" }), /^1\.4 Objet connecté n°2/)[0];
ok(ex.pts === 0 && /exclus/.test(ex.remarque), "1.4 « tablette » : 0, exclusion signalée");
var mo = ligne(avec(JUSTE, { "e1-o2": "un thermostat" }), /^1\.4 Objet connecté n°2/)[0];
ok(mo.pts === 0 && /même objet/.test(mo.remarque), "1.4 deux fois le thermostat : le second vaut 0");
var mc = ligne(avec(JUSTE, { "e4-non": "en parler à un adulte" }), /^4\.3 À ne surtout/)[0];
ok(mc.pts === 0 && /mauvaise case/.test(mc.remarque), "4.3 conseil dans la mauvaise case : 0, « à vérifier »");
var mca = ligne(avec(JUSTE_AD, { "e4-oui": "repondre" }), /^4\.3 À faire/)[0];
ok(mca.pts === 0 && /mauvaise case/.test(mca.remarque), "4.3 (adaptée) conseil dans la mauvaise case : 0");
var f12 = ligne(avec(JUSTE, { "e1-c1": "serveur", "e1-f1": "il relie le collège à Internet" }), /^1\.2 Fonction du repère 1/)[0];
ok(f12.pts === 0.5, "1.2 jugée par rapport à l'équipement attendu, même si la case 1.1 est fausse");
ok(corr(JUSTE).detail.filter(function (d) { return /^(1\.2|1\.3|2\.2|4\.2|4\.4)/.test(d.label); }).every(function (d) { return /à confirmer/.test(d.label); }),
   "réponses rédigées : « à confirmer » sur la proposition");
ok(corr(JUSTE_AD).detail.every(function (d) { return !/à confirmer/.test(d.label); }), "version adaptée : pas de « à confirmer »");
G.sections.forEach(function (s) {
  var p = corr(JUSTE).points[s.cle];
  ok(p === s.max, "section " + s.cle + " pleine : " + p + "/" + s.max);
});

console.log("5. Hors sujet (réponses rédigées)");
["je sais pas", "c'est joli", "aucune idée", "parce que", "oui", "non", "la maison", "c'est bien", "pour faire",
 "le téléphone", "ça sert à rien", "je ne sais pas trop", "les élèves", "c'est cool"].forEach(function (h) {
  var f = { "e1-f1": h, "e1-f2": h, "e1-f3": h, "e1-box": h, "e2-av": h, "e2-maj": h, "e4-loi": h, "e4-regle": h, "e4-non": h, "e4-oui": h, "e4-f1": h, "e1-o1": h };
  var t = note(f);
  ok(t === 0, "hors sujet « " + h + " » : 0" + (t ? " (obtenu " + t + " : " + corr(f).detail.filter(function (d) { return d.pts; }).map(function (d) { return d.label; }).join(", ") + ")" : ""));
});

console.log("6. Sans corrigé déchiffré");
ctx.ouvrir(null);
ok(G.manuel === true && note(JUSTE) === 0 && corr(JUSTE).detail.every(function (d) { return !d.attendu; }), "grille « à noter », aucune réponse attendue affichée");
ctx.ouvrir(K);
ok(G.manuel === false, "corrigé ouvert : correction automatique");

console.log("7. Appréciation");
ok(/^Excellent travail — 20\/20\./.test(G.appreciation(corr(JUSTE).points, 20)) && /maîtrisés/.test(G.appreciation(corr(JUSTE).points, 20)), "20/20 : excellent, tout maîtrisé");
var faible = G.appreciation(corr(avec(JUSTE, { "e3-A": "routeur", "e3-B": "antivirus", "e3-C": "passerelle" })).points, 14);
ok(/À revoir : le diagnostic/.test(faible), "exercice 3 faible : « À revoir » le signale");
ok(/^Des progrès/.test(G.appreciation(corr({}).points, 0)) && (G.appreciation(corr({}).points, 0).match(/, /g) || []).length === 3, "0/20 : les quatre exercices à revoir");

/* Aucune réponse attendue dans la page élève ni dans index.html. */
console.log("8. Aucun attendu en clair");
var attendus = [];
(function parcourir(o, cle) {
  if (typeof o === "string") { if (cle === "attendu") attendus.push(o); return; }
  if (o && typeof o === "object") Object.keys(o).forEach(function (k) { parcourir(o[k], k); });
})(K, "");
var fuites = attendus.filter(function (a) { return HTML.indexOf(a) >= 0 || PAGE.indexOf(a) >= 0; });
ok(attendus.length > 10 && fuites.length === 0, attendus.length + " phrases « attendu » de la clé : aucune dans index.html ni dans la page élève" + (fuites.length ? " : " + fuites.join(" | ") : ""));
/* Les mots-clés d'une réponse rédigée ne doivent pas non plus former, dans la page, une association visible
   « repère → équipement » : la page ne nomme jamais l'équipement attendu d'un repère. */
ok(!/équipement n°1[^<]{0,40}modem/i.test(PAGE) && !/équipement n°2[^<]{0,40}routeur/i.test(PAGE) && !/équipement n°3[^<]{0,40}passerelle/i.test(PAGE),
   "la page ne relie aucun repère à son équipement");

console.log(echecs ? ("\n" + echecs + " échec(s)") : "\nTout est vert.");
process.exit(echecs ? 1 : 0);
