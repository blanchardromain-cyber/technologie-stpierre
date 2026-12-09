/* ════════════════════════════════════════════════════════════════════
   RÉGLAGES D'UNE CAPSULE — plafond et pause par classe, mode adapté imposé par élève
   (capsule P3 5e « Scénariser l'éclairage », eclairage5e ; réutilisable par d'autres).

   Fichier À AJOUTER au projet Apps Script du classeur des soumissions, à côté du
   fichier principal (éditeur › Fichiers › + › Script, nom « Reglages »). Il se sert
   de SHARED_SECRET, _json, _collegueParCle et _toutesLesSubs du fichier principal.
   Il n'est branché que par DEUX lignes (voir PATCH-BACKEND-REGLAGES.md) :
     doPost, juste avant « var sub = body.sub; » :
       if (body.action === 'capsule_reglages') return _reglagesPost(body);
     doGet, juste avant « // VERROU — Copies d'UN eleve » :
       if (p.action === 'capsule_reglages') return _reglagesGet(p);

   Stockage : une propriété du script par capsule, REGLAGES_<cap> =
     {"classes": {"5A": {"plafond": 2, "bloque": false, "maj": "…", "par": "prof"}},
      "adaptes": {"<eid>": true}}
   Aucune colonne du classeur n'est touchée.

   Écriture : clé du professeur (PROF_KEY, toutes classes) ou d'un collègue (COLLEGUE_…,
   ses seules classes). Lecture élève (clé publique du site) : sa classe et son seul
   mode adapté, jamais la liste. Limite connue : la clé publique suffit à demander si un
   eid donné a le mode adapté imposé (même niveau que l'action « own »).
   Contrôle depuis l'éditeur : exécuter diagnostiquerReglages(), lire le journal.
   ════════════════════════════════════════════════════════════════════ */

function _reglagesPost(body) {
  var acteur = _acteurReglages(body.key);
  if (!acteur) return _json({ ok: false, error: 'bad_prof_key' });
  var cap = String(body.cap || '');
  if (!/^[a-z0-9-]{3,40}$/.test(cap)) return _json({ ok: false, error: 'bad_cap' });
  var verrou = LockService.getScriptLock();
  verrou.waitLock(20000);
  try {
    var reg = _reglagesLire(cap);
    if (body.classe !== undefined && body.classe !== null) {
      var cl = String(body.classe).replace(/\s/g, '').toUpperCase();
      if (!/^[0-9][A-Z]$/.test(cl)) return _json({ ok: false, error: 'bad_classe' });
      if (acteur.classes && acteur.classes.indexOf(cl) < 0) return _json({ ok: false, error: 'classe_refusee' });
      var pl = (body.plafond === null || body.plafond === '' || body.plafond === undefined) ? null : Number(body.plafond);
      reg.classes[cl] = { plafond: (pl >= 1 && pl <= 4) ? pl : null, bloque: body.bloque === true,
                          maj: new Date().toISOString(), par: acteur.id };
    }
    if (body.eid !== undefined && body.eid !== null) {
      var eid = String(body.eid);
      if (!eid || eid.length > 120) return _json({ ok: false, error: 'bad_eid' });
      if (acteur.classes && !_eidDansClasses(eid, acteur.classes)) return _json({ ok: false, error: 'eleve_refuse' });
      if (body.adapte === true) reg.adaptes[eid] = true; else delete reg.adaptes[eid];
    }
    PropertiesService.getScriptProperties().setProperty('REGLAGES_' + cap, JSON.stringify(reg));
    return _json({ ok: true });
  } finally {
    verrou.releaseLock();
  }
}

