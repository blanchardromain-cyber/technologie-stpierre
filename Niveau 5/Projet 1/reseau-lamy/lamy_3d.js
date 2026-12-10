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

let renderer, scene, cam, orbit, maison, cabine = [], lumiereChambre, voletChambre, materielGroupe, horloge = new THREE.Clock();
let mode = "ensemble", actif = false, charge = null;
const fauteuil = { niveau: "level0", x: -1.0, y: 6.9, cap: Math.PI };   // cap : direction du regard dans le plan
let cabineNiveau = "level0", cabineAnim = null, touches = {}, glisse = null, scenarioEnCours = false;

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
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, sizeAttenuation: false }));
  s.scale.set(w / 54 * 0.032, 0.032, 1); s.renderOrder = 10; return s;
}
function majMateriel(etat) {
  if (!materielGroupe) return;
  materielGroupe.traverse((o) => {   // libère la mémoire graphique de l'ancien matériel
    if (o.geometry) o.geometry.dispose();
    if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
  });
  materielGroupe.clear();
  const COUL = { box: 0xffd35a, switch: 0x8fb8ff, prise: 0xffffff, repeteur: 0x7fd39a };
  const NOM = { box: "Box Internet", switch: "Commutateur", prise: "Prise RJ45", repeteur: "Répéteur Wi-Fi" };
  for (const m of etat.materiel) {
    const t = m.type, h = H[m.niveau];
    const geo = t === "prise" ? new THREE.BoxGeometry(0.09, 0.09, 0.09) : t === "repeteur" ? new THREE.ConeGeometry(0.09, 0.16, 12) : new THREE.BoxGeometry(0.3, 0.06, 0.2);
    const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: COUL[t], roughness: 0.5 }));
    const z = t === "prise" ? 0.3 : t === "repeteur" ? 1.1 : 0.78;
    o.position.set(m.x, h + z, m.y); o.castShadow = true; materielGroupe.add(o);
    const e = etiquette(NOM[t]); e.position.set(m.x, h + z + 0.3, m.y); materielGroupe.add(e);
  }
}
async function initialiser() {
  if (charge) return charge;
  charge = new Promise((ok, ko) => {
    const vue = $("visite-vue"); vue.textContent = "";
    try { renderer = new THREE.WebGLRenderer({ antialias: true }); }
    catch (e) { vue.innerHTML = "<p class='sans3d'>La visite 3D ne peut pas s'afficher sur ce poste ; le reste du simulateur fonctionne. Le scénario se lit étape par étape ci-contre.</p>"; charge = null; ko(e); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    vue.appendChild(renderer.domElement); renderer.domElement.tabIndex = 0;
    renderer.domElement.setAttribute("aria-label", "Vue 3D de la maison : flèches ou Z Q S D pour rouler, glisser pour regarder");
    scene = new THREE.Scene(); scene.background = new THREE.Color(0xcfd8e3);
    cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.05, 200);
    scene.add(new THREE.HemisphereLight(0xeef4ff, 0x8a7a66, 1.3));
    const soleil = new THREE.DirectionalLight(0xfff1dd, 2.2); soleil.position.set(-12, 18, 10); soleil.castShadow = true;
    soleil.shadow.mapSize.set(2048, 2048); soleil.shadow.bias = -0.0004; soleil.shadow.normalBias = 0.03;
    Object.assign(soleil.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 }); soleil.target.position.set(5, 0, 6.5); scene.add(soleil, soleil.target);
    lumiereChambre = new THREE.PointLight(0xffe2b8, 0, 6); lumiereChambre.position.set(-2.17, 2.3, 7.71); scene.add(lumiereChambre);
    voletChambre = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.01, 1.4), new THREE.MeshStandardMaterial({ color: 0xd8d4cc })); voletChambre.position.set(-4.33, 2.3, 7.8); scene.add(voletChambre);
    materielGroupe = new THREE.Group(); scene.add(materielGroupe);
    orbit = new OrbitControls(cam, renderer.domElement); orbit.target.set(5, 0, 6.5); orbit.enableDamping = !reduit;
    preparerMurs(); brancherCommandes();
    const draco = new DRACOLoader().setDecoderPath("https://unpkg.com/three@0.170.0/examples/jsm/libs/draco/gltf/");
    new GLTFLoader().setDRACOLoader(draco).load("3d/maison_lamy.glb", (g) => {
      maison = g.scene;
      maison.traverse((o) => {
        if (o.isMesh) { o.castShadow = o.receiveShadow = true; }
        if (/^Ascenseur\|/.test(o.name)) cabine.push(o);
      });
      appliquerLumiereCuite(maison);
      scene.add(maison); taille(); ok();
    }, undefined, (e) => { vue.innerHTML = "<p class='sans3d'>La maison 3D n'a pas pu être chargée (connexion ?). Le reste du simulateur fonctionne.</p>"; ko(e); });
  });
  return charge;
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
  maison.traverse((o) => {
    if (!o.name) return;
    if (/^Toit\|/.test(o.name)) o.visible = false;
    else if (/^Plafonds[ _]/.test(o.name)) o.visible = mode === "fauteuil";   // GLTFLoader remplace les espaces par « _ »
    else if (/Étage\|/.test(o.name) && mode === "ensemble") o.visible = !$("v-sans-etage")?.checked;
  });
}
function taille() { const v = $("visite-vue"), w = v.clientWidth, h = v.clientHeight; if (!w) return; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }

