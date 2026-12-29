// Tour prend tour : deux forteresses se percutent de plein fouet, trois fois. Une seule reste debout.
import * as THREE from 'three';
import { RAD } from '../duel/plateau-duel.js';

export default {
  id: 'tour-tour',
  titre: 'Le choc des murailles',
  attaquant: 'tour',
  victime: 'tour',
  duree: 3.6,
  distance: 2.1,
  mettreEnScene(s) {
    const { att, vic, V, teinteA, teinteV } = s;
    const C = -0.75; // point d'impact
    s.assombrir(0, 0.6, 0.45);
    s.cadrer(-0.4, 0.45, { x: C - 0.1, y: 0.5, a: 6 * RAD, el: 8 * RAD, d: 5.6 });
    s.son(0.04, 'tambour', { ton: 0.8 });
    s.son(0.24, 'tambour', { ton: 0.9 });

    // Une charge : elles raclent le sol, prennent de l'élan et se rentrent dedans.
    const camps = [[att, 1, 0.27], [vic, -1, 0.27]];
    const charge = (depart, I, recul, f) => {
      for (const [p, signe] of camps) {
        const x0 = C - signe * recul;
        s.poser(p, depart, { px: signe * 0.27 });
        s.vers(p, depart, 0.12, { lx: -signe * 0.001 }, 'lin');
        s.vers(p, depart + 0.1, I - depart - 0.1, { x: C - signe * 0.31 }, 'in');
        s.vers(p, depart + 0.1, 0.12, { lx: signe * 0.17 }, 'out');
        s.vers(p, I - 0.06, 0.06, { lx: signe * 0.02 }, 'in2');
        s.vers(p, I, 0.04, { sx: 0.8, sy: 1.08, sz: 1.08 }, 'out');
        s.vers(p, I + 0.05, 0.14, { sx: 1, sy: 1, sz: 1 }, 'out');
        s.emettre(depart + 0.12, {
          n: 34, etale: I - depart - 0.12, forme: 'fumee', alpha: 0.5, taille: [0.1, 0.4], vie: [0.4, 0.8], frein: 3,
          pos: (i, a) => [x0 + signe * (recul - 0.4) * (i / 34) ** 3 - signe * 0.2, 0.04, (a() - 0.5) * 0.5],
          vit: (a) => [-signe * (0.7 + a()), 0.4 + a() * 0.6, (a() - 0.5) * 0.9],
        });
      }
      s.son(depart + 0.08, 'roulement', { ton: 0.9 + f * 0.2, force: 0.7 });
      s.impact(I, [C, 0.5, 0], { force: 0.7 + 0.45 * f, ton: 0.95 - 0.2 * f });
      s.son(I, 'brique', { force: 1, ton: 0.8 });
      s.son(I, 'choc', { force: 0.45, ton: 0.6 });
      s.copeaux(I, [C, 0.7, 0], Math.round(18 + 16 * f), 0.8 + 0.5 * f);
      s.poussiere(I, [C, 0.1, 0], Math.round(14 + 14 * f), 1 + 0.6 * f);
      s.frissonner(I, 0.06 + 0.12 * f);
    };
    // recul après rebond
    const rebond = (t, d, recul) => {
      for (const [p, signe] of camps) {
        s.vers(p, t, d, { x: C - signe * recul }, 'out2');
        s.effet(t, d, (k) => { p.lx -= signe * 0.2 * Math.sin(Math.PI * k) * (1 - k); p.y += 0.05 * Math.sin(Math.PI * k); });
      }
    };

    // elles s'alignent
    s.vers(att, 0.04, 0.26, { x: C - 1.2 }, 'inOut');
    s.vers(vic, 0.04, 0.26, { x: C + 1.2 }, 'inOut');
    s.son(0.06, 'glissade', { ton: 0.7, force: 0.7 });

    charge(0.32, 0.78, 1.2, 0.3);
    rebond(0.83, 0.26, 0.85);
    charge(1.08, 1.44, 0.85, 0.65);
    s.cadrer(0.9, 0.5, { d: 4.6, a: -8 * RAD });
    // des merlons sautent de la muraille adverse
    s.emettre(1.44, {
      n: 14, forme: 'copeau', couleurs: [teinteV.vif, '#8d7f94', '#c4b394'], taille: [0.12, 0.09], vie: [0.6, 1.0], g: 8,
      pos: (i, a) => [C + 0.3 + (a() - 0.5) * 0.4, 0.9, (a() - 0.5) * 0.4], vit: (a) => [0.5 + a() * 2, 2 + a() * 1.6, (a() - 0.5) * 2.4],
    });

    // Dernier élan : grand recul, silence, tout l'univers tremble.
    rebond(1.49, 0.34, 1.35);
    s.cadrer(1.5, 0.35, { d: 6.2, a: 4 * RAD });
    s.son(1.56, 'montee', { ton: 1.25 });
    s.trembler(att, 1.62, 0.3, 0.03, 100);
    s.trembler(vic, 1.62, 0.3, 0.03, 90);
    s.vers(att, 1.6, 0.4, { flash: 0.28 }, 'in2');
    s.lumiere(1.65, 0.6, () => [att.x, 0.8, 0.6 * s.cote], teinteA.vif, 7);
    const I = 2.24;
    charge(1.86, I, 1.35, 1.2);
    s.trainee(s.A, 2.0, 0.24, { n: 320, hauteurs: [0.05, 0.9], couleurs: [teinteA.vif, teinteA.fonce], taille: [0.3, 0.04], vie: [0.2, 0.45], alpha: 0.28, derive: 0.1 });
    s.cadrer(1.98, 0.26, { d: 4.4, x: C });
    s.son(I, 'explosion', { force: 0.65, ton: 0.8 });
    s.onde(I, 0.6, [C, 0, 0], { rayon: 3.2, couleur: teinteA.vif, force: 0.9 });
    s.halo(I, 0.35, [C, 0.5, 0], '#fff2d0', 1.8);

    // Arrêt sur image : une lézarde traverse la perdante du haut en bas...
    const vx = C + 0.31;
    s.vers(att, I + 0.05, 0.3, { x: C - 0.55 }, 'out');
    s.vers(vic, I + 0.04, 0.2, { x: vx + 0.1 }, 'out');
    s.emettre(I + 0.14, {
      n: 90, etale: 0.24, additif: true, couleurs: ['#ffffff', teinteV.vif], taille: [0.11, 0.05], vie: [0.16, 0.3],
      pos: (i) => { const u = i / 90; return [vx - 0.14 + Math.sin(u * 19) * 0.04, 0.88 * (1 - u) + 0.02, s.cote * 0.24]; },
    });
    s.son(I + 0.16, 'fissure', { ton: 0.9 });
    s.effet(I + 0.16, 0.3, (k, t) => { vic.x += Math.sin(t * 90) * 0.012 * k; });

    // ...et elle s'effondre en deux temps : le haut glisse, le reste suit.
    const E = I + 0.44;
    s.briser(V, E, {
      gravite: 9, rebond: 0.25, fin: 3.74, disparition: 0.3,
      avant: {
        duree: 0.18,
        mouvement(c, i, k) {
          const haut = Math.max(0, c.y - 0.3);
          const p = new THREE.Vector3(vx + 0.36, 0.3, 0);
          return new THREE.Matrix4().makeTranslation(p.x, p.y, 0)
            .multiply(new THREE.Matrix4().makeRotationZ(-0.42 * k * k * Math.min(1, haut * 6)))
            .multiply(new THREE.Matrix4().makeTranslation(-p.x, -p.y, 0));
        },
      },
      vitesse: (c, i, a) => ({
        v: [0.5 * c.y + (a() - 0.4) * 1.5, (a() - 0.2) * 1.1, c.z * 3 + (a() - 0.5) * 1.1],
        w: [(a() - 0.5) * 10, (a() - 0.5) * 8, (a() - 0.5) * 10],
      }),
    });
    s.son(E + 0.06, 'eboulement', { force: 1.1 });
    s.son(E + 0.34, 'impact', { ton: 0.55 });
    s.secouer(E + 0.1, 0.1, 0.8);
    s.frissonner(E + 0.32, 0.16);
    s.poussiere(E + 0.16, [0, 0.1, 0], 40, 1.6);
    s.poussiere(E + 0.36, [0.2, 0.05, 0], 44, 1.9);
    s.cadrer(E - 0.1, 0.45, { x: -0.3, y: 0.45, d: 4.9, a: 12 * RAD, el: 12 * RAD });
    s.vers(att, E, 0.4, { flash: 0 }, 'out');

    // La gagnante s'installe sur les ruines, un peu de poussière sur les créneaux.
    s.bond(att, 3.08, 0.3, { x: 0 }, 0.34, { son: null });
    s.poser(att, 3.0, { px: 0, lx: 0 });
    s.tomber(att, 3.38, [0, 0, 0], { force: 0.55 });
  },
};
