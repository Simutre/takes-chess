// Boîte à outils offerte à chaque fichier de duel.
//
// Repère : la victime est à l'origine, l'attaquant sur -X, Y vers le haut. L'attaquant doit
// finir à l'origine. Les instants sont en secondes depuis le début du duel.
// Une pose : position x y z ; lx/lz = inclinaison vers +X/+Z autour du pivot px py pz ;
// yaw = rotation sur soi ; sx sy sz = étirement ; flash = éclat lumineux de la pièce.
import * as THREE from 'three';
import { Chronologie, courbes, hasard } from './chronologie.js';
import { Particules, FORMES } from './particules.js';
import { Debris } from './fragments.js';

export const RAD = Math.PI / 180;
export const PALETTE = {
  w: { vif: '#ffd06a', fonce: '#ff9a2e', clair: '#fff0c4' },
  b: { vif: '#b07cff', fonce: '#6b3df5', clair: '#eadcff' },
  poussiere: ['#c4b394', '#948672', '#efe5d0'],
  etincelle: ['#fff2c0', '#ffc04d', '#ff8a2a'],
};
const POSE = { x: 0, y: 0, z: 0, yaw: 0, lx: 0, lz: 0, px: 0, py: 0, pz: 0, sx: 1, sy: 1, sz: 1, flash: 0, visible: 1 };

let halo;
function textureHalo() {
  if (halo) return halo;
  const n = 64, d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const r = Math.hypot(x - 31.5, y - 31.5) / 31.5;
      const a = Math.max(0, Math.exp(-4.5 * r * r) - 0.011) * 255;
      d.set([255, 255, 255, a], (y * n + x) * 4);
    }
  }
  halo = new THREE.DataTexture(d, n, n);
  halo.magFilter = halo.minFilter = THREE.LinearFilter;
  halo.needsUpdate = true;
  return halo;
}

