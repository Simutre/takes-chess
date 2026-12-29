// Roi prend pion : trois coups de sceptre, comme sur un clou.
import { RAD } from '../duel/plateau-duel.js';
import { sceptreTenu } from '../duel/accessoires.js';

export default {
  id: 'roi-pion',
  titre: 'Enfoncer le clou',
  attaquant: 'roi',
  victime: 'pion',
  duree: 3.4,
  distance: 1.4,
  mettreEnScene(s) {
    const { att, vic, teinteV } = s;
    s.cadrer(-0.4, 0.45, { x: -0.68, y: 1.0, a: 10 * RAD, el: 10 * RAD, d: 5.5 });

    // Le roi fait apparaître son sceptre ; le pion lève la tête, inquiet.
    const sc = sceptreTenu(s, 0.04, 2.74);
    s.son(0.04, 'royal', { force: 0.6 });
    s.pencher(vic, 0.2, 0.2, 13, 'out', 0.24);
    s.redresser(vic, 0.5, 0.1);
    s.trembler(vic, 0.42, 0.4, 0.04, 90);
    s.vers(sc, 0.22, 0.26, { x: 0.42, y: 0.92, z: 0 }, 'inOut');

    // Un coup : on arme, on frappe, le pion s'enfonce d'un tiers.
    const coup = (t, angle, x, y, haut, f, arme = 0.22) => {
      s.vers(sc, t - arme - 0.07, arme, { rz: 0.75 }, 'out');
      s.poser(att, t - arme - 0.07, { px: -0.3 });
      s.vers(att, t - arme - 0.07, arme, { lx: -0.13, sy: 1.04 }, 'out');
      s.vers(sc, t - 0.07, 0.07, { rz: -angle * RAD, x }, 'in2');
      s.vers(att, t - 0.07, 0.07, { lx: 0.1, sy: 0.97 }, 'in2');
      s.vers(att, t + 0.05, 0.16, { lx: 0, sy: 1 }, 'inOut');
      s.vers(sc, t + 0.02, 0.1, { rz: -angle * RAD + 0.3 }, 'out');
      s.son(t - 0.08, 'elan', { ton: 1 + f * 0.1, force: 0.7 });
      s.son(t, 'coup', { ton: 1.15 - f * 0.15 });
      s.son(t, 'bois', { ton: 0.85 - f * 0.08, force: 1 });
      s.impact(t, [0, haut, 0], { force: 0.45 + 0.35 * f, son: null });
      s.vers(vic, t, 0.05, { y }, 'out');
      s.rebondir(vic, t, 0.38, 0.4);
      s.frissonner(t, 0.05 + 0.07 * f);
      s.poussiere(t, [0, 0.03, 0], Math.round(10 + 8 * f), 0.8 + 0.3 * f);
      s.copeaux(t, [0, 0.05, 0], Math.round(10 + 12 * f), 0.7 + 0.2 * f);
    };
    coup(0.94, 97, 0.42, -0.27, 0.78, 0);
    // il gigote, coincé jusqu'à la taille
    s.effet(1.04, 0.36, (k, t) => { vic.lz += Math.sin(t * 38) * 0.13 * (1 - k); vic.yaw += Math.sin(t * 25) * 0.5 * (1 - k); });
    s.cadrer(0.95, 0.35, { x: -0.62, y: 0.88, d: 5.1, el: 14 * RAD });
    coup(1.5, 113, 0.48, -0.55, 0.5, 1);
    // il ne reste que la tête : elle regarde à gauche, à droite
    s.effet(1.6, 0.5, (k, t) => { vic.lx += 0.18 * Math.sin(t * 13); vic.yaw += Math.sin(t * 13) * 0.9; });
    s.emettre(1.66, { n: 5, etale: 0.3, pos: [0, 0.34, 0.12 * s.cote], ecart: 0.2, forme: 'lueur', additif: true, couleurs: ['#a9d8ff'], taille: [0.07, 0.04], vie: [0.3, 0.5], g: 5, vit: (a) => [(a() - 0.5) * 1.6, 1.6, 0.6 * s.cote] });
    // le troisième se fait attendre
    coup(2.28, 131, 0.62, -0.86, 0.22, 2.2, 0.42);
    s.son(2.28, 'impact', { ton: 0.7 });
    s.poser(vic, 2.31, { visible: 0 });
    s.emettre(2.3, { n: 24, pos: [0, 0.05, 0], ecart: 0.25, forme: 'fumee', couleurs: [teinteV.clair, '#efe5d0', '#c4b394'], alpha: 0.55, taille: [0.14, 0.55], vie: [0.4, 0.8], frein: 2.5, vit: (a) => [(a() - 0.5) * 1.4, 0.8 + a() * 1.2, (a() - 0.5) * 1.4] });
    s.onde(2.28, 0.5, [0, 0, 0], { rayon: 2, couleur: '#ffe2a0', force: 0.8 });

    // Range l'outil, et pose le socle sur le trou, bien à plat.
    s.vers(sc, 2.46, 0.2, { rz: 0, x: 0.12, y: 0.5, z: 0.42 * s.cote }, 'inOut');
    s.poser(att, 2.7, { px: 0, lx: 0 });
    s.bond(att, 2.78, 0.28, { x: 0 }, 0.2);
    s.effet(3.12, 0.22, (k) => { att.yaw += 0.3 * Math.sin(2 * Math.PI * k); }); // un petit tour de vis
    s.son(3.12, 'grincement', { ton: 1.5, force: 0.35 });
    s.cadrer(2.6, 0.5, { x: -0.1, y: 0.7, d: 4.6, el: 11 * RAD });
  },
};
