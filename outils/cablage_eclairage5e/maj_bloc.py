"""Reporte dans index.html une modification du gabarit outils/cablage_eclairage5e/bloc.js.

Le bloc JS de la capsule P3 5e (eclairage5e) vit dans index.html, copié depuis ce gabarit.
Après avoir modifié bloc.js : lancer ce script AVANT de committer bloc.js. Il cherche dans
index.html le bloc tel qu'il est dans git (révision donnée, HEAD par défaut), exige qu'il y
soit exactement une fois, et le remplace par le gabarit modifié (en CRLF). Sinon il refuse
d'écrire : index.html a été modifié à la main, à réconcilier d'abord.

Usage : python outils/cablage_eclairage5e/maj_bloc.py [révision]
"""
import subprocess
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parents[2]
INDEX = RACINE / "index.html"
GABARIT = "outils/cablage_eclairage5e/bloc.js"


def crlf(s):
    return s.replace("\r\n", "\n").replace("\n", "\r\n").encode("utf-8")


def main():
    rev = sys.argv[1] if len(sys.argv) > 1 else "HEAD"
    ancien = subprocess.run(["git", "show", rev + ":" + GABARIT], cwd=RACINE, capture_output=True, check=True).stdout.decode("utf-8")
    nouveau = (RACINE / GABARIT).read_text(encoding="utf-8")
    t = INDEX.read_bytes()
    a, n = crlf(ancien), crlf(nouveau)
    if a == n:
        raise SystemExit("bloc.js identique à " + rev + " : rien à reporter.")
    if t.count(a) != 1:
        raise SystemExit("Le bloc de %s figure %d fois dans index.html (1 attendu) : rien n'est écrit." % (rev, t.count(a)))
    t = t.replace(a, n)
    if t.count(b"\n") != t.count(b"\r\n"):
        raise SystemExit("Une ligne a perdu son CR : rien n'est écrit.")
    INDEX.write_bytes(t)
    print("index.html : bloc eclairage5e mis à jour (%d -> %d octets)." % (len(a), len(n)))


if __name__ == "__main__":
    main()
