/* ===== DÉFIS CLASSE ET NIVEAU (6e) =====
   Connexion par carte (code classe + code secret), pseudo + avatar choisis dans une liste,
   points envoyés au service des défis (defis-backend.gs), jauge de la classe, classement des classes.
   Aucune donnée personnelle : pas de nom, pas d'e-mail. Le mode adapté rapporte les mêmes points
   (le serveur ne sait même pas quel mode est utilisé).
   Sans adresse dans config.js, ce module ne fait rien : le site reste utilisable sans carte.
   Listes de pseudos : identiques à celles de defis-backend.gs. */
(function () {
  const CFG = window.KN6_CONFIG || {};
  const LOCAL = /^(localhost|127\.0\.0\.1|::1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';
  // Rule 4 du site : une page servie en local n'écrit pas en production. Un service de test peut être désigné par localStorage.kn6_url_test.
  const URL_TEST = (() => { try { return localStorage.getItem('kn6_url_test') || ''; } catch (e) { return ''; } })();
  const URL = LOCAL ? URL_TEST : (CFG.URL || '');
  // ---------- Thèmes ouverts par le professeur ----------
  // Même règle que _themeOuvert dans defis-backend.gs. Sans programmation, tout est ouvert.
  // Le verrouillage vaut pour tous les élèves (avec ou sans carte) et tous les modes d'affichage.
  const jourLocal = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
  let OUV = (() => { try { return JSON.parse(localStorage.getItem('kn6-ouv')); } catch (e) { return null; } })();
  // pret : la programmation est connue (copie locale ou réponse du service). Tant qu'elle ne l'est pas,
  // la page élève n'affiche pas les thèmes, pour ne jamais montrer ouvert un thème verrouillé.
  window.KN6Ouv = {
    pret: OUV !== null || !URL,
    actif() { return !!(OUV && OUV.periodes && OUV.periodes.length); },
    etat(id, jour) {
      jour = jour || jourLocal();
      if (!this.actif() || (OUV.toujours || []).includes(id)) return { ouvert: true };
      const p = OUV.periodes.find(p => p.debut <= jour && jour <= p.fin && p.themes.includes(id));
      if (p) return { ouvert: true, jusqua: p.fin };
      const suiv = OUV.periodes.filter(p => p.debut > jour && p.themes.includes(id)).map(p => p.debut).sort()[0];
      return { ouvert: false, prochaine: suiv || null };
    }
  };
  const rafraichir = () => { if (window.KN6home && !document.body.classList.contains('en-serie')) window.KN6home(); };
  function majOuvertures(o) {
    const avant = JSON.stringify(OUV), etaitPret = window.KN6Ouv.pret;
    OUV = o || null;
    window.KN6Ouv.pret = true;
    // Copie locale : "aucune programmation" s'enregistre aussi, pour savoir au prochain chargement que tout est ouvert.
    try { localStorage.setItem('kn6-ouv', JSON.stringify(OUV || { periodes: [], toujours: [] })); } catch (e) {}
    if (!etaitPret || JSON.stringify(OUV) !== avant) rafraichir();
  }
  if (URL) fetch(URL, { cache: 'no-store' }).then(r => r.json()).then(r => { if (r && r.ok) majOuvertures(r.ouvertures); else throw 0; })
    .catch(() => { if (!window.KN6Ouv.pret) { window.KN6Ouv.pret = true; rafraichir(); } });
  // Le premier affichage a eu lieu avant ce script : on le refait avec la programmation connue.
  if (window.KN6Ouv.pret) rafraichir();

  const box = document.getElementById('defi');
  if (!box) return;
  if (!URL) { box.hidden = true; window.KN6Defi = { accueil() {}, serie() {}, finRendue() {} }; return; }

  const ANIMAUX = ['Loutre', 'Panda', 'Renard', 'Hibou', 'Koala', 'Lynx', 'Dauphin', 'Castor', 'Pingouin', 'Faucon',
    'Tortue', 'Écureuil', 'Hérisson', 'Lama', 'Phoque', 'Zèbre', 'Colibri', 'Tigre', 'Manchot', 'Gecko',
    'Lapin', 'Bison', 'Panthère', 'Raton', 'Orque', 'Suricate', 'Yak', 'Okapi', 'Puma', 'Toucan'];
  const ADJECTIFS = ['agile', 'malin', 'curieux', 'rapide', 'tranquille', 'courageux', 'futé', 'joyeux', 'patient', 'rusé',
    'brillant', 'zen', 'astucieux', 'vif', 'calme', 'génial', 'prudent', 'sage', 'tenace', 'inventif'];
  const AVATARS = ['🦊', '🐼', '🦉', '🐨', '🐬', '🦫', '🐧', '🦅', '🐢', '🐿️', '🦔', '🦙', '🦓', '🐯', '🦎', '🐰',
    '🚀', '⚽', '🎸', '🎨', '🌟', '🌈', '🍀', '🔭'];
  const ERREURS = {
    codes: 'Ce code ne marche pas. Vérifie ta classe (par exemple 6B) et les 4 caractères de ta carte. Tu peux réessayer.',
    bloque: 'Trop d’essais. Attends quelques minutes ou demande à ton professeur.',
    inactive: 'Cette carte n’est plus active. Demande une nouvelle carte à ton professeur.',
    reseau: 'Pas de connexion au serveur. Tu peux t’entraîner quand même : tes points seront envoyés plus tard.',
    pseudo: 'Choisis un pseudo dans la liste.'
  };

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const set = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const themeNom = id => ((typeof THEMES !== 'undefined' ? THEMES : []).find(t => t.id === id) || {}).court || id;
  const dateFr = j => j ? new Date(j + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : '';
  const parle = t => { try { const s = speechSynthesis; s.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'fr-FR'; u.rate = .9; s.speak(u); } catch (e) {} };
  const prefs = () => get('kn6-prefs', {});

  let carte = get('kn6-carte', null);   // {classe, code, pseudo, avatar}
  let etat = get('kn6-etat', null);
  let vue = 'bandeau';                    // bandeau | login | profil | classement
  let msg = '';
  let dernier = null;                     // résultat de la dernière série envoyée
  let choix = { pseudos: tirePseudos(), avatar: null, pseudo: null };

  async function appel(action, data) {
    const r = await fetch(URL, { method: 'POST', body: JSON.stringify(Object.assign({ action }, data)) });
    return r.json();
  }

  function tirePseudos() {
    const out = new Set();
    while (out.size < 6) out.add(ANIMAUX[Math.floor(Math.random() * ANIMAUX.length)] + ' ' + ADJECTIFS[Math.floor(Math.random() * ADJECTIFS.length)]);
    return [...out];
  }

  // ---------- Affichage ----------
  function rendre() {
    box.hidden = false;
    if (!carte) return vue === 'login' ? rendreLogin() : rendreInvite();
    if (!carte.pseudo || vue === 'profil') return rendreProfil();
    rendreBandeau();
  }

  function rendreInvite() {
    box.innerHTML = `<div class="df-card df-row"><span class="df-ico" aria-hidden="true">🏆</span>
      <div style="flex:1 1 260px"><b>Le défi de la classe</b><br><span class="df-soft">Avec ta carte, tes séries rapportent des points à ta classe.</span></div>
      <button class="btn" id="df-go">Je me connecte avec ma carte</button></div>`;
    box.querySelector('#df-go').onclick = () => { vue = 'login'; msg = ''; rendre(); box.querySelector('#df-classe').focus(); };
  }

  function rendreLogin() {
    const consigne = 'Tape ta classe, par exemple 6 B. Puis tape le code secret écrit sur ta carte : 4 lettres ou chiffres.';
    box.innerHTML = `<form class="df-card" id="df-form" autocomplete="off" novalidate>
      <div class="df-row" style="justify-content:space-between"><h2 class="df-h">Je me connecte avec ma carte</h2>
      <button type="button" class="spk" id="df-lire" aria-label="Écouter la consigne">🔊</button></div>
      <p class="df-soft" style="margin:4px 0 14px">${consigne}</p>
      <div class="df-row" style="align-items:flex-end">
        <label class="df-lab">Ma classe<input id="df-classe" class="df-in" style="width:5.5em" maxlength="4" autocapitalize="characters" placeholder="6B" required></label>
        <label class="df-lab">Mon code secret<input id="df-code" class="df-in df-code" style="width:6.5em" maxlength="4" autocapitalize="characters" spellcheck="false" required type="password"></label>
        <button type="button" class="mini" id="df-voir" aria-pressed="false">Voir le code</button>
      </div>
      ${msg ? `<p class="df-err" role="alert">${esc(msg)}</p>` : ''}
      <div class="df-row" style="margin-top:14px"><button class="btn" id="df-ok">Entrer</button><button type="button" class="btn alt" id="df-annul">Plus tard</button></div>
      <p class="df-soft" style="margin:10px 0 0;font-size:14px">Pas de carte ? Tu peux quand même t’entraîner, sans points pour la classe.</p></form>`;
    const f = box.querySelector('#df-form');
    box.querySelector('#df-lire').onclick = () => parle(consigne);
    box.querySelector('#df-voir').onclick = e => { const i = box.querySelector('#df-code'); const v = i.type === 'password'; i.type = v ? 'text' : 'password'; e.target.setAttribute('aria-pressed', v); };
    box.querySelector('#df-annul').onclick = () => { vue = 'bandeau'; msg = ''; rendre(); };
    box.querySelector('#df-code').oninput = e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); };
    f.onsubmit = async e => {
      e.preventDefault();
      const classe = box.querySelector('#df-classe').value, code = box.querySelector('#df-code').value;
      const b = box.querySelector('#df-ok'); b.disabled = true; b.textContent = 'Vérification…';
      try {
        const r = await appel('eleve_login', { classe, code });
        if (!r.ok) { msg = ERREURS[r.error] || ERREURS.codes; return rendreLogin(); }
        carte = r.carte; etat = r.etat; if ('ouvertures' in etat) majOuvertures(etat.ouvertures); set('kn6-carte', carte); set('kn6-etat', etat);
        vue = carte.pseudo ? 'bandeau' : 'profil'; msg = ''; rendre(); envoyerFile(); majCartesThemes();
      } catch (err) { msg = ERREURS.reseau; rendreLogin(); }
    };
  }

  function rendreProfil() {
    box.innerHTML = `<div class="df-card"><h2 class="df-h">Choisis ton pseudo et ton avatar</h2>
      <p class="df-soft" style="margin:4px 0 12px">Ton vrai nom n’apparaît jamais. Tu pourras changer plus tard.</p>
      <fieldset class="df-fs"><legend>Mon pseudo</legend><div class="df-row">${choix.pseudos.map(p => `<button class="mini" data-ps="${esc(p)}" aria-pressed="${choix.pseudo === p}">${esc(p)}</button>`).join('')}
      <button class="mini" id="df-autres">Autres idées</button></div></fieldset>
      <fieldset class="df-fs"><legend>Mon avatar</legend><div class="df-av">${AVATARS.map(a => `<button class="mini df-a" data-av="${a}" aria-pressed="${choix.avatar === a}" aria-label="Avatar ${a}">${a}</button>`).join('')}</div></fieldset>
      ${msg ? `<p class="df-err" role="alert">${esc(msg)}</p>` : ''}
      <div class="df-row" style="margin-top:12px"><button class="btn" id="df-save" ${choix.pseudo && choix.avatar ? '' : 'disabled'}>C’est moi !</button>
      ${carte.pseudo ? '<button class="btn alt" id="df-annul">Annuler</button>' : ''}</div></div>`;
    box.querySelectorAll('[data-ps]').forEach(b => b.onclick = () => { choix.pseudo = b.dataset.ps; rendreProfil(); box.querySelector(`[data-ps="${b.dataset.ps}"]`).focus(); });
    box.querySelectorAll('[data-av]').forEach(b => b.onclick = () => { choix.avatar = b.dataset.av; rendreProfil(); box.querySelector(`[data-av="${b.dataset.av}"]`).focus(); });
    box.querySelector('#df-autres').onclick = () => { choix.pseudos = tirePseudos(); choix.pseudo = null; rendreProfil(); box.querySelector('#df-autres').focus(); };
    const an = box.querySelector('#df-annul'); if (an) an.onclick = () => { vue = 'bandeau'; rendre(); };
    box.querySelector('#df-save').onclick = async e => {
      e.target.disabled = true;
      try {
        const r = await appel('eleve_profil', { classe: carte.classe, code: carte.code, pseudo: choix.pseudo, avatar: choix.avatar });
        if (!r.ok) { msg = ERREURS[r.error] || ERREURS.pseudo; return rendreProfil(); }
        carte = r.carte; set('kn6-carte', carte); vue = 'bandeau'; msg = ''; rendre();
      } catch (err) { msg = ERREURS.reseau; rendreProfil(); }
    };
  }

  function jauge(pct, label) {
    return `<div class="df-bar" role="img" aria-label="${esc(label)}"><i style="width:${Math.max(0, Math.min(100, pct))}%"></i></div>`;
  }

  function rendreBandeau() {
    const e = etat || {}, d = e.defi;
    let defiHTML = '<p class="df-soft" style="margin:0">Pas de défi en cours. Tes points s’ajoutent quand même à ton total.</p>';
    if (d) {
      const mc = d.maClasse;
      const sem = d.semaine;
      const avant = !d.enCours && d.debut > (new Date().toISOString().slice(0, 10));
      defiHTML = `<div><b>${esc(d.nom)}</b> <span class="df-soft">· du ${dateFr(d.debut)} au ${dateFr(d.fin)}</span></div>
        ${avant ? `<p style="margin:6px 0 0">Le défi commence le ${dateFr(d.debut)}. Entraîne-toi déjà !</p>` : ''}
        ${mc ? `<div style="margin-top:8px">Jauge de la ${esc(mc.classe)} : <b>${mc.moyenne}</b> points par élève sur ${d.objectif} ${jauge(mc.jauge, `Jauge de la classe : ${mc.jauge} pour cent de l'objectif`)}
        <span class="df-soft" style="font-size:14px">${mc.participation} % de la classe a déjà joué · rang ${mc.rang} sur ${d.classement.length} classes de 6e</span></div>` : ''}
        ${sem && window.KN6Ouv.etat(sem.theme).ouvert ? `<div class="df-sem"><span aria-hidden="true">⭐</span> Thème de la semaine ${sem.n} : <b>${esc(themeNom(sem.theme))}</b> · bonnes réponses ×2 <button class="btn" style="min-height:40px;padding:6px 14px" id="df-sem">J’y vais</button></div>` : ''}`;
    }
    const enAttente = get('kn6-file', []).length;
    box.innerHTML = `<div class="df-card">
      <div class="df-row" style="justify-content:space-between">
        <div class="df-row"><span class="df-ico" aria-hidden="true">${esc(carte.avatar || '🙂')}</span><div><b>${esc(carte.pseudo)}</b> <span class="df-soft">· ${esc(carte.classe)}</span><br>
        <span>Mes points : <b>${e.mesPoints ?? 0}</b>${d ? ` (défi : ${d.mesPoints})` : ''} · jours d’entraînement : <b>${e.mesJours ?? 0}</b></span></div></div>
        <div class="df-row"><button class="mini" id="df-cl" aria-expanded="${vue === 'classement'}">Classement des 6e</button><button class="mini" id="df-pr">Changer d’avatar</button><button class="mini" id="df-out">Ce n’est pas moi / Je pars</button></div>
      </div>
      <div style="margin-top:12px">${defiHTML}</div>
      ${vue === 'classement' && d ? rendreClassement(d) : ''}
      ${enAttente ? `<p class="df-soft" style="font-size:14px;margin:8px 0 0">${enAttente} série${enAttente > 1 ? 's' : ''} en attente d’envoi (pas de connexion). Elles partiront toutes seules.</p>` : ''}
      <details class="df-regles"><summary>Comment gagner des points ?</summary><ul>
        <li>Chaque série terminée : <b>+5</b>, même si tu t’es trompé.</li><li>Chaque bonne réponse : <b>+10</b> (×2 sur le thème de la semaine).</li>
        <li>Première série du jour : <b>+20</b>. Venir souvent compte plus que jouer longtemps.</li>
        <li>Nouveau thème essayé : <b>+10</b>. Record battu sur un thème : <b>+15</b>.</li>
        <li>Le mode adapté rapporte <b>exactement les mêmes points</b>. Utilise-le si ça t’aide.</li>
        <li>Après ${e.seriesParJour || 6} séries dans la journée, tu peux continuer, mais les points reviennent le lendemain.</li>
        <li>Le score de la classe, c’est la moyenne de tous les élèves : <b>chaque élève compte</b>.</li></ul></details></div>`;
    box.querySelector('#df-out').onclick = () => { carte = null; etat = null; set('kn6-carte', null); set('kn6-etat', null); vue = 'bandeau'; rendre(); majCartesThemes(); };
    box.querySelector('#df-pr').onclick = () => { choix = { pseudos: tirePseudos(), pseudo: null, avatar: null }; vue = 'profil'; rendre(); };
    box.querySelector('#df-cl').onclick = () => { vue = vue === 'classement' ? 'bandeau' : 'classement'; rendre(); box.querySelector('#df-cl').focus(); };
    const s = box.querySelector('#df-sem'); if (s) s.onclick = () => window.KN6start && window.KN6start(d.semaine.theme, false);
  }

  function rendreClassement(d) {
    if (!d.classement.length) return '';
    return `<h3 class="df-h" style="font-size:18px;margin-top:14px">Classement des classes de 6e</h3>
      <p class="df-soft" style="margin:2px 0 8px;font-size:14px">Points moyens par élève depuis le début du défi.</p>
      <ol class="df-cls">${d.classement.map(c => `<li class="${c.classe === carte.classe ? 'moi' : ''}"><span class="df-rang">${c.rang}</span><b style="width:3.2em">${esc(c.classe)}</b>
      <span style="flex:1">${jauge(c.jauge, `${c.classe} : ${c.moyenne} points par élève`)}</span><span style="width:5.5em;text-align:right">${c.moyenne} pts</span></li>`).join('')}</ol>
      <p class="df-soft" style="font-size:14px">Semaines : ${d.semaines.map(s => `${s.n}. ${esc(themeNom(s.theme))}`).join(' · ')}</p>`;
  }

  // Le thème de la semaine est signalé sur sa carte dans la grille des thèmes.
  function majCartesThemes() {
    document.querySelectorAll('.df-tag').forEach(x => x.remove());
    const sem = carte && etat && etat.defi && etat.defi.semaine;
    if (!sem || !window.KN6Ouv.etat(sem.theme).ouvert) return;
    const b = document.querySelector(`[data-go="${sem.theme}"]`);
    const card = b && b.closest('.card');
    if (card) { const t = document.createElement('span'); t.className = 'tag df-tag'; t.textContent = '⭐ Thème de la semaine · points ×2'; card.querySelector('h3').before(t); }
  }

  // ---------- Envoi des séries ----------
  function cle() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }

  async function envoyerFile() {
    if (!carte) return;
    let file = get('kn6-file', []);
    while (file.length) {
      const s = file[0];
      if (s.classe !== carte.classe || s.code !== carte.code) { file.shift(); set('kn6-file', file); continue; }
      let r;
      try { r = await appel('eleve_serie', s); } catch (e) { return; }
      file.shift(); set('kn6-file', file);
      if (r.ok) { etat = r.etat; set('kn6-etat', etat); if (s.cle === (dernier && dernier.cle)) { dernier.r = r; afficherGain(); } }
    }
  }

  function afficherGain() {
    const z = document.getElementById('df-gain');
    if (!z || !dernier) return;
    if (!dernier.r) { z.innerHTML = `<p class="df-soft" style="margin:0">Envoi de tes points…</p>`; return; }
    const r = dernier.r;
    const mc = r.etat && r.etat.defi && r.etat.defi.maClasse;
    z.innerHTML = `<div class="df-row"><span class="df-ico" aria-hidden="true">${esc(carte.avatar || '🙂')}</span><div><b style="font-size:1.3em">+${r.points} points</b> pour toi et ta classe
      <ul style="margin:4px 0 0;padding-left:20px">${(r.detail || []).map(x => `<li>${esc(x.libelle)}${x.points ? ` : +${x.points}` : ''}</li>`).join('')}</ul>
      ${mc ? `<div style="margin-top:6px">Jauge de la ${esc(mc.classe)} : ${mc.moyenne} / ${r.etat.defi.objectif} ${jauge(mc.jauge, 'Jauge de la classe')}</div>` : ''}</div></div>`;
    if (prefs().audio) parle(`Plus ${r.points} points pour toi et ta classe.`);
  }

  window.KN6Defi = {
    accueil() { rendre(); majCartesThemes(); },
    serie(s) {
      if (!carte) { dernier = null; return; }
      const item = { classe: carte.classe, code: carte.code, theme: s.theme, bonnes: s.bonnes, total: s.total, revision: !!s.revision, cle: cle() };
      dernier = { cle: item.cle, r: null };
      set('kn6-file', get('kn6-file', []).concat([item]));
      envoyerFile();
    },
    finRendue() {
      const q = document.querySelector('#app .quiz');
      if (!q || !carte || !dernier) return;
      const z = document.createElement('div'); z.id = 'df-gain'; z.className = 'df-card df-gain'; z.setAttribute('role', 'status');
      q.insertBefore(z, q.children[1] || null);
      afficherGain();
    }
  };

  // Au chargement : état à jour, file d'envoi relancée.
  rendre();
  if (carte) appel('eleve_login', { classe: carte.classe, code: carte.code }).then(r => {
    if (r.ok) { carte = r.carte; etat = r.etat; set('kn6-carte', carte); set('kn6-etat', etat); envoyerFile(); }
    else if (r.error === 'codes' || r.error === 'inactive') { carte = null; set('kn6-carte', null); }
    if (!document.querySelector('#app .quiz')) { rendre(); majCartesThemes(); }
  }).catch(() => {});
})();
