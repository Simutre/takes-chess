// Prépare et lit un duel : approche, duel, retour au calme.
import * as THREE from 'three';
import { PlateauDuel, RAD } from './plateau-duel.js';

export const APPROCHE = 0.4;
export const RETOUR = 0.45;

const proche = (a, ref) => a - Math.round((a - ref) / (2 * Math.PI)) * 2 * Math.PI;

/**
 * @param attaquant, victime { modele, materiaux, couleur, yaw } (yaw : orientation sur l'échiquier)
 * @param de, sur, fin  Vector3 : départ, case de la victime, case d'arrivée (différente en passant)
 * @param azimut        azimut de la caméra de jeu, pour rester du même côté
 */
export function preparerDuel(duel, { attaquant, victime, de, sur, fin, azimut = 0, solMonde = () => 0, sons = null }) {
  const dir = new THREE.Vector3().subVectors(sur, de);
  const reel = dir.length();
  const phi = Math.atan2(-dir.z, dir.x);
  const cos = Math.cos(phi), sin = Math.sin(phi);
  const versMonde = (x, z) => [sur.x + cos * x + sin * z, sur.z - sin * x + cos * z];

  const plateau = new PlateauDuel({
    attaquant: { ...attaquant, base: { x: -reel, yaw: proche(attaquant.yaw - phi, 0) } },
    victime: { ...victime, base: { yaw: proche(victime.yaw - phi, Math.PI) } },
    distance: duel.distance,
    duree: duel.duree,
    decalage: APPROCHE,
    graine: [...duel.id].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) | 0, 7),
    sol: (x, z) => solMonde(...versMonde(x, z)),
    sons,
  });
  plateau.groupe.position.copy(sur);
  plateau.groupe.rotation.y = phi;

  // De quel côté filmer : celui de la caméra de jeu.
  const cotes = [1, -1].map((s) => ({ s, az: phi + (s > 0 ? 0 : Math.PI) }));
  const ecart = (az) => Math.abs(proche(az - azimut, 0));
  const cote = ecart(cotes[0].az) <= ecart(cotes[1].az) + 1e-6 ? 1 : -1;
  plateau.cote = cote;

  // Approche : l'attaquant glisse jusqu'à sa marque, la caméra descend.
  const { att, vic, camera, ambiance } = plateau;
  const A = -APPROCHE;
  plateau.sauter(att, A, APPROCHE * 0.85, { x: -duel.distance }, 0.1 + 0.03 * Math.abs(reel - duel.distance));
  plateau.vers(att, A, APPROCHE * 0.85, { yaw: 0 }, 'sin');
  plateau.vers(vic, A, APPROCHE * 0.85, { yaw: Math.PI }, 'sin');
  plateau.vers(camera, A, APPROCHE + 0.2, { zoom: 1 }, 'inOut');
  plateau.vers(ambiance, A, APPROCHE + 0.2, { ombre: 0.35 }, 'sin');
  plateau.son(A + 0.01, 'souffle', { force: 0.35 });

  duel.mettreEnScene(plateau);

  // Retour : l'attaquant rejoint sa case d'arrivée et son orientation, la caméra remonte.
  const T = duel.duree;
  const fx = fin.x - sur.x, fz = fin.z - sur.z;
  plateau.vers(att, T, RETOUR * 0.8, { x: cos * fx - sin * fz, z: sin * fx + cos * fz, yaw: proche(attaquant.yaw - phi, 0) }, 'sin');
  plateau.vers(camera, T - 0.12, RETOUR + 0.12, { zoom: 0 }, 'inOut');
  plateau.vers(ambiance, T - 0.12, RETOUR, { ombre: 0 }, 'sin');
  plateau.finaliser();

  const total = APPROCHE + T + RETOUR;
  return {
    duel,
    plateau,
    total,
    /** Cadre de caméra du duel, en coordonnées du monde. */
    cadre(refAzimut) {
      const c = camera;
      const [x, z] = versMonde(c.x, c.z * cote);
      return { zoom: c.zoom, x, y: c.y, z, az: proche(phi + (cote > 0 ? -c.a : Math.PI + c.a), refAzimut), el: c.el, d: c.d };
    },
    liberer: () => plateau.liberer(),
  };
}

export { RAD };
