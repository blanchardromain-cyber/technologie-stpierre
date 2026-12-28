/* Simulateur « Réseau de la maison LAMY » — visite 3D (three.js 0.170, chargé par importmap).
   Facultative : sans WebGL, la page reste utilisable et le scénario se lit en étapes (lamy_ui.js).
   Repère : plan (x, y vers le bas, mètres) → three (x, hauteur, z = y). Étage à 2,62 m. */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const P = window.LAMY_PLAN, L = window.LAMY, SC = window.LAMY_SCENARIOS.formatif;
const $ = (id) => document.getElementById(id);
const H = { level0: 0, level1: 2.62 }, OEIL = 1.10, RAYON = 0.3, VITESSE = 1.4, ROT = 1.8;
const GAINE = { x0: 11.82, x1: 13.83, y0: 2.16, y1: 4.16, porteX: 11.77, porteY: [2.71, 3.61] };
const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;

function webglDispo() { try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; } }

let renderer, scene, cam, orbit, maison, cabine = [], materielGroupe, horloge = new THREE.Clock();
let mode = "ensemble", actif = false, charge = null;   // mode : ensemble, fauteuil ou effet (vue posée sur l'appareil commandé)
const fauteuil = { niveau: "level0", x: -1.0, y: 6.9, cap: Math.PI };   // cap : direction du regard dans le plan
let cabineNiveau = "level1", cabineAnim = null, touches = {}, appui = {}, elan = { v: 0, r: 0 }, glisse = null, scenarioEnCours = false, arretScenario = false;   // la cabine attend à l'étage

/* Meubles de la maison d'origine qui, depuis la rénovation, traversent la gaine de l'ascenseur ou flottent entre
   deux niveaux (relevé du 18/12/2026 : boîtes englobantes contre les murs du plan). Masqués à l'affichage.
   Noms sans espace, point ni « _ » : GLTFLoader remplace les espaces par « _ » et retire les points. */
const INTRUS = ["MeublesRez-de-chaussée|Suspension003", "MeublesRez-de-chaussée|Appliquemurale002",
  "MeublesÉtage|Tablecarrée005", "MeublesÉtage|Lampedebureau003"];
const aide = (t) => { $("visite-aide").textContent = t; };
const nomCourt = (n) => n.replace(/[ _.]/g, "");

/* ── Collisions : murs du niveau, ouverts aux portes d'au moins 0,80 m ─── */
const MURS = { level0: [], level1: [] };
function preparerMurs() {
  for (const m of P.murs) {
    if (!MURS[m.niveau]) continue;
    const ax = m.a[0], ay = m.a[1], dx = m.b[0] - ax, dy = m.b[1] - ay, l = Math.hypot(dx, dy);
    let coupes = [];
    for (const p of P.portes) {
      if (p.niveau !== m.niveau || p.l < 0.8) continue;
      const ux = dx / l, uy = dy / l, px = p.x - ax, py = p.y - ay;
      const t = px * ux + py * uy, d = Math.abs(px * uy - py * ux);
      if (d > m.ep / 2 + 0.2 || t < -0.3 || t > l + 0.3) continue;
      if (Math.abs(Math.sin(p.angle - Math.atan2(dy, dx))) > 0.3) continue;
      coupes.push([(t - p.l / 2) / l, (t + p.l / 2) / l, p.nom === "Porte palière ascenseur"]);
    }
    coupes.sort((a, b) => a[0] - b[0]);
    let t0 = 0;
    for (const [c0, c1, palier] of coupes) {
      if (c0 > t0) MURS[m.niveau].push({ a: [ax + dx * t0, ay + dy * t0], b: [ax + dx * c0, ay + dy * c0], ep: m.ep });
      if (palier) MURS[m.niveau].push({ a: [ax + dx * c0, ay + dy * c0], b: [ax + dx * c1, ay + dy * c1], ep: m.ep, palier: true });
      t0 = Math.max(t0, c1);
    }
    if (t0 < 1) MURS[m.niveau].push({ a: [ax + dx * t0, ay + dy * t0], b: [m.b[0], m.b[1]], ep: m.ep });
  }
}
function distSeg(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)) : 0;
  return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
}
function libre(niveau, x, y) {
  return !MURS[niveau].some((m) => (!m.palier || cabineNiveau !== niveau || cabineAnim) && distSeg(x, y, m.a, m.b) < m.ep / 2 + RAYON);
}
function dansCabine(x, y) { return x > GAINE.x0 && x < GAINE.x1 && y > GAINE.y0 && y < GAINE.y1; }

/* ── Scène ──────────────────────────────────────────────────────────────── */
function etiquette(texte) {
  const c = document.createElement("canvas"), g = c.getContext("2d"); g.font = "600 34px Segoe UI, sans-serif";
  const w = Math.ceil(g.measureText(texte).width) + 28; c.width = w; c.height = 54;
  g.fillStyle = "rgba(255,255,255,.92)"; g.fillRect(0, 0, w, 54); g.strokeStyle = "#1d232b"; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, 51);
  g.fillStyle = "#1d232b"; g.font = "600 34px Segoe UI, sans-serif"; g.textBaseline = "middle"; g.fillText(texte, 14, 28);
  // taille fixe à l'écran (lisible de loin comme de près)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, sizeAttenuation: false, toneMapped: false, transparent: true }));
  s.userData.rapport = w / 54; s.renderOrder = 10; return s;
}
/* Étiquettes : 24 pixels de haut quelle que soit la taille de la vue. En vue d'ensemble, celles qui se chevauchent sont
   décalées vers le haut ; dans la maison, seules celles de la pièce où l'on se trouve sont affichées (elles se voyaient à travers les murs). */
