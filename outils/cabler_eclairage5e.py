"""Câble la capsule « P3 — Scénariser l'éclairage d'une maison » (eclairage5e, 5e) dans index.html.

Capsule formative NON notée qui ENVOIE l'avancement du binôme (modèle : p11-syn) ; corrigé
chiffré (modèle : reseau5e-ev1-cor) ; page de suivi de classe propre (vue triable, réglages).
Gabarits : outils/cablage_eclairage5e/pages.html et bloc.js.

Points d'ancrage (extraits par grep de reseau5e-org, reseau5e-ev1-cor, filius5e, p11-syn — règle 6) :
  1. pages pg-eclairage5e, pg-eclairage5e-cor, pg-eclairage5e-suivi ... avant la page Filius
  2. SEQUENCES_DEF eclairage5e (ordre 30) et eclairage5e-cor (31) .... après filius5e-cor
  3. goPage : préremplissage + iframe, ouverture du corrigé et du suivi  avant pg-filius5e
  4. badges (activité ; liste des corrigés)
  5. clickAction (2)        6. pendingSeq (2)        7. filtre fcap + bouton « Suivi éclairage 5e »
  8. FICHE_TITRES           9. ficheNiveau (5ᵉ)     10. majClasseProf : préchargement du corrigé
 11. bloc JS (avant le bloc Filius)                   12. renderSubs (colonne avancement)
 13. openModal (avant EVALUATIONS, règle 6)          14. printModalSub
 15. ficheScoreTexte (non notée)                     16. ficheReponsesHTML (avant EVALUATIONS)
 17. export CSV                                      18. marqueur build
Laissés de côté : EVALUATIONS (non notée), widget statistiques (se masque seul), aménagements dys
du site (la capsule embarque les siens).

Codes : l'EMPREINTE du code de la tuile va dans index.html (règle 8), le code en clair dans le
fichier hors dépôt passé en argument. La tuile du corrigé reçoit l'empreinte d'un code jetable :
outils/chiffrer_corrige.py la remplace par celle du vrai code (rangé dans le coffre).
Refuse d'écrire si une ancre manque ou si la capsule est déjà câblée. CRLF préservé.

  python outils/cabler_eclairage5e.py <fichier-code-en-clair.txt>
"""
import base64
import hashlib
import re
import secrets
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
INDEX = RACINE / "index.html"
GABARITS = Path(__file__).resolve().parent / "cablage_eclairage5e"
CAP = "eclairage5e"
BUILD_AVANT, BUILD_APRES = b"build 2026-12-07b", b"build 2026-12-09a"
CONSONNES, VOYELLES = "bdfgkmnprstvz", "aeiou"


def nouveau_code():
    syl = "".join(secrets.choice(CONSONNES) + secrets.choice(VOYELLES) for _ in range(3))
    return syl.upper() + "%02d" % secrets.randbelow(100)


def empreinte_code(seq_id, code):
    h = hashlib.pbkdf2_hmac("sha256", code.upper().encode(), ("stp-techno:code:" + seq_id).encode(), 100000, 32)
    return "#" + base64.b64encode(h).decode()


def remplacer(texte, ancre, nouveau, nom):
    if texte.count(ancre) != 1:
        raise SystemExit("Ancre introuvable ou multiple (%d) : %s — rien n'est écrit." % (texte.count(ancre), nom))
    return texte.replace(ancre, nouveau)


def crlf(s):
    return s.replace("\r\n", "\n").replace("\n", "\r\n").encode("utf-8")


GOPAGE = """  if (pid === "pg-eclairage5e") {
    // Identité de l'élève connecté (même origine → localStorage) : envoi de l'avancement, réglages dys.
    try {
      if (user) localStorage.setItem("eclairage5e_prefill", JSON.stringify({ id: user.id, p: user.p, n: user.n, c: user.c, ts: Date.now() }));
    } catch (e) {}
    var eclIfr = document.getElementById("eclairage5e-frame");
    if (eclIfr) eclIfr.src = eclIfr.getAttribute("data-src");
  }
  if (pid === "pg-eclairage5e-cor") ecl5CorOuvrir();
  if (pid === "pg-eclairage5e-suivi") ecl5SuiviActualiser();
"""

