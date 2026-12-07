/**
 * Backend Apps Script — Défis 6e (« Entraîne-toi au numérique »)
 * ----------------------------------------------------------------
 * Stocke les cartes élèves (code classe + code secret, pseudo, avatar)
 * et les séries réussies, calcule les points et les classements.
 *
 * Indépendant du backend du site (apps-script-backend.gs) : autre classeur,
 * autre déploiement. Aucune donnée personnelle : ni nom, ni e-mail.
 * Le lien carte ↔ élève n'existe que sur la feuille papier du professeur.
 *
 * Installation : voir INSTALLATION-DEFIS.md (dossier entrainement-6e).
 * Aucun mot de passe n'est écrit ici : le mot de passe enseignant est créé
 * à la première ouverture de la page enseignant et stocké haché dans les
 * propriétés du script.
 * ----------------------------------------------------------------
 */

var VERSION = '2026-12-07a';
var FUSEAU = 'Europe/Paris';

// Alphabet des codes secrets : sans I, L, O, 0, 1 (confusions de lecture).
var ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
var LONGUEUR_CODE = 4;

// Barème — identique en mode adapté (le serveur ne sait même pas quel mode est utilisé).
var PTS_BONNE = 10;          // par bonne réponse
var PTS_PARTICIPATION = 5;   // chaque série terminée, même ratée
var PTS_REGULARITE = 20;     // première série du jour
var PTS_RECORD = 15;         // record personnel battu sur un thème
var PTS_DECOUVERTE = 10;     // premier essai d'un thème
var SERIES_PAR_JOUR = 6;     // au-delà, la série est enregistrée mais ne rapporte plus de points
var MULT_THEME_SEMAINE = 2;  // bonnes réponses doublées sur le thème de la semaine

// Pseudos : un animal + un adjectif, choisis dans ces listes uniquement.
// Les mêmes listes sont dans defi.js : les garder identiques.
var ANIMAUX = ['Loutre', 'Panda', 'Renard', 'Hibou', 'Koala', 'Lynx', 'Dauphin', 'Castor', 'Pingouin', 'Faucon',
  'Tortue', 'Écureuil', 'Hérisson', 'Lama', 'Phoque', 'Zèbre', 'Colibri', 'Tigre', 'Manchot', 'Gecko',
  'Lapin', 'Bison', 'Panthère', 'Raton', 'Orque', 'Suricate', 'Yak', 'Okapi', 'Puma', 'Toucan'];
var ADJECTIFS = ['agile', 'malin', 'curieux', 'rapide', 'tranquille', 'courageux', 'futé', 'joyeux', 'patient', 'rusé',
  'brillant', 'zen', 'astucieux', 'vif', 'calme', 'génial', 'prudent', 'sage', 'tenace', 'inventif'];
var AVATARS = ['🦊', '🐼', '🦉', '🐨', '🐬', '🦫', '🐧', '🦅', '🐢', '🐿️', '🦔', '🦙', '🦓', '🐯', '🦎', '🐰',
  '🚀', '⚽', '🎸', '🎨', '🌟', '🌈', '🍀', '🔭'];

var F_CARTES = 'Cartes';
var COL_CARTES = ['id', 'classe', 'code', 'pseudo', 'avatar', 'actif', 'creeLe'];
var F_SERIES = 'Series';
var COL_SERIES = ['dateISO', 'jour', 'carte', 'classe', 'theme', 'bonnes', 'total', 'revision', 'points', 'detail', 'defi', 'cle'];

// ================================================================
function doGet() {
  return _json({ ok: true, service: 'defis-6e', version: VERSION, profPret: !!_props().getProperty('PROF_HASH'),
    jour: _jour(new Date()), ouvertures: _ouvertures() });
}

function doPost(e) {
  try {
    var b = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    var a = String(b.action || '');
    if (a === 'eleve_login') return _json(eleveLogin(b));
    if (a === 'eleve_profil') return _json(eleveProfil(b));
    if (a === 'eleve_serie') return _json(eleveSerie(b));
    if (a === 'prof_init') return _json(profInit(b));
    if (a === 'prof_login') return _json(profLogin(b));
    if (a.indexOf('prof_') === 0) {
      if (!_tokenOk(b.token)) return _json({ ok: false, error: 'session' });
      if (a === 'prof_etat') return _json(profEtat());
      if (a === 'prof_cartes') return _json(profCartes(b));
      if (a === 'prof_regenerer') return _json(profRegenerer(b));
      if (a === 'prof_retirer') return _json(profRetirer(b));
      if (a === 'prof_defi') return _json(profDefi(b));
      if (a === 'prof_defi_stop') { _props().deleteProperty('DEFI'); return _json({ ok: true }); }
      if (a === 'prof_mdp') return _json(profMdp(b));
      if (a === 'prof_ouvertures') return _json(profOuvertures(b));
    }
    return _json({ ok: false, error: 'action' });
  } catch (err) {
    return _json({ ok: false, error: 'serveur', detail: String(err) });
  }
}