/* ── Modes et déplacements ─────────────────────────────────────────────── */
function modeEnsemble() {
  mode = "ensemble"; orbit.enabled = true; cam.position.set(-6, 17, 22); orbit.target.set(5, 0, 6.5); orbit.update(); visibilite();
  $("visite-aide").textContent = "Glissez pour tourner, molette pour zoomer. Passez « À hauteur de fauteuil » pour rouler dans la maison.";
}
function modeFauteuil() {
  mode = "fauteuil"; orbit.enabled = false; visibilite(); placerCamera();
  $("visite-aide").textContent = "Flèches ou Z Q S D pour rouler, glisser pour regarder. Les boutons « Aller à » déplacent sans clavier.";
  renderer.domElement.focus();
}
function placerCamera() {
  cam.position.set(fauteuil.x, H[fauteuil.niveau] + OEIL, fauteuil.y);
  cam.lookAt(fauteuil.x + Math.cos(fauteuil.cap), H[fauteuil.niveau] + OEIL - 0.05, fauteuil.y + Math.sin(fauteuil.cap));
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
  ["Ascenseur", "level0", 10.4, 3.16, 0], ["Palier de l'étage", "level1", 10.6, 3.16, 0]];
function allerA(niveau, x, y, cap) {
  Object.assign(fauteuil, { niveau, x, y, cap });
  if (niveau !== cabineNiveau && dansCabine(x, y)) appelerCabine(niveau, true);
  if (mode !== "fauteuil") modeFauteuil(); else placerCamera();
}
function brancherCommandes() {
  const c = renderer.domElement;
  c.addEventListener("keydown", (e) => { const k = e.key.toLowerCase(); if (["arrowup", "arrowdown", "arrowleft", "arrowright", "z", "s", "q", "d"].includes(k)) { touches[k] = true; e.preventDefault(); } });
  c.addEventListener("keyup", (e) => { touches[e.key.toLowerCase()] = false; });
  c.addEventListener("blur", () => { touches = {}; });
  c.addEventListener("pointerdown", (e) => { if (mode === "fauteuil") { glisse = e.clientX; c.setPointerCapture(e.pointerId); } });
  c.addEventListener("pointermove", (e) => { if (glisse != null) { fauteuil.cap += (e.clientX - glisse) * 0.005; glisse = e.clientX; } });
  c.addEventListener("pointerup", () => { glisse = null; });
  addEventListener("resize", () => actif && taille());
  $("v-ensemble").onclick = modeEnsemble; $("v-fauteuil").onclick = modeFauteuil;
  const zp = $("v-points"); zp.textContent = "";
  POINTS.forEach(([nom, n, x, y, cap]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = nom; b.onclick = () => allerA(n, x, y, cap); zp.appendChild(b); });
  const lab = document.createElement("label"); lab.innerHTML = "<input type='checkbox' id='v-sans-etage'> Masquer l'étage (vue d'ensemble)"; zp.appendChild(lab);
  $("v-sans-etage").onchange = visibilite;
  // pavé de déplacement à la souris (sans clavier)
  const pad = document.createElement("div"); pad.className = "points"; pad.setAttribute("role", "group"); pad.setAttribute("aria-label", "Rouler avec la souris");
  [["↶ Tourner", () => (fauteuil.cap -= 0.35)], ["↑ Avancer", () => avancer(0.5)], ["↓ Reculer", () => avancer(-0.5)], ["Tourner ↷", () => (fauteuil.cap += 0.35)]]
    .forEach(([t, f]) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t; b.onclick = () => { if (mode !== "fauteuil") modeFauteuil(); f(); placerCamera(); }; pad.appendChild(b); });
  zp.after(pad);
  construireTablette();
}

