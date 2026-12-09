/* ════ P3 5e — SCÉNARISER L'ÉCLAIRAGE D'UNE MAISON (cap eclairage5e) ════
   Capsule formative NON notée : la page élève vérifie elle-même ses réponses (empreintes,
   dérogation documentée dans CLAUDE.md §1) et envoie seulement son AVANCEMENT dans fields :
   _av (JSON : étape atteinte, validées, essais, entraînements, notions fragiles, appels au
   professeur, mode adapté, binôme, panne, lieu du test) et _libre (réponses facultatives).
   Ici, on affiche. Réglages par classe (plafond, pause) et mode adapté imposé : action
   « capsule_reglages » du serveur (PATCH-BACKEND-REGLAGES.md). */
var ECL5_CAP = "eclairage5e";
var ECL5_ETAPES = [
  ["1.1", "1.1 Éclairage classique"], ["1.2a", "1.2 Veille / passage"], ["1.2b", "1.2 Exemples de la vidéo"], ["1.3", "1.3 Avantages"],
  ["2.1", "2.1 Fonction principale"], ["2.2", "2.2 Fonctions techniques"], ["2.3", "2.3 Observe / décide / agit"], ["2.4a", "2.4 Solutions dans les chaînes"],
  ["2.4b", "2.4 Formes d'énergie"], ["2.5", "2.5 Informations ①–⑤"], ["3.1", "3.1 Frise A / É"], ["3.2", "3.2 Chronogramme"],
  ["3.3", "3.3 Scénario"], ["3.4", "3.4 Logigramme"], ["3.5", "3.5 Entrées / sorties"], ["4.1a", "4.1 Prise en main Codecraft"],
  ["4.1b", "4.1 Programme"], ["4.1c", "4.1 Simulateur"], ["4.1d", "4.1 Téléversement"], ["4.2", "4.2 Test sur la platine"]
];
var ECL5_NOTIONS = { "capteur-actionneur": "capteur / actionneur", "chaines": "chaînes d'information et d'énergie",
  "logique-analogique": "logique / analogique", "et": "opérateur ET", "logigramme": "logigramme" };