const etiquettes = [];
function rangerEtiquettes() {
  const v = $("visite-vue"), lv = v.clientWidth, hv = v.clientHeight, HAUT = 24; if (!hv) return;
  const montrees = $("v-etiquettes").checked, sansEtage = $("v-sans-etage").checked, ech = HAUT * Math.tan(cam.fov * Math.PI / 360) / (hv / 2);
  const ici = mode === "ensemble" ? null : pieceCamera(), niv = cam.position.y > 2.62 ? "level1" : "level0", p = new THREE.Vector3(), places = [];
  etiquettes.map((e) => { p.copy(e.position).project(cam); return { e, x: (p.x + 1) / 2 * lv, y: (1 - p.y) / 2 * hv, z: p.z }; })
    .sort((a, b) => b.y - a.y).forEach(({ e, x, y, z }) => {
      const d = e.userData; e.visible = montrees && z < 1 && (mode === "ensemble" ? !(sansEtage && d.niveau === "level1") : d.niveau === niv && d.piece === ici); if (!e.visible) return;
      const l = d.rapport * HAUT; let k = 0;
      while (k < 6 && places.some((q) => Math.abs(q.x - x) < (q.l + l) / 2 + 3 && Math.abs(q.y - (y - k * (HAUT + 2))) < HAUT + 1)) k++;
      places.push({ x, y: y - k * (HAUT + 2), l }); e.scale.set(ech * d.rapport, ech, 1); e.center.set(0.5, 0.5 - k * (HAUT + 2) / HAUT);
    });
}
function majMateriel(etat) {
  if (!materielGroupe) return;
  materielGroupe.traverse((o) => {   // libère la mémoire graphique de l'ancien matériel
    if (o.geometry) o.geometry.dispose();
    if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
  });
  materielGroupe.clear(); etiquettes.length = 0;
  const COUL = { box: 0xffd35a, switch: 0x8fb8ff, prise: 0xffffff, repeteur: 0x7fd39a };
  const NOM = { box: "Box Internet", switch: "Commutateur", prise: "Prise RJ45", repeteur: "Répéteur Wi-Fi" };
  for (const m of etat.materiel) {
    const t = m.type, h = H[m.niveau];
    const geo = t === "prise" ? new THREE.BoxGeometry(0.09, 0.09, 0.09) : t === "repeteur" ? new THREE.ConeGeometry(0.09, 0.16, 12) : new THREE.BoxGeometry(0.3, 0.06, 0.2);
    const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: COUL[t], roughness: 0.5 }));
    const z = t === "prise" ? 0.3 : t === "repeteur" ? 1.1 : 0.78;
    o.position.set(m.x, h + z, m.y); o.castShadow = true; materielGroupe.add(o);
    const e = etiquette(NOM[t]); e.position.set(m.x, h + z + 0.3, m.y); materielGroupe.add(e);
    e.userData.niveau = m.niveau; e.userData.piece = L.pieceA(P, m.niveau, m.x, m.y); etiquettes.push(e);
  }
}
async function initialiser() {
  if (charge) return charge;
  charge = new Promise((ok, ko) => {
    const vue = $("visite-vue"); vue.innerHTML = "<div class='sans3d'><p>Chargement de la maison…</p><div class='barre'><span style='width:0'></span></div></div>";
    const attente = vue.firstChild;
    try { renderer = new THREE.WebGLRenderer({ antialias: true }); }
    catch (e) { vue.innerHTML = "<p class='sans3d'>La visite 3D ne peut pas s'afficher sur ce poste ; le reste du simulateur fonctionne. Le scénario se lit étape par étape ci-contre.</p>"; charge = null; ko(e); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    vue.appendChild(renderer.domElement); renderer.domElement.tabIndex = 0;
    renderer.domElement.setAttribute("aria-label", "Vue 3D de la maison : flèches ou Z Q S D pour rouler, glisser pour regarder");
    scene = new THREE.Scene(); scene.background = ciel(); scene.fog = new THREE.Fog(0xdfeaf2, 48, 100);
    cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 200);
    scene.add(new THREE.HemisphereLight(0xeef4ff, 0x8a7a66, 1.3));
    const soleil = new THREE.DirectionalLight(0xfff1dd, 2.2); soleil.position.set(-12, 18, 10); soleil.castShadow = true;
    soleil.shadow.mapSize.set(2048, 2048); soleil.shadow.bias = -0.0004; soleil.shadow.normalBias = 0.03;
    Object.assign(soleil.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 }); soleil.target.position.set(5, 0, 6.5); scene.add(soleil, soleil.target);
    materielGroupe = new THREE.Group(); scene.add(materielGroupe);
    orbit = new OrbitControls(cam, renderer.domElement); orbit.target.set(5, 0, 6.5); orbit.enableDamping = !reduit; orbit.minDistance = 5; orbit.maxDistance = 42; orbit.maxPolarAngle = 1.45;
    preparerMurs(); brancherCommandes();
    const draco = new DRACOLoader().setDecoderPath("https://unpkg.com/three@0.170.0/examples/jsm/libs/draco/gltf/");
    new GLTFLoader().setDRACOLoader(draco).load("3d/maison_lamy.glb", (g) => {
      maison = g.scene;
      maison.traverse((o) => {
        if (o.isMesh) { o.castShadow = o.receiveShadow = true; }
        if (/^Ascenseur\|/.test(o.name)) cabine.push(o);
        if (INTRUS.includes(nomCourt(o.name))) o.userData.intrus = true;
        if (/^Fauteuil\|/.test(o.name)) chaise = o;
        const app = /^Appareils\|APP_(.+)$/.exec(o.name); if (app) APP[app[1]] = o;
      });
      appliquerLumiereCuite(maison);
      scene.add(maison); poserSol(); preparerObjets(); preparerChaise(); placerCabine(cabineNiveau); taille(); attente.remove(); ok();
    }, (e) => {   // progression réelle : le fichier pèse 1,2 Mo
      const part = Math.min(1, e.loaded / (e.total || 1211272)); attente.querySelector("span").style.width = Math.round(part * 100) + "%";
    }, (e) => { vue.innerHTML = "<p class='sans3d'>La maison 3D n'a pas pu être chargée (connexion ?). Rechargez la page pour réessayer ; le reste du simulateur fonctionne.</p>"; ko(e); });
  });
  return charge;
}
/* Ciel en dégradé et terrain autour de la maison : sans eux, elle flottait dans un gris uni, visible aussi par les fenêtres. */
function ciel() {
  return texture(4, 256, (g, l, h) => { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, "#86b4dd"); d.addColorStop(0.55, "#dfeaf2"); d.addColorStop(1, "#dfeaf2"); g.fillStyle = d; g.fillRect(0, 0, l, h); });
}
function poserSol() {
  const bas = Math.min(0, new THREE.Box3().setFromObject(maison).min.y);
  const m = new THREE.Mesh(new THREE.CircleGeometry(110, 48), new THREE.MeshLambertMaterial({ color: 0xa3b391 }));
  m.rotation.x = -Math.PI / 2; m.position.set(5, bas - 0.03, 6.5); m.receiveShadow = true; scene.add(m);
}
/* Le fauteuil suit l'enfant : on le voit rouler en vue d'ensemble, et il disparaît quand la caméra est à la place de l'enfant
   (il restait garé devant le lit, dossier en plein milieu de la première image). */
let chaise = null, chaiseGroupe = null;
function preparerChaise() {
  if (!chaise) return;
  const c = new THREE.Box3().setFromObject(chaise).getCenter(new THREE.Vector3());
  chaiseGroupe = new THREE.Group(); chaiseGroupe.position.set(c.x, 0, c.z); scene.add(chaiseGroupe);
  [chaise, APP.tablette].forEach((o) => o && chaiseGroupe.attach(o));
}
function placerChaise() {
  if (!chaiseGroupe) return;
  chaiseGroupe.visible = mode !== "fauteuil" && !(fauteuil.niveau === "level1" && mode === "ensemble" && $("v-sans-etage").checked);
  chaiseGroupe.position.set(fauteuil.x, hauteurEnfant(), fauteuil.y); chaiseGroupe.rotation.y = Math.PI - fauteuil.cap;   // le modèle regarde vers -x
}
function hauteurEnfant() { return cabineAnim && cabineAnim.avecEnfant && cabineAnim.y !== undefined ? cabineAnim.y : H[fauteuil.niveau]; }

/* Petit plan : où est l'enfant, dans quelle direction il regarde ; un clic l'y emmène. */
const mini = { niveau: null, fleche: null, perime: true };
function majMini() {
  const svg = $("mini-plan"), ui = window.LAMY_UI;
  if (mini.perime || mini.niveau !== fauteuil.niveau) {
    mini.niveau = fauteuil.niveau; mini.perime = false; ui.petitPlan(svg, mini.niveau);
    mini.fleche = document.createElementNS("http://www.w3.org/2000/svg", "path");
    for (const [k, v] of Object.entries({ d: "M1.15,0 L-.7,.75 L-.35,0 L-.7,-.75 Z", fill: "#d9480f", stroke: "#fff", "stroke-width": 0.2, "stroke-linejoin": "round" })) mini.fleche.setAttribute(k, v);
    svg.appendChild(mini.fleche);
  }
  mini.fleche.setAttribute("transform", `translate(${fauteuil.x.toFixed(2)},${fauteuil.y.toFixed(2)}) rotate(${(fauteuil.cap * 180 / Math.PI).toFixed(0)})`);
  const t = (fauteuil.niveau === "level1" ? "Étage : " : "") + (L.pieceA(P, fauteuil.niveau, fauteuil.x, fauteuil.y) || "passage");
  if ($("mini-t").textContent !== t) $("mini-t").textContent = t;
}
function brancherMini() {
  $("mini").hidden = false;
  $("mini-plan").addEventListener("click", (e) => {
    if (scenarioEnCours) return;
    const q = window.LAMY_UI.versPlan($("mini-plan"), e);
    if (!L.pieceA(P, fauteuil.niveau, q.x, q.y) || !libre(fauteuil.niveau, q.x, q.y)) { aide("Le fauteuil ne passe pas ici : cliquez au milieu d'une pièce."); return; }
    allerA(fauteuil.niveau, q.x, q.y, fauteuil.cap);
  });
}
/* Lumière précalculée dans Blender (cuire_lumiere.py) : murs, sols et plafonds portent « lightmap » (fichier JPEG,
   2e jeu d'UV). Leur éclairage vient de la carte (soleil, ciel, rebonds, ombres douces), pas des lampes temps réel :
   matériau sans calcul de lumière, très léger pour une carte Intel. La carte stocke l'éclairement / 2. */
