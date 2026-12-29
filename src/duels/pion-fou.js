// Pion prend fou : il plonge, se coince la tête dans la fente de la mitre, et gigote
// si fort que la mitre éclate.
import * as THREE from 'three';
import { RAD } from '../duel/plateau-duel.js';

export default {
  id: 'pion-fou',
  titre: 'Coincé !',
  attaquant: 'pion',
  victime: 'fou',
  duree: 3.4,
  distance: 1.35,
  mettreEnScene(s) {
    const { att, vic, A, V, teinteA, teinteV } = s;
    s.cadrer(-0.4, 0.45, { x: -0.6, y: 0.62, a: 10 * RAD, el: 9 * RAD, d: 4.1 });

    // Le fou se penche sur ce petit, avec une moue ; le pion sautille pour voir la fente.
    s.pencher(vic, 0.02, 0.25, -14, 'out', 0.24);
    s.bond(att, 0.16, 0.18, { x: -1.35 }, 0.16, { son: 'pas' });
    s.bond(att, 0.44, 0.2, { x: -1.2 }, 0.26, { son: 'pas' });
    s.redresser(vic, 0.5, 0.2);

    // Élan, puis plongeon tête la première.
    s.etirer(att, 0.72, 0.2, 0.62);
    s.vers(att, 0.72, 0.2, { x: -1.32 }, 'out');
    s.trembler(att, 0.76, 0.18, 0.02, 90);
    const D = 0.94, I = 1.2;
    s.etirer(att, D, 0.08, 1.25);
    s.poser(att, D, { px: 0, py: 0.66 });
    s.sauter(att, D, I - D, { x: -0.13, y: 0.2 }, 0.42);
    s.vers(att, D, I - D, { lx: 112 * RAD }, 'sin');
    s.son(D, 'elan');
    s.trainee(A, D + 0.02, I - D, { n: 240, hauteurs: [0, 0.7], couleurs: [teinteA.vif, teinteA.clair], taille: [0.17, 0.02], alpha: 0.3, derive: 0.08 });
    s.cadrer(D - 0.05, 0.35, { x: -0.25, y: 0.82, d: 3.7, a: 4 * RAD });
    s.etirer(att, I, 0.05, 0.86);
    s.etirer(att, I + 0.06, 0.12, 1);
    s.son(I, 'bouchon', { ton: 0.7 });
    s.son(I, 'bois', { force: 1.1, ton: 0.8 });
    s.impact(I, [-0.12, 0.88, 0], { force: 0.6, son: null });

    // Soudés l'un à l'autre, ils titubent. Le pion suit exactement la fente.
    const fente = new THREE.Vector3(0.05, 0.885, 0);
    const tangage = (t) => {
      if (t < 0.5) return 0.32 * Math.sin(t * 7.2) * Math.exp(-t * 0.6);
      const e = Math.min(1, (t - 0.5) / 0.9);
      return 0.26 * Math.sin(3.6 + (t - 0.5) * 12) * (0.5 + e);
    };
    const F = 2.42;
    s.effet(I, F - I, (k, t) => {
      const b = tangage(t);
      vic.px = Math.sign(b) * 0.22;
      vic.lx = b;
      vic.yaw += 0.25 * Math.sin(t * 9) * k;
      const p = fente.clone().applyMatrix4(V.matrice());
      att.x = p.x;
      att.y = p.y - 0.66;
      att.z = p.z;
      // il pédale dans le vide, de plus en plus fort
      att.lx = (112 + (8 + 26 * k) * Math.sin(t * (14 + 10 * k))) * RAD + b;
      att.lz = (6 + 16 * k) * Math.sin(t * 19) * RAD;
    });
    for (const [t, ton] of [[1.42, 1.1], [1.64, 0.9], [1.86, 1.15], [2.02, 1], [2.16, 1.2], [2.28, 1.3]]) {
      s.son(t, 'pas', { force: 0.8, ton });
      s.poussiere(t, [0, 0.03, 0], 5, 0.5);
    }
    s.son(1.5, 'grincement', { force: 0.8, ton: 1.35 });
    s.cadrer(1.35, 0.9, { d: 3.3, y: 0.85 }, 'sin');

    // La mitre se fend de l'intérieur.
    for (const [t, y] of [[2.08, 0.8], [2.2, 1.0], [2.31, 0.7]]) {
      s.son(t, 'bois', { force: 0.7, ton: 1.5 });
      s.etincelles(t, [0, y, 0.12 * s.cote], 10, 0.5, [teinteV.clair, teinteV.vif]);
      s.secouer(t, 0.03, 0.15);
    }
    s.vers(vic, 2.2, 0.2, { flash: 0.35 }, 'in2');
    s.vers(vic, F, 0.35, { flash: 0 }, 'out');
    s.son(F, 'bouchon', { force: 1.1 });
    s.son(F, 'fissure');
    s.impact(F, [0, 0.85, 0], { force: 1.15, couleurs: [teinteV.clair, teinteV.vif, '#ffffff'], ton: 1.15 });
    s.eclater(V, F, { centre: [0, 0.7, 0], force: 2.1, haut: 1.3, gravite: 8 });
    s.copeaux(F, [0, 0.8, 0], 26, 1.1);
    s.poussiere(F, [0, 0.4, 0], 18, 1);
    s.cadrer(F - 0.02, 0.3, { x: 0, y: 0.75, d: 4.2, a: 10 * RAD }, 'out');

    // Libéré, il fait la culbute et retombe sur son socle.
    s.poser(att, F, { x: -0.13, y: 0.22, z: 0, lx: 112 * RAD, lz: 0, py: 0.4 });
    s.sauter(att, F, 0.42, { x: 0, y: 0 }, 0.5);
    s.vers(att, F, 0.4, { lx: 360 * RAD }, 'sin');
    s.poser(att, F + 0.42, { lx: 0, py: 0 });
    s.tomber(att, F + 0.42, [0, 0, 0], { force: 0.55, son: 'bois', ton: 0.9 });
    s.cadrer(F + 0.3, 0.4, { y: 0.45, d: 3.9 });
    s.effet(F + 0.5, 0.36, (k, t) => { att.yaw += Math.sin(t * 40) * 0.45 * (1 - k); });
  },
};