// ================================================================
// Élève
// ================================================================
function eleveLogin(b) {
  var c = _carteParCodes(b.classe, b.code);
  if (c.error) return c;
  return { ok: true, carte: _carteEleve(c), etat: _etatEleve(c) };
}

function eleveProfil(b) {
  var c = _carteParCodes(b.classe, b.code);
  if (c.error) return c;
  var pseudo = String(b.pseudo || '');
  var m = pseudo.split(' ');
  if (m.length !== 2 || ANIMAUX.indexOf(m[0]) < 0 || ADJECTIFS.indexOf(m[1]) < 0) return { ok: false, error: 'pseudo' };
  var avatar = String(b.avatar || '');
  if (AVATARS.indexOf(avatar) < 0) return { ok: false, error: 'avatar' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = _feuille(F_CARTES, COL_CARTES);
    sh.getRange(c._ligne, 4, 1, 2).setValues([[pseudo, avatar]]);
  } finally { lock.releaseLock(); }
  c.pseudo = pseudo; c.avatar = avatar;
  return { ok: true, carte: _carteEleve(c) };
}

function eleveSerie(b) {
  var c = _carteParCodes(b.classe, b.code);
  if (c.error) return c;
  var theme = String(b.theme || '');
  var total = Math.floor(Number(b.total)), bonnes = Math.floor(Number(b.bonnes));
  var cle = String(b.cle || '').slice(0, 40);
  if (!/^[a-z0-9_-]{1,30}$/.test(theme) || !(total >= 1 && total <= 30) || !(bonnes >= 0 && bonnes <= total) || !/^[A-Za-z0-9_-]{6,40}$/.test(cle)) {
    return { ok: false, error: 'donnees' };
  }
  var revision = !!b.revision;
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  var res;
  try {
    var series = _series();
    for (var i = 0; i < series.length; i++) {
      if (series[i].cle === cle) return { ok: true, deja: true, points: series[i].points, detail: _detailLisible(series[i].detail), etat: _etatEleve(c) };
    }
    var jour = _jour(new Date());
    var miennes = series.filter(function (s) { return s.carte === c.id; });
    var duJour = miennes.filter(function (s) { return s.jour === jour; });
    var comptees = duJour.filter(function (s) { return s.points > 0; }).length;
    var surTheme = miennes.filter(function (s) { return s.theme === theme && !s.revision; });
    var meilleur = surTheme.reduce(function (m, s) { return Math.max(m, s.bonnes / s.total); }, -1);
    var defi = _defiActif();
    var semaine = defi ? _semaine(defi, jour) : null;
    var det = [];
    var pts = 0;
    if (!_themeOuvert(_ouvertures(), theme, jour)) {
      det.push('ferme:0');
    } else if (comptees < SERIES_PAR_JOUR) {
      pts += PTS_PARTICIPATION; det.push('participation:' + PTS_PARTICIPATION);
      var pb = bonnes * PTS_BONNE;
      if (semaine && semaine.theme === theme) { pb *= MULT_THEME_SEMAINE; det.push('bonnes x2:' + pb); }
      else det.push('bonnes:' + pb);
      pts += pb;
      if (duJour.length === 0) { pts += PTS_REGULARITE; det.push('regularite:' + PTS_REGULARITE); }
      if (!revision) {
        if (meilleur < 0) { pts += PTS_DECOUVERTE; det.push('decouverte:' + PTS_DECOUVERTE); }
        else if (bonnes / total > meilleur) { pts += PTS_RECORD; det.push('record:' + PTS_RECORD); }
      }
    } else {
      det.push('limite:0');
    }
    var sh = _feuille(F_SERIES, COL_SERIES);
    sh.appendRow([new Date().toISOString(), jour, c.id, c.classe, theme, bonnes, total, revision ? 1 : 0, pts, det.join(' '), defi ? defi.id : '', cle]);
    _cache().remove('series');
    res = { ok: true, points: pts, detail: _detailLisible(det.join(' ')) };
  } finally { lock.releaseLock(); }
  res.etat = _etatEleve(c);
  return res;
}

