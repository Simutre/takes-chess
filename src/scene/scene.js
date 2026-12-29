// Affichage 3D : pièces, caméra, déplacements et lecture des duels. Ne décide d'aucune règle.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { creerMateriaux } from './modeles.js';
import { creerEchiquier, creerFond, Marques, solMonde, versCase, versPosition } from './decor.js';
import { preparerDuel } from '../duel/lecteur.js';
import { trouverDuel } from '../duels/index.js';
import { bulle, chaine, couronne, pontLevis, runes, tornade, trou } from '../duel/accessoires.js';
import { courbes } from '../duel/chronologie.js';

const FOV = 26;
const mix = (a, b, k) => a + (b - a) * k;
const LACET = { w: Math.PI / 2 - 1.0, b: -Math.PI / 2 - 1.0 }; // cavaliers légèrement de trois quarts

export class Scene {
  constructor(conteneur, modeles, sons) {
    this.conteneur = conteneur;
    this.modeles = modeles;
    this.sons = sons;
    this.pieces = new Map(); // case -> { objet, maille, type, couleur }
    this.deplacements = [];
    this.lecture = null;
    this.azimut = 0;
    this.azimutCible = 0;
    this.sale = true;

    const r = this.rendu = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.NeutralToneMapping;
    conteneur.append(r.domElement);

    const s = this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(r);
    s.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 150);
    this.cle = new THREE.DirectionalLight('#fff1dc', 2.0);
    this.cle.position.set(-7, 9, 3.5);
    this.cle.castShadow = true;
    this.cle.shadow.mapSize.set(2048, 2048);
    Object.assign(this.cle.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 25 });
    this.cle.shadow.normalBias = 0.02;
    this.cle.shadow.radius = 3;
    this.contre = new THREE.DirectionalLight('#a9c6ff', 1.1);
    this.contre.position.set(6, 5, -7);
    this.lampes = [0, 1].map(() => new THREE.PointLight('#ffffff', 0, 9, 1.6));
    this.fond = creerFond();
    this.echiquier = creerEchiquier();
    this.marques = new Marques();
    s.add(this.fond, this.cle, this.contre, ...this.lampes, this.echiquier.groupe, this.marques.groupe);

    const partages = (o) => ({ w: creerMateriaux('w', o).corps, b: creerMateriaux('b', o).corps });
    this.mat = partages({});
    this.matFantome = partages({ transparent: true, opacity: 1 });

    new ResizeObserver(() => this.redimensionner()).observe(conteneur);
    this.redimensionner();
    let avant = performance.now();
    const boucle = (t) => {
      requestAnimationFrame(boucle);
      const dt = Math.min(0.1, Math.max(0, (t - avant) / 1000));
      avant = t;
      this.avancer(dt);
    };
    requestAnimationFrame(boucle);
  }

  /** Compile d'avance les effets des duels, pour que le premier démarre sans à-coup. */
  prechauffer() {
    const prep = this.preparer({ attaquant: { type: 'dame', couleur: 'w' }, victime: { type: 'dame', couleur: 'b' }, de: 'a1', sur: 'c3' });
    const fantome = new THREE.Mesh(this.modeles.pion.geometrie, this.matFantome.w);
    fantome.receiveShadow = true;
    prep.plateau.groupe.add(fantome, tornade('#fff', '#fff'), bulle('#fff'), chaine('#fff'), couronne(), pontLevis(), trou(), runes('#fff'));
    this.scene.add(prep.plateau.groupe);
    this.rendu.compile(this.scene, this.camera);
    prep.plateau.groupe.removeFromParent();
    this.reserve = prep; // garde les programmes en mémoire
  }

  // ------------------------------------------------------------ pièces

  creerPiece(type, couleur) {
    const maille = new THREE.Mesh(this.modeles[type].geometrie, this.mat[couleur]);
    maille.castShadow = maille.receiveShadow = true;
    maille.rotation.y = LACET[couleur];
    const objet = new THREE.Group();
    objet.add(maille);
    this.scene.add(objet);
    return { objet, maille, type, couleur };
  }

  /** Recale toutes les pièces sur l'état réel de la partie. */
  synchroniser(plateau) {
    this.terminer();
    const voulu = new Map(plateau.map((p) => [p.case, p]));
    for (const [c, p] of this.pieces) {
      const v = voulu.get(c);
      if (!v || v.type !== p.type || v.couleur !== p.couleur) {
        p.objet.removeFromParent();
        this.pieces.delete(c);
      }
    }
    for (const [c, v] of voulu) {
      if (!this.pieces.has(c)) this.pieces.set(c, this.creerPiece(v.type, v.couleur));
      const { objet, maille, couleur } = this.pieces.get(c);
      objet.position.copy(versPosition(c));
      objet.scale.setScalar(1);
      objet.visible = true;
      maille.material = this.mat[couleur];
      maille.castShadow = true;
    }
    this.sale = true;
  }

  // ------------------------------------------------------------ coups

  /** Anime un coup déjà joué. avecDuel = false : simple glissement, même pour une prise. */
  async animer(coup, avecDuel = true) {
    if (coup.victime && avecDuel) {
      await this.jouerDuel(this.preparer({
        attaquant: { type: coup.type, couleur: coup.couleur },
        victime: { type: coup.victime, couleur: coup.couleur === 'w' ? 'b' : 'w' },
        de: coup.de, sur: coup.caseVictime, fin: coup.vers,
      }));
    } else {
      const trajets = [{ de: coup.de, vers: coup.vers, saut: coup.type === 'cavalier' ? 0.8 : 0.06 }];
      if (coup.roque) trajets.push({ ...coup.roque, saut: 0.9, retard: 0.12 });
      await this.glisser(trajets, coup.caseVictime);
      this.sons?.jouer(coup.victime ? 'prise' : 'pose');
    }
    if (coup.promotion && avecDuel && !this.passe) await this.promouvoir(coup);
    this.passe = false;
  }

  glisser(trajets, victime) {
    const v = victime && this.pieces.get(victime);
    return Promise.all(trajets.map(({ de, vers, saut, retard = 0 }) => new Promise((fin) => {
      const p = this.pieces.get(de);
      const a = p.objet.position.clone(), b = versPosition(vers);
      const duree = 0.2 + 0.025 * a.distanceTo(b);
      this.ajouterMouvement(duree, retard, (k) => {
        const e = courbes.inOut(k);
        p.objet.position.lerpVectors(a, b, e);
        p.objet.position.y = mix(a.y, 0, e) + 4 * saut * k * (1 - k);
        if (v && k > 0.6) v.objet.visible = false;
      }, fin);
    })));
  }

  promouvoir(coup) {
    const ancienne = this.pieces.get(coup.de) ?? this.pieces.get(coup.vers);
    if (ancienne) ancienne.objet.visible = false;
    const neuve = this.creerPiece(coup.promotion, coup.couleur);
    neuve.objet.position.copy(versPosition(coup.vers));
    this.sons?.jouer('promotion');
    return new Promise((fin) => this.ajouterMouvement(0.7, 0, (k) => {
      const e = courbes.ressort(k);
      neuve.objet.scale.set(mix(0.5, 1, e), mix(0.2, 1, e), mix(0.5, 1, e));
      neuve.maille.rotation.y = LACET[coup.couleur] + (1 - courbes.out(k)) * 6;
    }, () => { neuve.objet.removeFromParent(); fin(); }));
  }

  ajouterMouvement(duree, retard, maj, fin) {
    this.deplacements.push({ t: -retard, duree, maj, fin });
  }

  /** Bouton « Passer » : tout s'arrête, l'appelant recale ensuite la scène. */
  passer() {
    this.passe = true;
    this.sons?.couper();
    this.terminer();
  }

  terminer() {
    const d = this.deplacements;
    this.deplacements = [];
    for (const m of d) { m.maj(1); m.fin(); }
    if (this.lecture) this.finirLecture();
  }

  // ------------------------------------------------------------ duels

  preparer({ attaquant, victime, de, sur, fin = sur }) {
    const duel = trouverDuel(attaquant.type, victime.type);
    const camp = (p) => ({
      modele: this.modeles[p.type], materiaux: creerMateriaux(p.couleur), couleur: p.couleur, yaw: LACET[p.couleur],
    });
    const prep = preparerDuel(duel, {
      attaquant: camp(attaquant), victime: camp(victime),
      de: versPosition(de), sur: versPosition(sur), fin: versPosition(fin),
      azimut: this.azimut, solMonde, sons: this.sons,
    });
    prep.originaux = [de, sur].map((c) => this.pieces.get(c)).filter(Boolean);
    prep.fantomes = this.piecesGenantes(prep, versPosition(sur));
    prep.centre = versPosition(sur);
    return prep;
  }

  /** Pièces trop proches de l'action ou placées entre elle et la caméra. */
  piecesGenantes(prep, centre) {
    const autres = [...this.pieces.values()].filter((p) => !prep.originaux.includes(p));
    const gene = new Set();
    const seg = new THREE.Vector2(), v = new THREE.Vector2();
    for (let t = 0.3; t < prep.total - 0.4; t += 0.15) {
      prep.plateau.chrono.evaluer(t);
      const c = prep.cadre(this.azimut);
      const d = c.d * this.recul() * 1.24;
      const cam = this.placement({ ...c, d });
      seg.set(cam.x - c.x, cam.z - c.z);
      for (const p of autres) {
        const q = p.objet.position;
        v.set(q.x - c.x, q.z - c.z);
        const k = Math.max(0, Math.min(1.05, v.dot(seg) / seg.lengthSq()));
        const h = c.y - 0.6 + (cam.y - c.y) * k;
        const large = 0.75 + 0.9 * (1 - k);
        if (Math.hypot(v.x - seg.x * k, v.y - seg.y * k) < large && h < 1.7) gene.add(p);
        if (Math.hypot(q.x - centre.x, q.z - centre.z) < 1.5) gene.add(p);
      }
    }
    return gene;
  }

  jouerDuel(prep, { vitesse = 1, enPause = false, surImage } = {}) {
    if (this.lecture) this.finirLecture();
    this.scene.add(prep.plateau.groupe);
    for (const p of prep.originaux) p.objet.visible = false;
    for (const p of prep.fantomes) {
      p.maille.material = this.matFantome[p.couleur];
    }
    this.marques.groupe.visible = false;
    return new Promise((fin) => {
      this.lecture = { prep, t: 0, vitesse, enPause, surImage, fin };
      this.placerDuel(0);
    });
  }

  placerDuel(t) {
    const { prep } = this.lecture;
    this.lecture.t = t;
    prep.plateau.cameraMonde = this.camera.position;
    prep.plateau.evaluer(t, this.hauteurPx);
    const zoom = prep.plateau.camera.zoom;
    for (const p of prep.fantomes) {
      this.matFantome[p.couleur].opacity = 1 - 0.93 * Math.min(1, zoom * 1.4);
      // presque invisible, elle ne doit plus masquer les lueurs placées derrière elle
      this.matFantome[p.couleur].depthWrite = zoom < 0.3;
      p.maille.castShadow = zoom < 0.3;
    }
    for (const p of this.pieces.values()) {
      if (!prep.originaux.includes(p)) p.objet.position.y = prep.plateau.frisson(t, p.objet.position.distanceTo(prep.centre));
    }
    this.sale = true;
  }

  finirLecture() {
    const { prep, fin } = this.lecture;
    this.lecture = null;
    prep.liberer();
    for (const p of this.pieces.values()) p.objet.position.y = 0;
    for (const p of prep.originaux) p.objet.visible = true;
    for (const p of prep.fantomes) {
      p.maille.material = this.mat[p.couleur];
      p.maille.castShadow = true;
    }
    this.marques.groupe.visible = true;
    this.sale = true;
    fin();
  }

  // ------------------------------------------------------------ caméra et rendu

  orienter(camp, immediat = false) {
    this.azimutCible = camp === 'w' ? 0 : Math.PI;
    if (immediat) this.azimut = this.azimutCible;
    this.echiquier.orienter(camp);
    this.sale = true;
  }

  recul() { return Math.min(2.2, Math.max(1, 1.25 / this.camera.aspect)); }

  placement({ x, y, z, az, el, d }) {
    return new THREE.Vector3(x + d * Math.cos(el) * Math.sin(az), y + d * Math.sin(el), z + d * Math.cos(el) * Math.cos(az));
  }

  placerCamera(c, secousse = { x: 0, y: 0 }) {
    this.camera.position.copy(this.placement(c));
    this.camera.lookAt(c.x, c.y, c.z);
    this.camera.translateX(secousse.x);
    this.camera.translateY(secousse.y);
    this.camera.updateMatrixWorld();
  }

  redimensionner() {
    const { clientWidth: l, clientHeight: h } = this.conteneur;
    if (!l || !h) return;
    const ratio = Math.min(devicePixelRatio, 2);
    this.rendu.setPixelRatio(ratio);
    this.rendu.setSize(l, h);
    this.hauteurPx = h * ratio;
    this.camera.aspect = l / h;
    this.camera.updateProjectionMatrix();
    // Distance minimale où tout l'échiquier tient à l'écran, vu de face.
    const v = new THREE.Vector3();
    const cadre = { x: 0, y: 0, z: 0.15, az: 0, el: l < h ? 1.12 : 0.98, d: 9 };
    const centrer = () => {
      for (let i = 0; i < 6; i++) {
        this.placerCamera(cadre);
        const bas = v.set(0, -0.2, 4.6).project(this.camera).y, haut = v.set(0, 1.45, -3.5).project(this.camera).y;
        cadre.z -= ((bas + haut) / 2) * cadre.d * 0.25;
      }
    };
    const tient = () => [[-4.5, -0.2, 4.6], [4.5, -0.2, 4.6], [-4.5, 0, -4.5], [4.5, 0, -4.5], [-3.6, 1.45, -3.5], [3.6, 1.45, -3.5]]
      .every((p) => { v.set(...p).project(this.camera); return Math.abs(v.x) < 0.97 && Math.abs(v.y) < 0.97; });
    for (; cadre.d < 40; cadre.d += 0.15) {
      centrer();
      if (tient()) break;
    }
    this.vueJeu = cadre;
    this.sale = true;
    this.avancer(0); // évite une image vide pendant le redimensionnement
  }

  avancer(dt) {
    if (this.deplacements.length) {
      for (const m of this.deplacements) {
        m.t += dt;
        if (m.t >= 0) m.maj(Math.min(1, m.t / m.duree));
      }
      const finis = this.deplacements.filter((m) => m.t >= m.duree);
      this.deplacements = this.deplacements.filter((m) => m.t < m.duree);
      for (const m of finis) m.fin();
      this.sale = true;
    }
    // Derrière le menu, la caméra flâne autour de l'échiquier.
    this.balade = this.flaner ? (this.balade ?? 0) + dt : 0;
    const but = this.azimutCible + 0.24 * Math.sin(this.balade * 0.22);
    if (Math.abs(this.azimut - but) > 1e-4) {
      this.azimut = mix(this.azimut, but, 1 - Math.exp(-7 * dt));
      if (!this.flaner && Math.abs(this.azimut - but) < 1e-3) this.azimut = but;
      this.sale = true;
    }
    const l = this.lecture;
    if (l && !l.enPause && dt > 0) {
      const t = l.t + dt * l.vitesse;
      l.prep.plateau.chrono.declencher(l.t, t);
      this.placerDuel(Math.min(t, l.prep.total));
      l.surImage?.(l.t);
      if (t >= l.prep.total) {
        if (l.surFin) l.surFin();
        else this.finirLecture();
      }
    }
    if (this.sale) this.dessiner();
  }

  dessiner() {
    this.sale = false;
    const s = Math.cos(this.azimut);
    const vue = { ...this.vueJeu, az: this.azimut, z: this.vueJeu.z * s };
    let ombre = 0;
    for (const p of this.lampes) p.intensity = 0;
    if (this.lecture) {
      const { prep, t } = this.lecture;
      const c = prep.cadre(this.azimut), k = c.zoom;
      const cadre = { x: mix(vue.x, c.x, k), y: mix(vue.y, c.y, k), z: mix(vue.z, c.z, k), az: mix(vue.az, c.az, k), el: mix(vue.el, c.el, k), d: mix(vue.d, c.d * this.recul() * 1.24, k) };
      this.placerCamera(cadre, prep.plateau.secousse(t));
      ombre = prep.plateau.ambiance.ombre;
      prep.plateau.groupe.updateMatrixWorld();
      prep.plateau.lumieresActives(t).slice(0, 2).forEach((x, i) => {
        this.lampes[i].position.copy(x.p).applyMatrix4(prep.plateau.groupe.matrixWorld);
        this.lampes[i].color.copy(x.couleur);
        this.lampes[i].intensity = x.force;
      });
    } else {
      this.placerCamera(vue);
    }
    this.cle.intensity = 2.0 * (1 - 0.6 * ombre);
    this.contre.intensity = 1.1 + 0.9 * ombre;
    this.scene.environmentIntensity = 0.36 * (1 - 0.55 * ombre);
    this.fond.material.uniforms.ombre.value = ombre;
    this.rendu.render(this.scene, this.camera);
  }

  // ------------------------------------------------------------ pointage

  rayonDepuis(ev) {
    const r = this.rendu.domElement.getBoundingClientRect();
    const p = new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, 1 - ((ev.clientY - r.top) / r.height) * 2);
    const rc = new THREE.Raycaster();
    rc.setFromCamera(p, this.camera);
    return rc;
  }

  /** Point du plateau sous le pointeur. */
  pointSol(ev, hauteur = 0) {
    return this.rayonDepuis(ev).ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -hauteur), new THREE.Vector3());
  }

  /** Case visée : la pièce touchée d'abord, sinon la case au sol. */
  caseSous(ev, piecesAussi = true) {
    if (piecesAussi) {
      const objets = [...this.pieces].map(([c, p]) => { p.maille.userData.case = c; return p.maille; });
      const [t] = this.rayonDepuis(ev).intersectObjects(objets, false);
      if (t) return t.object.userData.case;
    }
    const p = this.pointSol(ev);
    return p && versCase(p.x, p.z);
  }
}
