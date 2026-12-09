"""Codes de classe de la capsule eclairage5e (accès sans compte, par lien direct).

Écrit les EMPREINTES dans ECLAIRAGE_CONFIG.codesClasses (eclairage_eleve.html, règle 8) et
les codes en clair dans un fichier hors dépôt. La liste des classes est un argument : rien
n'est codé en dur. Refuse d'écrire si l'ancre manque ; CRLF préservé.

  python outils/codes_classes_eclairage.py <fichier-codes.txt> 5A 5B 5C 5D 5E 5F 5G
"""
import base64
import hashlib
import json
import re
import secrets
import sys
from pathlib import Path

PAGE = Path(__file__).resolve().parent.parent / "Niveau 5" / "Scénariser un éclairage" / "eclairage_eleve.html"
CAP = "eclairage5e"
CONSONNES, VOYELLES = "bdfgkmnprstvz", "aeiou"


def nouveau_code():
    syl = "".join(secrets.choice(CONSONNES) + secrets.choice(VOYELLES) for _ in range(3))
    return syl.upper() + "%02d" % secrets.randbelow(100)


def empreinte_code(seq_id, code):
    """= empreinteCode() de la capsule : PBKDF2-SHA256, sel « stp-techno:code: » + seqId, 100 000 itérations."""
    h = hashlib.pbkdf2_hmac("sha256", code.upper().encode(), ("stp-techno:code:" + seq_id).encode(), 100000, 32)
    return "#" + base64.b64encode(h).decode()


def main():
    if len(sys.argv) < 3:
        raise SystemExit(__doc__)
    sortie, classes = Path(sys.argv[1]), [c.strip().upper() for c in sys.argv[2:]]
    if any(not re.fullmatch(r"[0-9][A-Z]", c) for c in classes):
        raise SystemExit("Classe invalide (attendu : 5A, 5B…) — rien n'est écrit.")
    t = PAGE.read_bytes()
    m = re.search(rb"  codesClasses: \{[^\r\n]*\}\r\n", t)
    if not m:
        raise SystemExit("Ancre « codesClasses » introuvable dans eclairage_eleve.html — rien n'est écrit.")
    codes, emps = {}, {}
    for c in classes:
        code = nouveau_code()
        while code in codes.values() or re.search(code.encode(), t, re.I):
            code = nouveau_code()
        codes[c], emps[c] = code, empreinte_code(CAP + ":" + c, code)
    ligne = ("  codesClasses: " + json.dumps(emps, separators=(", ", ":")) + "\r\n").encode("utf-8")
    t = t[:m.start()] + ligne + t[m.end():]
    if any(re.search(code.encode(), t, re.I) for code in codes.values()):
        raise SystemExit("Contrôle final en échec : un code apparaît en clair — rien n'est écrit.")
    if t.count(b"\n") != t.count(b"\r\n"):
        raise SystemExit("Contrôle final en échec : une ligne a perdu son CR — rien n'est écrit.")
    PAGE.write_bytes(t)
    sortie.parent.mkdir(parents=True, exist_ok=True)
    sortie.write_text("Codes de classe de la capsule « P3 — Scénariser l'éclairage » (accès sans compte, lien direct) :\n"
                      + "".join("  %s : %s\n" % (c, codes[c]) for c in classes), encoding="utf-8")
    print("%d codes de classe : empreintes dans la page, codes en clair dans %s" % (len(classes), sortie))


if __name__ == "__main__":
    main()
