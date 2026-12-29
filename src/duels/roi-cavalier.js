// Roi prend cavalier : « À genoux. » Le cheval obéit, s'incline... trop bas, et se brise.
import * as THREE from 'three';
import { RAD } from '../duel/plateau-duel.js';
import { sceptreTenu } from '../duel/accessoires.js';

export default {
  id: 'roi-cavalier',
  titre: 'À genoux',
  attaquant: 'roi',
  victime: 'cavalier',
  duree: 3.6,
  distance: 1.65,
  mettreEnScene(s) {
    const { att, vic, V, teinteA } = s;
    const SOL = [-1.53, 0.02, 0.42 * s.cote];
    s.assombrir(0.2, 0.6, 0.7);
    s.cadrer(-0.4, 0.45, { x: -0.8, y: 0.75, a: 12 * RAD, el: 9 * RAD, d: 4.8 });

    // Le cheval fait le fou : il rue, il hennit.
    s.poser(vic, 0.0, { px: 0.29 });
    s.vers(vic, 0.02, 0.2, { lx: 26 * RAD }, 'depasse');
    s.effet(0.18, 0.3, (k, t) => { vic.lx += 0.09 * Math.sin(t * 34); vic.lz += 0.07 * Math.cos(t * 30); });
    s.son(0.02, 'hennissement');

    // Le sceptre frappe le sol. Silence total.
    const sc = sceptreTenu(s, 0.06, 3.1);
    s.vers(sc, 0.26, 0.2, { y: 0.72 }, 'out');
    s.vers(att, 0.26, 0.2, { sy: 1.05 }, 'out');
    const O = 0.56;
    s.vers(sc, O - 0.08, 0.08, { y: 0.05 }, 'in2');
    s.vers(att, O, 0.1, { sy: 1 }, 'out');
    s.son(O, 'sceptre');
    s.son(O + 0.03, 'royal');
    s.secouer(O, 0.08, 0.4);
    s.frissonner(O, 0.16);
    s.poussiere(O, SOL, 14, 0.8);
    [[0, 4.2], [0.09, 3.2], [0.18, 2.2]].forEach(([d, rayon]) => s.onde(O + d, 0.7, [SOL[0], 0, SOL[2]], { rayon, couleur: teinteA.vif, force: 0.85, epaisseur: 0.09 }));
    s.halo(O, 0.5, () => [att.x + 0.12, 1.0, SOL[2]], teinteA.vif, 0.9);
    s.lumiere(O, 1.9, [-1.2, 1.3, 0.3 * s.cote], teinteA.vif, 9);
    s.vers(att, O, 0.3, { flash: 0.12 }, 'out');

    // Il se fige en plein cabrage, retombe, et sa tête descend malgré lui.
    s.trembler(vic, O + 0.12, 0.24, 0.03, 110);
    s.vers(vic, O + 0.3, 0.12, { lx: 0 }, 'in2');
    s.son(O + 0.42, 'sabot');
    s.poussiere(O + 0.42, [0, 0.03, 0], 8, 0.6);
    s.poser(vic, O + 0.44, { px: -0.29 });
    s.cadrer(0.8, 0.9, { x: -0.55, y: 0.65, d: 4.0, a: 4 * RAD }, 'sin');
    // il résiste par à-coups
    [[1.06, 10], [1.3, 19], [1.54, 30]].forEach(([t, a], i) => {
      s.vers(vic, t, 0.16, { lx: -a * RAD }, 'inOut');
      s.son(t + 0.02, 'grincement', { ton: 1.2 - i * 0.14, force: 0.5 });
      s.effet(t + 0.14, 0.12, (k) => { vic.lx += 0.04 * Math.sin(Math.PI * k); });
    });
    // le roi approuve de la tête
    s.effet(1.78, 0.34, (k) => { att.lx += 0.16 * Math.sin(Math.PI * k); });
    s.poser(att, 1.7, { px: 0.3 });

    // Crac : l'encolure se fend, une ligne de lumière court dans le bois.
    for (const [t, h] of [[1.86, 0.55], [2.02, 0.42], [2.16, 0.62]]) {
      s.son(t, 'bois', { ton: 1.7, force: 0.7 });
      s.emettre(t, { n: 14, pos: [-0.2, h, 0.2 * s.cote], ecart: 0.16, additif: true, couleurs: [teinteA.vif, '#ffffff'], taille: [0.1, 0.02], vie: [0.2, 0.45], g: 4, vit: (a) => [(a() - 0.5) * 1.6, 0.8 + a(), (0.4 + a()) * s.cote] });
      s.effet(t, 0.1, (k, x) => { vic.x += Math.sin(x * 110) * 0.02; });
    }
    s.vers(vic, 2.06, 0.2, { lx: -36 * RAD }, 'in2');

    const E = 2.32;
    s.briser(V, E, {
      gravite: 9.5, rebond: 0.3, fin: 3.7, disparition: 0.35,
      avant: {
        duree: 0.2,
        // la tête et l'encolure basculent, le socle retombe à plat
        mouvement(c, i, k) {
          const haut = c.y > 0.42 ? 1 : 0, p = haut ? [-0.32, 0.42] : [-0.29, 0];
          return new THREE.Matrix4().makeTranslation(p[0], p[1], 0)
            .multiply(new THREE.Matrix4().makeRotationZ((haut ? 0.8 : -0.5) * k * k))
            .multiply(new THREE.Matrix4().makeTranslation(-p[0], -p[1], 0));
        },
      },
      vitesse: (c, i, a) => ({
        v: [(a() - 0.6) * 1.6, a() * 1.0, (a() - 0.5) * 1.9],
        w: [(a() - 0.5) * 9, (a() - 0.5) * 9, (a() - 0.5) * 9],
      }),
    });
    s.son(E, 'fissure');
    s.halo(E, 0.35, [-0.3, 0.45, 0], teinteA.vif, 1.1);
    s.etincelles(E, [-0.3, 0.45, 0], 40, 0.8, [teinteA.vif, '#ffffff']);
    s.son(E + 0.22, 'eboulement', { ton: 1.3, force: 0.8 });
    s.secouer(E + 0.22, 0.09, 0.4);
    s.poussiere(E + 0.22, [-0.3, 0.05, 0], 30, 1.3);
    s.copeaux(E + 0.2, [-0.3, 0.2, 0], 26, 1);
    s.cadrer(E, 0.4, { x: -0.6, y: 0.6, d: 4.7, a: 12 * RAD, el: 12 * RAD });

    // « Bien. » Le roi avance sans se presser.
    s.poser(att, 2.8, { px: 0 });
    s.vers(sc, 2.8, 0.12, { y: 0.5 }, 'out');
    s.bond(att, 2.98, 0.32, { x: 0 }, 0.18);
    s.vers(att, 2.6, 0.4, { flash: 0 }, 'out');
    s.assombrir(E + 0.2, 0.6, 0.3);
  },
};