/* ── Ascenseur et tablette ─────────────────────────────────────────────── */
function ordrePasse() {     // la tablette doit capter le Wi-Fi là où se trouve l'enfant, et l'ascenseur être relié
  const etat = window.LAMY_UI.etat(), pos = { niveau: fauteuil.niveau, x: fauteuil.x, y: fauteuil.y };
  if (!etat.liaisons.tablette || etat.liaisons.tablette.type !== "wifi") return "La tablette n'est pas réglée en Wi-Fi.";
  const w = L.cheminWifi(P, etat, SC, pos); if (!w.ok) return w.panne.texte;
  const a = L.chemin(P, etat, SC, "ascenseur"); if (!a.ok) return a.panne.texte;
  return null;
}
function appelerCabine(niveau, instant) {
  if (niveau === cabineNiveau && !cabineAnim) return;
  const depart = H[cabineNiveau], arrivee = H[niveau], avecEnfant = dansCabine(fauteuil.x, fauteuil.y) && fauteuil.niveau === cabineNiveau;
  cabineAnim = { t: 0, d: instant || reduit ? 0.0001 : 4, depart, arrivee, niveau, avecEnfant };
}
function construireTablette() {
  const t = $("tablette"); t.textContent = "";
  const ecran = document.createElement("p"); ecran.className = "ecran"; ecran.setAttribute("aria-live", "polite"); ecran.textContent = "Ascenseur au rez-de-chaussée.";
  t.appendChild(ecran);
  [["Appeler l'ascenseur", () => fauteuil.niveau], ["Aller au rez-de-chaussée", () => "level0"], ["Aller à l'étage", () => "level1"]].forEach(([txt, cible]) => {
    const b = document.createElement("button"); b.type = "button"; b.textContent = txt;
    b.onclick = () => {
      const refus = ordrePasse();
      if (refus) { ecran.textContent = "L'ordre ne passe pas : " + refus; return; }
      const n = cible();
      if (txt !== "Appeler l'ascenseur" && !dansCabine(fauteuil.x, fauteuil.y)) { ecran.textContent = "Entrez d'abord dans la cabine (bouton « Ascenseur »)."; return; }
      ecran.textContent = n === cabineNiveau ? "L'ascenseur est déjà là." : "L'ascenseur se déplace…"; appelerCabine(n);
    };
    t.appendChild(b);
  });
  t._ecran = ecran;
}