function ecl5Lire(sub) {
  var f = sub && sub.fields && typeof sub.fields === "object" ? sub.fields : null, av = null, lib = null;
  try { av = f && f._av ? JSON.parse(f._av) : null; } catch (e) { av = null; }
  try { lib = f && f._libre ? JSON.parse(f._libre) : null; } catch (e) { lib = null; }
  return { present: !!f, av: av && typeof av === "object" && av.v ? av : null, libres: lib && typeof lib === "object" ? lib : {} };
}
function ecl5Repere(etape) {
  var m = /^(\d)\.(\d)([a-d]?)$/.exec(String(etape || ""));
  return m ? "P" + m[1] + " · Q" + m[2] + m[3] : "—";
}
function ecl5Essais(a) { var n = 0; Object.keys(a && a.essais || {}).forEach(function (k) { n += Number(a.essais[k]) || 0; }); return n; }
function ecl5Resume(lu) {
  var a = lu.av;
  if (!a) return "avancement absent";
  return (a.fini ? "terminée" : ecl5Repere(a.etape)) + " · " + a.valides + "/" + a.total + " étapes"
    + (a.appelEnCours ? " · appel en cours (" + ecl5Repere(a.appelEnCours) + ")" : "");
}
function ecl5Barre(a, largeur) {
  var p = a && a.total ? Math.round(100 * a.valides / a.total) : 0;
  return '<div aria-hidden="true" style="height:7px;background:#E2E8F0;border-radius:4px;overflow:hidden;width:' + (largeur || 110) + 'px;margin-top:3px">'
    + '<div style="height:100%;width:' + p + '%;background:' + (a && a.fini ? "#1E6B3B" : "#E0A100") + '"></div></div>';
}
/* Colonne du tableau des soumissions : « P3 · Q2 », barre, cloche si l'élève appelle. */
function ecl5CelluleHTML(s) {
  var a = ecl5Lire(s).av;
  if (!a) return '<span style="color:var(--td);font-size:12px;font-style:italic">avancement absent</span>';
  return '<div style="font-weight:700;font-variant-numeric:tabular-nums">' + (a.fini ? "✓ terminée" : _ficheEsc(ecl5Repere(a.etape)))
    + (a.appelEnCours ? ' <span title="Le binôme appelle le professeur (' + _ficheEsc(ecl5Repere(a.appelEnCours)) + ')">&#x1F514;</span>' : "") + "</div>"
    + ecl5Barre(a) + '<div style="font-size:11px;color:var(--td);font-variant-numeric:tabular-nums">' + a.valides + "/" + a.total + " étapes"
    + (a.adapte ? " · adapté" : "") + "</div>";
}
function buildEclairage5eModalHTML(sub) {
  var esc = _ficheEsc, lu = ecl5Lire(sub), a = lu.av;
  var h = '<div style="background:#FFF6DB;border:1px solid #E0A100;border-radius:6px;padding:8px 12px;font-size:13px;margin-bottom:10px">'
    + "<strong>&#x1F4A1; " + esc(sub && sub.ename || "") + "</strong>" + (sub && sub.ename2 ? " et " + esc(sub.ename2) : "")
    + " — Classe " + esc(sub && sub.ecls || "") + ' — <span style="color:#555">activité non notée, avancement du binôme</span></div>';
  if (!a) return h + "<em>Avancement absent de la copie.</em>";
  h += '<div style="font-size:13.5px;font-weight:700;color:#7A5200;margin:4px 0">' + esc(ecl5Resume(lu)) + "</div>" + ecl5Barre(a, 260);
  h += '<div style="font-size:12.5px;line-height:1.7;margin:8px 0">'
    + "<strong>Notions passées par l'entraînement :</strong> " + (a.fragiles && a.fragiles.length ? esc(a.fragiles.map(function (n) { return ECL5_NOTIONS[n] || n; }).join(", ")) : "aucune")
    + "<br><strong>Appels au professeur :</strong> " + (a.appels && a.appels.length ? esc(a.appels.map(ecl5Repere).join(", ")) : "aucun")
    + "<br><strong>Mode adapté :</strong> " + (a.impose ? "imposé" : a.adapte ? "choisi par l'élève" : "non")
    + (a.panne ? "<br><strong>Platine en panne :</strong> " + esc(ecl5Repere(a.panne)) + " (suite au simulateur)" : "")
    + (a.testSur ? "<br><strong>Test 4.2 fait sur :</strong> " + esc(a.testSur) : "") + "</div>";
  h += '<table style="width:100%;border-collapse:collapse;font-size:12.5px;margin-bottom:10px"><thead><tr style="background:#0B1E3A;color:#fff">'
    + '<th style="padding:6px 9px;text-align:left">Étape (ordre de la fiche)</th><th style="padding:6px 9px;width:120px;text-align:left">État</th>'
    + '<th style="padding:6px 9px;width:80px;text-align:center">Essais</th><th style="padding:6px 9px;width:130px;text-align:left">Aide</th></tr></thead><tbody>';
  var rang = -1;
  ECL5_ETAPES.forEach(function (e, i) { if (e[0] === a.etape) rang = i; });
  ECL5_ETAPES.forEach(function (e, i) {
    var etat = a.fini || (rang >= 0 && i < rang) ? "✓ validée" : i === rang ? "◐ en cours" : "○ à venir";
    var aide = (a.bis || []).indexOf(e[0]) >= 0 ? "entraînement" : "";
    if ((a.appels || []).indexOf(e[0]) >= 0) aide += (aide ? " · " : "") + "appel";
    h += '<tr style="background:' + (i % 2 ? "#fff" : "#f7f9fb") + ';border-bottom:1px solid #e3e8ee"><td style="padding:5px 9px">' + esc(e[1]) + "</td>"
      + '<td style="padding:5px 9px">' + esc(etat) + '</td><td style="padding:5px 9px;text-align:center;font-variant-numeric:tabular-nums">'
      + (a.essais && a.essais[e[0]] ? esc(a.essais[e[0]]) : "—") + '</td><td style="padding:5px 9px">' + esc(aide) + "</td></tr>";
  });
  h += "</tbody></table>";
  var libres = Object.keys(lu.libres);
  if (libres.length) h += '<div style="font-weight:700;color:#7A5200;font-size:12px;margin:8px 0 4px">RÉPONSES LIBRES (FACULTATIVES)</div>'
    + libres.map(function (k) { return '<div style="font-size:12.5px;margin:2px 0"><strong>' + esc(ecl5Repere(k)) + " :</strong> " + esc(lu.libres[k]) + "</div>"; }).join("");
  return h;
}

