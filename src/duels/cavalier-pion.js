// Cavalier prend pion : demi-tour, coup d'œil par-dessus la croupe, et une ruade qui l'envoie dans les étoiles.
import { RAD } from '../duel/plateau-duel.js';

export default {
  id: 'cavalier-pion',
  titre: 'La ruade',
  attaquant: 'cavalier',
  victime: 'pion',
  duree: 3.45,
  distance: 1.45,
  mettreEnScene(s) {
    const { att, vic, V, teinteV } = s;
    s.cadrer(-0.4, 0.45, { x: -0.65, y: 0.5, a: 12 * RAD, el: 10 * RAD, d: 4.1 });

    // Il avance au petit trot ; le pion se met en garde.
    [[0.04, -1.1], [0.24, -0.78]].forEach(([t, x], i) => {
      s.sauter(att, t, 0.17, { x }, 0.11);
      s.effet(t, 0.17, (k) => { att.lx += Math.sin(2 * Math.PI * k) * -0.13; });
      s.son(t + 0.17, 'sabot', { ton: 1 + i * 0.12 });
      s.son(t + 0.22, 'sabot', { force: 0.7, ton: 1.2 });
      s.poussiere(t + 0.17, [x, 0.03, 0], 6, 0.5);
    });
    s.bond(vic, 0.2, 0.14, { x: 0 }, 0.1, { son: null });
    s.bond(vic, 0.42, 0.14, { x: 0 }, 0.1, { son: null });

    // Volte-face, et regard en coin.
    s.vers(att, 0.5, 0.26, { yaw: Math.PI }, 'inOut');
    s.effet(0.5, 0.26, (k) => { att.y += 0.12 * Math.sin(Math.PI * k); });
    s.son(0.76, 'sabot');
    s.vers(att, 0.82, 0.12, { yaw: Math.PI - 0.6 * s.cote }, 'out');
    s.vers(att, 1.06, 0.12, { yaw: Math.PI }, 'inOut');
    s.pencher(vic, 0.86, 0.14, -13, 'out', 0.2);
    s.redresser(vic, 1.06, 0.12);
    s.cadrer(0.7, 0.4, { x: -0.4, y: 0.5, d: 3.6 });

    // Ruade : l'arrière-main décolle.
    const I = 1.36;
    s.etirer(att, 1.12, 0.13, 0.82);
    s.etirer(att, 1.26, 0.08, 1.08);
    s.poser(att, 1.25, { px: -0.27 });
    s.vers(att, 1.26, I - 1.26, { lx: -48 * RAD, x: -0.6 }, 'in2');
    s.son(1.2, 'hennissement', { ton: 1.1 });
    s.impact(I, [-0.16, 0.42, 0], { force: 1.35 });
    s.son(I, 'bois', { ton: 0.7, force: 1.1 });
    s.frissonner(I, 0.1);
    s.vers(att, I + 0.1, 0.26, { lx: 0 }, 'in2');
    s.etirer(att, I + 0.2, 0.1, 1);
    s.son(I + 0.36, 'sabot', { force: 1.1, ton: 0.85 });
    s.rebondir(att, I + 0.36, 0.14, 0.35);
    s.poussiere(I + 0.36, [-0.4, 0.03, 0], 12, 0.8);

    // Le pion : image figée une fraction de seconde, puis il file dans le ciel.
    s.vers(vic, I - 0.01, 0.03, { sx: 0.7, sy: 1.12, sz: 1.12 }, 'lin');
    const P = I + 0.06, T = 2.36;
    s.poser(vic, P, { py: 0.4, px: 0 });
    s.etirer(vic, P, 0.1, 1);
    s.vers(vic, P, T - P, { x: 3.7, z: -3.4 * s.cote }, 'out2');
    s.vers(vic, P, T - P, { y: 2.9 }, 'out');
    s.effet(P, T - P + 0.05, (k, t) => { vic.lx += t * 19; vic.lz += Math.sin(t * 6) * 0.5; });
    s.taille(vic, P + 0.35, T - P - 0.35, 0.16, 'in2');
    s.son(P, 'elan', { ton: 1.25, force: 1.1 });
    s.trainee(V, P, 0.7, { n: 420, hauteurs: [0.1, 0.7], couleurs: ['#efe5d0', '#c4b394'], forme: 'fumee', additif: false, taille: [0.12, 0.42], vie: [0.35, 0.8], alpha: 0.22, derive: 0.3 });
    s.cadrer(I + 0.02, 0.62, { x: 1.0, y: 1.45, d: 8.8, a: 14 * RAD, el: 4 * RAD }, 'sin');
    s.poser(vic, T, { visible: 0 });
    // ting !
    const ciel = [3.7, 3.3, -3.4 * s.cote];
    s.halo(T, 0.4, ciel, '#ffffff', 0.85, 1);
    s.emettre(T, { n: 7, pos: ciel, additif: true, forme: 'etoile', couleurs: ['#ffffff', teinteV.clair], taille: [1.0, 0.1], vie: [0.25, 0.45], alpha: 0.9 });
    s.son(T, 'carillon', { force: 0.7, ton: 1.5 });

    // Il se retourne, s'ébroue et prend la case.
    s.cadrer(T + 0.14, 0.5, { x: -0.1, y: 0.55, d: 4.2, a: 18 * RAD, el: 12 * RAD });
    s.poser(att, 2.4, { px: 0 });
    s.vers(att, 2.44, 0.24, { yaw: 0 }, 'inOut');
    s.bond(att, 2.72, 0.24, { x: 0 }, 0.26, { son: 'sabot' });
    s.poser(att, 3.0, { px: -0.28 });
    s.vers(att, 3.0, 0.18, { lx: -17 * RAD }, 'depasse');
    s.son(2.98, 'hennissement', { force: 0.8 });
    s.vers(att, 3.22, 0.12, { lx: 0 }, 'in2');
    s.son(3.34, 'sabot');
  },
};