const LUMIERE_CUITE = 2 * Math.PI;   // MeshBasicMaterial divise la carte par π
function appliquerLumiereCuite(racine) {
  const cartes = {}, chargeur = new THREE.TextureLoader();
  racine.traverse((o) => {
    if (!o.isMesh) return;
    let p = o, fichier = null;
    while (p && !fichier) { fichier = p.userData && p.userData.lightmap; p = p.parent; }
    if (!fichier || !o.geometry.attributes.uv1) return;
    if (!cartes[fichier]) {
      const t = chargeur.load("3d/" + fichier); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.channel = 1; cartes[fichier] = t;
    }
    const ancien = o.material;
    o.material = new THREE.MeshBasicMaterial({ color: ancien.color, map: ancien.map || null, lightMap: cartes[fichier], lightMapIntensity: LUMIERE_CUITE,
      transparent: ancien.transparent, opacity: ancien.opacity, side: ancien.side });
    o.receiveShadow = false; ancien.dispose();
  });
}
function visibilite() {
  $("v-ensemble").setAttribute("aria-pressed", String(mode === "ensemble")); $("v-fauteuil").setAttribute("aria-pressed", String(mode === "fauteuil"));
  $("v-pad").hidden = mode === "ensemble"; $("v-sans-etage").disabled = mode !== "ensemble"; if (!maison) return;
  maison.traverse((o) => {
    if (!o.name) return;
    if (o.userData.intrus || /^Toit\|/.test(o.name)) o.visible = false;
    else if (/^Plafonds[ _]/.test(o.name)) o.visible = mode !== "ensemble";   // GLTFLoader remplace les espaces par « _ »
    else if (/Étage\|/.test(o.name) && mode === "ensemble") o.visible = !$("v-sans-etage")?.checked;
  });
  const sansEtage = mode === "ensemble" && $("v-sans-etage")?.checked;   // la cabine restée à l'étage ne flotte pas au-dessus du RDC
  cabine.forEach((o) => { o.visible = !(sansEtage && cabineNiveau === "level1" && !cabineAnim); });
}
function taille() { const v = $("visite-vue"), w = v.clientWidth, h = v.clientHeight; if (!w) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }

/* ── Modes et déplacements ─────────────────────────────────────────────── */
function modeEnsemble() {
  mode = "ensemble"; orbit.enabled = true; 
  const k = 0.76 * Math.max(1, 1.45 / cam.aspect);   // la maison remplit la vue, quelle que soit sa forme
  orbit.target.set(6.3, 0.6, 7.4); cam.position.set(6.3 - 9 * k, 0.6 + 18 * k, 7.4 + 16 * k); orbit.update(); visibilite();
  aide("Glissez pour tourner, molette pour zoomer. « Fauteuil » pour rouler dans la maison.");
}
function modeFauteuil() {
  mode = "fauteuil"; orbit.enabled = false; visibilite(); placerCamera();
  aide("Flèches ou Z Q S D pour rouler, glisser pour regarder.");
}
function placerCamera() {
  const y = hauteurEnfant() + OEIL;
  cam.position.set(fauteuil.x, y, fauteuil.y);
  cam.lookAt(fauteuil.x + Math.cos(fauteuil.cap), y - 0.05, fauteuil.y + Math.sin(fauteuil.cap));
}
function avancer(d) {
  const nx = fauteuil.x + Math.cos(fauteuil.cap) * d, ny = fauteuil.y + Math.sin(fauteuil.cap) * d;
  if (libre(fauteuil.niveau, nx, ny)) { fauteuil.x = nx; fauteuil.y = ny; }
  else if (libre(fauteuil.niveau, nx, fauteuil.y)) fauteuil.x = nx;      // glisse le long du mur
  else if (libre(fauteuil.niveau, fauteuil.x, ny)) fauteuil.y = ny;
}
const POINTS = [
  ["Chambre de l'enfant", "level0", -0.9, 6.9, Math.PI * 0.9], ["Salle d'eau", "level0", -0.6, 5.6, Math.PI],
  ["Séjour", "level0", 7.6, 8.6, Math.PI * 1.1], ["Entrée", "level0", 7.8, 1.0, Math.PI * 0.45],
  ["Bureau", "level0", 11.8, 8.5, 1.94], ["Ascenseur", "level0", 10.4, 3.16, 0], ["Palier de l'étage", "level1", 10.6, 3.16, 0]];
function allerA(niveau, x, y, cap) {
  Object.assign(fauteuil, { niveau, x, y, cap }); if (cabineAnim && !dansCabine(x, y)) cabineAnim.avecEnfant = false;   // il n'est plus dedans
  if (niveau !== cabineNiveau && dansCabine(x, y)) appelerCabine(niveau, true);
  if (mode !== "fauteuil") modeFauteuil(); else placerCamera();
}
function brancherCommandes() {
  const c = renderer.domElement;
  // le clavier roule où que soit le focus dans la visite (il fallait recliquer dans la vue après chaque commande de la tablette)
  document.addEventListener("keydown", (e) => { if (!actif || scenarioEnCours || e.ctrlKey || e.altKey || e.metaKey || e.target.closest("select, input:not([type=checkbox]), [role=tab], dialog")) return; const k = e.key.toLowerCase(); if (["arrowup", "arrowdown", "arrowleft", "arrowright", "z", "s", "q", "d"].includes(k)) { if (mode !== "fauteuil") modeFauteuil(); touches[k] = true; e.preventDefault(); } });
  document.addEventListener("keyup", (e) => { touches[e.key.toLowerCase()] = false; });
  addEventListener("blur", () => { touches = {}; appui = {}; });
  c.addEventListener("pointerdown", (e) => { if (scenarioEnCours) return; if (mode === "effet") modeFauteuil(); if (mode === "fauteuil") { glisse = e.clientX; c.setPointerCapture(e.pointerId); } });
  c.addEventListener("pointermove", (e) => { if (glisse != null) { fauteuil.cap += (e.clientX - glisse) * 0.005; glisse = e.clientX; } });
  c.addEventListener("pointerup", () => { glisse = null; }); c.addEventListener("pointercancel", () => { glisse = null; });
  addEventListener("resize", () => actif && taille());
  new ResizeObserver(() => actif && taille()).observe($("visite-vue"));   // colonnes, plein écran : la vue suit sa boîte
  $("v-ensemble").onclick = modeEnsemble; $("v-fauteuil").onclick = modeFauteuil;
  const sel = $("v-aller"); sel.textContent = "";
  sel.appendChild(new Option("Choisir une pièce…", ""));
  POINTS.forEach(([nom], i) => sel.appendChild(new Option(nom, String(i))));
  sel.onchange = () => { if (sel.value === "") return; const [, n, x, y, cap] = POINTS[+sel.value]; allerA(n, x, y, cap); sel.value = ""; };
  $("v-sans-etage").onchange = visibilite; brancherMini();
  // pavé de déplacement (souris, doigt) : on garde le bouton appuyé pour rouler ; un appui bref ou la touche Entrée fait un pas
  const pad = $("v-pad"); pad.textContent = "";
  [["M12 19V6M6 11l6-6 6 6", "Avancer", "avant", () => avancer(0.5)], ["M9 14L4 9l5-5M4 9h9a6 6 0 0 1 6 6v5", "Tourner à gauche", "gauche", () => (fauteuil.cap -= 0.35)],
    ["M12 5v13M6 13l6 6 6-6", "Reculer", "arriere", () => avancer(-0.5)], ["M15 14l5-5-5-5M20 9h-9a6 6 0 0 0-6 6v5", "Tourner à droite", "droite", () => (fauteuil.cap += 0.35)]]
    .forEach(([d, nom, sens, pas]) => {
      const b = document.createElement("button"); b.type = "button"; b.title = nom; b.setAttribute("aria-label", nom); let debut = 0;
      b.innerHTML = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
      const unPas = () => { if (mode !== "fauteuil") modeFauteuil(); pas(); placerCamera(); };
      const lacher = () => { if (!debut) return; const bref = performance.now() - debut < 220; debut = 0; appui[sens] = false; if (bref) unPas(); };
      b.onpointerdown = (e) => { if (scenarioEnCours || e.button) return; if (mode !== "fauteuil") modeFauteuil(); debut = performance.now(); appui[sens] = true; b.setPointerCapture(e.pointerId); };
      b.onpointerup = b.onpointercancel = lacher; b.oncontextmenu = (e) => e.preventDefault();
      b.onclick = (e) => { if (e.detail === 0 && !scenarioEnCours) unPas(); };   // clavier
      pad.appendChild(b);
    });
  // plein écran de la visite (vue + tablette) : vidéoprojecteur, grand écran
  const pe = $("b-plein-ecran");
  if (document.fullscreenEnabled) {
    pe.hidden = false;
    pe.onclick = () => (document.fullscreenElement ? document.exitFullscreen() : $("visite").requestFullscreen()).catch(() => {});
    document.addEventListener("fullscreenchange", () => {
      const plein = document.fullscreenElement === $("visite");
      pe.setAttribute("aria-pressed", String(plein)); pe.textContent = plein ? "Quitter" : "Plein écran";
    });
  }
  construireTablette();
}