LISTE = """      } else if (s.cap === "eclairage5e") {
        /* Non notée : où en est le binôme (partie · question), barre, cloche si appel. */
        sc = ecl5CelluleHTML(s);
"""

MODAL = """  } else if (sub.cap === "eclairage5e") {
    if (mh3) mh3.textContent = "P3 5e — Scénariser l'éclairage";
    document.getElementById("mrep").innerHTML = buildEclairage5eModalHTML(sub);
    document.getElementById("mscore").textContent = "Activité non notée — " + ecl5Resume(ecl5Lire(sub)) + " — Statut : " + (FICHE_STATUTS[sub.status] || sub.status);
"""

CSV = """  if (cap === "eclairage5e") {
    /* Non notée : l'avancement du binôme. */
    return {
      headers: ["Eleve","Binome","Classe","Date","Statut","Etape","Validees","Total","Essais","Entrainements","Notions fragiles","Appels","Appel en cours","Adapte","Impose","Panne","Test sur"],
      rows: filtered.map(function (x) {
        var a = ecl5Lire(x).av || {};
        return [x.ename, x.ename2 || a.binome || "", x.ecls, dateOf(x), statutFr(x.status), a.fini ? "terminee" : ecl5Repere(a.etape),
                a.valides == null ? "" : a.valides, a.total == null ? "" : a.total, ecl5Essais(a), (a.bis || []).join(" "), (a.fragiles || []).join(" "),
                (a.appels || []).join(" "), a.appelEnCours || "", a.adapte ? "oui" : "non", a.impose ? "oui" : "non", a.panne || "", a.testSur || ""];
      })
    };
  }
"""


