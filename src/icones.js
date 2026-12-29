// Icônes de l'interface : les vraies pièces du jeu, photographiées une fois au chargement.
import * as THREE from 'three';
import { creerMateriaux } from './scene/modeles.js';

const COTE = 160;

export function creerIcones(modeles) {
  const rendu = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  rendu.setSize(COTE, COTE, false);
  rendu.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  const cle = new THREE.DirectionalLight('#fff4e2', 2.6), contre = new THREE.DirectionalLight('#bcd4ff', 3.4);
  cle.position.set(-3, 4, 5);
  contre.position.set(4, 3, -3);
  scene.add(cle, contre, new THREE.HemisphereLight('#ffffff', '#5f6270', 0.55));
  const camera = new THREE.PerspectiveCamera(14, 1, 0.1, 50);
  const maille = new THREE.Mesh();
  scene.add(maille);
  const regles = [];
  for (const couleur of ['w', 'b']) {
    const { corps, coeur } = creerMateriaux(couleur);
    if (couleur === 'b') corps.color.set('#5b4f63'); // un peu plus clair que sur l'échiquier : lisible en petit
    cle.intensity = couleur === 'w' ? 2.7 : 4;
    maille.material = corps;
    for (const [type, { geometrie, hauteur }] of Object.entries(modeles)) {
      maille.geometry = geometrie;
      maille.rotation.y = type === 'cavalier' ? 0.12 : 0.4;
      const h = Math.max(hauteur, 0.95);
      camera.position.set(0, h * 0.5 + h * 0.9, h * 4.1);
      camera.lookAt(0, h * 0.48, 0);
      rendu.render(scene, camera);
      regles.push(`.ic-${couleur}-${type}{background-image:url(${rendu.domElement.toDataURL()})}`);
    }
    corps.dispose();
    coeur.dispose();
  }
  rendu.dispose();
  rendu.forceContextLoss();
  document.head.append(Object.assign(document.createElement('style'), { textContent: regles.join('\n') }));
}

export function icone(type, couleur) {
  const i = document.createElement('span');
  i.className = `ic ic-${couleur}-${type}`;
  i.ariaHidden = 'true';
  return i;
}