/* ── Ascenseur ─────────────────────────────────────────────────────────── */
function placerCabine(niveau) {
  cabine.forEach((o) => { if (o.userData.y0 === undefined) o.userData.y0 = o.position.y; o.position.y = o.userData.y0 + H[niveau]; });
  cabineNiveau = niveau; cabineAnim = null; if (maison) visibilite();
}
function appelerCabine(niveau, instant) {
  if (niveau === cabineNiveau && !cabineAnim) return;
  const depart = H[cabineNiveau], arrivee = H[niveau], avecEnfant = dansCabine(fauteuil.x, fauteuil.y) && fauteuil.niveau === cabineNiveau;
  cabineAnim = { t: 0, d: instant || reduit ? 0.0001 : 4, depart, arrivee, niveau, avecEnfant }; if (maison) visibilite();
}
const NOM_NIVEAU = { level0: "au rez-de-chaussée", level1: "à l'étage" };

/* ── Objets connectés : leur effet dans la maison ──────────────────────────
   Chaque appareil 3D « Appareils|APP_<id> » (placé par le convertisseur Blender) reçoit un effet visible :
   tablier de volet qui descend, plafonnier qui s'allume (lampe, lumière et pièce teintée), écran de la TV et
   de l'ordinateur, voyant de la caméra et des détecteurs, image de la caméra sur la tablette. */
const APP = {}, FX = {};
const objets = { volet_chambre: 0, volet_sejour: 0, lumiere_chambre: false, lumiere_sde: false, lumiere_hall: false,
  tv: false, ordinateur: false, camera: false };   // volets : 0 = ouvert, 1 = fermé
const animVolets = {};
function polyPiece(nom, niveau) { const p = P.pieces.filter((q) => q.nom === nom && q.niveau === niveau)[0]; return p ? p.poly : null; }
function volumePiece(nomPiece, materiau, ordre) {   // volume de la pièce, faces vues de l'intérieur, collé aux murs sans scintiller
  const poly = polyPiece(nomPiece, "level0"), forme = new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(forme, { depth: 2.44, bevelEnabled: false }); g.rotateX(Math.PI / 2);   // (x, y) → (x, ·, z = y), extrudé vers le bas
  Object.assign(materiau, { transparent: true, side: THREE.BackSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 });
  const m = new THREE.Mesh(g, materiau); m.position.y = 2.46; m.visible = false; m.renderOrder = ordre; scene.add(m); return m;
}
function lueur(nomPiece) {   // la lumière allumée teinte sa pièce, sans déborder sur les pièces voisines
  return volumePiece(nomPiece, new THREE.MeshBasicMaterial({ color: 0xffb347, opacity: 0.16, blending: THREE.AdditiveBlending }), 2);
}
/* Lumière du jour : un volet fermé assombrit sa pièce. Les murs portent une lumière précalculée (cartes fixes), donc
   on baisse l'exposition de la vue quand la caméra est dans la pièce, et on voile la pièce en vue d'ensemble.
   max : part du jour qui entre par ce volet (la chambre n'a que cette fenêtre ; le séjour a aussi une porte-fenêtre). */