function _reglagesGet(p) {
  if (p.secret !== SHARED_SECRET) return _json({ ok: false, error: 'bad_secret' });
  var reg = _reglagesLire(String(p.cap || ''));
  if (p.key) {
    var acteur = _acteurReglages(p.key);
    if (!acteur) return _json({ ok: false, error: 'bad_prof_key' });
    if (acteur.classes) {
      var garde = { classes: {}, adaptes: {} };
      acteur.classes.forEach(function (c) { if (reg.classes[c]) garde.classes[c] = reg.classes[c]; });
      Object.keys(reg.adaptes).forEach(function (e) { if (_eidDansClasses(e, acteur.classes)) garde.adaptes[e] = true; });
      reg = garde;
    }
    return _json({ ok: true, reglages: reg });
  }
  var cl = String(p.cls || '').replace(/\s/g, '').toUpperCase(), rc = reg.classes[cl] || {};
  return _json({ ok: true, plafond: rc.plafond == null ? null : rc.plafond, bloque: rc.bloque === true,
                 adapte: !!(p.eid && reg.adaptes[String(p.eid)] === true) });
}

/* Qui écrit : le professeur (toutes classes) ou un collègue (ses classes) ; sinon null. */
function _acteurReglages(cle) {
  var cleProf = PropertiesService.getScriptProperties().getProperty('PROF_KEY');
  if (!cle || !cleProf) return null;
  if (cle === cleProf) return { id: 'prof', classes: null };
  var c = _collegueParCle(cle);
  return c ? { id: c.id, classes: c.classes } : null;
}

function _reglagesLire(cap) {
  var o = {};
  var v = PropertiesService.getScriptProperties().getProperty('REGLAGES_' + cap);
  if (v) {
    try { o = JSON.parse(v); } catch (e) { console.error('REGLAGES_' + cap + ' illisible, remis à zéro à la prochaine écriture : ' + e); o = {}; }
  }
  if (!o || typeof o !== 'object') o = {};
  o.classes = o.classes && typeof o.classes === 'object' ? o.classes : {};
  o.adaptes = o.adaptes && typeof o.adaptes === 'object' ? o.adaptes : {};
  return o;
}

/* Un élève est « dans les classes » d'un collègue si l'une de ses copies porte l'une d'elles. */
function _eidDansClasses(eid, classes) {
  return _toutesLesSubs().some(function (o) {
    return String(o.eid) === eid && classes.indexOf(String(o.ecls).replace(/\s/g, '').toUpperCase()) >= 0;
  });
}

/* À exécuter depuis l'éditeur (▶ diagnostiquerReglages) : écrit dans le journal ce qui
   manque éventuellement, sans jamais afficher de clé. */
function diagnostiquerReglages() {
  var l = [];
  l.push('Fichier principal : SHARED_SECRET ' + (typeof SHARED_SECRET === 'string' ? 'présent' : 'ABSENT')
    + ', _json ' + (typeof _json === 'function' ? 'présent' : 'ABSENT')
    + ', _collegueParCle ' + (typeof _collegueParCle === 'function' ? 'présent' : 'ABSENT')
    + ', _toutesLesSubs ' + (typeof _toutesLesSubs === 'function' ? 'présent' : 'ABSENT'));
  var props = PropertiesService.getScriptProperties().getProperties();
  l.push('PROF_KEY : ' + (props.PROF_KEY ? 'présente (' + props.PROF_KEY.length + ' caractères)' : 'ABSENTE — personne ne peut écrire de réglage'));
  var colleg = Object.keys(props).filter(function (k) { return k.indexOf('COLLEGUE_') === 0; });
  l.push('Collègues déclarés : ' + (colleg.length ? colleg.join(', ') : 'aucun'));
  var regs = Object.keys(props).filter(function (k) { return k.indexOf('REGLAGES_') === 0; });
  if (!regs.length) l.push('Aucun réglage enregistré pour l\'instant.');
  regs.forEach(function (k) {
    var r = _reglagesLire(k.slice('REGLAGES_'.length));
    l.push(k + ' (' + props[k].length + ' caractères) : classes ' + JSON.stringify(r.classes) + ' ; '
      + Object.keys(r.adaptes).length + ' élève(s) en mode adapté imposé');
  });
  console.log(l.join('\n'));
  return l;
}