function _carteEleve(c) {
  return { classe: c.classe, code: c.code, pseudo: c.pseudo, avatar: c.avatar };
}

// Ce que voit l'élève : ses points, sa régularité, la jauge de sa classe, le classement des classes.
function _etatEleve(c) {
  var defi = _defiActif();
  var series = _series();
  var miennes = series.filter(function (s) { return s.carte === c.id; });
  var jours = {}, themes = {};
  miennes.forEach(function (s) { jours[s.jour] = 1; themes[s.theme] = 1; });
  var e = {
    mesPoints: miennes.reduce(function (t, s) { return t + s.points; }, 0),
    mesJours: Object.keys(jours).length,
    ouvertures: _ouvertures(), jour: _jour(new Date()),
    aujourdhui: miennes.filter(function (s) { return s.jour === _jour(new Date()); }).length,
    seriesParJour: SERIES_PAR_JOUR,
    defi: null
  };
  if (defi) {
    var cl = _classement(defi, series);
    var maClasse = cl.filter(function (x) { return x.classe === c.classe; })[0] || null;
    var jour = _jour(new Date());
    var dansDefi = miennes.filter(function (s) { return s.defi === defi.id; });
    e.defi = {
      nom: defi.nom, debut: defi.debut, fin: _fin(defi), objectif: defi.objectif,
      semaine: _semaine(defi, jour), semaines: defi.themes.map(function (t, i) { return { n: i + 1, theme: t, debut: _ajoute(defi.debut, 7 * i) }; }),
      mesPoints: dansDefi.reduce(function (t, s) { return t + s.points; }, 0),
      maClasse: maClasse, classement: cl, enCours: jour >= defi.debut && jour <= _fin(defi)
    };
  }
  return e;
}

// ================================================================
// Professeur
// ================================================================
function profInit(b) {
  var p = _props();
  if (p.getProperty('PROF_HASH')) return { ok: false, error: 'deja' };
  var mdp = String(b.mdp || '');
  if (mdp.length < 8) return { ok: false, error: 'court' };
  var sel = Utilities.getUuid();
  p.setProperty('PROF_SEL', sel);
  p.setProperty('PROF_HASH', _hash(sel, mdp));
  return { ok: true, token: _nouveauToken() };
}

function profLogin(b) {
  var p = _props();
  if (!p.getProperty('PROF_HASH')) return { ok: false, error: 'pas_init' };
  var k = 'echec_prof';
  var n = Number(_cache().get(k) || 0);
  if (n >= 10) return { ok: false, error: 'bloque' };
  if (_hash(p.getProperty('PROF_SEL'), String(b.mdp || '')) !== p.getProperty('PROF_HASH')) {
    _cache().put(k, String(n + 1), 900);
    return { ok: false, error: 'mdp' };
  }
  return { ok: true, token: _nouveauToken() };
}

function profMdp(b) {
  var mdp = String(b.mdp || '');
  if (mdp.length < 8) return { ok: false, error: 'court' };
  var sel = Utilities.getUuid();
  _props().setProperty('PROF_SEL', sel);
  _props().setProperty('PROF_HASH', _hash(sel, mdp));
  return { ok: true };
}

function profEtat() {
  var cartes = _cartes();
  var series = _series();
  var defi = _defiActif();
  var parCarte = {};
  series.forEach(function (s) {
    var x = parCarte[s.carte] || (parCarte[s.carte] = { points: 0, pointsDefi: 0, series: 0, jours: {}, derniere: '', themes: {} });
    x.points += s.points; x.series++; x.jours[s.jour] = 1;
    if (defi && s.defi === defi.id) x.pointsDefi += s.points;
    if (s.jour > x.derniere) x.derniere = s.jour;
    var t = x.themes[s.theme] || (x.themes[s.theme] = { essais: 0, meilleur: 0 });
    t.essais++; t.meilleur = Math.max(t.meilleur, Math.round(100 * s.bonnes / s.total));
  });
  var liste = cartes.map(function (c) {
    var x = parCarte[c.id] || { points: 0, pointsDefi: 0, series: 0, jours: {}, derniere: '', themes: {} };
    return { id: c.id, classe: c.classe, code: c.code, pseudo: c.pseudo, avatar: c.avatar, actif: c.actif,
      points: x.points, pointsDefi: x.pointsDefi, series: x.series, jours: Object.keys(x.jours).length, derniere: x.derniere, themes: x.themes };
  });
  // Réussite par thème et par classe (pour repérer ce qu'il faut retravailler en classe).
  var parTheme = {};
  series.forEach(function (s) {
    var k = s.classe + '|' + s.theme;
    var t = parTheme[k] || (parTheme[k] = { classe: s.classe, theme: s.theme, bonnes: 0, total: 0, series: 0 });
    t.bonnes += s.bonnes; t.total += s.total; t.series++;
  });
  return { ok: true, version: VERSION, ouvertures: _ouvertures(), cartes: liste, defi: defi, classement: defi ? _classement(defi, series) : [],
    themes: Object.keys(parTheme).map(function (k) { return parTheme[k]; }), aujourdhui: _jour(new Date()) };
}