const OMBRE = { volet_chambre: { piece: "Chambre de l'enfant", max: 0.78, lum: "lumiere_chambre" }, volet_sejour: { piece: "Séjour", max: 0.4, lum: null } };
function pieceCamera() { const n = cam.position.y > 2.62 ? "level1" : "level0"; return L.pieceA(P, n, cam.position.x, cam.position.z); }
function luminosite(dt) {
  if (!OMBRE.volet_chambre.voile) return;
  let cible = 1;
  const piece = mode === "ensemble" ? null : pieceCamera();
  for (const id in OMBRE) {
    const o = OMBRE[id], r = animVolets[id] ? animVolets[id].r : objets[id];
    const d = r * o.max * (o.lum && objets[o.lum] ? 0.35 : 1);   // la lampe allumée rend une partie de la lumière
    o.voile.material.opacity = d * 0.7; o.voile.visible = mode === "ensemble" && d > 0.01;
    if (piece === o.piece) cible = Math.min(cible, 1 - d);
  }
  renderer.toneMappingExposure += (cible - renderer.toneMappingExposure) * (reduit ? 1 : Math.min(1, dt * 5));
}
function texture(l, h, dessin) { const c = document.createElement("canvas"); c.width = l; c.height = h; dessin(c.getContext("2d"), l, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function lames(g, l, h) { g.fillStyle = "#d9d4c8"; g.fillRect(0, 0, l, h); g.strokeStyle = "#a49d8e"; g.lineWidth = 3; for (let y = 6; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(l, y); g.stroke(); } }
function tablier(x, z, largeur, axeX, haut, bas) {   // axeX : la fenêtre est dans un mur parallèle à x
  const t = texture(64, 256, lames); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(largeur, 1), new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }));
  if (!axeX) m.rotation.y = Math.PI / 2;
  m.position.set(x, haut, z); m.userData = { haut, bas, tex: t }; scene.add(m); return m;
}
function poserVolet(id, r) {   // r : 0 ouvert (tablier enroulé) … 1 fermé
  const m = FX[id]; if (!m) return;
  const h = Math.max(0.03, r * (m.userData.haut - m.userData.bas));
  m.scale.y = h; m.position.y = m.userData.haut - h / 2; m.userData.tex.repeat.set(1, h / 0.5);
}
function voyant(x, y, z, couleur) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 8), new THREE.MeshBasicMaterial({ color: couleur, toneMapped: false }));
  m.position.set(x, y, z); m.visible = false; scene.add(m); return m;
}
function ecran(largeur, hauteur, x, y, z, rotY, dessin) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(largeur, hauteur), new THREE.MeshBasicMaterial({ map: texture(512, Math.round(512 * hauteur / largeur), dessin), toneMapped: false }));
  m.position.set(x, y, z); m.rotation.y = rotY; m.visible = false; scene.add(m); return m;
}
function dessinTV(g, l, h) {
  const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, "#3b7dd8"); d.addColorStop(1, "#9fd3ff"); g.fillStyle = d; g.fillRect(0, 0, l, h);
  g.fillStyle = "#2f8f4e"; g.beginPath(); g.ellipse(l * 0.3, h, l * 0.45, h * 0.35, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#ffd35a"; g.beginPath(); g.arc(l * 0.78, h * 0.28, h * 0.12, 0, Math.PI * 2); g.fill();
  g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, h * 0.78, l, h * 0.22);
  g.fillStyle = "#fff"; g.font = "700 30px Segoe UI, sans-serif"; g.fillText("Documentaire : la vie des abeilles", 16, h * 0.9);
}
function dessinPC(g, l, h) {
  g.fillStyle = "#1e5aa8"; g.fillRect(0, 0, l, h);
  g.fillStyle = "#fff"; g.fillRect(l * 0.1, h * 0.14, l * 0.8, h * 0.62); g.fillStyle = "#dfe7f3"; g.fillRect(l * 0.1, h * 0.14, l * 0.8, h * 0.12);
  g.fillStyle = "#1d232b"; g.font = "700 28px Segoe UI, sans-serif"; g.fillText("Navigateur", l * 0.13, h * 0.23);
  g.fillStyle = "#1d7a46"; g.font = "700 30px Segoe UI, sans-serif"; g.fillText("✔ Connecté à Internet", l * 0.14, h * 0.5);
  g.fillStyle = "#5a6470"; g.font = "24px Segoe UI, sans-serif"; g.fillText("par câble RJ45 (bureau)", l * 0.14, h * 0.64);
  g.fillStyle = "#0e3a73"; g.fillRect(0, h * 0.88, l, h * 0.12);
}
let camCamera = null, porte = null, porteAnim = null;
function preparerObjets() {
  FX.lumiere_chambre = { lueur: lueur("Chambre de l'enfant") }; FX.lumiere_sde = { lueur: lueur("Salle d'eau PMR") }; FX.lumiere_hall = { lueur: lueur("Hall d'entrée") };
  for (const id of ["lumiere_chambre", "lumiere_sde", "lumiere_hall"]) {
    const a = APP[id]; if (!a) continue;
    const p = new THREE.Vector3(); a.getWorldPosition(p);
    const lum = new THREE.PointLight(0xffd9a0, 0, 3.6, 2); lum.position.set(p.x, p.y - 0.3, p.z); scene.add(lum); FX[id].lum = lum;
    a.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.emissive = new THREE.Color(0xfff0c8); o.material.emissiveIntensity = 0; FX[id].mat = o.material; } });
  }
  // fenêtres mesurées dans la maison 3D : chambre (mur x = -4,33, de z 7,10 à 8,50), baie du séjour (z = 9,79, de x 0,39 à 4,13)
  FX.volet_chambre = tablier(-4.17, 7.80, 1.40, false, 2.30, 0.10);
  FX.volet_sejour = tablier(2.26, 9.60, 3.74, true, 2.30, 0.10);
  poserVolet("volet_chambre", objets.volet_chambre); poserVolet("volet_sejour", objets.volet_sejour);
  for (const id in OMBRE) OMBRE[id].voile = volumePiece(OMBRE[id].piece, new THREE.MeshBasicMaterial({ color: 0x050a14, opacity: 0 }), 1);
  FX.tv = ecran(1.36, 0.78, 5.73, 1.57, 9.40, Math.PI, dessinTV);
  FX.ordinateur = ecran(0.52, 0.31, 12.315, 1.0, 6.62, 0, dessinPC);
  /* Le glb du 10/12 pose l'ordinateur sur la table basse, à 78 cm, dans le vide. On le porte sur le vrai bureau
     (Table carrée.001, plateau à 70 cm, y 9,38-10,38), écran tourné vers la chaise, comme dans appareils.json du 18/12.
     Ne s'applique qu'à un glb encore à l'ancienne place (un glb régénéré depuis appareils.json est déjà juste). */
  if (APP.ordinateur && APP.ordinateur.position.z < 8) {
    const pc = new THREE.Group(); pc.position.set(12.315, 0, 6.65); scene.add(pc);
    [APP.ordinateur, APP.ordinateur_pied, FX.ordinateur].forEach((o) => o && pc.attach(o));
    pc.position.set(11.2, -0.08, 10.0); pc.rotation.y = Math.PI;
  }
  FX.cam_voyant = voyant(9.25, 2.27, 0.60, 0xff2a2a);
  FX.det_porte = voyant(8.95, 2.04, 0.52, 0xff2a2a); FX.det_hall = voyant(6.20, 2.22, 4.20, 0xff2a2a);
  camCamera = new THREE.PerspectiveCamera(70, 16 / 9, 0.05, 40); camCamera.position.set(9.32, 2.15, 0.62); camCamera.lookAt(13.0, 0.9, 0.5);
  maison.traverse((o) => { if (!porte && /\|Porte_d'entrée$/.test(o.name)) porte = o; });
  if (porte) {   // pivot sur le gond (côté nord de la porte), pour l'ouvrir pendant le test du détecteur
    const pivot = new THREE.Group(); pivot.position.set(9.03, 0, 0.47); scene.add(pivot); pivot.attach(porte); porte = pivot;
  }
}
function appliquer(id) {   // met l'effet 3D en accord avec l'état de l'objet
  if (!FX.tv) return;
  if (/^lumiere_/.test(id)) {
    const on = objets[id], f = FX[id]; f.lueur.visible = on; if (f.lum) f.lum.intensity = on ? 3 : 0; if (f.mat) f.mat.emissiveIntensity = on ? 2 : 0;
  } else if (/^volet_/.test(id)) {
    const de = animVolets[id] ? animVolets[id].r : FX[id].scale.y / (FX[id].userData.haut - FX[id].userData.bas);
    animVolets[id] = { r: reduit ? objets[id] : de, vers: objets[id] };
  } else if (id === "tv" || id === "ordinateur") FX[id].visible = objets[id];
  else if (id === "camera") FX.cam_voyant.visible = objets.camera;
}

/* ── Tablette de l'enfant : chaque ordre passe par le réseau installé ─────── */
const POSE = (x, y, z, cx, cy, cz) => ({ pos: [x, y, z], cible: [cx, cy, cz] });
const VUES = {   // où regarder l'effet de chaque commande (repère three : x, hauteur, z = y du plan)
  lumiere_chambre: POSE(-0.7, 1.45, 8.95, -2.9, 1.5, 6.6), lumiere_sde: POSE(-0.45, 1.5, 5.85, -3.2, 1.3, 4.5),
  lumiere_hall: POSE(8.6, 1.5, 4.45, 6.8, 1.6, 1.0), volet_chambre: POSE(-0.6, 1.3, 7.8, -4.3, 1.3, 7.8),
  volet_sejour: POSE(2.3, 1.4, 5.2, 2.3, 1.2, 9.8), tv: POSE(5.7, 1.3, 5.9, 5.7, 1.45, 9.6),
  ordinateur: POSE(11.75, 1.3, 8.6, 11.2, 0.92, 10.05), detecteur_porte: POSE(6.9, 1.5, 2.9, 9.0, 1.5, 0.7),
  detecteur_hall: POSE(8.6, 1.5, 1.4, 6.2, 2.0, 4.2),
  ascenseur_level0: POSE(9.3, 1.4, 3.16, 13.0, 1.2, 3.16), ascenseur_level1: POSE(10.5, 2.62 + 1.4, 3.16, 13.0, 2.62 + 1.2, 3.16)
};
function montrer(cle) {
  const v = VUES[cle]; if (!v || !$("tab-suivre").checked || scenarioEnCours) return;
  mode = "effet"; orbit.enabled = false; visibilite();
  cam.position.set(...v.pos); cam.lookAt(...v.cible);
  aide("Vue posée sur l'appareil commandé. « Fauteuil » ou une flèche pour revenir à l'enfant.");
}
const posTablette = () => ({ niveau: fauteuil.niveau, x: fauteuil.x, y: fauteuil.y });
const testes = new Set(), A_TESTER = ["ascenseur", "volet_chambre", "volet_sejour", "lumiere_chambre", "lumiere_sde", "lumiere_hall", "tv", "ordinateur", "camera", "detecteur_porte", "detecteur_hall"];
function dire(texte, ok) {
  const e = $("tab-ecran"); e.textContent = (ok === true ? "✔ " : ok === false ? "✖ " : "") + texte;
  e.className = "tab-ecran" + (ok === false ? " ko" : ok === true ? " ok" : "");
}
function ordre(id, libelle, faire) {   // vrai si l'ordre est arrivé (et l'effet lancé)
  const r = L.ordreTablette(P, window.LAMY_UI.etat(), SC, posTablette(), id);
  if (!r.ok) {
    dire(libelle + " : l'ordre ne passe pas. " + r.texte.charAt(0).toUpperCase() + r.texte.slice(1)
      + (r.ou === "tablette" ? (r.code === "non-relie" ? " Réglez la liaison de la tablette (mission 2)." : " Rapprochez le fauteuil d'une borne, ou revoyez la mission 1.")
        : " Revoyez sa liaison (mission 2)."), false);
    return false;
  }
  testes.add(id); faire(); majTablette(); return true;
}
function tuile(titre, pictogramme, onglet) {
  const t = document.createElement("div"); t.className = "tuile"; t.setAttribute("role", "group"); t.setAttribute("aria-label", titre);
  t.innerHTML = "<p class='tuile-t'>" + window.LAMY_UI.icone(pictogramme, 24) + titre + "</p><p class='tuile-etat'></p><div class='tuile-b'></div>";
  t.dataset.onglet = onglet; $("tab-tuiles").appendChild(t); return t;
}
function bouton(t, texte, f) { const b = document.createElement("button"); b.type = "button"; b.textContent = texte; b.onclick = f; t.querySelector(".tuile-b").appendChild(b); return b; }
const T = {};
function construireTablette() {   // la tablette n'apparaît qu'avec la 3D, où ses effets se voient
  $("tab-tuiles").textContent = ""; construireOnglets();
  T.ascenseur = tuile("Ascenseur", "ascenseur", "ascenseur");
  bouton(T.ascenseur, "Appeler l'ascenseur", () => ordre("ascenseur", "Appeler l'ascenseur", () => {
    const n = fauteuil.niveau;
    if (n === cabineNiveau && !cabineAnim) { dire("L'ascenseur est déjà " + NOM_NIVEAU[n] + " : la porte s'ouvre.", true); return; }
    dire("Ordre reçu par la box domotique : l'ascenseur " + (H[n] < H[cabineNiveau] ? "descend" : "monte") + " vers vous.", true); appelerCabine(n); montrer("ascenseur_" + n);
  }));
  T.cabine = bouton(T.ascenseur, "Entrer dans la cabine", async () => {   // sans ce bouton, il fallait viser la porte au clavier
    const n = fauteuil.niveau; if (scenarioEnCours) return;
    if (cabineAnim) { dire("Attendez que la cabine soit arrêtée.", false); return; }
    if (dansCabine(fauteuil.x, fauteuil.y)) { arretScenario = false; if (mode !== "fauteuil") modeFauteuil(); await rouler(n, 10.6, 3.16, Math.PI); dire("L'enfant est sorti de la cabine.", true); majTablette(); return; }
    if (n !== cabineNiveau) { dire("La cabine est " + NOM_NIVEAU[cabineNiveau] + " : appelez d'abord l'ascenseur.", false); return; }
    arretScenario = false; allerA(n, 10.4, 3.16, 0); await rouler(n, 12.8, 3.16, 0); await rouler(n, 12.8, 3.16, Math.PI); dire("L'enfant est dans la cabine. Choisissez l'étage.", true); majTablette();
  });
  for (const [n, txt] of [["level1", "Monter à l'étage"], ["level0", "Descendre au rez-de-chaussée"]])
    bouton(T.ascenseur, txt, () => {
      if (!(dansCabine(fauteuil.x, fauteuil.y) && fauteuil.niveau === cabineNiveau && !cabineAnim)) { dire(cabineAnim ? "La cabine est déjà en mouvement." : "L'enfant n'est pas dans la cabine : appelez l'ascenseur, puis « Entrer dans la cabine ».", false); return; }
      ordre("ascenseur", txt, () => {
        if (n === cabineNiveau) { dire("Vous êtes déjà " + NOM_NIVEAU[n] + ".", true); return; }
        dire("Ordre reçu : la cabine " + (n === "level1" ? "monte" : "descend") + " avec l'enfant.", true); if (mode !== "fauteuil") modeFauteuil(); appelerCabine(n);
      });
    });
  T.volets = tuile("Volets roulants", "volets", "volets");
  for (const [id, piece] of [["volet_chambre", "chambre"], ["volet_sejour", "séjour"]])
    for (const [r, verbe] of [[0, "Ouvrir"], [1, "Fermer"]])
      bouton(T.volets, verbe + " (" + piece + ")", () => {
        const nom = piece === "chambre" ? "le volet de la chambre" : "le volet du séjour";
        ordre(id, verbe + " " + nom, () => { objets[id] = r; appliquer(id); dire(nom.charAt(0).toUpperCase() + nom.slice(1) + (r ? " descend." : " remonte."), true); montrer(id); });
      });
  T.lumieres = tuile("Lumières", "lumieres", "lumieres");
  for (const [id, nom, de] of [["lumiere_chambre", "Chambre", "de la chambre"], ["lumiere_sde", "Salle d'eau", "de la salle d'eau"], ["lumiere_hall", "Hall", "du hall"]]) {
    const b = bouton(T.lumieres, nom, () => ordre(id, "Lumière " + de, () => {
      objets[id] = !objets[id]; appliquer(id); dire("Lumière " + de + (objets[id] ? " allumée." : " éteinte."), true); montrer(id);
    }));
    b.dataset.objet = id;
  }
  T.tv = tuile("TV connectée du séjour", "tv", "multimedia");
  bouton(T.tv, "Allumer / éteindre", () => ordre("tv", "TV", () => { objets.tv = !objets.tv; appliquer("tv"); dire(objets.tv ? "La TV s'allume : elle reçoit la vidéo par son câble." : "La TV s'éteint.", true); montrer("tv"); })).dataset.objet = "tv";
  T.ordinateur = tuile("Ordinateur du bureau", "ordinateur", "multimedia");
  bouton(T.ordinateur, "Allumer / éteindre à distance", () => ordre("ordinateur", "Ordinateur", () => {
    objets.ordinateur = !objets.ordinateur; appliquer("ordinateur"); dire(objets.ordinateur ? "L'ordinateur démarre et se connecte à Internet." : "L'ordinateur s'éteint.", true); montrer("ordinateur");
  })).dataset.objet = "ordinateur";
  T.camera = tuile("Caméra d'entrée", "camera", "securite");
  bouton(T.camera, "Activer / désactiver", () => ordre("camera", "Caméra", () => {
    objets.camera = !objets.camera; appliquer("camera"); dire(objets.camera ? "Caméra activée : son image arrive sur la tablette." : "Caméra désactivée : plus d'image.", true);
  })).dataset.objet = "camera";
  const flux = document.createElement("canvas"); flux.width = 320; flux.height = 180; flux.className = "flux-cam"; flux.id = "tab-flux";
  flux.setAttribute("role", "img"); flux.setAttribute("aria-label", "Image de la caméra d'entrée : le porche devant la porte"); T.camera.appendChild(flux);
  T.detecteurs = tuile("Détecteurs", "detecteurs", "securite");
  bouton(T.detecteurs, "Tester : ouvrir la porte d'entrée", () => testerDetecteur("detecteur_porte", true));
  bouton(T.detecteurs, "Tester : passer dans le hall", () => testerDetecteur("detecteur_hall", true));
  choisirOnglet(ongletActif, false); majTablette();
}
const ONGLETS = [["ascenseur", "Ascenseur", "ascenseur", ["ascenseur"]], ["volets", "Volets", "volets", ["volet_chambre", "volet_sejour"]], ["lumieres", "Lumières", "lumieres", ["lumiere_chambre", "lumiere_sde", "lumiere_hall"]],
  ["multimedia", "TV et PC", "tv", ["tv", "ordinateur"]], ["securite", "Sécurité", "camera", ["camera", "detecteur_porte", "detecteur_hall"]]];
let ongletActif = "ascenseur";
function construireOnglets() {   // onglets au clavier : flèches gauche / droite, Début, Fin
  const nav = $("tab-onglets"); nav.textContent = "";
  ONGLETS.forEach(([id, nom, ic], i) => {
    const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "tab"); b.id = "onglet-" + id; b.innerHTML = window.LAMY_UI.icone(ic, 20) + "<span>" + nom + "</span><span class='vu'></span>"; b.dataset.onglet = id;
    b.onclick = () => choisirOnglet(id, false);
    b.onkeydown = (e) => {
      const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: ONGLETS.length - 1 }[e.key];
      if (j === undefined) return; e.preventDefault(); choisirOnglet(ONGLETS[(j + ONGLETS.length) % ONGLETS.length][0], true);
    };
    nav.appendChild(b);
  });
}
function choisirOnglet(id, focus) {
  ongletActif = id;
  document.querySelectorAll("#tab-onglets [role=tab]").forEach((b) => { const oui = b.dataset.onglet === id; b.setAttribute("aria-selected", String(oui)); b.tabIndex = oui ? 0 : -1; if (oui && focus) b.focus(); });
  document.querySelectorAll("#tab-tuiles .tuile").forEach((t) => { t.hidden = t.dataset.onglet !== id; });
}
let clignote = null;
function testerDetecteur(id, manuel) {
  const r = L.ordreTablette(P, window.LAMY_UI.etat(), SC, posTablette(), id);
  const quoi = id === "detecteur_porte" ? "la porte d'entrée vient de s'ouvrir" : "mouvement dans le hall";
  if (id === "detecteur_porte" && porte) porteAnim = { t: 0 };
  if (!r.ok) { if (manuel) { dire("Aucune alerte reçue (" + quoi + ") : " + r.texte, false); montrer(id); } return; }
  testes.add(id);
  clignote = { voyant: id === "detecteur_porte" ? FX.det_porte : FX.det_hall, t: 0 };
  let txt = "Alerte sur la tablette : " + quoi + ".";
  if (id === "detecteur_porte" && objets.camera) txt += " La caméra montre l'entrée.";
  if (id === "detecteur_porte" && !objets.camera) txt += " (Activez la caméra pour voir qui entre.)";
  if (id === "detecteur_hall" && !objets.lumiere_hall && L.ordreTablette(P, window.LAMY_UI.etat(), SC, posTablette(), "lumiere_hall").ok) {
    objets.lumiere_hall = true; appliquer("lumiere_hall"); txt += " La box domotique allume la lumière du hall.";
  }
  dire(txt, true); majTablette(); if (manuel) montrer(id);
}
let pieceAvant = null;
function majTablette() {
  if (!T.ascenseur) return;
  const etat = window.LAMY_UI.etat(), pos = posTablette(), piece = L.pieceA(P, pos.niveau, pos.x, pos.y) || "passage";
  let wifi = "pas de Wi-Fi";
  if (etat.liaisons.tablette && etat.liaisons.tablette.type === "wifi") {
    const w = L.cheminWifi(P, etat, SC, pos);
    wifi = w.ok ? "Wi-Fi " + L.niveauSignal(w.signal) : w.panne.code === "hors-portee" ? "aucun signal Wi-Fi" : "Wi-Fi sans Internet";
  } else wifi = "tablette non réglée en Wi-Fi";
  $("tab-wifi").textContent = "L'enfant est ici : " + piece + (pos.niveau === "level1" ? " (étage)" : "") + " · " + wifi;
  T.ascenseur.querySelector(".tuile-etat").textContent = cabineAnim ? (cabineAnim.arrivee > cabineAnim.depart ? "La cabine monte…" : "La cabine descend…") : "Cabine " + NOM_NIVEAU[cabineNiveau] + ".";
  const v = (r) => (r >= 1 ? "fermé" : r <= 0 ? "ouvert" : "à moitié");
  T.volets.querySelector(".tuile-etat").textContent = "Chambre : " + v(objets.volet_chambre) + " · séjour : " + v(objets.volet_sejour) + ".";
  T.lumieres.querySelector(".tuile-etat").textContent = [["lumiere_chambre", "chambre"], ["lumiere_sde", "salle d'eau"], ["lumiere_hall", "hall"]].map(([id, n]) => n + " " + (objets[id] ? "allumée" : "éteinte")).join(" · ") + ".";
  T.tv.querySelector(".tuile-etat").textContent = objets.tv ? "Allumée." : "Éteinte.";
  T.ordinateur.querySelector(".tuile-etat").textContent = objets.ordinateur ? "En fonctionnement, connecté à Internet." : "Éteint.";
  T.camera.querySelector(".tuile-etat").textContent = objets.camera ? "● Activée : image ci-dessous." : "Désactivée.";
  $("tab-flux").hidden = !objets.camera;
  document.querySelectorAll("#tab-tuiles button[data-objet]").forEach((b) => b.setAttribute("aria-pressed", String(!!objets[b.dataset.objet])));
  T.cabine.textContent = dansCabine(fauteuil.x, fauteuil.y) ? "Sortir de la cabine" : "Entrer dans la cabine";
  for (const [id, , , ids] of ONGLETS) { const n = ids.filter((k) => testes.has(k)).length, e = document.querySelector("#onglet-" + id + " .vu"); if (e) e.textContent = (n === ids.length ? "✔ " : "") + n + "/" + ids.length; }
  $("tab-testes").textContent = testes.size === A_TESTER.length ? "Bravo : les " + A_TESTER.length + " objets ont été testés avec succès." : "Objets testés avec succès : " + testes.size + " sur " + A_TESTER.length + ".";
  $("tab-jauge").style.width = 100 * testes.size / A_TESTER.length + "%";
}
function suivrePiece() {   // le détecteur de mouvement du hall voit passer le fauteuil
  const piece = L.pieceA(P, fauteuil.niveau, fauteuil.x, fauteuil.y);
  if (piece === pieceAvant) return;
  const avant = pieceAvant; pieceAvant = piece; majTablette();
  if (avant && piece === "Hall d'entrée" && !scenarioEnCours) testerDetecteur("detecteur_hall", false);
}
function imageCamera() {   // rendu de la caméra dans un coin du canevas, recopié sur la tablette, avant le rendu principal
  const c = renderer.domElement, pr = renderer.getPixelRatio(), l = 320, h = 180;
  const avant = { pl: mode !== "ensemble" };
  maison.traverse((o) => { if (/^Plafonds[ _]/.test(o.name)) o.visible = true; });
  renderer.setViewport(0, 0, l, h); renderer.setScissor(0, 0, l, h); renderer.setScissorTest(true);
  const expo = renderer.toneMappingExposure; renderer.toneMappingExposure = 1;   // le porche n'a pas de volet
  renderer.render(scene, camCamera); renderer.toneMappingExposure = expo;
  const g = $("tab-flux").getContext("2d"); g.drawImage(c, 0, c.height - h * pr, l * pr, h * pr, 0, 0, l, h);
  g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(0, 0, l, 22); g.fillStyle = "#fff"; g.font = "600 13px Segoe UI, sans-serif";
  g.fillText("CAMÉRA ENTRÉE   " + new Date().toLocaleTimeString("fr-FR"), 8, 15);
  g.fillStyle = "#ff3b3b"; g.beginPath(); g.arc(l - 40, 11, 5, 0, 7); g.fill(); g.fillStyle = "#fff"; g.fillText("REC", l - 31, 15);
  renderer.setScissorTest(false); const v = $("visite-vue"); renderer.setViewport(0, 0, v.clientWidth, v.clientHeight);
  if (!avant.pl) visibilite();
}

