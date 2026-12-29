// Chargement des .glb produits par outils/blender/pieces.py, et matériaux des deux camps.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const TYPES = ['pion', 'cavalier', 'fou', 'tour', 'dame', 'roi'];

export const MATIERES = {
  w: { corps: { color: '#eedcba', roughness: 0.4 }, coeur: { color: '#fff6e2', roughness: 0.8 }, flash: '#ffd890' },
  b: { corps: { color: '#463d4b', roughness: 0.34 }, coeur: { color: '#7d6877', roughness: 0.8 }, flash: '#b48cff' },
};

export function creerMateriaux(couleur, options = {}) {
  const m = MATIERES[couleur];
  return {
    corps: new THREE.MeshStandardMaterial({ ...m.corps, emissive: m.flash, emissiveIntensity: 0, ...options }),
    coeur: new THREE.MeshStandardMaterial({ ...m.coeur, side: THREE.DoubleSide, ...options }),
  };
}

export async function chargerModeles(base = import.meta.env.BASE_URL) {
  const loader = new GLTFLoader();
  const entrees = await Promise.all(TYPES.map(async (type) => {
    const gltf = await loader.loadAsync(`${base}modeles/${type}.glb`);
    return [type, lire(gltf.scene)];
  }));
  return Object.fromEntries(entrees);
}

function lire(racine) {
  const modele = { geometrie: null, hauteur: 0, fragments: [] };
  for (const noeud of racine.children) {
    const maillages = [];
    noeud.traverse((o) => { if (o.isMesh) maillages.push(o); });
    if (noeud.name.startsWith('piece')) {
      modele.geometrie = maillages[0].geometry;
      modele.geometrie.computeBoundingBox();
      modele.hauteur = modele.geometrie.boundingBox.max.y;
    } else {
      const boite = new THREE.Box3();
      for (const m of maillages) {
        m.geometry.computeBoundingBox();
        boite.union(m.geometry.boundingBox);
      }
      modele.fragments.push({
        centre: noeud.position.clone(),
        demi: boite.getSize(new THREE.Vector3()).multiplyScalar(0.5),
        parties: maillages.map((m) => ({ geometrie: m.geometry, coeur: m.material.name === 'coeur' })),
      });
    }
  }
  return modele;
}
