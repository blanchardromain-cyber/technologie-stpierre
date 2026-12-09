# Patch backend — réglages d'une capsule par classe (plafond, pause, mode adapté imposé)

Pour la capsule **P3 5e « Scénariser l'éclairage »** (`eclairage5e`), réutilisable par d'autres.
À appliquer dans l'éditeur Apps Script du classeur des soumissions, **par recherche d'ancre**
(Ctrl+F), comme `PATCH-BACKEND-VERROU.md` : trois ajouts, rien à remplacer. Aucune colonne
nouvelle : les réglages vivent dans une propriété du script, `REGLAGES_<cap>`.

## Ce que fait le patch

| Action | Qui | Effet |
|---|---|---|
| `POST {action:"capsule_reglages", cap, classe, plafond, bloque}` | professeur ; collègue pour **ses** classes | plafond (1 à 4, ou aucun) et pause de la classe |
| `POST {action:"capsule_reglages", cap, eid, adapte}` | professeur ; collègue si la copie de l'élève est dans ses classes | impose (ou non) le mode adapté à un élève |
| `GET ?action=capsule_reglages&cap=…&key=…` | page professeur | tous les réglages (un collègue : ceux de ses classes) |
| `GET ?action=capsule_reglages&cap=…&cls=5A&eid=…` | capsule de l'élève | `{plafond, bloque, adapte}` : sa classe, et **son seul** mode adapté |

L'écriture exige la clé du professeur (`PROF_KEY`) ou celle d'un collègue (`COLLEGUE_…`).
Sans `PROF_KEY`, personne ne peut écrire de réglage : la capsule tourne alors sans plafond.

**Limite connue** (même niveau que l'action `own`) : la clé publique du site suffit pour
demander à quelle classe s'applique une pause, et si un `eid` donné a le mode adapté imposé.
C'est le risque accepté le 9 décembre 2026 ; la vérification côté serveur (étape 3 de la
sécurité) le refermera.

## Ordre de déploiement

