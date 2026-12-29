// Tour prend dame : le pont-levis s'abaisse, le tapis rouge se déroule... et la forteresse referme sa gueule.
import { RAD } from '../duel/plateau-duel.js';
import { pontLevis } from '../duel/accessoires.js';

export default {
  id: 'tour-dame',
  titre: 'Tapis rouge',
  attaquant: 'tour',
  victime: 'dame',
  duree: 3.6,
  distance: 1.95,
  mettreEnScene(s) {
    const { att, vic, teinteA, teinteV } = s;
    const X = -1.95, G = 1.55; // taille de la tour gonflée
    const SEUIL = X + 0.36;
    s.cadrer(-0.4, 0.45, { x: -0.95, y: 0.7, a: 10 * RAD, el: 9 * RAD, d: 5.3 });

    // La tour gonfle pour se faire château.
    s.etirer(att, 0.0, 0.1, 0.86);
    s.taille(att, 0.12, 0.26, G, 'depasse');
    s.son(0.12, 'brique', { ton: 0.7 });
    s.son(0.14, 'grondement', { force: 0.6, ton: 1.3 });
    s.poussiere(0.14, [X, 0.03, 0], 20, 1.1);
    s.secouer(0.14, 0.03, 0.3);

    // Le pont-levis descend, le tapis se déroule jusqu'aux pieds de la dame.
    const O = 0.42, F = 2.28;
    s.objet(pontLevis(0.5, 0.86), O, F + 0.34 - O, { x: SEUIL }, (o, k, t) => {
      const { tablier, tapis } = o.userData;
      const ouvre = Math.min(1, Math.max(0, (t - 0.04) / 0.3)) ** 2;
      const ferme = Math.min(1, Math.max(0, (t - (F - O - 0.1)) / 0.1)) ** 2;
      tablier.rotation.z = -(Math.PI / 2 - 0.06) * ouvre * (1 - ferme) + (ouvre >= 1 && t < 0.5 ? 0.09 * Math.sin((t - 0.34) * 40) * Math.exp(-(t - 0.34) * 12) : 0);
      const l = Math.min(1, Math.max(0, (t - 0.42) / 0.26)) * Math.min(1, Math.max(0, (F - O - 0.12 - t) / 0.16));
      tapis.visible = l > 0.01;
      tapis.scale.x = Math.max(0.01, l * 1.32);
      tapis.position.set(0.02, 0.055, 0);
      // suit la respiration de la tour
      o.scale.setScalar(att.sy / G * 1);
      o.position.x = att.x + 0.36 * (att.sx / G);
      o.position.y = att.y;
    });
    s.son(O, 'grincement', { force: 1.1 });
    s.son(O + 0.04, 'chaine', { force: 0.7 });
    s.son(O + 0.35, 'porte', { force: 0.7, ton: 1.15 });
    s.poussiere(O + 0.35, [SEUIL + 0.85, 0.03, 0], 16, 0.9);
    s.secouer(O + 0.35, 0.05, 0.3);
    s.lumiere(O + 0.3, 1.5, [SEUIL + 0.4, 0.5, 0.2 * s.cote], '#ffb765', 6);
    s.son(O + 0.44, 'fanfare', { force: 0.55, ton: 1.12 });
    s.emettre(O + 0.5, {
      n: 40, etale: 0.7, additif: true, forme: 'etoile', couleurs: [teinteA.vif, teinteA.clair], taille: [0.12, 0.04], vie: [0.3, 0.6],
      pos: (i, a) => [SEUIL + 0.2 + a() * 1.3, 0.1 + a() * 0.5, (a() - 0.5) * 0.7],
    });

    // Flattée, elle fait la révérence et s'avance en se dandinant.
    s.pencher(vic, 1.0, 0.12, -13, 'out', 0.28);
    s.redresser(vic, 1.18, 0.1);
    [[1.3, -0.42], [1.5, -0.84], [1.7, -1.2]].forEach(([t, x], i) => {
      s.sauter(vic, t, 0.19, { x, y: 0.04 }, 0.09);
      s.effet(t, 0.19, (k) => { vic.lz += (i % 2 ? -1 : 1) * 0.12 * Math.sin(Math.PI * k); });
      s.son(t + 0.19, 'pas', { ton: 1.25 - i * 0.05, force: 0.8 });
    });
    s.cadrer(1.1, 0.7, { x: -1.35, y: 0.75, d: 4.6, a: 24 * RAD });
    s.effet(1.2, 0.8, (k, t) => { att.y += 0.018 * Math.sin(t * 13); }); // la bête retient son souffle

    // GLOUPS : la tour se jette en avant, aspire, referme.
    const g = 1.98;
    s.pencher(att, g - 0.12, 0.1, -8, 'out', 0.3);
    s.vers(att, g - 0.02, 0.1, { lx: 0, x: X + 0.22 }, 'in2');
    s.vers(vic, g - 0.06, 0.06, { sy: 1.12, sx: 0.94, sz: 0.94 }, 'out');
    s.trembler(vic, g - 0.08, 0.14, 0.04, 100);
    s.vers(vic, g + 0.03, 0.22, { x: X + 0.2, y: 0.16, sx: 0.24, sy: 0.3, sz: 0.24, lx: -0.5 }, 'in2');
    s.son(g, 'elan', { ton: 0.7 });
    s.emettre(g, {
      n: 70, etale: 0.18, forme: 'fumee', alpha: 0.4, taille: [0.16, 0.04], vie: [0.14, 0.24],
      pos: (i, a) => [-0.3 - a() * 0.6, 0.1 + a() * 0.8, (a() - 0.5) * 1.0], vit: (a) => [-5 - a() * 2, 0, 0],
    });
    s.poser(vic, F, { visible: 0 });
    s.son(F - 0.02, 'porte', { force: 1.1 });
    s.son(F + 0.04, 'avale');
    s.secouer(F, 0.13, 0.45);
    s.frissonner(F, 0.16);
    s.poussiere(F, [SEUIL + 0.2, 0.1, 0], 18, 1.2);

    // La bosse descend, les murs gondolent.
    s.vers(att, F, 0.07, { sx: G * 1.2, sz: G * 1.2, sy: G * 0.84 }, 'out');
    s.vers(att, F + 0.08, 0.12, { sx: G * 0.9, sz: G * 0.9, sy: G * 1.1 }, 'inOut');
    s.vers(att, F + 0.2, 0.12, { sx: G * 1.12, sz: G * 1.12, sy: G * 0.92 }, 'inOut');
    s.taille(att, F + 0.32, 0.14, G, 'inOut');
    s.trembler(att, F + 0.05, 0.4, 0.03, 80);
    s.cadrer(F + 0.05, 0.4, { x: -1.3, y: 1.0, d: 5.9, a: 14 * RAD });

    // Rot : un nuage de paillettes royales sort des créneaux.
    const B = F + 0.5;
    s.vers(att, B - 0.06, 0.06, { sx: G * 1.08, sz: G * 1.08, sy: G * 0.88 }, 'out');
    s.vers(att, B, 0.08, { sx: G * 0.95, sz: G * 0.95, sy: G * 1.1, y: 0.08 }, 'out');
    s.vers(att, B + 0.1, 0.24, { sx: 1, sy: 1, sz: 1, y: 0 }, 'inOut');
    const haut = [X + 0.22, 1.5, 0];
    s.emettre(B, {
      n: 90, pos: haut, ecart: 0.25, additif: true, forme: 'etoile', couleurs: [teinteV.vif, teinteV.clair, '#ffffff'], taille: [0.16, 0.04], vie: [0.4, 0.9], g: 4,
      vit: (a) => [(a() - 0.5) * 2.4, 2 + a() * 2.4, (a() - 0.5) * 2.4],
    });
    s.emettre(B, { n: 14, pos: haut, forme: 'fumee', couleurs: ['#efe5d0', '#c4b394'], alpha: 0.5, taille: [0.12, 0.5], vie: [0.4, 0.8], frein: 2, vit: (a) => [(a() - 0.5) * 0.8, 1.2 + a(), (a() - 0.5) * 0.8] });
    s.son(B, 'bouchon');
    s.son(B, 'carillon', { force: 0.6, ton: 1.2 });

    // Repue, elle glisse jusqu'à la case.
    s.bond(att, 3.16, 0.3, { x: 0 }, 0.2, { son: null });
    s.tomber(att, 3.46, [0, 0, 0], { force: 0.55 });
    s.poser(att, 3.0, { px: 0 });
    s.cadrer(3.0, 0.45, { x: -0.2, y: 0.55, d: 4.6 });
  },
};