function profCartes(b) {
  var classe = _normClasse(b.classe);
  var n = Math.floor(Number(b.nombre));
  if (!classe) return { ok: false, error: 'classe' };
  if (!(n >= 1 && n <= 40)) return { ok: false, error: 'nombre' };
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var cartes = _cartes();
    var pris = {};
    cartes.forEach(function (c) { if (c.classe === classe) pris[c.code] = 1; });
    var sh = _feuille(F_CARTES, COL_CARTES);
    var lignes = [], nouvelles = [];
    for (var i = 0; i < n; i++) {
      var code;
      do { code = _code(); } while (pris[code]);
      pris[code] = 1;
      var id = Utilities.getUuid().slice(0, 8);
      lignes.push([id, classe, code, '', '', 1, new Date().toISOString()]);
      nouvelles.push({ id: id, classe: classe, code: code });
    }
    sh.getRange(sh.getLastRow() + 1, 1, lignes.length, COL_CARTES.length).setValues(lignes);
    _cache().remove('cartes');
    return { ok: true, cartes: nouvelles };
  } finally { lock.releaseLock(); }
}

// Carte perdue : nouveau code, les points sont conservés.
function profRegenerer(b) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var cartes = _cartes();
    var c = cartes.filter(function (x) { return x.id === String(b.id); })[0];
    if (!c) return { ok: false, error: 'carte' };
    var pris = {};
    cartes.forEach(function (x) { if (x.classe === c.classe) pris[x.code] = 1; });
    var code;
    do { code = _code(); } while (pris[code]);
    _feuille(F_CARTES, COL_CARTES).getRange(c._ligne, 3).setValue(code);
    _cache().remove('cartes');
    return { ok: true, carte: { id: c.id, classe: c.classe, code: code, pseudo: c.pseudo, avatar: c.avatar } };
  } finally { lock.releaseLock(); }
}

// Carte inutilisée (élève parti, carte en trop) : désactivée, ne compte plus dans la moyenne de la classe.
function profRetirer(b) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var c = _cartes().filter(function (x) { return x.id === String(b.id); })[0];
    if (!c) return { ok: false, error: 'carte' };
    _feuille(F_CARTES, COL_CARTES).getRange(c._ligne, 6).setValue(b.actif ? 1 : 0);
    _cache().remove('cartes');
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function profDefi(b) {
  var d = b.defi || {};
  var nom = String(d.nom || '').replace(/^[=+@-]+/, '').slice(0, 60);
  var debut = String(d.debut || '');
  var themes = (d.themes || []).map(String).filter(function (t) { return /^[a-z0-9_-]{1,30}$/.test(t); });
  var objectif = Math.floor(Number(d.objectif));
  if (!nom || !/^\d{4}-\d{2}-\d{2}$/.test(debut) || themes.length < 1 || themes.length > 8 || !(objectif >= 10 && objectif <= 100000)) {
    return { ok: false, error: 'donnees' };
  }
  var classes = (d.classes || []).map(_normClasse).filter(Boolean);
  var defi = { id: Utilities.getUuid().slice(0, 8), nom: nom, debut: debut, themes: themes, objectif: objectif, classes: classes };
  _props().setProperty('DEFI', JSON.stringify(defi));
  return { ok: true, defi: defi };
}