1. Appliquer les trois ajouts, enregistrer, puis *Déployer › Gérer les déploiements › ✏️ ›
   Version : Nouvelle version › Déployer* (l'URL `/exec` ne change pas).
2. Rien à faire dans le site : la capsule lit déjà les réglages, et sait s'en passer
   (« réglages indisponibles » en console, aucun message à l'élève).
3. Contrôle : page professeur › **📊 Suivi éclairage 5e** : le message « Le serveur n'a pas
   encore les réglages » disparaît ; poser un plafond « partie 1 » sur une classe de test,
   ouvrir la capsule avec un compte de cette classe : la partie 2 annonce « s'ouvrira bientôt ».

**Retour arrière** : redéployer la version précédente. Les propriétés `REGLAGES_*` peuvent
rester (rien ne les lit plus) ou être supprimées dans *Paramètres du projet › Propriétés du script*.

## Les trois ajouts

### 1. `doPost` — juste avant `var sub = body.sub;`

```js
    // === RÉGLAGES — Réglages d'une capsule (action:"capsule_reglages") =====
    // Plafond et pause par classe, mode adapté imposé par élève. Clé exigée.
    if (body.action === 'capsule_reglages') {
      var acteurR = _acteurReglages(body.key);
      if (!acteurR) return _json({ ok: false, error: 'bad_prof_key' });
      var capR = String(body.cap || '');
      if (!/^[a-z0-9-]{3,40}$/.test(capR)) return _json({ ok: false, error: 'bad_cap' });
      var verrouR = LockService.getScriptLock();
      verrouR.waitLock(20000);
      try {
        var reg = _reglagesLire(capR);
        if (body.classe !== undefined && body.classe !== null) {
          var cl = String(body.classe).replace(/\s/g, '').toUpperCase();
          if (acteurR.classes && acteurR.classes.indexOf(cl) < 0) return _json({ ok: false, error: 'classe_refusee' });
          var pl = (body.plafond === null || body.plafond === '' || body.plafond === undefined) ? null : Number(body.plafond);
          reg.classes[cl] = { plafond: (pl >= 1 && pl <= 4) ? pl : null, bloque: body.bloque === true,
                              maj: new Date().toISOString(), par: acteurR.id };
        }
        if (body.eid !== undefined && body.eid !== null) {
          var eidR = String(body.eid);
          if (acteurR.classes && !_eidDansClasses(eidR, acteurR.classes)) return _json({ ok: false, error: 'eleve_refuse' });
          if (body.adapte === true) reg.adaptes[eidR] = true; else delete reg.adaptes[eidR];
        }
        PropertiesService.getScriptProperties().setProperty('REGLAGES_' + capR, JSON.stringify(reg));
        return _json({ ok: true });
      } finally {
        verrouR.releaseLock();
      }
    }
```

### 2. `doGet` — juste avant `// VERROU — Copies d'UN eleve`

```js
  // RÉGLAGES — Lecture : l'élève reçoit les réglages de SA classe et son seul mode adapté ;
  // la page professeur (clé) reçoit tout, un collègue ce qui concerne ses classes.
  if (p.action === 'capsule_reglages') {
    if (p.secret !== SHARED_SECRET) return _json({ ok: false, error: 'bad_secret' });
    var regG = _reglagesLire(String(p.cap || ''));
    if (p.key) {
      var acteurG = _acteurReglages(p.key);
      if (!acteurG) return _json({ ok: false, error: 'bad_prof_key' });
      if (acteurG.classes) {
        var garde = { classes: {}, adaptes: {} };
        acteurG.classes.forEach(function (c) { if (regG.classes[c]) garde.classes[c] = regG.classes[c]; });
        Object.keys(regG.adaptes).forEach(function (e) { if (_eidDansClasses(e, acteurG.classes)) garde.adaptes[e] = true; });
        regG = garde;
      }
      return _json({ ok: true, reglages: regG });
    }
    var clG = String(p.cls || '').replace(/\s/g, '').toUpperCase(), rc = regG.classes[clG] || {};
    return _json({ ok: true, plafond: rc.plafond == null ? null : rc.plafond, bloque: rc.bloque === true,
                   adapte: !!(p.eid && regG.adaptes[String(p.eid)]) });
  }
```

### 3. Fonctions — à la suite de `_collegueParCle`

```js
// RÉGLAGES — Qui écrit : le professeur (PROF_KEY, toutes classes) ou un collègue (ses classes).
function _acteurReglages(cle) {
  var cleProf = PropertiesService.getScriptProperties().getProperty('PROF_KEY');
  if (cleProf && cle === cleProf) return { id: 'prof', classes: null };
  var c = (cle && cleProf) ? _collegueParCle(cle) : null;
  return c ? { id: c.id, classes: c.classes } : null;
}
function _reglagesLire(cap) {
  var o = {};
  try { var v = PropertiesService.getScriptProperties().getProperty('REGLAGES_' + cap); o = v ? JSON.parse(v) : {}; } catch (e) { o = {}; }
  if (!o || typeof o !== 'object') o = {};
  o.classes = o.classes && typeof o.classes === 'object' ? o.classes : {};
  o.adaptes = o.adaptes && typeof o.adaptes === 'object' ? o.adaptes : {};
  return o;
}
// Un élève est « dans les classes » d'un collègue si l'une de ses copies porte l'une d'elles.
function _eidDansClasses(eid, classes) {
  return _toutesLesSubs().some(function (o) {
    return String(o.eid) === eid && classes.indexOf(String(o.ecls).replace(/\s/g, '').toUpperCase()) >= 0;
  });
}
```

## Tester sur une copie

Comme pour le verrou : copier le classeur, coller le script modifié, le déployer, puis dans
la console du site servi en local : `localStorage.apps_script_url_test = "<URL /exec de test>"`.
La capsule et la page de suivi lisent et écrivent alors sur la copie, jamais en production.
