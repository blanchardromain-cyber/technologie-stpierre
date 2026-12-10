/* ════════════════════════════════════════════════════════════════════
   P2 5e — ÉVALUATION N°3 (cap "reseau5e-ev3")
   Capsule élève : Niveau 5/Organiser un réseau numérique/evaluation3_eleve.html.
   Le corrigé et la clé de correction sont dans corrige_evaluation3.chiffre.json
   (AES-GCM), déchiffrés ici en session. Cette page ne contient que les points.
   Deux versions, même barème sur 20 : standard (réponses rédigées) et adaptée
   (fields._adapte === "oui" : choix et phrases à compléter), imposée élève par
   élève par le professeur (action « capsule_reglages », PATCH-BACKEND-REGLAGES.md).
   Gabarit : outils/cablage_reseau5e_ev3/re3.js (câblé par outils/cabler_reseau5e_ev3.py).
   ════════════════════════════════════════════════════════════════════ */
var RE3_CHIFFRE_URL = "Niveau%205/Organiser%20un%20r%C3%A9seau%20num%C3%A9rique/corrige_evaluation3.chiffre.json";
var RE3_COR_ID = "reseau5e-ev3-cor";
var RE3_COR = null;          /* { html, cles } une fois déchiffré, en mémoire seulement */
function re3CodeConnu(){
  if (typeof COFFRE !== "undefined" && COFFRE && COFFRE.codes && COFFRE.codes[RE3_COR_ID]) return COFFRE.codes[RE3_COR_ID];
  try { return (isProf || isCollegue) ? (localStorage.getItem("re3_cor_code") || "") : (sessionStorage.getItem("re3_cor_code") || ""); } catch(e){ return ""; }
}
function re3RetenirCode(code){
  try { ((isProf || isCollegue) ? localStorage : sessionStorage).setItem("re3_cor_code", String(code).trim().toUpperCase()); } catch(e){}
}
function re3OublierCode(){ try { localStorage.removeItem("re3_cor_code"); sessionStorage.removeItem("re3_cor_code"); } catch(e){} }
function re3Dechiffrer(code){
  if (!window.crypto || !crypto.subtle) return Promise.reject(new Error("crypto"));
  return fetch(RE3_CHIFFRE_URL + "?t=" + Date.now()).then(function(r){ if (!r.ok) throw new Error("absent"); return r.json(); }).then(function(c){
    return crypto.subtle.importKey("raw", _roOctets(String(code).trim().toUpperCase()), "PBKDF2", false, ["deriveKey"]).then(function(k){
      return crypto.subtle.deriveKey({ name:"PBKDF2", hash:"SHA-256", salt:_roDeb64(c.sel), iterations:c.it }, k, { name:"AES-GCM", length:256 }, false, ["decrypt"]);
    }).then(function(cle){
      return crypto.subtle.decrypt({ name:"AES-GCM", iv:_roDeb64(c.iv) }, cle, _roDeb64(c.data));
    }).then(function(b){ return JSON.parse(new TextDecoder().decode(b)); });
  });
}
function re3CorOuvrir(codeSaisi){
  var corps = document.getElementById("re3-cor-body"), etat = document.getElementById("re3-cor-etat");
  if (!corps) return;
  var code = codeSaisi || re3CodeConnu();
  if (!(isProf || isCollegue) && !code) RE3_COR = null;
  if (RE3_COR){ re3CorAfficher(); return; }
  var saisie = document.getElementById("re3-cor-saisie");
  if (!code){ corps.innerHTML = ""; if (saisie) saisie.hidden = false; if (etat) etat.textContent = "Saisis le code du corrigé donné par ton professeur."; return; }
  if (etat) etat.textContent = "⟳ Déchiffrement du corrigé…";
  re3Dechiffrer(code).then(function(p){
    RE3_COR = p;
    if (codeSaisi) re3RetenirCode(codeSaisi);
    if (saisie) saisie.hidden = true;
    re3CorAfficher();
  }).catch(function(e){
    if (saisie) saisie.hidden = false;
    if (codeSaisi === undefined) re3OublierCode();
    if (etat) etat.textContent = (e && e.message === "absent") ? "Le fichier du corrigé chiffré est introuvable." :
      (e && e.message === "crypto") ? "Ce navigateur ne sait pas déchiffrer (page à ouvrir en https)." : "Code incorrect : le corrigé ne s'ouvre pas.";
  });
}
function re3CorAfficher(){
  var corps = document.getElementById("re3-cor-body"), etat = document.getElementById("re3-cor-etat");
  corps.innerHTML = RE3_COR.html;
  var c = (typeof COFFRE !== "undefined" && COFFRE && COFFRE.codes) ? COFFRE.codes[RE3_COR_ID] : "";
  if (etat) etat.innerHTML = "Corrigé déchiffré pour cette session." + (c ? ' <span class="prof-only">Code du corrigé (aux élèves quand toutes les classes sont passées) : <strong>' + roEsc(c) + '</strong></span>' : "");
  var b = document.getElementById("re3-cor-print"); if (b) b.hidden = false;
  try { if (window.LectureImmersive && LectureImmersive.consignes) LectureImmersive.consignes(); } catch(e){}
}
function re3CorPrecharger(){
  if (RE3_COR || !(isProf || isCollegue) || !re3CodeConnu()) return;
  re3Dechiffrer(re3CodeConnu()).then(function(p){
    RE3_COR = p;
    try { if (typeof renderProf === "function" && document.getElementById("pg-prof") && !document.getElementById("pg-prof").classList.contains("h")) renderProf(); } catch(e){}
  }).catch(function(){});
}
function re3CorValiderSaisie(){
  var i = document.getElementById("re3-cor-code"); if (!i || !i.value.trim()) return;
  re3CorOuvrir(i.value);
}
function printReseauEv3Corrige(){ if (RE3_COR) imprimerCorrigeP11("re3-cor-body", "Corrigé P2 5e — Évaluation n°3"); }