/* ── Scénario de vie animé (ou en étapes avec prefers-reduced-motion) ──── */
const attendre = async (ms) => { const t0 = performance.now(); while (!reduit && !arretScenario && performance.now() - t0 < ms) await new Promise((r) => setTimeout(r, 60)); };
/* La cabine avance image par image : sur un poste lent elle met plus de temps que prévu. On attend son arrivée réelle
   (avec un délai fixe, l'enfant sortait avant la fin et restait accroché à la cabine, au-dessus de sa chambre). */
const cabineArrivee = async () => { while (cabineAnim && !arretScenario) await new Promise((r) => setTimeout(r, 60)); };
async function rouler(niveau, x, y, cap) {
  if (reduit) { allerA(niveau, x, y, cap); return; }
  const x0 = fauteuil.x, y0 = fauteuil.y, c0 = fauteuil.cap, d = Math.hypot(x - x0, y - y0), duree = Math.max(0.6, d / VITESSE) * 1000, t0 = performance.now();
  await new Promise((fin) => { (function pas() { const u = Math.min(1, (performance.now() - t0) / duree); fauteuil.x = x0 + (x - x0) * u; fauteuil.y = y0 + (y - y0) * u; fauteuil.cap = c0 + (cap - c0) * u; fauteuil.niveau = niveau; if (mode === "fauteuil") placerCamera(); u < 1 && !arretScenario ? requestAnimationFrame(pas) : fin(); })(); });
}
async function jouer(v) {
  if (scenarioEnCours) { arretScenario = true; return; }   // le même bouton arrête le scénario
  scenarioEnCours = true; arretScenario = false; touches = {}; appui = {};
  const ol = $("scenario-etapes"), b = $("b-scenario"); window.LAMY_UI.remplirScenario(ol, null); b.textContent = "Arrêter le scénario";
  try { await derouler(v, ol); } finally {
    scenarioEnCours = false; b.textContent = "Rejouer le scénario"; if (arretScenario) aide("Scénario arrêté."); majTablette();
  }
}
async function derouler(v, ol) {
  if (mode !== "fauteuil") modeFauteuil();
  placerCabine("level1");   // la cabine attend à l'étage : l'appel la fait descendre
  objets.lumiere_chambre = true; objets.volet_chambre = 0; appliquer("lumiere_chambre"); appliquer("volet_chambre");
  const ETAPES = [
    async () => { allerA("level0", -1.2, 7.0, Math.PI * 0.95); appelerCabine("level0"); await attendre(600); },
    async () => { await rouler("level0", 0.8, 6.9, 0); await rouler("level0", 7.8, 4.6, -0.5); await rouler("level0", 10.4, 3.16, 0); },
    async () => { await cabineArrivee(); await rouler("level0", 12.8, 3.16, Math.PI); if (arretScenario) return; appelerCabine("level1"); await cabineArrivee(); await attendre(300); },
    async () => { await rouler("level1", 10.6, 3.16, Math.PI); await attendre(500); },
    async () => { allerA("level0", -0.9, 6.6, Math.PI * 0.85); objets.volet_chambre = 1; appliquer("volet_chambre"); await attendre(3200); },
    async () => { objets.lumiere_chambre = false; appliquer("lumiere_chambre"); await attendre(800); }];
  for (let i = 0; i < v.etapes.length; i++) {
    const e = v.etapes[i], li = ol.children[i]; li.classList.add("encours"); li.scrollIntoView({ block: "nearest" }); await attendre(500);
    if (!e.ok) { li.className = "ko"; window.LAMY_UI.finScenario(ol, v); return; }
    await ETAPES[i](); if (arretScenario) { li.className = ""; return; }
    li.className = "ok"; li.querySelector(".sr").textContent = " — réussi";
  }
  window.LAMY_UI.finScenario(ol, v);
}