/* ── Corrigé chiffré (tuile eclairage5e-cor), même mécanisme que reseau5e-ev1-cor ── */
var ECL5_CHIFFRE_URL = "Niveau%205/Sc%C3%A9nariser%20un%20%C3%A9clairage/corrige_eclairage.chiffre.json";
var ECL5_COR_ID = "eclairage5e-cor";
var ECL5_COR = null;
function ecl5CodeConnu() {
  if (typeof COFFRE !== "undefined" && COFFRE && COFFRE.codes && COFFRE.codes[ECL5_COR_ID]) return COFFRE.codes[ECL5_COR_ID];
  try { return (isProf || isCollegue) ? (localStorage.getItem("ecl5_cor_code") || "") : (sessionStorage.getItem("ecl5_cor_code") || ""); } catch (e) { return ""; }
}
function ecl5RetenirCode(code) { try { ((isProf || isCollegue) ? localStorage : sessionStorage).setItem("ecl5_cor_code", String(code).trim().toUpperCase()); } catch (e) {} }
function ecl5OublierCode() { try { localStorage.removeItem("ecl5_cor_code"); sessionStorage.removeItem("ecl5_cor_code"); } catch (e) {} }
function ecl5Dechiffrer(code) {
  if (!window.crypto || !crypto.subtle) return Promise.reject(new Error("crypto"));
  return fetch(ECL5_CHIFFRE_URL + "?t=" + Date.now()).then(function (r) { if (!r.ok) throw new Error("absent"); return r.json(); }).then(function (c) {
    return crypto.subtle.importKey("raw", _roOctets(String(code).trim().toUpperCase()), "PBKDF2", false, ["deriveKey"]).then(function (k) {
      return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: _roDeb64(c.sel), iterations: c.it }, k, { name: "AES-GCM", length: 256 }, false, ["decrypt"]);
    }).then(function (cle) { return crypto.subtle.decrypt({ name: "AES-GCM", iv: _roDeb64(c.iv) }, cle, _roDeb64(c.data)); })
      .then(function (b) { return JSON.parse(new TextDecoder().decode(b)); });
  });
}
function ecl5CorOuvrir(codeSaisi) {
  var corps = document.getElementById("ecl5-cor-body"), etat = document.getElementById("ecl5-cor-etat");
  if (!corps) return;
  var code = codeSaisi || ecl5CodeConnu();
  if (!(isProf || isCollegue) && !code) ECL5_COR = null;
  if (ECL5_COR) { ecl5CorAfficher(); return; }
  var saisie = document.getElementById("ecl5-cor-saisie");
  if (!code) { corps.innerHTML = ""; if (saisie) saisie.hidden = false; if (etat) etat.textContent = "Saisis le code du corrigé donné par ton professeur."; return; }
  if (etat) etat.textContent = "⟳ Déchiffrement du corrigé…";
  ecl5Dechiffrer(code).then(function (p) {
    ECL5_COR = p;
    if (codeSaisi) ecl5RetenirCode(codeSaisi);
    if (saisie) saisie.hidden = true;
    ecl5CorAfficher();
  }).catch(function (e) {
    if (saisie) saisie.hidden = false;
    if (codeSaisi === undefined) ecl5OublierCode();
    if (etat) etat.textContent = (e && e.message === "absent") ? "Le fichier du corrigé chiffré est introuvable." :
      (e && e.message === "crypto") ? "Ce navigateur ne sait pas déchiffrer (page à ouvrir en https)." : "Code incorrect : le corrigé ne s'ouvre pas.";
  });
}
function ecl5CorAfficher() {
  var corps = document.getElementById("ecl5-cor-body"), etat = document.getElementById("ecl5-cor-etat");
  corps.innerHTML = ECL5_COR.html;
  var c = (typeof COFFRE !== "undefined" && COFFRE && COFFRE.codes) ? COFFRE.codes[ECL5_COR_ID] : "";
  if (etat) etat.innerHTML = "Corrigé déchiffré pour cette session." + (c ? ' <span class="prof-only">Code du corrigé : <strong>' + roEsc(c) + "</strong></span>" : "");
  var b = document.getElementById("ecl5-cor-print"); if (b) b.hidden = false;
  try { if (window.LectureImmersive && LectureImmersive.consignes) LectureImmersive.consignes(); } catch (e) {}
}
function ecl5CorPrecharger() {
  if (ECL5_COR || !(isProf || isCollegue) || !ecl5CodeConnu()) return;
  ecl5Dechiffrer(ecl5CodeConnu()).then(function (p) { ECL5_COR = p; }).catch(function () {});
}
function ecl5CorValiderSaisie() { var i = document.getElementById("ecl5-cor-code"); if (!i || !i.value.trim()) return; ecl5CorOuvrir(i.value); }
function printEclairage5eCorrige() { if (ECL5_COR) imprimerCorrigeP11("ecl5-cor-body", "Corrigé P3 5e — Scénariser l'éclairage d'une maison"); }