// Thèmes ouverts aux élèves : des périodes (dates de début et de fin, plusieurs thèmes chacune)
// et des thèmes toujours ouverts. Sans aucune période, tout est ouvert.
function profOuvertures(b) {
  var o = b.ouvertures || {};
  var ok = function (t) { return /^[a-z0-9_-]{1,30}$/.test(String(t)); };
  var date = function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(String(d)); };
  var periodes = (o.periodes || []).slice(0, 30).map(function (p) {
    return { debut: String(p.debut), fin: String(p.fin), themes: (p.themes || []).map(String).filter(ok).slice(0, 20) };
  });
  for (var i = 0; i < periodes.length; i++) {
    var p = periodes[i];
    if (!date(p.debut) || !date(p.fin) || p.fin < p.debut || !p.themes.length) return { ok: false, error: 'periode', n: i + 1 };
  }
  periodes.sort(function (a, b) { return a.debut < b.debut ? -1 : 1; });
  var prog = { periodes: periodes, toujours: (o.toujours || []).map(String).filter(ok).slice(0, 20) };
  if (!periodes.length) _props().deleteProperty('OUVERTURES');
  else _props().setProperty('OUVERTURES', JSON.stringify(prog));
  return { ok: true, ouvertures: _ouvertures() };
}

function _ouvertures() {
  var s = _props().getProperty('OUVERTURES');
  return s ? JSON.parse(s) : null;
}

// Même règle que dans defi.js (KN6Ouv.etat) : à garder identique.
function _themeOuvert(prog, theme, jour) {
  if (!prog || !prog.periodes || !prog.periodes.length) return true;
  if ((prog.toujours || []).indexOf(theme) >= 0) return true;
  return prog.periodes.some(function (p) { return p.debut <= jour && jour <= p.fin && p.themes.indexOf(theme) >= 0; });
}

// ================================================================
// Calculs
// ================================================================
// Score d'une classe = points gagnés pendant le défi / nombre de cartes actives de la classe.
// Diviser par toutes les cartes (et pas seulement les élèves actifs) pousse la classe à embarquer tout le monde.
function _classement(defi, series) {
  var cartes = _cartes().filter(function (c) { return c.actif; });
  var classes = {};
  cartes.forEach(function (c) {
    if (defi.classes && defi.classes.length && defi.classes.indexOf(c.classe) < 0) return;
    var x = classes[c.classe] || (classes[c.classe] = { classe: c.classe, cartes: 0, points: 0, actifs: {}, ids: {} });
    x.cartes++; x.ids[c.id] = 1;
  });
  series.forEach(function (s) {
    if (s.defi !== defi.id) return;
    var x = classes[s.classe];
    if (!x || !x.ids[s.carte]) return;
    x.points += s.points; x.actifs[s.carte] = 1;
  });
  var l = Object.keys(classes).map(function (k) {
    var x = classes[k];
    var moy = x.cartes ? Math.round(x.points / x.cartes) : 0;
    return { classe: x.classe, moyenne: moy, participation: x.cartes ? Math.round(100 * Object.keys(x.actifs).length / x.cartes) : 0,
      jauge: Math.min(100, Math.round(100 * moy / defi.objectif)), cartes: x.cartes };
  });
  l.sort(function (a, b) { return b.moyenne - a.moyenne || b.participation - a.participation || (a.classe < b.classe ? -1 : 1); });
  l.forEach(function (x, i) { x.rang = i + 1; });
  return l;
}

function _defiActif() {
  var s = _props().getProperty('DEFI');
  return s ? JSON.parse(s) : null;
}
function _fin(defi) { return _ajoute(defi.debut, 7 * defi.themes.length - 1); }
function _semaine(defi, jour) {
  if (jour < defi.debut || jour > _fin(defi)) return null;
  var i = Math.floor(_ecart(defi.debut, jour) / 7);
  return { n: i + 1, theme: defi.themes[i] };
}

function _detailLisible(d) {
  var noms = { participation: 'Série terminée', bonnes: 'Bonnes réponses', 'bonnes x2': 'Bonnes réponses (thème de la semaine, points doublés)',
    regularite: 'Première série du jour', ferme: 'Ce thème est fermé en ce moment : pas de points', record: 'Record battu', decouverte: 'Nouveau thème essayé', limite: 'Limite du jour atteinte : les points reviennent demain' };
  return String(d || '').split(' bonnes x2').join(' bonnes_x2').split(' ').filter(Boolean).map(function (p) {
    var kv = p.split(':'); var k = kv[0].replace('_', ' ');
    return { libelle: noms[k] || k, points: Number(kv[1]) };
  });
}

