// Pion prend cavalier : le cheval se cabre pour intimider, le pion lui fauche le socle
// d'un tacle glissé, puis saute sur la bête à terre.
import { RAD } from '../duel/plateau-duel.js';

export default {
  id: 'pion-cavalier',
  titre: 'Le tacle',
  attaquant: 'pion',
  victime: 'cavalier',
  duree: 3.25,
  distance: 1.4,
  mettreEnScene(s) {
    const { att, vic, A } = s;

    // Le cheval se cabre et retombe lourdement ; le pion recule, impressionné.
    s.cadrer(-0.4, 0.4, { x: -0.62, y: 0.52, a: 16 * RAD, el: 13 * RAD, d: 4.1 });
    s.poser(vic, 0, { px: 0.29 });
    s.vers(vic, 0.05, 0.32, { lx: 27 * RAD }, 'depasse');
    s.effet(0.32, 0.24, (k, t) => { vic.lz += Math.sin(t * 40) * 0.05 * (1 - k); });
    s.son(0.08, 'hennissement');
    s.vers(att, 0.12, 0.3, { x: -1.5, lx: -9 * RAD }, 'out');
    s.trembler(att, 0.16, 0.45, 0.02, 85);
    s.vers(vic, 0.54, 0.13, { lx: 0 }, 'in2');
    s.son(0.66, 'impact', { force: 0.55 });
    s.son(0.66, 'sabot');
    s.poussiere(0.66, [-0.2, 0.03, 0], 12, 0.7);
    s.secouer(0.66, 0.035, 0.3);
    s.rebondir(vic, 0.67, 0.1, 0.3);
    s.sauter(att, 0.67, 0.15, { lx: 0 }, 0.13);

    // Il se ramasse comme un chat avant de bondir.
    s.etirer(att, 0.86, 0.2, 0.7);
    s.vers(att, 0.86, 0.2, { lx: 14 * RAD }, 'out');
    s.effet(0.92, 0.26, (k, t) => { att.z += Math.sin(t * 48) * 0.028 * Math.sin(Math.PI * k); att.lz += Math.sin(t * 48) * 0.07 * Math.sin(Math.PI * k); });
    s.cadrer(0.8, 0.4, { x: -0.78, y: 0.4, d: 3.9, el: 9 * RAD });

    // Tacle : le socle passe devant, la tête reste en arrière.
    s.poser(att, 1.18, { px: -0.25 });
    s.vers(att, 1.18, 0.11, { lx: -68 * RAD }, 'out');
    s.etirer(att, 1.18, 0.1, 1.08);
    s.vers(att, 1.18, 0.24, { x: -0.36 }, 'in2');
    s.son(1.19, 'glissade');
    s.emettre(1.2, {
      n: 34, etale: 0.24, forme: 'fumee', alpha: 0.5, taille: [0.1, 0.36], vie: [0.4, 0.9], frein: 3, ecart: 0.12,
      pos: (i, a) => [-1.4 + a() * 1.1, 0.04, 0],
      vit: (a) => [-0.8 - a(), 0.3 + a() * 0.7, (a() - 0.5) * 1.3],
    });

    // Impact, image retenue une fraction de seconde, puis tout part.
    const I = 1.42;
    s.son(I, 'impact');
    s.son(I, 'bois', { ton: 0.8 });
    s.etincelles(I, [-0.24, 0.1, 0], 30, 0.9);
    s.onde(I, 0.35, [-0.2, 0.18, 0], { rayon: 0.95, face: true, couleur: '#ffe3a1', force: 0.7 });
    s.lumiere(I, 0.3, [-0.3, 0.4, 0.3], '#ffc36b', 7);
    s.secouer(I, 0.08, 0.45);
    s.cadrer(I - 0.02, 0.12, { d: 3.55 }, 'out');
    s.trembler(vic, I, 0.07, 0.03, 140);
    s.vers(att, I + 0.07, 0.5, { x: 0.98 }, 'out');
    s.trainee(A, I + 0.07, 0.4, { n: 26, hauteurs: [0, 0.1], couleurs: ['#d9cbb0', '#c4b69c'], forme: 'fumee', additif: false, taille: [0.1, 0.32], vie: [0.4, 0.8], alpha: 0.4 });

    // Le cheval, fauché, part à l'horizontale et s'écrase sur le flanc.
    const F = I + 0.07;
    s.poser(vic, F - 0.001, { px: 0, py: 0.45 });
    s.sauter(vic, F, 0.42, { x: 0.12, y: -0.145 }, 0.62);
    s.vers(vic, F, 0.42, { lx: -90 * RAD }, 'out2');
    s.son(F + 0.02, 'hennissement', { ton: 1.25, force: 0.7 });
    const C = F + 0.42;
    s.cadrer(F, 0.4, { x: 0.12, y: 0.42, d: 4.1, a: 4 * RAD, el: 15 * RAD }, 'out');
    s.son(C, 'impact', { ton: 0.85 });
    s.son(C + 0.2, 'bois', { ton: 0.6, force: 0.6 });
    s.secouer(C, 0.085, 0.5);
    s.frissonner(C, 0.13);
    s.poussiere(C, [-0.15, 0.04, 0], 30, 1.2);
    s.copeaux(C, [-0.2, 0.08, 0], 10, 0.8);
    s.effet(C, 0.2, (k) => { vic.y += 0.36 * k * (1 - k); vic.lx += 0.12 * Math.sin(Math.PI * k); });
    s.effet(C + 0.2, 0.3, (k, t) => { vic.lz += Math.sin(t * 34) * 0.05 * (1 - k); });

    // Le pion se redresse d'un coup de reins et se retourne vers sa prise.
    s.vers(att, F + 0.34, 0.24, { lx: 0 }, 'depasse');
    s.poser(att, F + 0.6, { px: 0 });
    s.etirer(att, F + 0.34, 0.2, 1);
    s.vers(att, 2.12, 0.14, { lx: -13 * RAD }, 'out');
    s.vers(att, 2.26, 0.12, { lx: 0 }, 'inOut');
    s.etirer(att, 2.26, 0.13, 0.72);

    // Saut de la victoire : il retombe sur le cheval, qui part en poussière.
    s.etirer(att, 2.39, 0.1, 1.16);
    s.son(2.39, 'souffle', { ton: 1.3, force: 0.8 });
    s.sauter(att, 2.39, 0.34, { x: 0, y: 0.26 }, 0.62);
    s.cadrer(2.22, 0.34, { x: 0.12, y: 0.68, d: 4.5 });
    s.etirer(att, 2.62, 0.1, 1);
    const P = 2.73;
    s.briser(s.V, P, {
      gravite: 8, disparition: 0.3, fin: 3.42,
      vitesse: (c, i, a) => {
        const h = Math.atan2(c.z + (a() - 0.5) * 0.3, c.x + 0.1), v = 0.9 + a() * 1.3;
        return { v: [Math.cos(h) * v, 0.8 + a() * 1.7, Math.sin(h) * v], w: [(a() - 0.5) * 16, (a() - 0.5) * 10, (a() - 0.5) * 16] };
      },
    });
    s.son(P, 'pouf');
    s.son(P, 'fissure', { force: 0.8 });
    s.son(P + 0.1, 'eboulement', { force: 0.35 });
    s.poussiere(P, [0, 0.14, 0], 34, 1.25);
    s.secouer(P, 0.06, 0.4);
    s.frissonner(P, 0.06);
    s.vers(att, P, 0.09, { y: 0 }, 'in2');
    s.rebondir(att, P + 0.09, 0.3, 0.42);
    s.cadrer(P - 0.06, 0.45, { x: 0, y: 0.45, d: 4.0, el: 17 * RAD, a: 8 * RAD });
  },
};
