// Débris : trajectoires simulées une fois pour toutes, puis relues à l'instant voulu.
import * as THREE from 'three';

const PAS = 1 / 60;
const v3 = () => new THREE.Vector3();

/**
 * @param modele   { fragments: [{ parties: [{ geometrie, coeur }], centre, demi }] }
 * @param matrice  matrice de la pièce (repère du duel) à l'instant de la rupture
 * @param o.vitesse (centre, i, alea) => { v: [x,y,z], w: [x,y,z] }
 * @param o.avant   { duree, mouvement(centre, i, k) => Matrix4 } mouvement rigide avant la chute libre
 * @param o.sol     (x, z) => hauteur du sol
 */
export class Debris {
  constructor(modele, materiaux, matrice, t0, fin, o, alea) {
    this.t0 = t0;
    this.fin = fin;
    this.disparition = o.disparition ?? 0.45;
    this.groupe = new THREE.Group();
    this.groupe.visible = false;
    this.pas = Math.max(2, Math.ceil((fin - t0) / PAS) + 1);
    this.pistes = modele.fragments.map((f, i) => {
      const objet = new THREE.Group();
      for (const p of f.parties) {
        const m = new THREE.Mesh(p.geometrie, p.coeur ? materiaux.coeur : materiaux.corps);
        m.castShadow = m.receiveShadow = true;
        objet.add(m);
      }
      this.groupe.add(objet);
      return { objet, ...this.simuler(f, i, matrice, o, alea), retard: alea() * 0.25 };
    });
  }

  simuler(f, i, matrice, o, alea) {
    const depart = matrice.clone().multiply(new THREE.Matrix4().setPosition(f.centre));
    const pos = v3(), quat = new THREE.Quaternion(), ech = v3();
    depart.decompose(pos, quat, ech);
    const centre = pos.clone();
    const donnees = new Float32Array(this.pas * 7);
    const g = o.gravite ?? 9;
    const rebond = o.rebond ?? 0.32;
    const vit = v3(), rot = v3(), dq = new THREE.Quaternion(), mat = new THREE.Matrix4();
    const demi = f.demi.clone().multiply(ech);
    let libre = !o.avant;
    const lancer = (herite, rotation) => {
      const l = o.vitesse(centre, i, alea);
      vit.fromArray(l.v).add(herite);
      rot.fromArray(l.w ?? [0, 0, 0]).add(rotation);
      libre = true;
    };
    if (libre) lancer(v3(), v3());

    for (let n = 0; n < this.pas; n++) {
      const t = n * PAS;
      if (!libre) {
        const k = Math.min(1, t / o.avant.duree);
        const bouge = (kk) => o.avant.mouvement(centre, i, kk).clone().multiply(depart);
        bouge(k).decompose(pos, quat, ech);
        if (k >= 1) {
          const p1 = v3(), q1 = new THREE.Quaternion(), e1 = v3();
          const dk = 0.05;
          bouge(1 - dk).decompose(p1, q1, e1);
          const herite = pos.clone().sub(p1).divideScalar(dk * o.avant.duree);
          const d = quat.clone().multiply(q1.invert());
          const w = v3().set(d.x, d.y, d.z).multiplyScalar(2 / (dk * o.avant.duree));
          lancer(herite, w);
        }
      } else if (n > 0) {
        for (let s = 0; s < 2; s++) {
          const h = PAS / 2;
          vit.y -= g * h;
          if (o.frein) vit.multiplyScalar(1 - o.frein * h);
          pos.addScaledVector(vit, h);
          dq.set(rot.x * h / 2, rot.y * h / 2, rot.z * h / 2, 0).multiply(quat);
          quat.set(quat.x + dq.x, quat.y + dq.y, quat.z + dq.z, quat.w + dq.w).normalize();
          const e = mat.makeRotationFromQuaternion(quat).elements;
          const appui = Math.abs(e[1]) * demi.x + Math.abs(e[5]) * demi.y + Math.abs(e[9]) * demi.z;
          const bas = o.sol(pos.x, pos.z) + appui * 0.86;
          if (pos.y < bas) {
            pos.y = bas;
            if (vit.y < 0) {
              vit.y = vit.y < -0.5 ? -vit.y * rebond : 0;
              vit.x *= 0.72;
              vit.z *= 0.72;
              rot.multiplyScalar(vit.y > 0 ? 0.6 : 0.55);
            }
          }
        }
      }
      donnees.set([pos.x, pos.y, pos.z, quat.x, quat.y, quat.z, quat.w], n * 7);
    }
    return { donnees, ech: ech.clone() };
  }

  maj(t) {
    this.groupe.visible = t >= this.t0 && t < this.fin;
    if (!this.groupe.visible) return;
    const x = Math.min(this.pas - 1.001, (t - this.t0) / PAS);
    const n = Math.floor(x), a = x - n;
    for (const { objet, donnees: d, ech, retard } of this.pistes) {
      const i = n * 7, j = i + 7;
      const l = (k) => d[i + k] + (d[j + k] - d[i + k]) * a;
      objet.position.set(l(0), l(1), l(2));
      const s = d[i + 3] * d[j + 3] + d[i + 4] * d[j + 4] + d[i + 5] * d[j + 5] + d[i + 6] * d[j + 6] < 0 ? -1 : 1;
      const q = (k) => d[i + k] * (1 - a) + d[j + k] * a * s;
      objet.quaternion.set(q(3), q(4), q(5), q(6)).normalize();
      const reste = (this.fin - retard - t) / this.disparition;
      objet.scale.copy(ech).multiplyScalar(Math.max(0.0001, Math.min(1, reste)));
    }
  }
}