/* ── Boucle ─────────────────────────────────────────────────────────────── */
/* Fluidité surveillée : sous 20 images/s on allège (ombres coupées, moins de pixels) ; sous 12 encore,
   on propose les points de vue et le scénario en étapes (cahier des charges §6 : « 3D trop lente »). */
const fluidite = { n: 0, t0: 0, palier: 0 };
function surveiller(t) {
  if (!fluidite.t0) { fluidite.t0 = t; fluidite.n = 0; return; }
  fluidite.n++;
  if (t - fluidite.t0 < 2000) return;
  const ips = fluidite.n * 1000 / (t - fluidite.t0); fluidite.t0 = t; fluidite.n = 0;
  if (ips < 20 && fluidite.palier === 0) {
    fluidite.palier = 1; renderer.shadowMap.enabled = false; renderer.setPixelRatio(1); taille();
    scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; });
  } else if (ips < 12 && fluidite.palier === 1) {
    fluidite.palier = 2;
    aide("La 3D est lente sur ce poste : utilisez la liste « Aller à », ou fermez la visite. Le scénario se lit aussi étape par étape.");
  }
}
let boucleEnCours = false, miniAttente = 1, suivreAttente = 0, fluxAttente = 0;
function lancerBoucle() { if (boucleEnCours) return; boucleEnCours = true; window.LAMY3D.boucles = 1; horloge.getDelta(); fluidite.t0 = 0; requestAnimationFrame(boucle); }
function boucle(t) {
  if (!actif) { boucleEnCours = false; window.LAMY3D.boucles = 0; return; }
  surveiller(t);
  const dt = Math.min(0.05, horloge.getDelta());
  if (mode === "fauteuil" && !scenarioEnCours) {   // départs et arrêts progressifs : un vrai fauteuil, et moins de mal au cœur
    const t = touches, a = appui, av = (t.arrowup || t.z || a.avant ? 1 : 0) - (t.arrowdown || t.s || a.arriere ? 1 : 0), ro = (t.arrowright || t.d || a.droite ? 1 : 0) - (t.arrowleft || t.q || a.gauche ? 1 : 0);
    const k = reduit ? 1 : Math.min(1, dt * 9); elan.v += (av * VITESSE - elan.v) * k; elan.r += (ro * ROT - elan.r) * k;
    if (Math.abs(elan.v) > 0.01) avancer(elan.v * dt);
    if (Math.abs(elan.r) > 0.01) fauteuil.cap += elan.r * dt;
  } else elan.v = elan.r = 0;
  if (cabineAnim) {
    const a = cabineAnim; a.t = Math.min(1, a.t + dt / a.d);
    const y = a.depart + (a.arrivee - a.depart) * (a.t < 0.5 ? 2 * a.t * a.t : 1 - Math.pow(-2 * a.t + 2, 2) / 2);
    cabine.forEach((o) => { if (o.userData.y0 === undefined) o.userData.y0 = o.position.y; o.position.y = o.userData.y0 + y; });
    a.y = y; if (a.avecEnfant && a.t > 0.5) fauteuil.niveau = a.niveau;   // le petit plan change d'étage à mi-course
    if (a.t >= 1) { cabineNiveau = a.niveau; cabineAnim = null; visibilite(); if (!scenarioEnCours) dire("Ascenseur arrivé " + NOM_NIVEAU[a.niveau] + " : la porte s'ouvre.", true); majTablette(); }
  }
  for (const id in animVolets) {   // le tablier descend ou remonte à 0,4 de sa course par seconde
    const v = animVolets[id], pas = 0.4 * dt;
    v.r = Math.abs(v.vers - v.r) <= pas ? v.vers : v.r + Math.sign(v.vers - v.r) * pas;
    poserVolet(id, v.r); if (v.r === v.vers) delete animVolets[id];
  }
  if (porteAnim) {   // la porte d'entrée s'ouvre, reste ouverte, puis se referme (6 s)
    porteAnim.t += dt; const u = porteAnim.t;
    porte.rotation.y = -1.25 * (reduit ? (u < 6 ? 1 : 0) : Math.min(1, u / 1.2, Math.max(0, (6 - u) / 1.2)));
    if (u >= 6) { porte.rotation.y = 0; porteAnim = null; }
  }
  if (clignote) { clignote.t += dt; clignote.voyant.visible = clignote.t < 4 && (reduit || Math.floor(clignote.t * 4) % 2 === 0); if (clignote.t >= 4) clignote = null; }
  suivreAttente = (suivreAttente || 0) + dt; if (suivreAttente > 0.3) { suivreAttente = 0; suivrePiece(); }
  if ((miniAttente += dt) > 0.12) { miniAttente = 0; majMini(); rangerEtiquettes(); }
  placerChaise();
  if (mode === "fauteuil") placerCamera();
  if (mode === "ensemble") orbit.update();
  luminosite(dt);
  if (objets.camera && camCamera && (fluxAttente = (fluxAttente || 0) + dt) > 0.2) { fluxAttente = 0; imageCamera(); }
  renderer.render(scene, cam);
  requestAnimationFrame(boucle);
}