def main():
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    sortie = Path(sys.argv[1])
    t = INDEX.read_bytes()
    if b'id:"eclairage5e"' in t:
        raise SystemExit("eclairage5e est déjà câblée : rien n'est écrit.")
    pages = (GABARITS / "pages.html").read_text(encoding="utf-8")
    bloc = (GABARITS / "bloc.js").read_text(encoding="utf-8")

    code = nouveau_code()
    while re.search(code.encode(), t, re.I):
        code = nouveau_code()
    emp = empreinte_code(CAP, code)
    emp_cor = empreinte_code(CAP + "-cor", nouveau_code())   # code jetable, remplacé par chiffrer_corrige.py

    # 1. Pages, avant la page Filius.
    ancre = crlf("    <!-- FILIUS 5e — CAPSULE P3 (activité embarquée depuis le dépôt filius-5e) -->\n")
    t = remplacer(t, ancre, crlf(pages) + ancre, "page Filius")
    # 2. SEQUENCES_DEF, après filius5e-cor.
    m = re.search(rb'  \{id:"filius5e-cor", cat:"act", ordre:101,[^\r\n]*\r\n', t)
    if not m:
        raise SystemExit("Ancre introuvable : SEQUENCES_DEF filius5e-cor — rien n'est écrit.")
    entrees = crlf(
        '  {id:"eclairage5e", cat:"act", ordre:30, niveau:"5ème", titre:"P3 — Scénariser l\'éclairage d\'une maison", '
        'desc:"De l\'éclairage public à la lampe extérieure de la maison : composants, chaînes d\'information et d\'énergie, '
        'règle « nuit ET présence », logigramme, programme Codecraft et test sur la platine. En binôme, sans note : chaque réponse '
        'validée se recopie sur la fiche. Simulateur et aides dys intégrés.", couleur:"#E0A100", code:"' + emp + '", open:true},\n'
        '  {id:"eclairage5e-cor", cat:"act", ordre:31, niveau:"5ème", titre:"P3 — Corrigé Scénariser l\'éclairage", '
        'desc:"Corrigé de la fiche et notes d\'organisation. Code d\'accès professeur.", couleur:"var(--vt)", code:"' + emp_cor + '", open:true},\n')
    t = t[:m.end()] + entrees + t[m.end():]
    # 3. goPage.
    ancre = crlf('  if (pid === "pg-filius5e") {\n')
    t = remplacer(t, ancre, crlf(GOPAGE) + ancre, "goPage pg-filius5e")
    # 4. Badges.
    ancre = crlf('        } else if (s.id === "reseau5e-org") {\n')
    t = remplacer(t, ancre, crlf('        } else if (s.id === "eclairage5e") {\n'
                                 "          badgeHtml = '<span class=\"badge\" style=\"background:#FFF6DB;color:#7A5200;font-weight:700\">&#x1F4A1; Activit&eacute; en bin&ocirc;me</span>';\n") + ancre, "badge activité")
    t = remplacer(t, b's.id === "reseau5e-ev1-cor" || s.id === "p11-eval2-cor"',
                  b's.id === "reseau5e-ev1-cor" || s.id === "eclairage5e-cor" || s.id === "p11-eval2-cor"', "badge corrigé")
    # 5. clickAction.
    ancre = crlf('      else if (s.id === "reseau5e-ev1-cor") clickAction = "onclick=\\"goPage(\'pg-reseau5e-ev1-cor\')\\"";\n')
    t = remplacer(t, ancre, ancre + crlf('      else if (s.id === "eclairage5e")     clickAction = "onclick=\\"goPage(\'pg-eclairage5e\')\\"";\n'
                                         '      else if (s.id === "eclairage5e-cor") clickAction = "onclick=\\"goPage(\'pg-eclairage5e-cor\')\\"";\n'), "clickAction")
    # 6. pendingSeq.
    ancre = crlf('    else if (pendingSeq === "reseau5e-ev1-cor") goPage("pg-reseau5e-ev1-cor");\n')
    t = remplacer(t, ancre, ancre + crlf('    else if (pendingSeq === "eclairage5e") goPage("pg-eclairage5e");\n'
                                         '    else if (pendingSeq === "eclairage5e-cor") goPage("pg-eclairage5e-cor");\n'), "pendingSeq")
    # 7. Filtre fcap et bouton du suivi de classe.
    ancre = crlf('            <option value="filius5e">Filius 5e &mdash; Simulation r&eacute;seau (bin&ocirc;me)</option>\n')
    t = remplacer(t, ancre, ancre + crlf('            <option value="eclairage5e">P3 5e &mdash; Sc&eacute;nariser l\'&eacute;clairage</option>\n'), "filtre fcap")
    ancre = crlf('          <select class="fsel" id="fcap" onchange="renderSubs()">\n')
    t = remplacer(t, ancre, crlf('          <button type="button" class="btnr" onclick="goPage(\'pg-eclairage5e-suivi\')" title="Suivi de classe de la capsule P3 5e (éclairage)">&#x1F4CA; Suivi &eacute;clairage 5e</button>\n') + ancre, "bouton suivi")
    # 8. FICHE_TITRES.
    ancre = crlf('  "reseau5e-exo":"P2 5e — Exercices réseau",\n')
    t = remplacer(t, ancre, ancre + crlf('  "eclairage5e":"P3 5e — Scénariser l\'éclairage",\n'), "FICHE_TITRES")
    # 9. ficheNiveau.
    t = remplacer(t, b'|| sub.cap === "reseau5e-exo") ? "5\xe1\xb5\x89" : "4\xe1\xb5\x89";',
                  b'|| sub.cap === "reseau5e-exo" || sub.cap === "eclairage5e") ? "5\xe1\xb5\x89" : "4\xe1\xb5\x89";', "ficheNiveau")
    # 10. Préchargement du corrigé à la connexion professeur.
    ancre = crlf("  try { re1CorPrecharger(); } catch (e) {}\n")
    t = remplacer(t, ancre, ancre + crlf("  try { ecl5CorPrecharger(); } catch (e) {}\n"), "majClasseProf")
    # 11. Bloc JS, avant le bloc Filius.
    ancre = crlf("/* ════════ FILIUS 5e — structure unique : questions + corrigé ════════\n")
    t = remplacer(t, ancre, crlf(bloc) + ancre, "bloc JS Filius")
    # 12. renderSubs.
    ancre = crlf('      } else if (s.cap === "reseau5e") {\n')
    t = remplacer(t, ancre, crlf(LISTE) + ancre, "renderSubs reseau5e")
    # 13. openModal, avant reseau5e-org (lui-même avant EVALUATIONS).
    ancre = crlf('  } else if (sub.cap === "reseau5e-org") {\n')
    t = remplacer(t, ancre, crlf(MODAL) + ancre, "openModal reseau5e-org")
    # 14. printModalSub.
    ancre = crlf('  else if (sub.cap === "reseau5e-org") answersHTML = buildReseauOrgModalHTML(sub);\n')
    t = remplacer(t, ancre, ancre + crlf('  else if (sub.cap === "eclairage5e") answersHTML = buildEclairage5eModalHTML(sub);\n'), "printModalSub")
    # 15. ficheScoreTexte.
    ancre = crlf("  var totaux = { eau4e:49,")
    t = remplacer(t, ancre, crlf('  if (sub.cap === "eclairage5e") return "Activité non notée — " + ecl5Resume(ecl5Lire(sub)) + st;\n') + ancre, "ficheScoreTexte")
    # 16. ficheReponsesHTML, avant reseau5e-org (avant EVALUATIONS).
    ancre = crlf('  if (sub.cap === "reseau5e-org")    return buildReseauOrgModalHTML(sub, true);\n')
    t = remplacer(t, ancre, crlf('  if (sub.cap === "eclairage5e")     return buildEclairage5eModalHTML(sub);\n') + ancre, "ficheReponsesHTML")
    # 17. Export CSV.
    ancre = crlf('  if (cap === "p11-syn") {\n')
    t = remplacer(t, ancre, crlf(CSV) + ancre, "export CSV")
    # 17 bis. Appels : veille après chaque synchronisation du professeur, remise à zéro à la déconnexion.
    ancre = crlf("      profPulling = false;\n      renderStats();\n      renderSubs();\n")
    t = remplacer(t, ancre, ancre + crlf("      ecl5ApresSynchro();\n"), "refreshProf")
    ancre = crlf("stopProfAutoRefresh(); COFFRE = null;\n")
    t = remplacer(t, ancre, crlf("stopProfAutoRefresh(); COFFRE = null; ecl5AppelsReinit();\n"), "doLogout")
    # 18. Marqueur de version.
    t = remplacer(t, BUILD_AVANT, BUILD_APRES, "marqueur build")

    if re.search(code.encode(), t, re.I):
        raise SystemExit("Contrôle final en échec : le code apparaît en clair — rien n'est écrit.")
    if t.count(b"\n") != t.count(b"\r\n"):
        raise SystemExit("Contrôle final en échec : une ligne a perdu son CR — rien n'est écrit.")
    INDEX.write_bytes(t)
    sortie.parent.mkdir(parents=True, exist_ok=True)
    sortie.write_text("Code d'accès de la tuile « P3 — Scénariser l'éclairage d'une maison » (eclairage5e) : " + code + "\n", encoding="utf-8")
    print("index.html câblé (%d occurrences de %s). Code de %d caractères écrit dans %s" % (t.count(CAP.encode()), CAP, len(code), sortie))


if __name__ == "__main__":
    main()
