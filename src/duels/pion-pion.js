// Pion prend pion : deux fronts qui se cognent, de plus en plus fort, jusqu'à ce que l'un bascule.
import { RAD } from '../duel/plateau-duel.js';

export default {
  id: 'pion-pion',
  titre: 'Têtes de bois',
  attaquant: 'pion',
  victime: 'pion',
  duree: 3.3,
  distance: 1.15,
  mettreEnScene(s) {
    const { att, vic, A, V, teinteA } = s;
    s.cadrer(-0.4, 0.45, { x: -0.5, y: 0.45, a: 8 * RAD, el: 9 * RAD, d: 3.7 });

    // Ils se toisent, front contre front, en tapant du pied.
    s.bond(att, 0.08, 0.14, { x: -0.92 }, 0.12, { son: 'pas' });
    s.bond(vic, 0.2, 0.14, { x: 0 }, 0.12, { son: 'pas' });

    // Deux chocs. À chaque fois : recul, ruée, rebond.
    const choc = (t, recul, elan, f) => {
      for (const [p, signe, x0] of [[att, 1, -0.84], [vic, -1, 0]]) {
        s.poser(p, t - elan - 0.13, { px: -signe * 0.2 });
        s.vers(p, t - elan - 0.13, 0.13, { lx: -signe * recul * RAD, x: x0 - signe * 0.08 * f }, 'out');
        s.etirer(p, t - elan - 0.13, 0.13, 1 + 0.08 * f);
        s.vers(p, t - elan, elan * 0.45, { lx: 0 }, 'in2');
        s.poser(p, t - elan * 0.55, { px: signe * 0.2 });
        s.vers(p, t - elan * 0.55, elan * 0.55, { lx: signe * 24 * RAD, x: x0 }, 'in2');
        s.etirer(p, t, 0.04, 1 - 0.13 * f);
        s.etirer(p, t + 0.05, 0.14, 1);
      }
      s.impact(t, [-0.42, 0.66, 0], { force: 0.55 + 0.35 * f, son: 'coup', ton: 1.1 - 0.12 * f });
      s.son(t, 'bois', { force: 0.9, ton: 1.15 - 0.15 * f });
    };
    choc(0.72, 14, 0.16, 0.6);
    for (const p of [att, vic]) s.vers(p, 0.74, 0.08, { lx: 0 }, 'out');
    choc(1.12, 20, 0.16, 1);

    // Bras de fer : ils poussent, collés, et la poussière vole sous les socles.
    s.effet(1.16, 0.46, (k, t) => {
      const e = Math.sin(t * 60) * 0.012 + 0.07 * Math.sin(k * 9) * (1 - k * 0.4);
      att.x += e;
      vic.x += e;
    });
    s.son(1.18, 'glissade', { ton: 0.8 });
    s.emettre(1.16, {
      n: 26, etale: 0.4, forme: 'fumee', alpha: 0.5, taille: [0.06, 0.24], vie: [0.3, 0.6], frein: 3,
      pos: (i, a) => [i % 2 ? -1.05 : 0.22, 0.03, (a() - 0.5) * 0.3],
      vit: (a, i) => [(i % 2 ? -1 : 1) * (0.8 + a()), 0.3 + a() * 0.4, (a() - 0.5) * 0.6],
    });
    s.cadrer(1.05, 0.5, { d: 3.15, y: 0.5 });

    // L'attaquant se dérobe : l'autre pique du nez dans le vide...
    s.vers(att, 1.62, 0.12, { lx: 0, x: -1.2 }, 'out');
    s.vers(vic, 1.62, 0.16, { lx: -34 * RAD }, 'out2');
    s.son(1.62, 'souffle');
    s.vers(vic, 1.82, 0.14, { lx: 0 }, 'inOut');

    // ...et reçoit le coup de tête sauté.
    s.etirer(att, 1.72, 0.12, 0.7);
    s.etirer(att, 1.84, 0.08, 1.2);
    s.poser(att, 1.75, { px: 0, py: 0.4 });
    s.sauter(att, 1.84, 0.2, { x: -0.6, y: 0.24 }, 0.22);
    s.vers(att, 1.84, 0.1, { lx: -20 * RAD }, 'out');
    s.vers(att, 1.94, 0.1, { lx: 58 * RAD }, 'in2');
    s.trainee(A, 1.86, 0.18, { n: 200, hauteurs: [0.2, 0.8], couleurs: [teinteA.vif, teinteA.clair], taille: [0.2, 0.03], alpha: 0.32, derive: 0.1 });
    s.cadrer(1.7, 0.3, { d: 3.6, x: -0.2 });
    const I = 2.04;
    s.impact(I, [-0.16, 0.72, 0], { force: 1.25 });
    s.son(I, 'bois', { ton: 0.75 });
    s.vers(att, I + 0.06, 0.22, { x: -0.72, y: 0, lx: 0 }, 'in2');
    s.poser(att, I + 0.29, { py: 0 });
    s.etirer(att, I + 0.06, 0.1, 1);
    s.rebondir(att, I + 0.28, 0.18, 0.35);

    // Il vacille sur l'arête, tourne de l'œil, et bascule.
    s.poser(vic, I - 0.02, { px: 0.21, lx: 0 });
    s.vers(vic, I, 0.09, { lx: 26 * RAD }, 'out');
    s.effet(I + 0.06, 0.42, (k, t) => { vic.lz += Math.sin(t * 17) * 0.22 * Math.sin(Math.PI * k); });
    s.vers(vic, I + 0.09, 0.28, { lx: 17 * RAD }, 'sin');
    s.emettre(I + 0.1, {
      n: 16, etale: 0.35, additif: true, forme: 'etoile', couleurs: ['#ffe27a', '#ffffff'], taille: [0.13, 0.07], vie: [0.25, 0.4],
      pos: (i) => [0.3 + Math.cos(i * 1.1) * 0.24, 0.98, Math.sin(i * 1.1) * 0.24],
    });
    s.vers(vic, I + 0.37, 0.24, { lx: 90 * RAD }, 'in');
    const C = I + 0.61;
    s.son(C, 'impact', { force: 0.7, ton: 1.1 });
    s.secouer(C, 0.07, 0.4);
    s.frissonner(C, 0.09);
    s.poussiere(C, [0.5, 0.04, 0], 22, 1);
    s.eclater(V, C, { centre: [0.45, 0, 0], force: 1.3, haut: 1.3, biais: [0.5, 0, 0], gravite: 8 });
    s.son(C, 'fissure', { force: 0.55 });
    s.cadrer(I + 0.1, 0.5, { x: 0.05, y: 0.4, d: 3.9, el: 13 * RAD });

    // Le vainqueur saute sur la case et secoue la tête, un peu sonné.
    s.bond(att, C + 0.02, 0.24, { x: 0 }, 0.3);
    s.effet(C + 0.32, 0.3, (k, t) => { att.yaw += Math.sin(t * 38) * 0.35 * (1 - k); att.lz += Math.sin(t * 38) * 0.06 * (1 - k); });
  },
};