/** Rayon lumineux dont le bord s'estompe. */
const matiereRayon = (couleur, opacite) => new THREE.ShaderMaterial({
  uniforms: { c: { value: new THREE.Color(couleur) }, a: { value: opacite } },
  vertexShader: 'varying vec3 n; varying vec3 v; varying float l; void main(){ l = position.y; vec4 p = modelViewMatrix * vec4(position,1.); n = normalMatrix * normal; v = -p.xyz; gl_Position = projectionMatrix * p; }',
  fragmentShader: `varying vec3 n; varying vec3 v; varying float l; uniform vec3 c; uniform float a;
    void main(){ gl_FragColor = vec4(c, a * pow(abs(dot(normalize(n), normalize(v))), 3.) * smoothstep(0., .09, .5 - abs(l))); // les deux bouts s'estompent
    #include <colorspace_fragment>
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});

class Acteur {
  constructor(chrono, modele, materiaux, couleur, base) {
    this.modele = modele;
    this.couleur = couleur;
    this.materiaux = materiaux;
    this.pose = chrono.pose({ ...POSE, ...base });
    this.objet = new THREE.Group();
    this.objet.matrixAutoUpdate = false;
    const m = new THREE.Mesh(modele.geometrie, materiaux.corps);
    m.castShadow = m.receiveShadow = true;
    this.objet.add(m);
  }

  matrice(sortie = new THREE.Matrix4()) {
    const p = this.pose, a = new THREE.Matrix4();
    sortie.makeTranslation(p.x + p.px, p.y + p.py, p.z + p.pz);
    sortie.multiply(a.makeRotationZ(-p.lx)).multiply(a.makeRotationX(p.lz));
    sortie.multiply(a.makeTranslation(-p.px, -p.py, -p.pz));
    sortie.multiply(a.makeRotationY(p.yaw)).multiply(a.makeScale(p.sx, p.sy, p.sz));
    return sortie;
  }

  /** Point de la pièce à la hauteur h, dans le repère du duel. */
  point(h = 0) {
    return new THREE.Vector3(0, h, 0).applyMatrix4(this.matrice());
  }

  appliquer() {
    this.matrice(this.objet.matrix);
    this.objet.matrixWorldNeedsUpdate = true;
    this.objet.visible = this.pose.visible > 0.5;
    this.materiaux.corps.emissiveIntensity = this.pose.flash;
  }
}

export class PlateauDuel {
  constructor({ attaquant, victime, distance, duree, decalage, graine, sol, sons }) {
    this.chrono = new Chronologie();
    this.duree = duree;
    this.t0 = decalage;
    this.D = distance;
    this.alea = hasard(graine);
    this.sol = sol;
    this.sons = sons;
    this.groupe = new THREE.Group();
    this.A = new Acteur(this.chrono, attaquant.modele, attaquant.materiaux, attaquant.couleur, attaquant.base);
    this.V = new Acteur(this.chrono, victime.modele, victime.materiaux, victime.couleur, victime.base);
    this.groupe.add(this.A.objet, this.V.objet);
    this.att = this.A.pose;
    this.vic = this.V.pose;
    /** Caméra : regarde (x, y, z), angle a (0 = de profil, + = dans le dos de l'attaquant), élévation el, distance d. */
    this.camera = this.chrono.pose({ zoom: 0, x: -distance / 2, y: 0.5, z: 0, a: 15 * RAD, el: 17 * RAD, d: 4.6 });
    this.ambiance = this.chrono.pose({ ombre: 0 });
    this.secousses = [];
    this.frissons = [];
    this.lumieres = [];
    this.accessoires = [];
    this.debris = [];
    this.differes = [];
    this.nuage = new Particules(false);
    this.lueurs = new Particules(true);
    this.teinteA = PALETTE[attaquant.couleur];
    this.teinteV = PALETTE[victime.couleur];
  }

  // ------------------------------------------------------------ mouvement

  vers(pose, t, d, cible, courbe) { this.chrono.vers(pose, t + this.t0, d, cible, courbe); }
  poser(pose, t, cible) { this.vers(pose, t, 0, cible, 'lin'); }
  effet(t, d, fn) { this.chrono.effet(t + this.t0, d, fn); }

  /** Saut en cloche jusqu'à la cible. */
  sauter(pose, t, d, cible, hauteur) {
    this.vers(pose, t, d, cible, 'lin');
    this.effet(t, d, (k) => { pose.y += 4 * hauteur * k * (1 - k); });
  }

  /** Rebond élastique après un choc : la pièce s'écrase puis reprend sa forme. */
  rebondir(pose, t, force = 0.25, d = 0.5) {
    this.effet(t, d, (k, s) => {
      const e = 1 - force * Math.exp(-6 * k) * Math.cos(s * 26) * Math.min(1, s / 0.03) * (1 - k);
      pose.sy *= e;
      pose.sx /= Math.sqrt(e);
      pose.sz /= Math.sqrt(e);
    });
  }

  /** Étire (k > 1) ou tasse (k < 1) en gardant le volume. */
  etirer(pose, t, d, k, courbe = 'out') {
    this.vers(pose, t, d, { sy: k, sx: 1 / Math.sqrt(k), sz: 1 / Math.sqrt(k) }, courbe);
  }

  trembler(pose, t, d, force = 0.02, frequence = 70) {
    this.effet(t, d, (k, s) => {
      const f = force * Math.sin(Math.PI * k);
      pose.x += Math.sin(s * frequence) * f;
      pose.z += Math.sin(s * frequence * 1.3 + 1) * f * 0.6;
    });
  }

  // ------------------------------------------------------------ mise en scène

  cadrer(t, d, cible, courbe = 'inOut') { this.vers(this.camera, t, d, cible, courbe); }
  assombrir(t, d, ombre) { this.vers(this.ambiance, t, d, { ombre }, 'sin'); }
  secouer(t, force = 0.05, d = 0.5) { this.secousses.push({ t: t + this.t0, force, d }); }
  /** Fait sursauter les pièces restées autour. */
  frissonner(t, force = 0.12) { this.frissons.push({ t: t + this.t0, force }); }
  son(t, nom, options) { this.chrono.evenement(t + this.t0, () => this.sons?.jouer(nom, options)); }

  lumiere(t, d, position, couleur, force = 6) {
    this.lumieres.push({ t: t + this.t0, d, position, couleur: new THREE.Color(couleur), force });
  }

  /** Objet 3D visible de t à t + d ; maj(objet, k, secondes) après la pose des pièces. */
  accessoire(objet, t, d, maj) {
    objet.visible = false;
    this.groupe.add(objet);
    this.accessoires.push({ objet, t: t + this.t0, d, maj });
    return objet;
  }

  // ------------------------------------------------------------ effets

  /** Particules libres. pos : point ou (i) => point ; vit : (alea, i) => vecteur. */
  emettre(t, o) {
    const a = this.alea;
    const teintes = (o.couleurs ?? PALETTE.poussiere).map((c) => new THREE.Color(c));
    const entre = ([x, y]) => x + (y - x) * a();
    for (let i = 0; i < o.n; i++) {
      const p = typeof o.pos === 'function' ? o.pos(i, a) : o.pos;
      const e = o.ecart ?? 0;
      (o.additif ? this.lueurs : this.nuage).ajouter({
        t: t + this.t0 + a() * (o.etale ?? 0),
        pos: [p[0] + (a() - 0.5) * e, Math.max(p[1] + (a() - 0.5) * e, p[1] >= 0 ? 0.01 : -9), p[2] + (a() - 0.5) * e],
        vit: o.vit ? o.vit(a, i) : [0, 0, 0],
        g: o.g ?? 0,
        frein: o.frein ?? 0,
        duree: entre(o.vie ?? [0.4, 0.8]),
        taille: o.taille ?? [0.1, 0.1],
        alpha: o.alpha ?? 1,
        forme: FORMES[o.forme ?? 'lueur'],
        couleur: teintes[Math.floor(a() * teintes.length)],
      });
    }
  }

  /** Couronne de poussière au ras du sol. */
  poussiere(t, pos, n = 16, force = 1) {
    this.emettre(t, {
      n, pos, ecart: 0.18, forme: 'fumee', alpha: 0.7, taille: [0.12 * force ** 0.5, 0.42 * force ** 0.5],
      vie: [0.45, 1.0], frein: 4,
      vit: (a) => { const h = a() * 6.28, v = (0.9 + a() * 1.5) * force; return [Math.cos(h) * v, 0.15 + a() * 0.7 * force, Math.sin(h) * v]; },
    });
  }

  copeaux(t, pos, n = 14, force = 1, couleurs = PALETTE.poussiere) {
    this.emettre(t, {
      n, pos, ecart: 0.15, forme: 'copeau', couleurs, alpha: 1, taille: [0.05, 0.03], vie: [0.5, 1], g: 8,
      vit: (a) => { const h = a() * 6.28, v = (0.4 + a() * 1.6) * force; return [Math.cos(h) * v, (1.2 + a() * 2) * force, Math.sin(h) * v]; },
    });
  }

  etincelles(t, pos, n = 24, force = 1, couleurs = PALETTE.etincelle) {
    this.emettre(t, {
      n, pos, additif: true, couleurs, taille: [0.12, 0.03], vie: [0.25, 0.65], g: 5, frein: 2,
      vit: (a) => {
        const h = a() * 6.28, c = a() * 2 - 1, r = Math.sqrt(1 - c * c), v = (1.5 + a() * 3.5) * force;
        return [Math.cos(h) * r * v, c * v + 0.8, Math.sin(h) * r * v];
      },
    });
    this.halo(t, 0.22, pos, couleurs[1] ?? couleurs[0], 0.9 * force);
  }

  /** Traînée lumineuse derrière une pièce en mouvement. */
  trainee(acteur, t, d, { n = 120, hauteurs = [0.1, 1], couleurs, taille = [0.16, 0.02], vie = [0.25, 0.55], alpha = 0.8, forme = 'lueur', additif = true, derive = 0.25 } = {}) {
    this.differes.push(() => {
      for (let i = 0; i < n; i++) {
        const u = (d * (i + this.alea())) / n;
        this.chrono.evaluer(t + this.t0 + u);
        const p = acteur.point(hauteurs[0] + (hauteurs[1] - hauteurs[0]) * this.alea());
        this.emettre(t + u, {
          n: 1, pos: p.toArray(), couleurs, taille, vie, alpha, forme, additif, ecart: 0.08,
          vit: (a) => [(a() - 0.5) * derive, (a() - 0.5) * derive, (a() - 0.5) * derive],
        });
      }
    });
  }

  halo(t, d, position, couleur, taille = 1, force = 1) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: textureHalo(), color: couleur, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false,
    }));
    s.renderOrder = 13;
    this.accessoire(s, t, d, (o, k, sec) => {
      const p = typeof position === 'function' ? position(k, sec) : position;
      p.isVector3 ? o.position.copy(p) : o.position.fromArray(p);
      const e = typeof taille === 'function' ? taille(k, sec) : taille * (0.5 + 1.2 * courbes.out(k));
      o.scale.setScalar(e * 2);
      o.material.opacity = typeof force === 'function' ? force(k) : force * (1 - k) ** 1.5;
    });
  }

  /** Onde circulaire. face = true : tournée vers la caméra, sinon à plat au sol. */
  onde(t, d, pos, { rayon = 1.6, couleur = '#ffffff', force = 0.8, epaisseur = 0.16, face = false, additif = true } = {}) {
    const g = new THREE.RingGeometry(1 - epaisseur, 1, 72);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({
      color: couleur, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
      blending: additif ? THREE.AdditiveBlending : THREE.NormalBlending,
    }));
    if (!face) m.rotation.x = -Math.PI / 2;
    m.renderOrder = 10;
    this.accessoire(m, t, d, (o, k) => {
      o.position.set(pos[0], pos[1] + (face ? 0 : 0.02), pos[2]);
      o.scale.setScalar(Math.max(0.001, rayon * courbes.out(k)));
      o.material.opacity = force * (1 - k) ** 1.4;
      if (face && this.cameraMonde) {
        o.parent.updateMatrixWorld();
        o.lookAt(this.cameraMonde);
      }
    });
  }

  /** Rayon d'énergie entre deux points mobiles. */
  rayon(t, d, depuis, jusque, couleur, epaisseur = 0.07) {
    const groupe = new THREE.Group();
    const couches = [[1.5, couleur, 0.9], [4.2, couleur, 0.5], [0.6, '#ffffff', 1]].map(([r, c, a]) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true), matiereRayon(c, a));
      m.renderOrder = 12;
      groupe.add(m);
      return { m, r };
    });
    const haut = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
    this.accessoire(groupe, t, d, (o, k, s) => {
      const a = depuis(k, s), b = jusque(k, s);
      dir.subVectors(b, a);
      const l = Math.max(0.001, dir.length());
      o.position.addVectors(a, b).multiplyScalar(0.5);
      o.quaternion.setFromUnitVectors(haut, dir.divideScalar(l));
      const e = epaisseur * Math.min(1, s / 0.08, (1 - k) * d / 0.06) * (1 + 0.18 * Math.sin(s * 90) + 0.1 * Math.sin(s * 141));
      for (const { m, r } of couches) m.scale.set(e * r, l, e * r);
    });
  }

  /** Brise une pièce en ses fragments ; elle disparaît à cet instant. */
  briser(acteur, t, options) {
    this.poser(acteur.pose, t, { visible: 0 });
    this.differes.push(() => {
      this.chrono.evaluer(t + this.t0 - 1e-4);
      const fin = (options.fin ?? this.duree) + this.t0;
      const d = new Debris(acteur.modele, acteur.materiaux, acteur.matrice(), t + this.t0, fin, { sol: this.sol, ...options }, this.alea);
      this.debris.push(d);
      this.groupe.add(d.groupe);
    });
  }

  // ------------------------------------------------------------ gestes composés

  /** Accessoire piloté comme une pièce : renvoie une pose animable (position, rotation, taille). */
  objet(objet3D, t, d, base = {}, maj) {
    const p = this.chrono.pose({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, sx: 1, sy: 1, sz: 1, ...base });
    objet3D.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial) o.castShadow = o.receiveShadow = true; });
    this.accessoire(objet3D, t, d, (o, k, sec) => {
      o.position.set(p.x, p.y, p.z);
      o.rotation.set(p.rx, p.ry, p.rz);
      o.scale.set(Math.max(1e-4, p.sx), Math.max(1e-4, p.sy), Math.max(1e-4, p.sz));
      maj?.(o, k, sec, p);
    });
    return p;
  }

  /** Taille uniforme. */
  taille(pose, t, d, k, courbe = 'depasse') { this.vers(pose, t, d, { sx: k, sy: k, sz: k }, courbe); }

  /** Penche une pièce droite, en appui sur le bord de son socle. */
  pencher(pose, t, d, degres, courbe = 'out', bord = 0.26) {
    this.poser(pose, t, { px: Math.sign(degres) * bord, py: 0 });
    this.vers(pose, t, d, { lx: degres * RAD }, courbe);
  }

  redresser(pose, t, d, courbe = 'inOut') { this.vers(pose, t, d, { lx: 0, lz: 0 }, courbe); }

  /** Saut complet : appel, envol étiré, réception. */
  bond(pose, t, d, cible, hauteur, { force = 0.2, son = 'bois', volume = 0.8 } = {}) {
    this.etirer(pose, t - 0.1, 0.1, 0.8);
    this.etirer(pose, t, 0.08, 1.12);
    this.etirer(pose, t + d * 0.6, d * 0.4, 1);
    this.sauter(pose, t, d, cible, hauteur);
    this.rebondir(pose, t + d, force, 0.4);
    if (cible.x !== undefined) this.poussiere(t + d, [cible.x, 0.03, cible.z ?? 0], 9, 0.65);
    if (son) this.son(t + d, son, { force: volume });
  }

  /** Choc : étincelles, onde, éclair et secousse. */
  impact(t, pos, { force = 1, couleurs = PALETTE.etincelle, son = 'impact', ton = 1 } = {}) {
    this.etincelles(t, pos, Math.round(34 * force), force, couleurs);
    this.onde(t, 0.36, pos, { rayon: 0.85 * force, face: true, couleur: couleurs[0], force: 0.5, epaisseur: 0.06 });
    this.lumiere(t, 0.32, [pos[0], pos[1] + 0.2, pos[2]], couleurs[1] ?? couleurs[0], 9 * force);
    this.secouer(t, 0.085 * force, 0.45);
    if (son) this.son(t, son, { force: Math.min(1.1, 0.6 + 0.4 * force), ton });
  }

  /** Atterrissage lourd. */
  tomber(pose, t, pos, { force = 1, teinte, son = 'impact', ton = 0.85 } = {}) {
    this.rebondir(pose, t, 0.27 * force, 0.5);
    this.secouer(t, 0.1 * force, 0.5);
    this.frissonner(t, 0.16 * force);
    this.poussiere(t, [pos[0], 0.04, pos[2]], Math.round(28 * force), 1.2 * force);
    if (teinte) this.onde(t, 0.55, [pos[0], 0, pos[2]], { rayon: 2.1 * force, couleur: teinte, force: 0.75 });
    if (son) this.son(t, son, { force: Math.min(1.1, 0.5 + 0.5 * force), ton });
  }

  /** Éclatement en rayonnant depuis un centre. */
  eclater(acteur, t, { centre = [0, 0.5, 0], force = 2.2, haut = 1.2, biais = [0, 0, 0], tourne = 16, ...options } = {}) {
    this.briser(acteur, t, {
      fin: this.duree + 0.15, disparition: 0.35, ...options,
      vitesse: (c, i, a) => {
        const x = c.x - centre[0], y = c.y - centre[1], z = c.z - centre[2] + (a() - 0.5) * 0.3;
        const l = Math.hypot(x, y, z) + 0.12, v = force * (0.6 + a() * 0.7);
        return {
          v: [(x / l) * v + biais[0], (y / l) * v * 0.7 + haut * (0.6 + a() * 0.8) + biais[1], (z / l) * v + biais[2]],
          w: [(a() - 0.5) * tourne, (a() - 0.5) * tourne, (a() - 0.5) * tourne],
        };
      },
    });
  }

  // ------------------------------------------------------------ lecture

  finaliser() {
    for (const f of this.differes) f();
    for (const p of [this.nuage, this.lueurs]) {
      const o = p.construire();
      if (o) this.groupe.add(o);
    }
  }

  /** Place tout à l'instant t (temps total, approche comprise). */
  evaluer(t, hauteurPx) {
    this.chrono.evaluer(t);
    this.A.appliquer();
    this.V.appliquer();
    for (const a of this.accessoires) {
      const s = t - a.t;
      a.objet.visible = s >= 0 && s < a.d;
      if (a.objet.visible) a.maj(a.objet, s / a.d, s);
    }
    for (const d of this.debris) d.maj(t);
    this.nuage.maj(t, hauteurPx);
    this.lueurs.maj(t, hauteurPx);
  }

  secousse(t) {
    let x = 0, y = 0;
    for (const s of this.secousses) {
      const e = t - s.t;
      if (e < 0 || e > s.d) continue;
      const f = s.force * (1 - e / s.d) ** 2;
      x += f * Math.sin(e * 83 + s.t * 7);
      y += f * Math.sin(e * 97 + 1.3 + s.t * 5);
    }
    return { x, y };
  }

  /** Sursaut d'une pièce voisine placée à la distance r du duel. */
  frisson(t, r) {
    let y = 0;
    for (const f of this.frissons) {
      const e = t - f.t - r * 0.045;
      if (e > 0 && e < 0.32) y = Math.max(y, (f.force * 4 * (e / 0.32) * (1 - e / 0.32)) / (1 + r * 0.35));
    }
    return y;
  }

  lumieresActives(t) {
    const l = [];
    for (const x of this.lumieres) {
      const k = (t - x.t) / x.d;
      if (k < 0 || k >= 1) continue;
      const p = typeof x.position === 'function' ? x.position(k) : x.position;
      l.push({ p: p.isVector3 ? p : new THREE.Vector3(...p), couleur: x.couleur, force: x.force * Math.min(1, k * 12) * (1 - k) });
    }
    return l.sort((a, b) => b.force - a.force);
  }

  liberer() {
    this.groupe.removeFromParent();
    this.nuage.liberer();
    this.lueurs.liberer();
    for (const { objet } of this.accessoires) {
      objet.traverse((o) => { if (!o.isSprite) o.geometry?.dispose(); o.material?.dispose(); });
    }
    for (const a of [this.A, this.V]) { a.materiaux.corps.dispose(); a.materiaux.coeur.dispose(); }
  }
}