/* Correction automatique : uniquement des règles, toutes les réponses viennent de K
   (clé déchiffrée). Sans clé, la copie s'affiche sans note.
   Score du hasard (cases cochées au hasard, rien d'écrit), mesuré par
   outils/test_reseau5e_ev3.js : ≈ 1,6/20 en version standard, ≈ 6,6/20 en version adaptée
   (quatre propositions par question ; « ce n'est pas … » accepte les deux autres équipements). */
var RE3 = (function () {
  /* Libellés de la page élève (aucun n'est marqué juste : la clé le dit). */
  var LIB = {
    eq: { modem:"Modem", serveur:"Serveur", routeur:"Routeur", passerelle:"Passerelle", commutateur:"Commutateur", parefeu:"Pare-feu", antivirus:"Antivirus" },
    fonction: { internet:"échanger des données avec Internet (convertir le signal de la ligne)", stocker:"stocker les fichiers et les comptes des utilisateurs",
                proteger:"protéger le réseau contre les attaques venant de l'extérieur", aiguiller:"orienter les données vers le bon appareil du réseau" },
    box: { serveur:"le serveur", box:"la box Internet", borne:"la borne wifi", commutateur:"le commutateur" },
    objet: { ordinateur:"un ordinateur portable", thermostat:"un thermostat connecté", radio:"une radio à piles", ampoule:"une ampoule connectée", smartphone:"un smartphone",
             enceinte:"une enceinte connectée", lampe:"une lampe de poche", volet:"des volets roulants connectés", frigo:"un réfrigérateur connecté", camera:"une caméra de surveillance connectée" },
    malware: { espion:"un logiciel espion", pub:"un logiciel publicitaire", troie:"un cheval de Troie", rancon:"un logiciel de rançon (rançongiciel)" },
    justif: { verrou:"ses fichiers sont verrouillés et on lui réclame 200 €", pub:"des publicités s'affichent sans arrêt sur son écran",
              cache:"le logiciel téléchargé fonctionne, mais il cache un autre programme", mdp:"un programme caché enregistre ses mots de passe et les envoie à un pirate" },
    antivirus: { parefeu:"le pare-feu", antivirus:"l'antivirus", routeur:"le routeur", traitement:"le traitement de texte" },
    precaution: { eteindre:"éteindre l'ordinateur chaque soir", maj:"le mettre à jour régulièrement", desinstaller:"le désinstaller de temps en temps", fond:"changer le fond d'écran" },
    car: {
      A: { pirate:"un pirate attaque le réseau depuis l'extérieur", local:"le réseau local fonctionne : à l'intérieur, les données vont bien au bon appareil", programme:"un programme inconnu a été lancé sur un ordinateur" },
      B: { programme:"un programme a été lancé sur un ordinateur du collège", sortie:"les fichiers ne sortent plus vers la ligne de l'opérateur", entree:"l'attaque vient de l'extérieur et elle est bloquée à l'entrée du réseau, avant d'atteindre les caméras" },
      C: { lance:"le programme s'est bien lancé sur le poste : c'est son accès au réseau vers l'extérieur qui a été bloqué", pirate:"un pirate attaque le réseau depuis l'extérieur", sortie:"les fichiers ne sortent plus vers la ligne de l'opérateur" }
    },
    forme: { piratage:"le piratage de son mot de passe", usurpation:"l'usurpation de son identité (un faux compte avec sa photo)", virus:"un virus sur son ordinateur",
             montages:"la diffusion de montages photo humiliants", pub:"des courriels publicitaires", insultes:"des insultes publiées et partagées" },
    loi: { auteur:"le droit d'auteur", route:"le code de la route", image:"le droit à l'image", consommation:"le code de la consommation" },
    conseil: { captures:"garder les preuves (captures d'écran)", repondre:"répondre aux insultes ou se venger", parler:"en parler à un adulte (parents, CPE, professeur, 3018)",
               supprimer:"supprimer les messages et les photos (les preuves)", signaler:"bloquer et signaler le compte" },
    regle: { public:"mettre son profil en public pour avoir plus d'abonnés", perso:"ne jamais partager ses informations personnelles (adresse, téléphone, mots de passe…)",
             mdp:"donner son mot de passe à son meilleur ami", photos:"publier des photos de ses amis sans leur demander" }
  };
  function arr(v) { return Math.round(v * 100) / 100; }
  function etat(rep, p, max) { return rep ? (p >= max ? "ok" : p > 0 ? "partiel" : "ko") : "vide"; }
  function lib(liste, v) { return v ? ((liste && liste[v]) || v) : ""; }
  /* Apostrophes et tirets deviennent des espaces : « l'image », « anti-virus » se
     comparent aux clés « l image », « anti virus » de la clé de correction. */
  function nz(v) { return String(v == null ? "" : v).replace(/[’'`´\-_]/g, " "); }
  /* evalMot (règle 2), clé par clé. Le demi-point phonétique n'est gardé que pour une clé
     dont le code phonétique compte au moins 8 lettres : sur une clé courte, le repliement
     rapprochait « cachait » de « c'est », « paquets » de « pas », « parler » de « parce que »,
     et des réponses hors sujet gagnaient des points. Mesuré par outils/test_reseau5e_ev3.js. */
  function mot(rep, mots) {
    if (!mots || !mots.length) return 0;
    var v = nz(rep), r = 0;
    for (var i = 0; i < mots.length; i++) {
      var m = evalMot(v, [mots[i]]);
      if (m === 1) return 1;
      if (m && _p11phon(evalNorm(mots[i]).replace(/[^a-z0-9 ]/g, " ")).replace(/[^a-z]/g, "").length >= 8) r = 0.5;
    }
    return r;
  }
  function mots(v) { return evalNorm(v).replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim().split(" "); }
  /* Huit mots de suite repris de l'énoncé : ce n'est pas une justification. */
  function recopie(rep, enonce) {
    var r = " " + mots(rep).join(" ") + " ", e = mots(enonce);
    for (var i = 0; i + 8 <= e.length; i++) if (r.indexOf(" " + e.slice(i, i + 8).join(" ") + " ") >= 0) return true;
    return false;
  }
  /* Rang de l'élément de la liste reconnu dans la réponse, et sa valeur (1 / 0,5). */
  function reconnaitre(rep, liste) {
    for (var i = 0; i < liste.length; i++) { var m = mot(rep, liste[i].mots); if (m) return { i: i, m: m }; }
    return null;
  }
  function rqOrtho(m, sinon) { return m > 0 && m < 1 ? "orthographe fautive : demi-valeur" : !m ? sinon : ""; }

  function corriger(f, K) {
    f = f || {};
    var ad = f._adapte === "oui", KA = K && K.adapte;
    var pts = { e1q1: 0, e1q2: 0, e1q3: 0, e1q4: 0, e2q1: 0, e2q2: 0, e2q3: 0, e3A: 0, e3B: 0, e3C: 0, e4q1: 0, e4q2: 0, e4q3: 0, e4q4: 0 }, detail = [];
    function ligne(sec, label, rep, attendu, p, max, rq) {
      p = arr(p);
      pts[sec] = arr(pts[sec] + p);
      detail.push({ sec: sec, label: label, rep: rep, attendu: K ? attendu : "", etat: K ? etat(rep, p, max) : "vide", pts: p, max: max, remarque: (rep && p < max) ? (rq || "") : "" });
    }
    /* Étiquette des réponses rédigées : la proposition est à confirmer par le professeur. */
    var AC = ad ? "" : " (à confirmer)";

    /* 1.1 Schéma : 0,5 par case juste */
    [1, 2, 3].forEach(function (n) {
      var v = f["e1-c" + n] || "", bon = K ? K.schema["c" + n] : "";
      ligne("e1q1", "1.1 Équipement n°" + n, lib(LIB.eq, v), lib(LIB.eq, bon), K && v === bon ? 0.5 : 0, 0.5, "");
    });

    /* 1.2 Fonctions : jugées par rapport à l'équipement ATTENDU du repère (comme sur papier) */
    [1, 2, 3].forEach(function (n) {
      var v = f["e1-f" + n] || "", p = 0, rq = "", c = K ? K.fonctions["f" + n] : null;
      if (K && ad) p = v === KA.fonctions["f" + n] ? 0.5 : 0;
      else if (K) { var m = mot(v, c.mots); p = 0.5 * m; rq = rqOrtho(m, "fonction non repérée : à vérifier"); }
      ligne("e1q2", "1.2 Fonction du repère " + n + AC, ad ? lib(LIB.fonction, v) : v, c ? c.attendu : "", p, 0.5, rq);
    });

    /* 1.3 La box */
    var bx = f["e1-box"] || "", pb = 0, rb = "";
    if (K && ad) pb = bx === KA.box ? 1 : 0;
    else if (K) { pb = mot(bx, K.box.mots); rb = rqOrtho(pb, "réponse non repérée : à vérifier"); }
    ligne("e1q3", "1.3 L'appareil unique de la maison" + AC, ad ? lib(LIB.box, bx) : bx, K ? K.box.attendu : "", pb, 1, rb);

    /* 1.4 Deux objets connectés distincts, 0,5 chacun */
    var vus = {};
    [1, 2].forEach(function (n) {
      var v = f["e1-o" + n] || "", p = 0, rq = "";
      if (K && ad) {
        if (KA.objets.indexOf(v) >= 0 && !vus[v]) { p = 0.5; vus[v] = 1; }
        else if (vus[v]) rq = "même objet que le n°1";
      } else if (K && v) {
        var r = reconnaitre(v, K.objets.liste);
        if (!r) rq = mot(v, K.objets.exclus) ? "ordinateur et smartphone sont exclus par l'énoncé" : "objet non reconnu : à vérifier";
        else if (vus[r.i]) rq = "même objet que le n°1";
        else { vus[r.i] = 1; p = 0.5 * r.m; rq = rqOrtho(r.m, ""); }
      }
      ligne("e1q4", "1.4 Objet connecté n°" + n + AC, ad ? lib(LIB.objet, v) : v, K ? K.objets.attendu : "", p, 0.5, rq);
    });

    /* 2.1 Deux malwares quelconques parmi les trois : 0,5 le nom, 0,5 la justification
       cohérente avec CE malware (citer le texte est attendu : pas de détection de recopie). */
    var deja = {};
    [1, 2].forEach(function (n) {
      var nom = f["e2-m" + n] || "", j = f["e2-m" + n + "-j"] || "", type = "", m = 0, rqN = "", pj = 0, rqJ = "";
      if (K) {
        var T = K.malwares.types;
        if (ad) { if (T[nom]) { type = nom; m = 1; } }
        else for (var t in T) if (T.hasOwnProperty(t)) { var mm = mot(nom, T[t].noms); if (mm) { type = t; m = mm; break; } }
        if (type && deja[type]) { rqN = "même malware que le n°1"; type = ""; m = 0; }
        else if (type) deja[type] = 1;
        else if (nom) rqN = ad ? "" : "malware non reconnu : à vérifier";
        if (m > 0 && m < 1) rqN = "orthographe fautive : demi-valeur";
        if (type) {
          if (ad) pj = j === KA.malwares[type] ? 0.5 : 0;
          else { var mj = mot(j, T[type].justif); pj = 0.5 * mj; rqJ = rqOrtho(mj, "justification non repérée : à vérifier"); }
        } else if (j) rqJ = "malware non reconnu : justification non comptée";
      }
      ligne("e2q1", "2.1 Malware n°" + n + " : nom", ad ? lib(LIB.malware, nom) : nom, K ? K.malwares.attendu : "", 0.5 * m, 0.5, rqN);
      ligne("e2q1", "2.1 Malware n°" + n + " : justification" + AC, ad ? lib(LIB.justif, j) : j,
        K && type ? K.malwares.types[type].attendu : "", pj, 0.5, rqJ);
    });

    /* 2.2 et 2.3 */
    var av = f["e2-av"] || "", pa = 0, ra = "";
    if (K && ad) pa = av === KA.antivirus ? 1 : 0;
    else if (K) { pa = mot(av, K.antivirus.mots); ra = rqOrtho(pa, "réponse non repérée : à vérifier"); }
    ligne("e2q2", "2.2 Logiciel de sécurité" + AC, ad ? lib(LIB.antivirus, av) : av, K ? K.antivirus.attendu : "", pa, 1, ra);
    var mj2 = f["e2-maj"] || "", pm = 0, rm = "";
    if (K && ad) pm = mj2 === KA.precaution ? 1 : 0;
    else if (K) { pm = mot(mj2, K.precaution.mots); rm = rqOrtho(pm, "réponse non repérée : à vérifier"); }
    ligne("e2q3", "2.3 Précaution indispensable" + AC, ad ? lib(LIB.precaution, mj2) : mj2, K ? K.precaution.attendu : "", pm, 1, rm);

    /* 3 Incidents : 1 pour la case ; justification sur 1, comptée seulement si la case
       est l'attendue (même règle que les pannes de l'évaluation n°1). */
    ["A", "B", "C"].forEach(function (L) {
      var v = f["e3-" + L] || "", c = K ? K.incidents[L] : null, sec = "e3" + L;
      var pc = !c ? 0 : v === c.bon ? 1 : (c.partiel && c.partiel[v]) || 0;
      ligne(sec, "Incident " + L + " : équipement ou protection", lib(LIB.eq, v), c ? lib(LIB.eq, c.bon) : "", pc, 1,
        pc > 0 && pc < 1 ? "accepté à " + fmtPts(pc) + " (formulation proche de l'activité) : à confirmer" : "");
      var rep = "", pj = 0, rq = [];
      if (ad) {
        var pas = f["e3-" + L + "-pas"] || "", car = f["e3-" + L + "-car"] || "";
        rep = (pas || car) ? "Ce n'est pas " + (lib(LIB.eq, pas) || "…") + " car " + (lib(LIB.car[L], car) || "…") : "";
        if (c && rep) {
          if (v !== c.bon) rq.push("la case cochée n'est pas l'attendue : justification non comptée");
          else {
            var A = KA.incidents[L];
            if (A.pas.indexOf(pas) >= 0) pj += 0.5; else rq.push("« ce n'est pas » ne vise pas une autre proposition");
            if (car === A.car) pj += 0.5; else rq.push("raison non retenue");
          }
        }
      } else {
        rep = f["e3-" + L + "-j"] || "";
        if (c && rep) {
          if (v !== c.bon) rq.push("la case cochée n'est pas l'attendue : justification non comptée");
          else if (recopie(rep, c.enonce)) rq.push("recopie de l'énoncé : à vérifier");
          else { var m = mot(rep, c.mots); pj = m; var r0 = rqOrtho(m, "justification non repérée : à vérifier"); if (r0) rq.push(r0); }
        }
      }
      ligne(sec, "Incident " + L + " : justification" + AC, rep, c ? c.attendu : "", pj, 1, rq.join(" · "));
    });

    /* 4.1 Deux formes distinctes, 0,5 chacune */
    var formes = {};
    [1, 2].forEach(function (n) {
      var v = f["e4-f" + n] || "", p = 0, rq = "";
      if (K && ad) {
        if (KA.formes.indexOf(v) >= 0 && !formes[v]) { p = 0.5; formes[v] = 1; }
        else if (formes[v]) rq = "même forme que la n°1";
      } else if (K && v) {
        var r = reconnaitre(v, K.formes.liste);
        if (!r) rq = "forme non reconnue : à vérifier";
        else if (formes[r.i]) rq = "même forme que la n°1";
        else { formes[r.i] = 1; p = 0.5 * r.m; rq = rqOrtho(r.m, ""); }
      }
      ligne("e4q1", "4.1 Forme de cyberharcèlement n°" + n + AC, ad ? lib(LIB.forme, v) : v, K ? K.formes.attendu : "", p, 0.5, rq);
    });

    /* 4.2 La loi */
    var lo = f["e4-loi"] || "", pl = 0, rl = "";
    if (K && ad) pl = lo === KA.loi ? 1 : 0;
    else if (K) { pl = mot(lo, K.loi.mots); rl = rqOrtho(pl, "réponse non repérée : à vérifier"); }
    ligne("e4q2", "4.2 La loi enfreinte" + AC, ad ? lib(LIB.loi, lo) : lo, K ? K.loi.attendu : "", pl, 1, rl);

    /* 4.3 Conseils : 1 par case si une idée attendue y figure ; un conseil placé dans
       la mauvaise case vaut 0, avec une remarque. */
    [["e4-non", "À ne surtout pas faire", "nonFaire", "faire"], ["e4-oui", "À faire en priorité", "faire", "nonFaire"]].forEach(function (q) {
      var v = f[q[0]] || "", p = 0, rq = "";
      if (K && ad) {
        if (KA[q[2]].indexOf(v) >= 0) p = 1;
        else if (KA[q[3]].indexOf(v) >= 0) rq = "conseil placé dans la mauvaise case : à vérifier";
      } else if (K && v) {
        var m = mot(v, K.conseils[q[2]]);
        if (m) { p = m; rq = rqOrtho(m, ""); }
        else rq = mot(v, K.conseils[q[3]]) ? "conseil placé dans la mauvaise case : à vérifier" : "conseil non repéré : à vérifier";
      }
      ligne("e4q3", "4.3 " + q[1] + AC, ad ? lib(LIB.conseil, v) : v, K ? K.conseils.attendu : "", p, 1, rq);
    });

    /* 4.4 Règle d'or */
    var rg = f["e4-regle"] || "", pr = 0, rr = "";
    if (K && ad) pr = rg === KA.regle ? 1 : 0;
    else if (K) { pr = mot(rg, K.regle.mots); rr = rqOrtho(pr, "règle non repérée : à vérifier"); }
    ligne("e4q4", "4.4 Règle d'or" + AC, ad ? lib(LIB.regle, rg) : rg, K ? K.regle.attendu : "", pr, 1, rr);

    return { points: pts, detail: detail, adapte: ad };
  }
  return { corriger: corriger, LIB: LIB };
})();

/* Version de la copie, en tête du modal, de l'impression et de l'export. */
function re3EstAdaptee(sub) { return !!(sub && sub.fields && sub.fields._adapte === "oui"); }
function re3TeteCopie(sub) {
  return re3EstAdaptee(sub)
    ? '<div style="background:#EDE7FF;border:1.5px solid #5B34C7;border-radius:6px;padding:7px 12px;font-size:13px;font-weight:700;color:#3A1F8C;margin-bottom:10px">Version adaptée : réponses à choisir, même barème sur 20.</div>'
    : "";
}

/* ── Version adaptée imposée, élève par élève (page de la capsule, vue professeur) ──
   Même serveur et même clé que le suivi de l'éclairage (ecl5UrlServeur, ecl5Cle) :
   depuis une page locale, on n'écrit que sur un déploiement de TEST (règle 4). */
var RE3_CAP = "reseau5e-ev3";
var RE3_REGL = { classe: "", adaptes: null, msg: "" };
function re3ReglagesLire(fini) {
  var u = ecl5UrlServeur(false);
  if (!u) { fini(null, "pas de serveur"); return; }
  fetch(u + "?action=capsule_reglages&cap=" + RE3_CAP + "&secret=" + encodeURIComponent(cloudSync.secret()) + "&key=" + encodeURIComponent(ecl5Cle()) + "&t=" + Date.now())
    .then(function (r) { return r.json(); })
    .then(function (d) { fini(d && d.ok && d.reglages ? d.reglages : null, d && d.error); })
    .catch(function () { fini(null, "réseau"); });
}
function re3AdapteActualiser() {
  RE3_REGL.msg = "⟳ Lecture des réglages…"; re3AdapteRendre();
  re3ReglagesLire(function (r, err) {
    RE3_REGL.adaptes = r ? (r.adaptes || {}) : null;
    RE3_REGL.msg = r ? "" : !ecl5Cle() ? "Clé serveur du professeur absente sur ce poste : elle est demandée à la première synchronisation de la page professeur."
      : (err === "unknown_action" ? "Le serveur n'a pas les réglages de capsule (PATCH-BACKEND-REGLAGES.md)." : "Réglages illisibles (" + (err || "?") + ").");
    re3AdapteRendre();
  });
}
function re3AdapteRendre() {
  var hote = document.getElementById("re3-adapte");
  if (!hote || !(isProf || isCollegue)) return;
  var esc = _ficheEsc, eleves = (typeof ELEVES !== "undefined" ? ELEVES : []).filter(function (e) {
    return e.niveau === "5ème" && /^5[A-Z]$/.test(e.c) && (!isCollegue || classesDuCollegue().indexOf(e.c) >= 0);
  });
  var classes = {}; eleves.forEach(function (e) { classes[e.c] = 1; });
  var liste = Object.keys(classes).sort();
  if (!RE3_REGL.classe || liste.indexOf(RE3_REGL.classe) < 0) RE3_REGL.classe = liste[0] || "";
  var cl = RE3_REGL.classe, ad = RE3_REGL.adaptes || {};
  var copies = {}; subsVisibles().forEach(function (s) { if (s.cap === RE3_CAP) copies[s.eid] = s; });
  var h = '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:8px 0 10px">'
    + '<label for="re3-classe" style="font-weight:700">Classe</label><select id="re3-classe" class="fsel" onchange="RE3_REGL.classe=this.value;re3AdapteRendre()">'
    + liste.map(function (c) { return "<option" + (c === cl ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("") + "</select>"
    + '<button type="button" class="btnr" onclick="re3AdapteActualiser()">&#x21BB; Actualiser</button>'
    + (RE3_REGL.msg ? '<span style="font-size:12.5px;color:#7A5200">' + esc(RE3_REGL.msg) + "</span>" : "") + "</div>";
  if (!RE3_REGL.adaptes) { hote.innerHTML = h; return; }
  h += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:6px">';
  eleves.filter(function (e) { return e.c === cl; }).sort(function (a, b) { return (a.n + a.p).localeCompare(b.n + b.p); }).forEach(function (e) {
    var impose = !!ad[e.id], s = copies[e.id], ver = s ? (re3EstAdaptee(s) ? " · copie en version adaptée" : " · copie en version standard") : "";
    h += '<label style="display:flex;align-items:center;gap:8px;min-height:44px;padding:4px 10px;border:1.5px solid ' + (impose ? "#5B34C7" : "#E2E8F0") + ';border-radius:8px;background:' + (impose ? "#EDE7FF" : "#fff") + ';cursor:pointer">'
      + '<input type="checkbox"' + (impose ? " checked" : "") + ' onchange="re3AdapteBasculer(\'' + esc(e.id) + "',this.checked)\">"
      + "<span><strong>" + esc(e.n + " " + e.p) + '</strong><span style="font-size:11.5px;color:var(--td)">' + esc(ver) + "</span></span></label>";
  });
  h += "</div>";
  hote.innerHTML = h;
}
function re3AdapteBasculer(eid, imposer) {
  var u = ecl5UrlServeur(true);
  if (!u) { RE3_REGL.msg = "Page servie en local : réglage refusé (déploiement de TEST non désigné)."; re3AdapteRendre(); return; }
  var corps = { secret: cloudSync.secret(), action: "capsule_reglages", key: ecl5Cle(), cap: RE3_CAP, eid: eid, adapte: !!imposer };
  RE3_REGL.msg = "⟳ Envoi…"; re3AdapteRendre();
  fetch(u, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(corps) })
    .then(function () { RE3_REGL.msg = imposer ? "Version adaptée imposée." : "Version standard rétablie."; re3AdapteActualiser(); })
    .catch(function () { RE3_REGL.msg = "Envoi impossible (réseau)."; re3AdapteRendre(); });
}