/* ── Scénario de vie animé (ou en étapes avec prefers-reduced-motion) ──── */
const attendre = (ms) => new Promise((r) => setTimeout(r, reduit ? 0 : ms));
async function rouler(niveau, x, y, cap) {
  if (reduit) { allerA(niveau, x, y, cap); return; }
  const x0 = fauteuil.x, y0 = fauteuil.y, c0 = fauteuil.cap, d = Math.hypot(x - x0, y - y0), duree = Math.max(0.6, d / VITESSE) * 1000, t0 = performance.now();
  await new Promise((fin) => { (function pas() { const u = Math.min(1, (performance.now() - t0) / duree); fauteuil.x = x0 + (x - x0) * u; fauteuil.y = y0 + (y - y0) * u; fauteuil.cap = c0 + (cap - c0) * u; fauteuil.niveau = niveau; placerCamera(); u < 1 ? requestAnimationFrame(pas) : fin(); })(); });
}
async function jouer(v) {
  if (scenarioEnCours) return; scenarioEnCours = true;
  const ol = $("scenario-etapes"); ol.textContent = "";
  const dire = (t, cls) => { const li = document.createElement("li"); li.textContent = t; if (cls) li.className = cls; ol.appendChild(li); };
  if (mode !== "fauteuil") modeFauteuil();
  cabineNiveau = "level0"; cabine.forEach((o) => (o.position.y = o.userData.y0 ?? (o.userData.y0 = o.position.y))); lumiereChambre.intensity = 3; voletChambre.scale.y = 1; voletChambre.position.y = 2.3;
  const ETAPES = [
    async () => { allerA("level0", -1.2, 7.0, Math.PI * 0.95); await attendre(600); },
    async () => { await rouler("level0", 0.8, 6.9, 0); await rouler("level0", 7.8, 4.6, -0.5); await rouler("level0", 10.4, 3.16, 0); },
    async () => { await rouler("level0", 12.8, 3.16, Math.PI); appelerCabine("level1"); await attendre(4300); },
    async () => { await rouler("level1", 10.6, 3.16, Math.PI); await attendre(500); },
    async () => { allerA("level0", -0.9, 6.6, Math.PI * 0.85); for (let i = 0; i <= 20; i++) { voletChambre.scale.y = 1 + i * 6; voletChambre.position.y = 2.3 - i * 0.03; await attendre(60); } },
    async () => { lumiereChambre.intensity = 0; await attendre(800); }];
  for (let i = 0; i < v.etapes.length; i++) {
    const e = v.etapes[i];
    if (!e.ok) { dire(e.texte + " — arrêt", "ko"); dire("Pourquoi : " + v.arret.explication, "ko"); break; }
    await ETAPES[i]();
    dire(e.texte + " — réussi", "ok");
  }
  if (!v.arret) dire("Tout fonctionne : l'enfant se déplace seul dans la maison.", "ok");
  scenarioEnCours = false;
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
    $("visite-aide").textContent = "La 3D est lente sur ce poste : utilisez les boutons « Aller à », ou fermez la visite. Le scénario se lit aussi étape par étape.";
  }
}
let boucleEnCours = false;
function lancerBoucle() { if (boucleEnCours) return; boucleEnCours = true; window.LAMY3D.boucles = 1; horloge.getDelta(); fluidite.t0 = 0; requestAnimationFrame(boucle); }
function boucle(t) {
  if (!actif) { boucleEnCours = false; window.LAMY3D.boucles = 0; return; }
  surveiller(t);
  const dt = Math.min(0.05, horloge.getDelta());
  if (mode === "fauteuil") {
    if (touches.arrowup || touches.z) avancer(VITESSE * dt);
    if (touches.arrowdown || touches.s) avancer(-VITESSE * dt);
    if (touches.arrowleft || touches.q) fauteuil.cap -= ROT * dt;
    if (touches.arrowright || touches.d) fauteuil.cap += ROT * dt;
  }
  if (cabineAnim) {
    const a = cabineAnim; a.t = Math.min(1, a.t + dt / a.d);
    const y = a.depart + (a.arrivee - a.depart) * (a.t < 0.5 ? 2 * a.t * a.t : 1 - Math.pow(-2 * a.t + 2, 2) / 2);
    cabine.forEach((o) => { if (o.userData.y0 === undefined) o.userData.y0 = o.position.y; o.position.y = o.userData.y0 + y; });
    if (a.avecEnfant) { fauteuil.niveau = a.niveau; cam.position.y = y + OEIL; }
    if (a.t >= 1) { cabineNiveau = a.niveau; cabineAnim = null; const e = $("tablette")._ecran; if (e) e.textContent = "Ascenseur arrivé " + (a.niveau === "level0" ? "au rez-de-chaussée." : "à l'étage."); }
  }
  if (mode === "fauteuil" && !(cabineAnim && cabineAnim.avecEnfant)) placerCamera();
  if (mode === "ensemble") orbit.update();
  renderer.render(scene, cam);
  requestAnimationFrame(boucle);
}

/* ── Branchement à l'interface 2D ──────────────────────────────────────── */
if (webglDispo()) {
  window.LAMY3D = { version: 1, memoire: () => renderer ? renderer.info.memory.geometries + renderer.info.memory.textures : null };
  addEventListener("lamy:visite", async (ev) => {
    try { await initialiser(); } catch (e) { return; }
    majMateriel(ev.detail);
    if (actif) return;                       // déjà ouverte : pas de seconde boucle de rendu
    actif = true; taille(); if (mode === "ensemble") modeEnsemble(); else visibilite(); lancerBoucle();
  });
  addEventListener("lamy:visite-fermee", () => { actif = false; touches = {}; });
  addEventListener("lamy:etat", (ev) => majMateriel(ev.detail));
  addEventListener("lamy:scenario", async (ev) => { if (!maison) { window.LAMY_UI.afficherScenario(ev.detail); return; } jouer(ev.detail); });
}
