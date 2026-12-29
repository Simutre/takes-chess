// Roi prend dame : il lève son sceptre, n'y arrive pas, soupire, se détourne... puis le fait quand même.
import { RAD } from '../duel/plateau-duel.js';
import { sceptreTenu } from '../duel/accessoires.js';

export default {
  id: 'roi-dame',
  titre: 'Raison d’État',
  attaquant: 'roi',
  victime: 'dame',
  duree: 3.6,
  distance: 1.45,
  mettreEnScene(s) {
    const { att, vic, V, teinteA, teinteV } = s;
    const c = s.cote;
    s.assombrir(0, 0.9, 0.85);
    s.cadrer(-0.4, 0.45, { x: -0.75, y: 1.0, a: 6 * RAD, el: 7 * RAD, d: 5.3 });
    s.lumiere(0.1, 2.3, [-0.7, 2.1, 0.5 * c], '#ffd9a8', 8);
    s.son(0.0, 'drame');

    // Il brandit le sceptre. Elle ne recule pas.
    const sc = sceptreTenu(s, 0.02, 3.1, { x: 0.2, y: 0.6, z: 0.36 * c });
    s.vers(sc, 0.2, 0.36, { x: 0.18, y: 1.02, z: 0.1 * c, rz: 0.62 }, 'out');
    s.poser(att, 0.2, { px: -0.3 });
    s.vers(att, 0.2, 0.36, { lx: -0.1, sy: 1.04 }, 'out');
    s.etirer(vic, 0.3, 0.3, 1.04);

    // Le bras tremble (il n'a pas de bras).
    s.effet(0.56, 0.5, (k, t) => { sc.rz += 0.05 * Math.sin(t * 48) * Math.sin(Math.PI * k); att.lx += 0.012 * Math.sin(t * 60); });
    s.cadrer(0.5, 0.7, { d: 4.5, y: 1.05, a: 2 * RAD }, 'sin');

    // Non. Le sceptre retombe, long soupir.
    s.vers(sc, 1.04, 0.36, { rz: -0.5, y: 0.42, z: 0.38 * c, x: 0.1 }, 'inOut');
    s.vers(att, 1.04, 0.36, { lx: 0, sy: 0.95 }, 'inOut');
    s.son(1.12, 'soupir', { ton: 0.8, force: 1.1 });
    s.emettre(1.2, { n: 9, etale: 0.2, pos: [-1.2, 1.2, 0.05 * c], forme: 'fumee', couleurs: ['#ffffff'], alpha: 0.28, taille: [0.07, 0.32], vie: [0.5, 0.9], vit: (a) => [0.55 + a() * 0.4, -0.15, (a() - 0.5) * 0.2] });
    // elle penche la tête vers lui, soulagée
    s.pencher(vic, 1.36, 0.24, -9, 'inOut', 0.3);
    s.son(1.42, 'carillon', { force: 0.35, ton: 0.9 });

    // Il se détourne, tête basse...
    s.vers(att, 1.42, 0.4, { yaw: -2.6 * c }, 'inOut');
    s.poser(att, 1.42, { px: -0.3 });
    s.vers(att, 1.5, 0.3, { lx: -0.13 }, 'inOut');
    s.redresser(vic, 1.86, 0.14);

    // ...et frappe sans la regarder.
    const I = 2.22;
    s.vers(sc, 1.9, 0.2, { x: 0.12, y: 1.05, z: 0.04 * c, rz: 1.15 }, 'out');
    s.vers(att, 1.96, 0.14, { sy: 1.06 }, 'out');
    s.son(I - 0.12, 'elan', { ton: 0.8, force: 1.1 });
    s.vers(sc, I - 0.09, 0.09, { x: 0.42, y: 1.0, rz: -82 * RAD }, 'in2');
    s.vers(att, I - 0.09, 0.09, { yaw: -2 * Math.PI * c, lx: 0.16, sy: 0.97 }, 'in2');
    s.vers(vic, I - 0.02, 0.03, { sy: 0.88, sx: 1.06, sz: 1.06 }, 'lin');
    s.cadrer(I - 0.05, 0.3, { x: -0.5, y: 0.75, d: 5.3, a: 12 * RAD, el: 9 * RAD }, 'out');

    s.eclater(V, I + 0.03, { centre: [-0.2, 1.1, 0], force: 2.7, haut: 0.9, biais: [0.7, 0, 0], gravite: 7.5, tourne: 16 });
    s.impact(I, [0, 1.15, 0], { force: 1.3, couleurs: ['#ffffff', teinteA.vif, teinteV.vif], ton: 0.65 });
    s.son(I, 'sceptre');
    s.son(I + 0.02, 'verre', { ton: 0.85 });
    s.son(I + 0.02, 'fissure', { force: 0.8 });
    s.halo(I, 0.5, [0, 0.8, 0], teinteV.vif, 1.8, 0.8);
    s.onde(I, 0.6, [0, 0, 0], { rayon: 2.6, couleur: teinteV.vif, force: 0.8 });
    s.frissonner(I, 0.2);
    s.poussiere(I + 0.05, [0, 0.05, 0], 26, 1.4);
    // ses éclats de couleur montent doucement, comme des lucioles
    s.emettre(I + 0.05, {
      n: 70, etale: 0.35, additif: true, couleurs: [teinteV.vif, teinteV.clair], taille: [0.1, 0.02], vie: [0.7, 1.15],
      pos: (i, a) => [(a() - 0.5) * 0.7, 0.2 + a() * 0.9, (a() - 0.5) * 0.7], vit: (a) => [(a() - 0.5) * 0.4, 0.4 + a() * 0.8, (a() - 0.5) * 0.4],
    });

    // Il baisse la tête, prend sa place.
    s.poser(att, I + 0.12, { yaw: 0 });
    s.vers(sc, I + 0.2, 0.36, { x: 0.12, y: 0.4, z: 0.42 * c, rz: 0 }, 'inOut');
    s.vers(att, I + 0.14, 0.24, { lx: 0, sy: 1 }, 'inOut');
    s.poser(att, 2.66, { px: 0 });
    s.vers(att, 2.7, 0.42, { x: 0 }, 'inOut');
    s.son(2.74, 'glissade', { ton: 0.9, force: 0.35 });
    s.son(3.1, 'pose', { ton: 0.9 });
    s.poser(att, 3.12, { px: 0.3 });
    s.effet(3.14, 0.44, (k) => { att.lx += 0.2 * Math.sin(Math.PI * k); });
    s.son(3.16, 'soupir', { ton: 0.7, force: 0.6 });
    s.cadrer(2.7, 0.5, { x: -0.1, y: 0.75, d: 4.6 });
  },
};