/* ── Branchement à l'interface 2D ──────────────────────────────────────── */
if (webglDispo()) {
  window.LAMY3D = { version: 1, memoire: () => renderer ? renderer.info.memory.geometries + renderer.info.memory.textures : null,
    expo: () => renderer ? +renderer.toneMappingExposure.toFixed(2) : null };   // recette : luminosité de la vue
  addEventListener("lamy:visite", async (ev) => {
    try { await initialiser(); } catch (e) { return; }
    majMateriel(ev.detail); mini.perime = true; majTablette();
    if (actif || $("visite").hidden) return;                       // déjà ouverte : pas de seconde boucle de rendu
    actif = true; taille(); if (mode === "ensemble") modeEnsemble(); else visibilite(); lancerBoucle();
  });
  addEventListener("lamy:visite-fermee", () => { actif = false; arretScenario = true; touches = {}; appui = {}; });
  addEventListener("lamy:etat", (ev) => { majMateriel(ev.detail); mini.perime = true; majTablette(); });
  addEventListener("lamy:scenario", async (ev) => { if (!maison) { window.LAMY_UI.afficherScenario(ev.detail); return; } jouer(ev.detail); });
  dispatchEvent(new CustomEvent("lamy:3d-prete"));
} else { window.LAMY3D_ECHEC = true; dispatchEvent(new CustomEvent("lamy:3d-absente")); }
