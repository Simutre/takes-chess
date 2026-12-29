// Dame prend pion : il la provoque, elle regarde ailleurs... et l'expédie d'un coup de hanche.
import { RAD } from '../duel/plateau-duel.js';

export default {
  id: 'dame-pion',
  titre: 'Du balai',
  attaquant: 'dame',
  victime: 'pion',
  duree: 3.4,
  distance: 1.3,
  mettreEnScene(s) {
    const { att, vic, V, teinteA, teinteV } = s;
    const c = s.cote;
    s.cadrer(-0.4, 0.45, { x: -0.55, y: 0.65, a: 10 * RAD, el: 9 * RAD, d: 4.4 });

    // Le pion joue les gros bras : petits bonds de boxeur, coups d'épaule dans le vide.
    [0.02, 0.2, 0.38].forEach((t, i) => {
      s.sauter(vic, t, 0.16, { x: [-0.08, 0.06, -0.12][i] }, 0.12);
      s.effet(t, 0.16, (k) => { vic.lz += (i % 2 ? -1 : 1) * 0.2 * Math.sin(Math.PI * k); });
      s.son(t + 0.16, 'pas', { ton: 1.3 + i * 0.08, force: 0.7 });
    });
    s.effet(0.6, 0.2, (k) => { vic.lx -= 0.32 * Math.sin(Math.PI * k); });
    s.effet(0.84, 0.2, (k) => { vic.lx -= 0.32 * Math.sin(Math.PI * k); });
    s.son(0.64, 'elan', { ton: 1.6, force: 0.4 });
    s.son(0.88, 'elan', { ton: 1.7, force: 0.4 });

    // Elle le toise, soupire, se détourne.
    s.pencher(att, 0.2, 0.22, -9, 'out', 0.3);
    s.son(0.46, 'soupir');
    s.emettre(0.5, { n: 6, pos: [-1.12, 1.2, 0], forme: 'fumee', couleurs: ['#ffffff'], alpha: 0.3, taille: [0.06, 0.24], vie: [0.4, 0.7], vit: (a) => [0.7 + a() * 0.4, 0.15, 0] });
    s.redresser(att, 0.72, 0.18);
    s.vers(att, 0.72, 0.36, { yaw: 1.9 * c }, 'inOut');
    s.etirer(att, 0.74, 0.3, 1.05);
    s.cadrer(0.9, 0.4, { x: -0.6, y: 0.68, d: 4.1, el: 7 * RAD });

    // Elle arme la hanche, l'air de rien...
    const I = 1.44;
    s.poser(att, 1.1, { px: -0.3 });
    s.vers(att, 1.12, 0.2, { lx: -13 * RAD, yaw: 1.5 * c }, 'out');
    s.sauter(vic, 1.12, 0.16, { x: -0.22 }, 0.1);
    s.vers(att, I - 0.1, 0.1, { x: -0.86, lx: 10 * RAD, yaw: 3.2 * c }, 'in2');
    s.son(I - 0.1, 'elan', { ton: 1.1 });

    // ...tchac.
    s.vers(vic, I - 0.01, 0.03, { sx: 0.7, sz: 1.15 }, 'lin');
    s.impact(I, [-0.48, 0.32, 0], { force: 0.65, couleurs: [teinteA.clair, teinteA.vif, '#ffffff'], son: 'pichenette' });
    s.son(I, 'coup', { ton: 1.2 });
    s.emettre(I, { n: 16, pos: [-0.48, 0.4, 0], additif: true, forme: 'etoile', couleurs: [teinteA.vif, '#ffffff'], taille: [0.24, 0.05], vie: [0.25, 0.5], vit: (a) => [(a() - 0.2) * 3, a() * 2.4, (a() - 0.5) * 3] });

    // Le pion file en toupie, ricoche deux fois, vacille...
    const P = I + 0.05, F = 2.62;
    s.etirer(vic, P, 0.08, 1);
    s.vers(vic, P, 0.75, { x: 2.0, z: -0.3 * c }, 'out');
    s.effet(P, F - P, (k, t) => { vic.yaw += 46 * (1 - Math.exp(-t * 1.7)); });
    s.effet(P, 0.24, (k) => { vic.y += 0.34 * Math.sin(Math.PI * k); });
    s.effet(P + 0.24, 0.2, (k) => { vic.y += 0.16 * Math.sin(Math.PI * k); });
    s.effet(P + 0.1, F - P - 0.1, (k, t) => {
      const e = 0.12 + 0.5 * k * k; // la toupie perd l'équilibre
      vic.lx += Math.sin(t * 15) * e;
      vic.lz += Math.cos(t * 15) * e;
    });
    s.son(P, 'roulement', { ton: 1.6, force: 0.5 });
    s.son(P + 0.24, 'bois', { ton: 1.3, force: 0.7 });
    s.son(P + 0.44, 'bois', { ton: 1.45, force: 0.5 });
    s.trainee(V, P, 0.8, { n: 200, hauteurs: [0, 0.35], couleurs: ['#efe5d0', '#c4b394'], forme: 'fumee', additif: false, taille: [0.08, 0.3], vie: [0.3, 0.7], alpha: 0.25 });
    s.cadrer(I + 0.02, 0.5, { x: 0.7, y: 0.65, d: 6.2, a: 6 * RAD, el: 10 * RAD }, 'out');

    // ...et tombe raide, puis pouf.
    s.vers(vic, F, 0.16, { lx: 1.5, y: 0.02 }, 'in2');
    s.poser(vic, F - 0.001, { px: 0.24 });
    s.son(F + 0.16, 'bois', { ton: 0.95 });
    s.poussiere(F + 0.16, [2.4, 0.04, -0.3 * c], 10, 0.7);
    const Z = F + 0.3;
    s.poser(vic, Z, { visible: 0 });
    s.son(Z, 'pouf');
    s.emettre(Z, { n: 40, pos: [2.5, 0.22, -0.3 * c], ecart: 0.5, forme: 'fumee', couleurs: [teinteV.clair, '#efe5d0', '#c4b394'], alpha: 0.6, taille: [0.16, 0.55], vie: [0.35, 0.75], frein: 3, vit: (a) => [(a() - 0.5) * 2.6, 0.4 + a() * 1.3, (a() - 0.5) * 2.6] });

    // Elle n'a pas regardé une seule fois. Tour complet, et elle s'installe.
    s.vers(att, I + 0.06, 0.22, { lx: 0 }, 'inOut');
    s.vers(att, 1.95, 0.6, { x: 0, yaw: 2 * Math.PI * c }, 'inOut');
    s.son(1.98, 'glissade', { ton: 1.2, force: 0.4 });
    s.trainee(s.A, 1.95, 0.6, { n: 130, hauteurs: [0, 0.4], couleurs: [teinteA.vif, teinteA.clair], taille: [0.09, 0.01], vie: [0.3, 0.7], alpha: 0.7 });
    s.etirer(att, 2.55, 0.12, 1);
    s.son(2.56, 'carillon', { force: 0.5, ton: 1.3 });
    s.cadrer(Z - 0.1, 0.5, { x: 0.75, d: 5.8 });
  },
};
