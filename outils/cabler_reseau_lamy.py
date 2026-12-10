"""Câble la capsule « Projet 1 — Le réseau de la maison LAMY » (reseau-lamy, 5e) dans index.html.

Capsule formative SANS envoi (aucune copie, aucun avancement : sauvegarde dans le navigateur et par
fichier) : modèle mila5e (ancres extraites par grep, règle 6), réduites au nécessaire :
  1. page pg-reseau-lamy + iframe ............ avant « <!-- REMÉDIATION HUB --> »
  2. SEQUENCES_DEF (cat act, ordre 23 = séquence P2, horsBilan, sans code) après batiment5e-syn
  3. goPage : chargement de l'iframe .......... avant pg-mila5e
  4. clickAction ............................. après mila5e
  5. pendingSeq .............................. après mila5e
  6. marqueur build
Refuse d'écrire si une ancre manque ou si la capsule est déjà câblée. CRLF préservé.

  python outils/cabler_reseau_lamy.py <build-avant> <build-après>     (ex. 2026-12-10a 2026-12-10b)
"""
import sys
from pathlib import Path

INDEX = Path(__file__).resolve().parent.parent / "index.html"
AVANT, APRES = ("build " + sys.argv[1]).encode(), ("build " + sys.argv[2]).encode()


def crlf(s):
    return s.replace("\r\n", "\n").replace("\n", "\r\n").encode("utf-8")


def inserer(t, ancre, bloc, apres=False, nom=""):
    a = crlf(ancre)
    if t.count(a) != 1:
        raise SystemExit("Ancre introuvable ou multiple (%d) : %s — rien n'est écrit." % (t.count(a), nom))
    i = t.index(a)
    if apres:
        fin = t.index(b"\r\n", i) + 2
        return t[:fin] + crlf(bloc) + t[fin:]
    return t[:i] + crlf(bloc) + t[i:]


t = INDEX.read_bytes()
if b"pg-reseau-lamy" in t:
    raise SystemExit("La capsule reseau-lamy est déjà câblée — rien n'est écrit.")

PAGE = """    <!-- RÉSEAU DE LA MAISON LAMY 5e — PROJET 1 ÉTAPE 4 (simulateur, iframe : Niveau 5/Projet 1/reseau-lamy/reseau_lamy.html) -->
    <div id="pg-reseau-lamy" class="h">
      <div class="phdr">
        <button class="btnbk" onclick="goPage('pg-dash')">&#x2190; Retour</button>
        <h2 style="font-size:17px;font-weight:700">Projet 1 &mdash; Le r&eacute;seau de la maison LAMY</h2>
      </div>
      <p style="font-size:13px;color:var(--td);max-width:900px;margin:0 0 12px;line-height:1.6">
        En <strong>bin&ocirc;me</strong> : posez le mat&eacute;riel r&eacute;seau, reliez chaque appareil, s&eacute;curisez le r&eacute;seau, puis testez l'installation et visitez la maison en 3D. Rien n'est envoy&eacute; : pensez &agrave; <strong>&laquo;&nbsp;Enregistrer&nbsp;&raquo;</strong> votre progression avant de partir.
      </p>
      <iframe id="reseau-lamy-frame" data-src="Niveau%205/Projet%201/reseau-lamy/reseau_lamy.html" title="Projet 1 — Le réseau de la maison LAMY (5e)" allow="fullscreen" allowfullscreen
        style="width:100%;height:calc(100vh - 165px);min-height:620px;border:1px solid var(--gb);border-radius:12px;background:#f4f1ea"
        loading="lazy"></iframe>
    </div>

"""
SEQ = """  {id:"reseau-lamy", cat:"act", horsBilan:true, ordre:23, niveau:"5ème", titre:"Projet 1 — Le réseau de la maison LAMY", desc:"Étape 4 du projet : implanter le réseau de la maison rénovée (box, commutateur, prises RJ45, répéteurs Wi-Fi), choisir et justifier chaque liaison, sécuriser, puis tester jusqu'au scénario de l'ascenseur appelé depuis la tablette. En binôme, sans note. Visite 3D et aides dys intégrées.", couleur:"#2B5797", open:true},
"""
GOPAGE = """  if (pid === "pg-reseau-lamy") {
    var rlIfr = document.getElementById("reseau-lamy-frame");
    if (rlIfr && !rlIfr.getAttribute("src")) rlIfr.src = rlIfr.getAttribute("data-src");
  }
"""
CLIC = """      else if (s.id === "reseau-lamy") clickAction = "onclick=\\"goPage('pg-reseau-lamy')\\"";
"""
PEND = """    else if (pendingSeq === "reseau-lamy") goPage("pg-reseau-lamy");
"""
t = inserer(t, "    <!-- REMÉDIATION HUB -->", PAGE, nom="page")
t = inserer(t, '  {id:"batiment5e-syn", cat:"syn"', SEQ, apres=True, nom="SEQUENCES_DEF")
t = inserer(t, '  if (pid === "pg-mila5e") {', GOPAGE, nom="goPage")
t = inserer(t, '      else if (s.id === "mila5e") clickAction', CLIC, apres=True, nom="clickAction")
t = inserer(t, '    else if (pendingSeq === "mila5e") goPage("pg-mila5e");', PEND, apres=True, nom="pendingSeq")
if t.count(AVANT) != 1:
    raise SystemExit("Marqueur %s introuvable ou multiple — rien n'est écrit." % AVANT.decode())
t = t.replace(AVANT, APRES)
if t.count(b"\n") != t.count(b"\r\n"):
    raise SystemExit("Fin de ligne LF détectée — rien n'est écrit.")
INDEX.write_bytes(t)
print("Câblé : reseau-lamy ;", APRES.decode())
