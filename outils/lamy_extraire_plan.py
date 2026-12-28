"""Extrait le plan 2D de la maison LAMY rénovée pour le simulateur réseau (cahier des charges §16.1).

Une seule source : le Home.xml du .sh3d modifié. Écrit maison_plan.js (mètres, y vers le bas comme
Sweet Home 3D) : niveaux, pièces à sol visible, murs (marqués extérieurs), portes, fenêtres, arrivée
de la fibre, appareils pré-placés (appareils.json).

  python outils/lamy_extraire_plan.py "Niveau 5/Projet 1/reseau-lamy/source/Maison_Lamy_renovee.sh3d" \
      "Niveau 5/Projet 1/reseau-lamy/source/appareils.json" "Niveau 5/Projet 1/reseau-lamy/maison_plan.js"
"""
import json
import math
import sys
import zipfile
import xml.etree.ElementTree as ET

SH3D, APP, SORTIE = sys.argv[1:4]
root = ET.fromstring(zipfile.ZipFile(SH3D).read("Home.xml"))
F = lambda e, k, d=0.0: float(e.get(k)) if e.get(k) is not None else d
m = lambda v: round(v / 100, 3)

niveaux = [{"id": l.get("id"), "nom": l.get("name"), "elevation": m(F(l, "elevation"))}
           for l in root.iter("level") if l.get("name") != "Toit"]
ids = {n["id"] for n in niveaux}

pieces = []
for r in root.iter("room"):
    if r.get("level") not in ids or r.get("floorVisible") == "false" or not r.get("name"):
        continue
    if r.get("name").startswith("Toit"):
        continue
    poly = [[m(F(p, "x")), m(F(p, "y"))] for p in r.findall("point")]
    pieces.append({"id": "p%d" % len(pieces), "nom": r.get("name"), "niveau": r.get("level"), "poly": poly})


def dans(x, y, poly):
    c = False
    for i in range(len(poly)):
        (x1, y1), (x2, y2) = poly[i], poly[i - 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            c = not c
    return c


murs = []
for w in root.iter("wall"):
    if w.get("level") not in ids:
        continue
    x1, y1, x2, y2 = (m(F(w, k)) for k in ("xStart", "yStart", "xEnd", "yEnd"))
    ep = m(F(w, "thickness"))
    L = ((x2 - x1) ** 2 + (y2 - y1) ** 2) ** 0.5
    if L < 0.01:
        continue
    nx, ny = -(y2 - y1) / L, (x2 - x1) / L
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2
    cotes = [any(dans(mx + s * nx * (ep / 2 + 0.3), my + s * ny * (ep / 2 + 0.3), p["poly"])
                 for p in pieces if p["niveau"] == w.get("level")) for s in (1, -1)]
    murs.append({"niveau": w.get("level"), "a": [x1, y1], "b": [x2, y2], "ep": ep, "exterieur": not all(cotes),
                 "hauteur": m(F(w, "height", 250))})

portes, fenetres = [], []
for d in root.iter("doorOrWindow"):
    if d.get("level") not in ids:
        continue
    o = {"niveau": d.get("level"), "x": m(F(d, "x")), "y": m(F(d, "y")), "l": m(F(d, "width")),
         "angle": round(F(d, "angle"), 4), "nom": d.get("name")}
    (portes if "orte" in d.get("name", "") else fenetres).append(o)

# Le modèle « Porte ouverte » comprend le battant : son centre tombe à 33 cm du mur. On ramène la porte sur le mur
# qu'elle traverse, sinon le plan la dessine au milieu de la pièce et le mur reste plein dans la visite.
for o in portes:
    ux, uy = math.cos(o["angle"]), math.sin(o["angle"])
    proches = []
    for w in murs:
        (x1, y1), (x2, y2) = w["a"], w["b"]
        L = math.hypot(x2 - x1, y2 - y1)
        vx, vy = (x2 - x1) / L, (y2 - y1) / L
        t, d = (o["x"] - x1) * vx + (o["y"] - y1) * vy, (o["x"] - x1) * -vy + (o["y"] - y1) * vx
        if w["niveau"] == o["niveau"] and abs(ux * vy - uy * vx) < 0.1 and 0 <= t <= L:
            proches.append((abs(d), w["ep"], x1 + t * vx, y1 + t * vy))
    if proches and 0.2 < min(proches)[0] < 0.4:
        _, _, o["x"], o["y"] = min(proches)
        o["x"], o["y"] = round(o["x"], 3), round(o["y"], 3)
        print("porte ramenée sur son mur :", o["nom"], o["niveau"], o["x"], o["y"])

A = json.load(open(APP, encoding="utf-8"))
def pt(a):
    return {k: (m(v) if k in ("x", "y", "z") else v) for k, v in a.items()}
appareils = []
for a in A["appareils"]:
    b = pt(a)
    if "fenetre" in a:
        b["x"], b["y"] = m(a["fenetre"][0]), m(a["fenetre"][1])
    appareils.append(b)
if not all("x" in a for a in appareils if a["id"] != "tablette"):
    raise SystemExit("appareil sans position")
for a in appareils:
    if a["id"] == "tv":
        tv = next(e for e in root.iter("pieceOfFurniture") if e.get("name") == "Ecran plat")
        a["x"], a["y"] = m(F(tv, "x")), m(F(tv, "y"))

plan = {"source": "Maison_Lamy_renovee.sh3d (Sweet Home 3D, maison d'exemple E. et V. Puybaret, CC BY)",
        "niveaux": niveaux, "pieces": pieces, "murs": murs, "portes": portes, "fenetres": fenetres,
        "fibre": pt(A["fibre"]), "appareils": appareils, "fauteuil": pt(A["fauteuil"])}
js = ("/* Généré par outils/lamy_extraire_plan.py — ne pas modifier à la main. */\n"
      "var LAMY_PLAN = " + json.dumps(plan, ensure_ascii=False, separators=(",", ":")) + ";\n"
      "if (typeof module !== \"undefined\") module.exports = LAMY_PLAN;\n")
open(SORTIE, "w", encoding="utf-8", newline="\n").write(js)
print("plan écrit :", len(pieces), "pièces,", len(murs), "murs,", len(portes), "portes,", len(fenetres), "fenêtres,",
      len(appareils), "appareils")
