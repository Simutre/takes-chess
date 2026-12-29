// Tour prend pion : elle se couche, patine sur place et lui roule dessus. Deux fois, pour être sûre.
import { RAD } from '../duel/plateau-duel.js';

const AXE = 0.46; // milieu de la tour : c'est l'essieu une fois couchée
const COUCHEE = -0.17;

export default {
  id: 'tour-pion',
  titre: 'Rouleau compresseur',
  attaquant: 'tour',
  victime: 'pion',
  duree: 3.55,
  distance: 1.7,
  mettreEnScene(s) {
    const { att, vic, V } = s;
    const c = s.cote;
    s.cadrer(-0.4, 0.45, { x: -0.8, y: 0.5, a: 12 * RAD, el: 11 * RAD, d: 4.5 });

    // Elle bascule sur le flanc. Boum.
    s.etirer(att, 0.02, 0.14, 0.9);
    s.etirer(att, 0.16, 0.1, 1);
    s.poser(att, 0.15, { px: 0, py: AXE });
    s.vers(att, 0.16, 0.26, { lz: 90 * RAD, y: COUCHEE }, 'in2');
    s.effet(0.16, 0.26, (k) => { att.y += 0.28 * Math.sin(Math.PI * k); });
    s.son(0.42, 'impact', { force: 0.75, ton: 0.8 });
    s.son(0.42, 'brique', { ton: 0.7 });
    s.secouer(0.42, 0.06, 0.35);
    s.poussiere(0.42, [-1.7, 0.03, 0], 22, 1);
    s.bond(vic, 0.44, 0.16, { x: 0 }, 0.16, { son: null });

    // Elle patine comme un bolide.
    s.cadrer(0.5, 0.4, { x: -1.0, y: 0.36, d: 3.8, el: 8 * RAD });
    s.son(0.6, 'roulement', { ton: 1.25 });
    s.vers(att, 0.62, 0.46, { lx: 26 }, 'in2');
    s.trembler(att, 0.62, 0.48, 0.03, 100);
    s.emettre(0.66, {
      n: 90, etale: 0.42, forme: 'fumee', alpha: 0.55, taille: [0.12, 0.5], vie: [0.4, 0.9], frein: 2.5,
      pos: (i, a) => [-1.85, 0.05, (a() - 0.5) * 0.8], vit: (a) => [-2 - a() * 2.4, 0.5 + a() * 1.1, (a() - 0.5) * 0.9],
    });
    s.trembler(vic, 0.7, 0.4, 0.025, 90);

    // Le pion fuit par petits bonds... mais pas assez vite.
    [[0.86, 0.13], [1.04, 0.28], [1.2, 0.42]].forEach(([t, x], i) => {
      s.sauter(vic, t, 0.14, { x }, 0.1);
      s.effet(t, 0.14, (k) => { vic.lx += 0.18 * Math.sin(Math.PI * k); });
      s.son(t + 0.14, 'pas', { ton: 1.2 + i * 0.1, force: 0.8 });
    });
    const D = 1.08, P = 1.38;
    s.vers(att, D, 0.62, { x: 1.35 }, 'sin');
    s.vers(att, D, 0.62, { lx: 26 + 11 }, 'lin');
    s.son(D, 'roulement');
    s.emettre(D, {
      n: 60, etale: 0.5, forme: 'fumee', alpha: 0.45, taille: [0.12, 0.45], vie: [0.4, 0.8], frein: 3,
      pos: (i, a) => [-1.6 + (i / 60) * 2.7, 0.05, (a() - 0.5) * 0.7], vit: (a) => [-0.8 * a(), 0.5 + a() * 0.7, (a() - 0.5)],
    });
    s.cadrer(D, 0.5, { x: 0.05, y: 0.42, d: 4.7, el: 13 * RAD }, 'sin');

    // Crouic.
    s.vers(vic, P - 0.02, 0.07, { sy: 0.05, sx: 1.75, sz: 1.6 }, 'out');
    s.effet(P - 0.06, 0.2, (k) => { att.y += 0.09 * Math.sin(Math.PI * k); });
    s.impact(P, [0.42, 0.12, 0], { force: 0.8, ton: 1.1 });
    s.son(P, 'bouchon', { ton: 0.6 });
    s.poussiere(P, [0.42, 0.03, 0], 16, 1);
    s.frissonner(P, 0.12);

    // Freinage, coup d'œil, marche arrière.
    s.son(1.66, 'glissade');
    s.effet(1.7, 0.16, (k) => { att.lx -= 0.25 * Math.sin(Math.PI * k); });
    s.vers(att, 1.9, 0.52, { x: -0.42, lx: 26 + 11 - 6.2 }, 'sin');
    s.son(1.92, 'roulement', { ton: 0.85, force: 0.8 });
    // la crêpe tente de se décoller
    s.vers(vic, 1.62, 0.16, { sy: 0.14 }, 'out');
    s.effet(1.62, 0.44, (k, t) => { vic.sy += 0.05 * Math.sin(t * 34) * (1 - k); vic.lz += 0.07 * Math.sin(t * 27) * (1 - k); });
    s.vers(vic, 2.06, 0.05, { sy: 0.02, sx: 2.15, sz: 1.9 }, 'out');
    s.effet(2.02, 0.18, (k) => { att.y += 0.05 * Math.sin(Math.PI * k); });
    s.son(2.08, 'coup', { ton: 0.8 });
    s.secouer(2.08, 0.05, 0.3);

    // Elle se relève et se pose sur la case ; la crêpe s'envole en poussière.
    const R = 2.5;
    s.poser(att, R, { lx: Math.round((26 + 4.8) / (2 * Math.PI)) * 2 * Math.PI });
    s.sauter(att, R, 0.34, { x: 0, y: 0 }, 0.42);
    s.vers(att, R, 0.3, { lz: 0 }, 'inOut');
    s.son(R, 'souffle', { ton: 0.7 });
    const B = R + 0.34;
    s.poser(att, B, { lx: 0, lz: 0, py: 0 });
    s.tomber(att, B, [0, 0, 0], { force: 1 });
    // le choc la fait sauter comme une pièce de monnaie : pile, face... pouf
    const Z = B + 0.36;
    s.poser(vic, B, { lz: 0 });
    s.vers(vic, B, 0.36, { x: 0.95, sx: 1.5, sz: 1.35, sy: 0.05 }, 'lin');
    s.effet(B, 0.36, (k) => { vic.y += 1.15 * Math.sin((Math.PI / 2) * k); vic.lx += 13 * k; });
    s.son(B + 0.02, 'pichenette', { ton: 0.9 });
    s.poser(vic, Z, { visible: 0 });
    s.son(Z, 'pouf');
    s.emettre(Z, { n: 34, pos: [0.95, 1.15, 0], ecart: 0.35, forme: 'fumee', couleurs: [s.teinteV.clair, '#efe5d0', '#c4b394'], alpha: 0.6, taille: [0.14, 0.5], vie: [0.35, 0.7], frein: 3, vit: (a) => [(a() - 0.5) * 2.6, (a() - 0.4) * 2, (a() - 0.5) * 2.6] });
    s.copeaux(Z, [0.95, 1.1, 0], 26, 0.8, [s.teinteV.vif, '#c4b394', '#efe5d0']);
    s.cadrer(R - 0.05, 0.4, { x: 0.3, y: 0.65, d: 4.9, a: 14 * RAD });
    s.effet(B + 0.36, 0.3, (k, t) => { att.lz += 0.05 * c * Math.sin(t * 30) * (1 - k); });
  },
};