/* ── Suivi de classe : vue triable, réglages (plafond, pause), mode adapté imposé ── */
var ECL5_SUIVI = { tri: "valides", sens: 1, classe: "", reglages: null, msg: "", html: "", brouillon: null, minuteur: null };
function ecl5HoteLocal() { var h = (location.hostname || "").toLowerCase(); return h === "localhost" || h === "127.0.0.1" || h === "::1" || h === "[::1]" || h === ""; }
/* Règle 4 : depuis une page locale, on n'écrit que sur un déploiement de TEST. */
function ecl5UrlServeur(ecriture) {
  var prod = (typeof cloudSync !== "undefined" && cloudSync.url) ? cloudSync.url() : "";
  if (!ecl5HoteLocal()) return prod;
  try { var u = localStorage.getItem("apps_script_url_test") || ""; if (/^https:\/\/script\.google\.com\//.test(u) && u !== prod) return u; } catch (e) {}
  return ecriture ? "" : prod;
}
function ecl5Cle() { try { return localStorage.getItem(nomCleServeur()) || ""; } catch (e) { return ""; } }
function ecl5ReglagesLire(fini) {
  var u = ecl5UrlServeur(false);
  if (!u) { fini(null, "pas de serveur"); return; }
  fetch(u + "?action=capsule_reglages&cap=" + ECL5_CAP + "&secret=" + encodeURIComponent(cloudSync.secret()) + "&key=" + encodeURIComponent(ecl5Cle()) + "&t=" + Date.now())
    .then(function (r) { return r.json(); })
    .then(function (d) { fini(d && d.ok && d.reglages ? d.reglages : null, d && d.error); })
    .catch(function () { fini(null, "réseau"); });
}
function ecl5ReglagesEcrire(corps, fini) {
  var u = ecl5UrlServeur(true);
  if (!u) { fini(false, "Page servie en local : réglage refusé (déploiement de TEST non désigné)."); return; }
  corps.secret = cloudSync.secret(); corps.action = "capsule_reglages"; corps.key = ecl5Cle(); corps.cap = ECL5_CAP;
  fetch(u, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(corps) })
    .then(function () { fini(true); }).catch(function () { fini(false, "Envoi impossible (réseau)."); });
}
function ecl5SuiviRendre() {
  var hote = document.getElementById("ecl5-suivi");
  if (!hote) return;
  var esc = _ficheEsc, subs = subsVisibles().filter(function (s) { return s.cap === ECL5_CAP; });
  var classes = {};
  subs.forEach(function (s) { if (s.ecls) classes[s.ecls] = 1; });
  (typeof ELEVES !== "undefined" ? ELEVES : []).forEach(function (e) { if (e.niveau === "5ème" && /^5[A-Z]$/.test(e.c) && (!isCollegue || classesDuCollegue().indexOf(e.c) >= 0)) classes[e.c] = 1; });
  var liste = Object.keys(classes).sort();
  if (!ECL5_SUIVI.classe || liste.indexOf(ECL5_SUIVI.classe) < 0) ECL5_SUIVI.classe = liste[0] || "";
  var cl = ECL5_SUIVI.classe, lignes = subs.filter(function (s) { return s.ecls === cl; });
  var adaptes = ECL5_SUIVI.reglages && ECL5_SUIVI.reglages.adaptes || {};
  var donnees = lignes.map(function (s) {
    var a = ecl5Lire(s).av || { valides: 0, total: 20, essais: {}, bis: [], fragiles: [], appels: [] };
    return { s: s, a: a, valides: a.valides || 0, essais: ecl5Essais(a), bis: (a.bis || []).length, appel: a.appelEnCours ? 1 : 0, date: new Date(s.dateISO || 0).getTime() };
  });
  var med = donnees.map(function (d) { return d.valides; }).sort(function (x, y) { return x - y; })[Math.floor(donnees.length / 2)] || 0;
  var t = ECL5_SUIVI.tri, sens = ECL5_SUIVI.sens;
  donnees.sort(function (x, y) {
    var vx = t === "nom" ? (x.s.ename || "") : x[t], vy = t === "nom" ? (y.s.ename || "") : y[t];
    return (vx < vy ? -1 : vx > vy ? 1 : 0) * sens;
  });
  var r = ECL5_SUIVI.reglages && ECL5_SUIVI.reglages.classes && ECL5_SUIVI.reglages.classes[cl] || {};
  /* Un choix pas encore enregistré survit au rechargement automatique. */
  var br = ECL5_SUIVI.brouillon && ECL5_SUIVI.brouillon.classe === cl ? ECL5_SUIVI.brouillon : null;
  var plafondVu = br ? br.plafond : String(r.plafond == null ? "" : r.plafond), pauseVue = br ? br.pause : !!r.bloque;
  function tete(cle, lib) { return '<th scope="col" style="padding:7px 9px;text-align:left"><button type="button" class="btni" onclick="ecl5SuiviTrier(\'' + cle + '\')" style="background:none;border:none;color:#fff;font-weight:700;cursor:pointer;padding:0">' + lib + (t === cle ? (sens > 0 ? " ▲" : " ▼") : "") + "</button></th>"; }
  var h = '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:12px">'
    + '<label for="ecl5-classe" style="font-weight:700">Classe</label><select id="ecl5-classe" class="fsel" onchange="ECL5_SUIVI.classe=this.value;ecl5SuiviRendre()">'
    + liste.map(function (c) { return "<option" + (c === cl ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("") + "</select>"
    + '<button type="button" class="btnr" onclick="ecl5SuiviActualiser()">&#x21BB; Actualiser</button>'
    + '<label style="display:inline-flex;align-items:center;gap:6px;min-height:44px;cursor:pointer"><input type="checkbox" id="ecl5-son" class="ecl5-son-c" onchange="ecl5SonChoisir(this.checked)"'
    + (ecl5SonActif() ? " checked" : "") + "> Son des appels</label>"
    + '<span style="font-size:13px;color:var(--td)">Mise à jour automatique toutes les 30 s · ' + donnees.length + " binôme(s) · " + donnees.filter(function (d) { return d.appel; }).length + " appel(s) en cours · médiane " + med + "/20 étapes</span></div>";
  h += '<div class="card" style="border-left:5px solid #E0A100;margin-bottom:14px"><h3 style="font-size:15px">Réglages de la classe ' + esc(cl) + "</h3>"
    + '<div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center;margin-top:8px">'
    + '<label>Plafond : <select id="ecl5-plafond" class="fsel" onchange="ecl5SuiviBrouillon()">' + [["", "aucun"], ["1", "partie 1"], ["2", "partie 2"], ["3", "partie 3"]].map(function (o) {
      return '<option value="' + o[0] + '"' + (plafondVu === o[0] ? " selected" : "") + ">" + (o[0] ? "pas au-delà de la " : "") + o[1] + "</option>"; }).join("") + "</select></label>"
    + '<label><input type="checkbox" id="ecl5-pause" onchange="ecl5SuiviBrouillon()"' + (pauseVue ? " checked" : "") + "> Mettre l'activité en pause pour la classe</label>"
    + '<button type="button" class="btnr" onclick="ecl5SuiviEnregistrer()">Enregistrer</button></div>'
    + '<p style="font-size:12.5px;color:var(--td);margin-top:6px">Lu par la capsule à l\'ouverture et à chaque changement de partie. Pour bloquer un seul élève : le cadenas de sa copie (verrou de consultation).'
    + (ECL5_SUIVI.msg ? ' <strong style="color:#7A5200">' + esc(ECL5_SUIVI.msg) + "</strong>" : "") + "</p></div>";
  h += '<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr style="background:#0B1E3A;color:#fff">'
    + tete("nom", "Élève et binôme") + tete("valides", "Avancement") + tete("essais", "Essais") + tete("bis", "Entraînements") + tete("appel", "Appel") + tete("date", "Dernière activité")
    + '<th scope="col" style="padding:7px 9px;text-align:left">Mode adapté</th></tr></thead><tbody>';
  donnees.forEach(function (d, i) {
    var a = d.a, retard = d.valides < med - 3, eid = d.s.eid, impose = !!adaptes[eid];
    var fond = d.appel ? "#FDF0EE" : retard ? "#FFF6DB" : (i % 2 ? "#fff" : "#f7f9fb");
    h += '<tr style="background:' + fond + ';border-bottom:1px solid #e3e8ee"><td style="padding:6px 9px"><strong>' + esc(d.s.ename) + "</strong>" + (d.s.ename2 ? " et " + esc(d.s.ename2) : "")
      + (retard ? ' <span style="color:#7A5200;font-size:11.5px">· en retard</span>' : "") + '</td><td style="padding:6px 9px">' + ecl5CelluleHTML(d.s) + "</td>"
      + '<td style="padding:6px 9px;font-variant-numeric:tabular-nums">' + d.essais + '</td><td style="padding:6px 9px">' + esc((a.fragiles || []).map(function (n) { return ECL5_NOTIONS[n] || n; }).join(", ") || "—") + "</td>"
      + '<td style="padding:6px 9px">' + (d.appel ? "&#x1F514; " + esc(ecl5Repere(a.appelEnCours)) : "—") + '</td><td style="padding:6px 9px;font-size:12px">' + esc(fmtDateTime(d.s.dateISO || d.s.date)) + "</td>"
      + '<td style="padding:6px 9px">' + (a.impose || impose ? "imposé" : a.adapte ? "choisi" : "—")
      + ' <button type="button" class="btni" onclick="ecl5SuiviAdapte(\'' + esc(eid) + "'," + (!impose) + ')">' + (impose ? "Ne plus imposer" : "Imposer") + "</button></td></tr>";
  });
  if (!donnees.length) h += '<tr><td colspan="7" style="padding:18px;text-align:center;color:var(--td)">Aucun binôme n\'a encore commencé dans cette classe.</td></tr>';
  h += "</tbody></table></div>";
  var commences = {}; lignes.forEach(function (s) { commences[s.eid] = 1; });
  var absents = (typeof ELEVES !== "undefined" ? ELEVES : []).filter(function (e) { return e.c === cl && e.niveau === "5ème" && !commences[e.id]; });
  if (absents.length) h += '<p style="font-size:12.5px;color:var(--td);margin-top:10px"><strong>Comptes sans avancement (peut-être binôme d\'un autre élève) :</strong> '
    + absents.map(function (e) { return esc(e.p + " " + e.n); }).join(", ") + "</p>";
  if (h === ECL5_SUIVI.html && hote.firstChild) return;        /* rien de neuf : on ne touche pas au tableau */
  var actif = document.activeElement, idActif = actif && actif.id && hote.contains(actif) ? actif.id : "";
  ECL5_SUIVI.html = h;
  hote.innerHTML = h;
  if (idActif && document.getElementById(idActif)) document.getElementById(idActif).focus();
}
function ecl5SuiviBrouillon() {
  ECL5_SUIVI.brouillon = { classe: ECL5_SUIVI.classe, plafond: document.getElementById("ecl5-plafond").value, pause: document.getElementById("ecl5-pause").checked };
}
function ecl5SuiviTrier(cle) { ECL5_SUIVI.sens = ECL5_SUIVI.tri === cle ? -ECL5_SUIVI.sens : (cle === "nom" ? 1 : -1); ECL5_SUIVI.tri = cle; ecl5SuiviRendre(); }
function ecl5SuiviActualiser() {
  ecl5ReglagesLire(function (r, err) {
    ECL5_SUIVI.reglages = r;
    ECL5_SUIVI.msg = r ? "" : !ecl5Cle() ? "Clé serveur du professeur absente sur ce poste : elle est demandée à la première synchronisation de la page professeur."
      : (err === "unknown_action" ? "Le serveur n'a pas encore les réglages (patch PATCH-BACKEND-REGLAGES.md à déployer)." : "Réglages illisibles (" + (err || "?") + ").");
    try { if (typeof cloudSync !== "undefined" && cloudSync.pull) cloudSync.pull(function () { ecl5ApresSynchro(); }); else ecl5SuiviRendre(); } catch (e) { ecl5SuiviRendre(); }
    ecl5SuiviRendre();
  });
  ecl5SuiviMinuteur();
}
function ecl5SuiviEnregistrer() {
  var p = document.getElementById("ecl5-plafond").value, b = document.getElementById("ecl5-pause").checked;
  ecl5ReglagesEcrire({ classe: ECL5_SUIVI.classe, plafond: p === "" ? null : Number(p), bloque: b }, function (ok, msg) {
    if (ok) ECL5_SUIVI.brouillon = null;
    ECL5_SUIVI.msg = ok ? "Réglages envoyés pour la classe " + ECL5_SUIVI.classe + "." : msg;
    if (ok) ecl5SuiviActualiser(); else ecl5SuiviRendre();
  });
}
function ecl5SuiviAdapte(eid, imposer) {
  ecl5ReglagesEcrire({ eid: eid, adapte: !!imposer }, function (ok, msg) {
    ECL5_SUIVI.msg = ok ? (imposer ? "Mode adapté imposé." : "Mode adapté laissé au choix de l'élève.") : msg;
    if (ok) ecl5SuiviActualiser(); else ecl5SuiviRendre();
  });
}
/* Page de suivi ouverte : rechargée toutes les 30 s. Le professeur l'est déjà par le
   rafraîchissement du tableau de bord (refreshProf → ecl5ApresSynchro) : une seule lecture
   du classeur par tour. Un collègue n'a pas ce rafraîchissement : la page lit elle-même. */
function ecl5SuiviMinuteur() {
  if (ECL5_SUIVI.minuteur) return;
  ECL5_SUIVI.minuteur = setInterval(function () {
    var pg = document.getElementById("pg-eclairage5e-suivi");
    if (!(isProf || isCollegue) || !pg || pg.classList.contains("h")) { clearInterval(ECL5_SUIVI.minuteur); ECL5_SUIVI.minuteur = null; return; }
    if (isProf) return;
    try { cloudSync.pull(function () { ecl5ApresSynchro(); }); } catch (e) {}
  }, 30000);
}

/* ── Appels au professeur : bannière + signal sonore à l'arrivée d'un NOUVEL appel ──
   Un appel = (élève, étape) dont l'avancement porte appelEnCours. Au premier passage, les
   appels déjà en cours servent de référence, sans bannière (ils peuvent dater d'une autre
   séance) : seuls ceux qui apparaissent ensuite sonnent. */
var ECL5_APPELS = { vus: null, affiches: [], infos: {}, html: "", audio: null };
function ecl5ApresSynchro() {
  if (!(isProf || isCollegue)) return;
  var pg = document.getElementById("pg-eclairage5e-suivi");
  if (pg && !pg.classList.contains("h")) ecl5SuiviRendre();
  ecl5VeillerAppels();
}
function ecl5RepereLong(etape) {
  var m = /^(\d)\.(\d)/.exec(String(etape || ""));
  return m ? "Partie " + m[1] + " · Question " + m[2] : String(etape || "");
}
function ecl5VeillerAppels() {
  var actifs = {}, infos = {};
  subsVisibles().forEach(function (s) {
    if (s.cap !== ECL5_CAP) return;
    var a = ecl5Lire(s).av;
    if (!a || !a.appelEnCours) return;
    var k = s.eid + "|" + a.appelEnCours;
    actifs[k] = 1;
    infos[k] = (s.ename || s.eid) + (s.ename2 ? " et " + s.ename2 : "") + (s.ecls ? " (" + s.ecls + ")" : "")
      + (s.ename2 ? " appellent" : " appelle") + " — " + ecl5RepereLong(a.appelEnCours);
    infos[k + "#cls"] = s.ecls || "";
  });
  var premier = ECL5_APPELS.vus === null, avant = ECL5_APPELS.vus || {};
  var nouveaux = premier ? [] : Object.keys(actifs).filter(function (k) { return !avant[k]; });
  ECL5_APPELS.vus = actifs;
  ECL5_APPELS.infos = infos;
  ECL5_APPELS.affiches = ECL5_APPELS.affiches.filter(function (k) { return actifs[k]; }).concat(nouveaux);
  if (nouveaux.length && ecl5SonActif()) ecl5Son();
  ecl5AppelsAfficher();
}
function ecl5AppelsAfficher() {
  var b = document.getElementById("ecl5-appels"), L = ECL5_APPELS.affiches, cloche = "🔔 ";
  if (!L.length) {
    if (b) b.hidden = true;
    ECL5_APPELS.html = "";
    if (document.title.indexOf(cloche) === 0) document.title = document.title.slice(cloche.length);
    return;
  }
  var cible = 'style="min-height:44px;padding:8px 14px"';
  var h = '<ul style="list-style:none;margin:0 0 8px;padding:0;font-size:15px;font-weight:600;line-height:1.5">'
    + L.map(function (k) { return '<li><span aria-hidden="true">&#x1F514;</span> ' + _ficheEsc(ECL5_APPELS.infos[k] || k) + "</li>"; }).join("") + "</ul>"
    + '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">'
    + '<button type="button" class="btnr" ' + cible + ' onclick="ecl5AppelsVoir()">Voir le suivi</button>'
    + '<label style="display:inline-flex;align-items:center;gap:6px;min-height:44px;cursor:pointer"><input type="checkbox" id="ecl5-son-banniere" class="ecl5-son-c" onchange="ecl5SonChoisir(this.checked)"'
    + (ecl5SonActif() ? " checked" : "") + "> Son des appels</label>"
    + '<button type="button" class="btni" ' + cible + ' onclick="ecl5AppelsFermer()">OK</button></div>';
  if (!b) {
    b = document.createElement("div");
    b.id = "ecl5-appels";
    b.setAttribute("role", "alert");
    b.style.cssText = "position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:10000;width:min(640px,94vw);box-sizing:border-box;"
      + "background:#fff;color:#0B1E3A;border:2px solid #B3261E;border-left-width:8px;border-radius:10px;padding:12px 16px;box-shadow:0 8px 28px rgba(11,30,58,.28)";
    document.body.appendChild(b);
  }
  if (h !== ECL5_APPELS.html) { ECL5_APPELS.html = h; b.innerHTML = h; }   /* même contenu : pas de nouvelle annonce */
  b.hidden = false;
  if (document.title.indexOf(cloche) !== 0) document.title = cloche + document.title;
}
function ecl5AppelsFermer() { ECL5_APPELS.affiches = []; ecl5AppelsAfficher(); }
function ecl5AppelsVoir() {
  var cl = ECL5_APPELS.infos[(ECL5_APPELS.affiches[0] || "") + "#cls"];
  if (cl) ECL5_SUIVI.classe = cl;
  ecl5AppelsFermer();
  goPage("pg-eclairage5e-suivi");
}
function ecl5AppelsReinit() {
  ECL5_APPELS.vus = null; ECL5_APPELS.affiches = [];
  ecl5AppelsAfficher();
  if (ECL5_SUIVI.minuteur) { clearInterval(ECL5_SUIVI.minuteur); ECL5_SUIVI.minuteur = null; }
}
function ecl5SonActif() { try { return localStorage.getItem("ecl5_son_appels") !== "0"; } catch (e) { return true; } }
function ecl5SonChoisir(oui) {
  try { localStorage.setItem("ecl5_son_appels", oui ? "1" : "0"); } catch (e) {}
  [].forEach.call(document.querySelectorAll(".ecl5-son-c"), function (c) { c.checked = !!oui; });
  if (oui) ecl5AudioPret();                       /* clic de l'utilisateur : le navigateur autorise le son */
}
/* Le navigateur ne joue un son qu'après une action de l'utilisateur sur la page : le contexte
   audio se crée (ou se réveille) au premier clic ou à la première touche. */
function ecl5AudioPret() {
  try {
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    if (!ECL5_APPELS.audio) ECL5_APPELS.audio = new C();
    if (ECL5_APPELS.audio.state === "suspended" && ECL5_APPELS.audio.resume) ECL5_APPELS.audio.resume();
    return ECL5_APPELS.audio;
  } catch (e) { return null; }
}
["pointerdown", "keydown"].forEach(function (ev) {
  document.addEventListener(ev, function () { if (isProf || isCollegue) ecl5AudioPret(); }, true);
});
/* Deux notes brèves (« ding-dong »), volume modéré, environ 0,6 s. */
function ecl5Son() {
  var ctx = ecl5AudioPret();
  if (!ctx) return;
  try {
    var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = "sine";
    o.frequency.setValueAtTime(880, t);
    o.frequency.setValueAtTime(660, t + 0.22);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.08, t + 0.2);
    g.gain.exponentialRampToValueAtTime(0.3, t + 0.24);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + 0.62);
  } catch (e) {}
}

