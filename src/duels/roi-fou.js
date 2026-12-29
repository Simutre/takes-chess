// Roi prend fou : la couronne part en boomerang. Raté ? Non. Ça revient.
import * as THREE from 'three';
import { RAD } from '../duel/plateau-duel.js';
import { couronne } from '../duel/accessoires.js';

export default {
  id: 'roi-fou',
  titre: 'Effet boomerang',
  attaquant: 'roi',
  victime: 'fou',
  duree: 3.6,
  distance: 1.95,
  mettreEnScene(s) {
    const { att, vic, V, teinteA } = s;
    const X = -1.95, c = s.cote;
    s.cadrer(-0.4, 0.45, { x: -1.0, y: 0.85, a: 10 * RAD, el: 9 * RAD, d: 5.2 });

    // La couronne se soulève de sa tête et prend de la vitesse.
    const L = 0.66, FIN = 2.56;
    const co = s.objet(couronne(0.22), 0.04, FIN - 0.04, { x: X, y: 1.3, sx: 0.01, sy: 0.01, sz: 0.01 }, (o, k, t) => {
      // tourne à plat, penchée comme un frisbee
      const w = 4 * t + 16 * Math.max(0, t - 0.3);
      o.rotation.set(0, 0, 0);
      o.rotateZ(att.lx * -1);
      o.rotateX(0.32 * c * Math.min(1, Math.max(0, (t - 0.4) * 5)));
      o.rotateY(w);
    });
    s.taille(co, 0.04, 0.2, 1);
    s.son(0.06, 'carillon', { force: 0.6, ton: 1.1 });
    s.halo(0.06, 0.4, [X, 1.35, 0], teinteA.vif, 0.7);
    s.vers(co, 0.26, 0.3, { y: 1.72 }, 'sin');
    s.pencher(att, 0.36, 0.24, -13, 'out', 0.3);
    s.pencher(vic, 0.3, 0.2, 9, 'out', 0.24);
    s.redresser(vic, 0.62, 0.1);

    // Lancer !
    s.vers(att, L - 0.06, 0.1, { lx: 0.2 }, 'in2');
    s.redresser(att, L + 0.12, 0.24);
    s.son(L, 'boomerang');
    s.son(L, 'elan');
    // aller : elle frôle le fou côté caméra, file au loin et tourne
    s.vers(co, L, 0.34, { x: 0, y: 1.0, z: 0.62 * c }, 'lin');
    s.vers(co, L + 0.34, 0.42, { x: 1.75 }, 'out2');
    s.vers(co, L + 0.34, 0.42, { z: 0.1 * c, y: 1.3 }, 'in');
    s.vers(co, L + 0.76, 0.3, { z: -0.5 * c, y: 1.2 }, 'inOut');
    s.vers(co, L + 0.76, 0.3, { x: 1.9 }, 'sin');
    s.halo(L, FIN - L, () => [co.x, co.y + 0.08, co.z], teinteA.vif, 0.42, () => 0.55);
    // sillage doré, échantillonné sur la vraie trajectoire
    s.differes.push(() => {
      for (let i = 0; i < 420; i++) {
        const t = L + ((FIN - L) * i) / 420;
        s.chrono.evaluer(t + s.t0);
        s.emettre(t, { n: 1, pos: [co.x, co.y + 0.08, co.z], ecart: 0.3, additif: true, couleurs: [teinteA.vif, teinteA.clair], taille: [0.13, 0.02], vie: [0.2, 0.5], alpha: 0.7 });
      }
    });

    // Le fou se couche de côté... ouf. Il se retourne, la voit s'éloigner, et se moque.
    const passe = L + 0.34;
    s.poser(vic, passe - 0.16, { pz: -0.24 * c, px: 0 });
    s.vers(vic, passe - 0.14, 0.12, { lz: -0.5 * c }, 'out');
    s.vers(vic, passe + 0.12, 0.18, { lz: 0 }, 'depasse');
    s.son(passe, 'souffle', { ton: 1.3 });
    s.poser(vic, passe + 0.32, { pz: 0 });
    s.cadrer(L, 0.5, { x: 0.0, y: 0.9, d: 7.0, a: 6 * RAD });
    s.effet(1.36, 0.56, (k, t) => { vic.y += 0.09 * Math.abs(Math.sin(t * 16)); vic.lz += 0.1 * Math.sin(t * 16); });
    [1.52, 1.72, 1.9].forEach((t, i) => s.son(t, 'pas', { ton: 1.35 + 0.1 * i, force: 0.6 }));

    // Le roi, lui, ne bouge pas : il attend. Elle revient par-derrière.
    const I = 2.16;
    s.vers(co, L + 1.06, I - L - 1.06, { x: 0, y: 0.86, z: 0 }, 'in');
    s.son(I - 0.34, 'boomerang', { ton: 1.15 });
    s.cadrer(1.86, 0.32, { x: -0.7, y: 0.85, d: 5.1, a: 12 * RAD });
    // tchac
    s.impact(I, [0, 0.9, 0], { force: 0.9, couleurs: ['#ffffff', teinteA.vif, teinteA.clair], son: 'lame' });
    s.vers(vic, I, 0.05, { lx: -0.08 }, 'out');
    s.vers(vic, I + 0.06, 0.12, { lx: 0 }, 'inOut');
    s.accessoire(new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.022), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, side: THREE.DoubleSide, toneMapped: false, depthTest: false })), I, 0.14, (o, k) => {
      o.position.set(0, 0.88, 0);
      o.rotation.y = c > 0 ? 0 : Math.PI;
      o.scale.set(1, 1 - k, 1);
      o.material.opacity = 1 - k;
    });

    // Elle se repose sur la tête du roi, exactement où elle était.
    s.vers(co, I, FIN - I - 0.14, { x: X, y: 1.34, z: 0 }, 'out2');
    s.son(FIN - 0.12, 'carillon', { ton: 1.3 });
    s.halo(FIN - 0.14, 0.4, [X, 1.35, 0], teinteA.vif, 0.8);
    s.rebondir(att, FIN - 0.14, 0.12);
    s.taille(co, FIN - 0.1, 0.1, 0.01, 'in2');

    // Le fou n'a rien senti. Puis la mitre glisse.
    const E = I + 0.32;
    s.effet(I + 0.16, 0.16, (k) => { vic.yaw += 0.5 * Math.sin(2 * Math.PI * k); });
    s.briser(V, E, {
      gravite: 9, rebond: 0.35, fin: 3.72, disparition: 0.35,
      avant: {
        duree: 0.26,
        mouvement(p, i, k) {
          if (p.y < 0.76) return new THREE.Matrix4();
          return new THREE.Matrix4().makeTranslation(-0.24 * k * k, -0.07 * k * k, 0)
            .multiply(new THREE.Matrix4().makeTranslation(-0.1, 0.8, 0))
            .multiply(new THREE.Matrix4().makeRotationZ(0.5 * k ** 3))
            .multiply(new THREE.Matrix4().makeTranslation(0.1, -0.8, 0));
        },
      },
      vitesse: (p, i, a) => ({
        v: p.y < 0.76 ? [(a() - 0.4) * 1.5, a() * 0.7, (a() - 0.5) * 1.5] : [-0.3 - a() * 0.4, 0.2, (a() - 0.5) * 0.5],
        w: [(a() - 0.5) * 6, (a() - 0.5) * 6, (a() - 0.5) * 6],
      }),
    });
    s.son(E, 'glissade', { ton: 1.6, force: 0.4 });
    s.son(E + 0.3, 'fissure', { force: 0.8 });
    s.son(E + 0.46, 'eboulement', { ton: 1.4, force: 0.6 });
    s.poussiere(E + 0.4, [-0.1, 0.05, 0], 24, 1.1);
    s.copeaux(E + 0.28, [0, 0.4, 0], 20, 0.8);

    s.poser(att, 2.85, { px: 0, lx: 0 });
    s.bond(att, 3.06, 0.3, { x: 0 }, 0.2);
    s.cadrer(2.9, 0.5, { x: -0.1, y: 0.75, d: 4.8 });
  },
};
