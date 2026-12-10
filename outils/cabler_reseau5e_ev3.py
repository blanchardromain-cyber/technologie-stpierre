"""Câble la capsule « P2 5e — Évaluation n°3 » (cap reseau5e-ev3) dans index.html.

Chaque insertion s'appuie sur une ancre de la capsule sœur reseau5e-ev1 (règle 6 :
liste tirée de `grep -n "reseau5e-ev1\\|re1[A-Z]\\|RE1" index.html`). Le script échoue
sans rien écrire si une ancre manque ou apparaît plusieurs fois, ou si la capsule est
déjà câblée. index.html est en CRLF : lecture et écriture en binaire, chaque fragment
inséré reçoit des fins de ligne CRLF.

Le module de correction (RE3, corrigé chiffré, panneau « version adaptée ») est le
gabarit outils/cablage_reseau5e_ev3/re3.js, recopié tel quel.

Codes des deux tuiles : le script pose l'empreinte d'un code ALÉATOIRE qu'il ne montre
ni ne garde, pour que les tuiles restent fermées. Le professeur pose ensuite les vrais
codes (coffre) :
  python outils/coffre.py code --id reseau5e-ev3
  python outils/chiffrer_corrige.py --id reseau5e-ev3-cor ...   (code du corrigé + tuile)

Lancer (Python 3.12) :
  python outils/cabler_reseau5e_ev3.py
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import coffre  # noqa: E402  (empreinte_code, nouveau_code)

RACINE = Path(__file__).resolve().parent.parent
INDEX = RACINE / "index.html"
GABARIT = Path(__file__).resolve().parent / "cablage_reseau5e_ev3" / "re3.js"
SRC = "Niveau%205/Organiser%20un%20r%C3%A9seau%20num%C3%A9rique/"
BUILD_AVANT = "2026-12-09c"
BUILD = "2026-12-10a"


def code_ferme(seq_id):
    """Empreinte d'un code jetable : la tuile reste fermée jusqu'à coffre.py."""
    return coffre.empreinte_code(seq_id, coffre.nouveau_code())


def remplacements():
    pages = (
        '    <!-- P2 5e — ÉVALUATION N°3 (iframe : Niveau 5/Organiser un réseau numérique/evaluation3_eleve.html) -->\n'
        '    <div id="pg-reseau5e-ev3" class="h">\n'
        '      <div class="phdr">\n'
        '        <button class="btnbk" onclick="goPage(\'pg-dash\')">&#x2190; Retour</button>\n'
        '        <h2 style="font-size:17px;font-weight:700">P2 &mdash; Évaluation n°3 (5e)</h2>\n'
        '      </div>\n'
        '      <p style="font-size:13px;color:var(--td);max-width:900px;margin:0 0 12px;line-height:1.6">\n'
        '        Évaluation <strong>individuelle notée sur 20</strong>, quatre exercices : relier le réseau du collège à Internet, les logiciels malveillants, trois incidents de sécurité, puis le cyberharcèlement.\n'
        '        Lis bien chaque consigne, puis envoie ta copie au professeur : une fois envoyée, elle peut être verrouillée.\n'
        '      </p>\n'
        '      <div class="prof-only" style="font-size:13px;color:var(--td);max-width:900px;margin:0 0 12px;line-height:1.6">\n'
        '        <p style="margin-bottom:8px">La copie part au tableau de bord <strong>pré-corrigée</strong> ; les points s\'ajustent question par question dans la copie (les réponses rédigées sont des propositions « à confirmer »).\n'
        '        La capsule est <strong>armée par défaut</strong> (onglet Verrous) : chaque copie rendue est verrouillée dès son envoi.</p>\n'
        '        <details style="background:#fff;border:1.5px solid var(--gb);border-radius:10px;padding:8px 12px" ontoggle="if(this.open)re3AdapteActualiser()">\n'
        '          <summary style="cursor:pointer;font-weight:700;color:var(--tx);min-height:32px">Version adaptée, élève par élève (choix et phrases à compléter, même barème)</summary>\n'
        '          <p style="margin-top:6px">Cocher l\'élève <strong>avant</strong> qu\'il commence : une copie commencée garde sa version. La copie, l\'impression et l\'export indiquent « version adaptée ».</p>\n'
        '          <div id="re3-adapte"></div>\n'
        '        </details>\n'
        '      </div>\n'
        '      <iframe id="reseau5e-ev3-frame" data-impression-pleine data-src="' + SRC + 'evaluation3_eleve.html" title="P2 — Évaluation n°3 (5e)"\n'
        '        style="width:100%;height:calc(100vh - 165px);min-height:560px;border:1px solid var(--gb);border-radius:12px;background:#F4F6F8"\n'
        '        loading="lazy"></iframe>\n'
        '    </div>\n'
        '\n'
        '    <div id="pg-reseau5e-ev3-cor" class="h">\n'
        '      <div class="phdr">\n'
        '        <button class="btnbk" onclick="goPage(\'pg-dash\')">&#x2190; Retour</button>\n'
        '        <h2 style="font-size:17px;font-weight:700">P2 &mdash; Corrigé de l\'évaluation n°3</h2>\n'
        '      </div>\n'
        '      <div style="max-width:920px">\n'
        '        <div class="p11x1-tools" data-nolecture>\n'
        '          <span class="p11x1-tools-lbl">&#x267F; Aides &agrave; la lecture</span>\n'
        '        </div>\n'
        '        <div class="card" style="border-left:5px solid var(--vt)">\n'
        '          <h3 style="color:var(--vt)">&#x1F4DA; Corrigé de l\'évaluation n°3 &mdash; 5<sup>e</sup></h3>\n'
        '          <p id="re3-cor-etat" style="font-size:13.5px;color:var(--td);margin:8px 0 12px"></p>\n'
        '          <div id="re3-cor-saisie" hidden style="margin-bottom:12px">\n'
        '            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">\n'
        '              <label for="re3-cor-code" style="font-size:13px;font-weight:600">Code du corrigé</label>\n'
        '              <input id="re3-cor-code" type="password" autocomplete="off" style="padding:8px 10px;border:2px solid var(--gb);border-radius:8px;font-size:14px"\n'
        '                onkeydown="if(event.key===\'Enter\')re3CorValiderSaisie()">\n'
        '              <button onclick="re3CorValiderSaisie()" style="padding:9px 16px;background:var(--vt);color:#fff;border:none;border-radius:8px;cursor:pointer;font-weight:700">Ouvrir</button>\n'
        '            </div>\n'
        '          </div>\n'
        '          <button id="re3-cor-print" hidden onclick="printReseauEv3Corrige()" style="padding:11px 20px;background:var(--vt);color:#fff;border:none;border-radius:8px;cursor:pointer;font-size:14px;font-weight:700;font-family:\'DM Sans\',sans-serif">&#x1F5A8;&#xFE0F; Imprimer le corrigé</button>\n'
        '          <div id="re3-cor-body" style="margin-top:20px"></div>\n'
        '        </div>\n'
        '      </div>\n'
        '    </div>\n'
        '\n'
    )
    seq = (
        '  {id:"reseau5e-ev3", cat:"eval", ordre:20.7, niveau:"5ème", titre:"P2 — Évaluation n°3 — Organiser un réseau numérique", '
        'desc:"Relier le réseau du collège à Internet, les logiciels malveillants, trois incidents de sécurité, le cyberharcèlement. '
        'Notée sur 20, corrigée automatiquement côté professeur. Aides dys intégrées.", couleur:"#5B34C7", code:"' + code_ferme("reseau5e-ev3") + '", open:true},\n'
        '  {id:"reseau5e-ev3-cor", cat:"eval", ordre:20.8, niveau:"5ème", titre:"P2 — Corrigé de l\'évaluation n°3", '
        'desc:"Corrigé détaillé. Code donné par le professeur quand toutes les classes sont passées.", couleur:"var(--vt)", code:"'
        + code_ferme("reseau5e-ev3-cor") + '", open:true},\n'
    )
    gopage = (
        '  if (pid === "pg-reseau5e-ev3") {\n'
        '    try {\n'
        '      if (user) localStorage.setItem("reseau5e-ev3_prefill", JSON.stringify({ id: user.id, p: user.p, n: user.n, c: user.c, ts: Date.now() }));\n'
        '    } catch (e) {}\n'
        '    var re3Ifr = document.getElementById("reseau5e-ev3-frame");\n'
        '    if (re3Ifr) re3Ifr.src = re3Ifr.getAttribute("data-src");\n'
        '    if (isProf || isCollegue) re3AdapteRendre();\n'
        '  }\n'
        '  if (pid === "pg-reseau5e-ev3-cor") re3CorOuvrir();\n'
    )
    evaluation = (
        '  /* P2 5e — Évaluation n°3 : grille sans réponse, clé lue dans le corrigé déchiffré.\n'
        '     Deux versions (standard, adaptée : fields._adapte), même barème sur 20.\n'
        '     Score du hasard (cases cochées au hasard) : ≈ 1,6/20 standard, ≈ 6,6/20 adaptée. */\n'
        '  "reseau5e-ev3": {\n'
        '    titre: "P2 5e — Évaluation n°3",\n'
        '    total: 20,\n'
        '    get manuel() { return !(RE3_COR && RE3_COR.cles); },\n'
        '    sections: [\n'
        '      { cle: "e1q1", label: "1.1 Schéma d\'architecture", max: 1.5 },\n'
        '      { cle: "e1q2", label: "1.2 Fonction des équipements", max: 1.5 },\n'
        '      { cle: "e1q3", label: "1.3 L\'appareil de la maison", max: 1 },\n'
        '      { cle: "e1q4", label: "1.4 Réseau numérique", max: 1 },\n'
        '      { cle: "e2q1", label: "2.1 Les deux malwares", max: 2 },\n'
        '      { cle: "e2q2", label: "2.2 Logiciel de sécurité", max: 1 },\n'
        '      { cle: "e2q3", label: "2.3 Précaution", max: 1 },\n'
        '      { cle: "e3A", label: "3 Incident A", max: 2 },\n'
        '      { cle: "e3B", label: "3 Incident B", max: 2 },\n'
        '      { cle: "e3C", label: "3 Incident C", max: 2 },\n'
        '      { cle: "e4q1", label: "4.1 Formes de cyberharcèlement", max: 1 },\n'
        '      { cle: "e4q2", label: "4.2 La loi", max: 1 },\n'
        '      { cle: "e4q3", label: "4.3 Conseils à Léo", max: 2 },\n'
        '      { cle: "e4q4", label: "4.4 Règle d\'or", max: 1 }\n'
        '    ],\n'
        '    corriger: function (f) { return RE3.corriger(f || {}, RE3_COR && RE3_COR.cles); },\n'
        '    appreciation: function (pts, note) {\n'
        '      var mention = note >= 18 ? "Excellent travail" : note >= 15 ? "Très bon travail"\n'
        '                  : note >= 12 ? "Bon travail" : note >= 8 ? "Travail à consolider" : "Des progrès sont nécessaires";\n'
        '      var s = function (ks) { return ks.reduce(function (t, k) { return t + (Number(pts[k]) || 0); }, 0); }, faibles = [];\n'
        '      if (s(["e1q1", "e1q2", "e1q3", "e1q4"]) < 3) faibles.push("les équipements qui relient le réseau local à Internet");\n'
        '      if (s(["e2q1", "e2q2", "e2q3"]) < 2.5) faibles.push("les logiciels malveillants et l\'antivirus");\n'
        '      if (s(["e3A", "e3B", "e3C"]) < 3.5) faibles.push("le diagnostic d\'un incident de cybersécurité");\n'
        '      if (s(["e4q1", "e4q2", "e4q3", "e4q4"]) < 3) faibles.push("les bons réflexes face au cyberharcèlement");\n'
        '      return mention + " — " + fmtPts(note) + "/20. " + (faibles.length ? "À revoir : " + faibles.join(", ") + "."\n'
        '                                                                        : "Le réseau, sa sécurité et les bons réflexes numériques sont maîtrisés.");\n'
        '    }\n'
        '  },\n'
        '\n'
    )
    modal = (
        '  } else if (sub.cap === "reseau5e-ev3") {\n'
        '    if (mh3) mh3.textContent = "P2 5e — Évaluation n°3 — copie de l\'élève" + (re3EstAdaptee(sub) ? " (version adaptée)" : "");\n'
        '    document.getElementById("mrep").innerHTML = re3TeteCopie(sub) + buildEvalModalHTML(sub) + (EVALUATIONS["reseau5e-ev3"].manuel\n'
        '      ? \'<p style="margin-top:12px;padding:10px 14px;background:#FFF8E1;border-left:4px solid #C55A11;border-radius:0 8px 8px 0;font-size:13px">Pour corriger cette copie, ouvre d\\\'abord la tuile « P2 — Corrigé de l\\\'évaluation n°3 » avec son code.</p>\'\n'
        '      : buildEvalTeacherPanel(sub));\n'
        '    document.getElementById("mscore").textContent = texteNoteEval(sub)\n'
        '      + " — " + (sub.score!==undefined?sub.score:0) + "/" + (sub.qcmTot||27) + " réponses"\n'
        '      + " — Statut : " + (FICHE_STATUTS[sub.status] || sub.status);\n'
    )
    csv = (
        '  if (cap === "reseau5e-ev3") {\n'
        '    /* Version de la copie, puis les points retenus (ou proposés) par section. */\n'
        '    var re3S = EVALUATIONS["reseau5e-ev3"].sections;\n'
        '    return {\n'
        '      headers: ["Eleve","Classe","Date","Statut","Version"].concat(re3S.map(function (s) { return s.label; })),\n'
        '      rows: filtered.map(function (x) {\n'
        '        var p = x.adjustedPts || EVALUATIONS["reseau5e-ev3"].corriger(x.fields || {}).points;\n'
        '        return [x.ename, x.ecls, dateOf(x), statutFr(x.status), re3EstAdaptee(x) ? "adaptée" : "standard"]\n'
        '          .concat(re3S.map(function (s) { return p[s.cle] == null ? "" : p[s.cle]; }));\n'
        '      })\n'
        '    };\n'
        '  }\n'
    )
    racines_avant = '#pg-p11-ex1, #pg-p11-ex2, #pg-p12-ex1, #pg-p12-ex2, #pg-p12-act2, #pg-p12-act3, #pg-reseau5e-ev1-cor"'
    racines_apres = '#pg-p11-ex1, #pg-p11-ex2, #pg-p12-ex1, #pg-p12-ex2, #pg-p12-act2, #pg-p12-act3, #pg-reseau5e-ev1-cor, #pg-reseau5e-ev3-cor"'
    return [
        # Filtre « capsule » du tableau des soumissions
        ('            <option value="reseau5e-ev1">P2 5e &mdash; &Eacute;valuation n&deg;1</option>\n', "après",
         '            <option value="reseau5e-ev3">P2 5e &mdash; &Eacute;valuation n&deg;3</option>\n'),
        # Pages élève et corrigé
        ('    <!-- RÉSEAU 5e — CAPSULE P2 (activité embarquée depuis le dépôt reseau-5e) -->\n', "avant", pages),
        # SEQUENCES_DEF
        ('  {id:"reseau5e-ev1-cor", cat:"eval", ordre:20.6,', "après_ligne", seq),
        # Préchargement du corrigé en session professeur
        ('  try { re1CorPrecharger(); } catch (e) {}\n', "après", '  try { re3CorPrecharger(); } catch (e) {}\n'),
        # goPage
        ('  if (pid === "pg-reseau5e-ev1-cor") re1CorOuvrir();\n', "après", gopage),
        # Badges
        ('|| s.id === "reseau5e-ev1-cor" ||', "remplacer", '|| s.id === "reseau5e-ev1-cor" || s.id === "reseau5e-ev3-cor" ||'),
        ('|| s.id === "reseau5e-ev1" || s.id === "p11-eval1"', "remplacer", '|| s.id === "reseau5e-ev1" || s.id === "reseau5e-ev3" || s.id === "p11-eval1"'),
        # clickAction
        ('      else if (s.id === "reseau5e-ev1-cor") clickAction = "onclick=\\"goPage(\'pg-reseau5e-ev1-cor\')\\"";\n', "après",
         '      else if (s.id === "reseau5e-ev3")     clickAction = "onclick=\\"goPage(\'pg-reseau5e-ev3\')\\"";\n'
         '      else if (s.id === "reseau5e-ev3-cor") clickAction = "onclick=\\"goPage(\'pg-reseau5e-ev3-cor\')\\"";\n'),
        # Code de tuile saisi : il ouvre aussi le corrigé, sans seconde saisie
        ('    if (pendingSeq === P2E_COR_ID) p2eRetenirCode(entered);\n', "après", '    if (pendingSeq === RE3_COR_ID) re3RetenirCode(entered);\n'),
        # pendingSeq
        ('    else if (pendingSeq === "reseau5e-ev1-cor") goPage("pg-reseau5e-ev1-cor");\n', "après",
         '    else if (pendingSeq === "reseau5e-ev3") goPage("pg-reseau5e-ev3");\n'
         '    else if (pendingSeq === "reseau5e-ev3-cor") goPage("pg-reseau5e-ev3-cor");\n'),
        # Module RE3 (gabarit), après le module RE1
        ("/* ── Copie de l'élève, annotée si le corrigé est déchiffré ── */\n", "avant", GABARIT.read_text(encoding="utf-8") + "\n"),
        # Grille EVALUATIONS
        ('  /* P2 5e — Exercices réseau : corrigés par exercices_reseau_corr.js (RXO), source\n', "avant", evaluation),
        # openModal : AVANT EVALUATIONS[sub.cap] (règle 6)
        ('  } else if (EVALUATIONS[sub.cap]) {\n    var evd = EVALUATIONS[sub.cap];\n', "avant", modal),
        # Impression
        ('  "reseau5e-ev1":"P2 5e — Évaluation n°1",\n', "après", '  "reseau5e-ev3":"P2 5e — Évaluation n°3",\n'),
        ('|| sub.cap === "reseau5e-ev1" || sub.cap === "reseau5e-exo"', "remplacer",
         '|| sub.cap === "reseau5e-ev1" || sub.cap === "reseau5e-ev3" || sub.cap === "reseau5e-exo"'),
        ('  /* Placé APRÈS les rendus propres à chaque capsule : une capsule qui a le sien\n', "avant",
         '  if (sub.cap === "reseau5e-ev3")    return re3TeteCopie(sub) + buildEvalModalHTML(sub);\n'),
        # Export CSV
        ('  if (cap === "eclairage5e") {\n    /* Non notée', "avant", csv),
        # Capsule armée par défaut
        ('var CAPS_ARMEES_PAR_DEFAUT = ["p11-eval2", "p11-eval2-ratt", "reseau5e-ev1"];', "remplacer",
         'var CAPS_ARMEES_PAR_DEFAUT = ["p11-eval2", "p11-eval2-ratt", "reseau5e-ev1", "reseau5e-ev3"];'),
        # Aménagements dys du corrigé
        ('racine:"' + racines_avant + ', fonts:', "remplacer", 'racine:"' + racines_apres + ', fonts:'),
        ('racine:"' + racines_avant + ', hote:', "remplacer", 'racine:"' + racines_apres + ', hote:'),
        # Marqueur de version
        ('build ' + BUILD_AVANT + '</span>', "remplacer", 'build ' + BUILD + '</span>'),
    ]


def crlf(s):
    return s.replace("\r\n", "\n").replace("\n", "\r\n").encode("utf-8")


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    brut = INDEX.read_bytes()
    if b"reseau5e-ev3" in brut or b"RE3_" in brut:
        sys.exit("reseau5e-ev3 est déjà câblé : rien n'est écrit")
    nb_crlf = brut.count(b"\r\n")
    faits = []
    for ancre, mode, frag in remplacements():
        a = crlf(ancre)
        n = brut.count(a)
        if n != 1:
            sys.exit(f"ancre trouvée {n} fois (1 attendue) : {ancre.strip()[:90]} — rien n'est écrit")
        f = crlf(frag)
        if mode == "après":
            brut = brut.replace(a, a + f)
        elif mode == "avant":
            brut = brut.replace(a, f + a)
        elif mode == "remplacer":
            brut = brut.replace(a, f)
        elif mode == "après_ligne":
            i = brut.index(a)
            fin = brut.index(b"\r\n", i) + 2
            brut = brut[:fin] + f + brut[fin:]
        else:
            sys.exit("mode inconnu : " + mode)
        faits.append(f"  {mode:<11} {ancre.strip().splitlines()[0][:86]}")
    if b"\n" in brut.replace(b"\r\n", b""):
        sys.exit("une fin de ligne LF seule apparaîtrait : rien n'est écrit")
    INDEX.write_bytes(brut)
    print("Points de câblage modifiés :")
    print("\n".join(faits))
    print(f"index.html câblé : {brut.count(b'reseau5e-ev3')} occurrences de reseau5e-ev3, "
          f"{brut.count(b'\r\n') - nb_crlf} lignes ajoutées, build {BUILD}")


if __name__ == "__main__":
    main()
