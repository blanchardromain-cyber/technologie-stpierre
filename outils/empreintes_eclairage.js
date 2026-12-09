/* Génère « Niveau 5/Scénariser un éclairage/eclairage_empreintes.js » depuis la clé
   hors dépôt (eclairage.cles.json) et les définitions du contenu.
   Usage : node outils/empreintes_eclairage.js "<chemin de eclairage.cles.json>"
   La normalisation est celle de eclairage_logique.js (une seule implémentation).
   Le fichier produit ne contient que des sels et des empreintes. */
"use strict";
const fs = require("fs");
const path = require("path");
const DOSSIER = path.join(__dirname, "..", "Niveau 5", "Scénariser un éclairage");
const ECL = require(path.join(DOSSIER, "eclairage_logique.js"));
const CONTENU = require(path.join(DOSSIER, "eclairage_contenu.js"));

const chemin = process.argv[2];
if (!chemin || !fs.existsSync(chemin)) {
  console.error("Clé introuvable. Usage : node outils/empreintes_eclairage.js \"<chemin de eclairage.cles.json>\"");
  process.exit(1);
}
const CLE = JSON.parse(fs.readFileSync(chemin, "utf8"));

(async () => {
  const sortie = {};
  const manquantes = [];
  for (const def of CONTENU.etapes) {
    if (!def.cases && !def.ensemble) continue;
    const cle = CLE[def.id];
    if (!cle) { manquantes.push(def.id); continue; }
    if (!def.ensemble) {
      const ids = def.cases.map((c) => c.id);
      Object.keys(cle.rep).forEach((k) => { if (!ids.includes(k)) throw new Error(def.id + " : case inconnue dans la clé : " + k); });
      def.cases.forEach((c) => {
        const valeurs = (c.options || []).map(ECL.valeur);
        if (!valeurs.includes(cle.rep[c.id])) throw new Error(def.id + " : la réponse de " + c.id + " n'est pas une option proposée");
      });
    }
    sortie[def.id] = await ECL.fabriquer(def, cle);
    const v = await ECL.verifier(def, cle.rep, sortie[def.id]);
    if (!v.ok) throw new Error(def.id + " : la réponse de référence ne passe pas (" + v.fausses.join(",") + ")");
  }
  if (manquantes.length) { console.error("Étapes sans clé : " + manquantes.join(", ")); process.exit(1); }
  const corps = "/* GÉNÉRÉ par outils/empreintes_eclairage.js — ne pas modifier à la main.\n"
    + "   Empreintes SHA-256(sel + \":\" + forme canonique), tronquées : aucune réponse en clair. */\n"
    + "window.ECL_EMPREINTES = " + JSON.stringify(sortie, null, 1) + ";\n";
  const cible = path.join(DOSSIER, "eclairage_empreintes.js");
  fs.writeFileSync(cible, corps.replace(/\r?\n/g, "\r\n"));
  console.log("Écrit : " + cible + " (" + Object.keys(sortie).length + " étapes)");
})().catch((e) => { console.error("ÉCHEC : " + e.message); process.exit(1); });