// ================================================================
// Accès au classeur
// ================================================================
function _carteParCodes(classe, code) {
  classe = _normClasse(classe);
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!classe || code.length !== LONGUEUR_CODE) return { ok: false, error: 'codes' };
  var k = 'echec_' + classe;
  var n = Number(_cache().get(k) || 0);
  if (n >= 40) return { ok: false, error: 'bloque' };
  var c = _cartes().filter(function (x) { return x.classe === classe && x.code === code; })[0];
  if (!c) { _cache().put(k, String(n + 1), 600); return { ok: false, error: 'codes' }; }
  if (!c.actif) return { ok: false, error: 'inactive' };
  return c;
}

function _cartes() {
  var sh = _feuille(F_CARTES, COL_CARTES);
  var n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, COL_CARTES.length).getValues().map(function (r, i) {
    return { id: String(r[0]), classe: String(r[1]), code: String(r[2]), pseudo: String(r[3]), avatar: String(r[4]),
      actif: Number(r[5]) === 1, _ligne: i + 2 };
  });
}

function _series() {
  var sh = _feuille(F_SERIES, COL_SERIES);
  var n = sh.getLastRow() - 1;
  if (n < 1) return [];
  return sh.getRange(2, 1, n, COL_SERIES.length).getDisplayValues().map(function (r) {
    return { jour: r[1], carte: r[2], classe: r[3], theme: r[4], bonnes: Number(r[5]), total: Number(r[6]) || 1,
      revision: r[7] === '1', points: Number(r[8]) || 0, detail: r[9], defi: r[10], cle: r[11] };
  });
}

function _feuille(nom, colonnes) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(nom);
  if (!sh) {
    sh = ss.insertSheet(nom);
    sh.getRange(1, 1, 1, colonnes.length).setValues([colonnes]).setFontWeight('bold');
    sh.setFrozenRows(1);
    // Colonnes en texte brut : un jour « 2026-12-06 » ou un code « 2E45 » ne doit pas être converti.
    sh.getRange(1, 1, sh.getMaxRows(), colonnes.length).setNumberFormat('@');
  }
  return sh;
}

// ================================================================
// Utilitaires
// ================================================================
function _normClasse(s) {
  s = String(s || '').toUpperCase().replace(/[\s°º\-_.]/g, '').replace(/^(\d)(?:E|È|EME|ÈME)([A-Z])$/, '$1$2');
  // « 6EB », « 6°B », « 6 B », « 6ème B » et « 6B » donnent « 6B » ; « 6E » reste « 6E ».
  return /^[0-9A-Z]{1,6}$/.test(s) ? s : '';
}
function _code() {
  var s = '';
  for (var i = 0; i < LONGUEUR_CODE; i++) s += ALPHABET.charAt(Math.floor(Math.random() * ALPHABET.length));
  return s;
}
function _jour(d) { return Utilities.formatDate(d, FUSEAU, 'yyyy-MM-dd'); }
function _ajoute(jour, n) {
  var p = jour.split('-');
  var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n, 12));
  return Utilities.formatDate(d, 'UTC', 'yyyy-MM-dd');
}
function _ecart(a, b) {
  var pa = a.split('-'), pb = b.split('-');
  return Math.round((Date.UTC(+pb[0], +pb[1] - 1, +pb[2]) - Date.UTC(+pa[0], +pa[1] - 1, +pa[2])) / 86400000);
}
function _hash(sel, mdp) {
  var v = sel + ':' + mdp;
  for (var i = 0; i < 2000; i++) {
    v = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, v, Utilities.Charset.UTF_8));
  }
  return v;
}
function _nouveauToken() {
  var t = Utilities.getUuid() + Utilities.getUuid();
  _cache().put('tok_' + t, '1', 6 * 3600);
  return t;
}
function _tokenOk(t) { return !!t && /^[0-9a-f-]{72}$/.test(String(t)) && _cache().get('tok_' + t) === '1'; }
function _props() { return PropertiesService.getScriptProperties(); }
function _cache() { return CacheService.getScriptCache(); }
function _json(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

// À lancer une fois depuis l'éditeur (bouton « Exécuter ») pour autoriser le script et créer les onglets.
function installer() {
  _feuille(F_CARTES, COL_CARTES);
  _feuille(F_SERIES, COL_SERIES);
  Logger.log('Onglets prêts. Déployez maintenant en application Web.');
}

// Réinitialiser le mot de passe enseignant oublié : exécuter cette fonction depuis l'éditeur,
// puis rouvrir la page enseignant pour en créer un nouveau.
function oublierMotDePasseEnseignant() {
  _props().deleteProperty('PROF_HASH');
  _props().deleteProperty('PROF_SEL');
  Logger.log('Mot de passe effacé. Ouvrez la page enseignant pour en créer un nouveau.');
}
