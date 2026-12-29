// Tour prend cavalier : il charge, un mur sort du sol, il s'y écrase le museau... et le mur lui tombe dessus.
import { RAD } from '../duel/plateau-duel.js';
import { mur } from '../duel/accessoires.js';

export default {
  id: 'tour-cavalier',
  titre: 'Droit dans le mur',
  attaquant: 'tour',
  victime: 'cavalier',
  duree: 3.5,
  distance: 1.9,
  mettreEnScene(s) {
    const { att, vic, A, V } = s;
    const M = -0.82, E = 2.25; // le mur, et l'instant où il touche terre
    s.cadrer(-0.4, 0.45, { x: -0.7, y: 0.6, a: 14 * RAD, el: 10 * RAD, d: 5.4 });

    // Le cheval prend son élan : il recule, gratte, se cabre.
    s.vers(vic, 0.02, 0.28, { x: 0.75 }, 'inOut');
    s.son(0.04, 'glissade', { force: 0.5 });
    s.poser(vic, 0.32, { px: 0.29 });
    s.vers(vic, 0.32, 0.18, { lx: 25 * RAD }, 'depasse');
    s.son(0.32, 'hennissement');
    s.vers(vic, 0.54, 0.1, { lx: 0 }, 'in2');
    s.son(0.64, 'sabot');
    s.poser(vic, 0.65, { px: 0 });

    // Charge en trois foulées.
    const I = 1.16;
    s.vers(vic, 0.68, I - 0.68, { x: M + 0.42 }, 'in2');
    for (let i = 0; i < 3; i++) {
      const t = 0.68 + i * 0.16;
      s.effet(t, 0.16, (k) => { vic.y += 0.13 * Math.sin(Math.PI * k); vic.lx += Math.sin(2 * Math.PI * k) * 0.15; });
      s.son(t, 'sabot', { force: 0.9, ton: 0.95 + i * 0.05 });
      s.son(t + 0.05, 'sabot', { force: 0.7, ton: 1.15 });
      s.poussiere(t, [0.7 - i * i * 0.28, 0.03, 0], 8, 0.6);
    }

    // La tour frappe le sol : les briques montent, rang par rang.
    s.etirer(att, 0.62, 0.14, 1.12);
    s.vers(att, 0.62, 0.14, { y: 0.14 }, 'out');
    s.vers(att, 0.78, 0.07, { y: 0 }, 'in2');
    s.etirer(att, 0.8, 0.05, 1);
    s.tomber(att, 0.85, [-1.9, 0, 0], { force: 0.55 });
    const t0 = 0.84, CHUTE = 2.0;
    const pm = s.objet(mur(A.materiaux.corps), t0, 2.5, { x: M }, (o, k, t) => {
      const chute = Math.max(0, t - (E - t0));
      o.children.forEach((b, i) => {
        const { rang, y, z = b.position.z } = b.userData;
        b.userData.z = z;
        const u = Math.min(1, Math.max(0, (t - rang * 0.14) / 0.13));
        b.visible = u > 0;
        // une fois à terre (mur couché : -x local = le haut), les briques s'éparpillent
        const h1 = Math.sin(i * 12.99) * 0.5 + 0.5, h2 = Math.sin(i * 78.2) * 0.5 + 0.5, h3 = Math.sin(i * 37.7);
        const vy = 1.1 + 2.2 * h1, vol = Math.min(chute, vy / 4.5), f = 1 - Math.exp(-chute * 4);
        b.position.set(-(vy * vol - 4.5 * vol * vol), y - 1.3 * (1 - u) ** 2 + (h2 - 0.4) * 0.7 * f, z * (1 + 0.55 * f) + h3 * 0.2 * f);
        b.rotation.set(h3 * 9 * vol, (h2 - 0.5) * 12 * vol, h1 * 9 * vol);
        b.scale.setScalar(Math.max(1e-3, Math.min(1, (1.12 - chute - 0.25 * h1) / 0.25)));
      });
    });
    s.son(t0, 'roulement', { ton: 1.3 });
    s.son(t0 + 0.12, 'brique');
    s.son(t0 + 0.22, 'brique', { ton: 1.15 });
    s.poussiere(t0 + 0.04, [M, 0.04, 0.35], 12, 0.8);
    s.poussiere(t0 + 0.04, [M, 0.04, -0.35], 12, 0.8);
    s.cadrer(0.78, 0.4, { x: M + 0.25, y: 0.6, d: 4.3, a: 8 * RAD });

    // SPLATCH.
    s.vers(vic, I, 0.05, { sx: 0.42, sy: 1.12, sz: 1.3, x: M + 0.24 }, 'out');
    s.impact(I, [M + 0.12, 0.75, 0], { force: 1.2 });
    s.son(I, 'bois', { ton: 0.7, force: 1.1 });
    s.son(I, 'brique', { force: 1.1, ton: 0.8 });
    s.frissonner(I, 0.12);
    s.effet(I, 0.35, (k, t) => { pm.x += 0.05 * Math.exp(-t * 9) * -Math.cos(t * 45); });
    s.copeaux(I, [M, 0.9, 0], 16, 0.8);
    // il glisse le long du mur, reprend sa forme, et titube
    s.vers(vic, I + 0.2, 0.22, { sx: 1.12, sy: 0.86, sz: 1 }, 'inOut');
    s.vers(vic, I + 0.44, 0.14, { sx: 1, sy: 1, x: M + 0.5 }, 'out');
    s.son(I + 0.24, 'glissade', { ton: 1.3, force: 0.6 });
    s.effet(I + 0.42, 0.62, (k, t) => { vic.lz += Math.sin(t * 13) * 0.2 * Math.min(1, t * 6); vic.lx += Math.cos(t * 11) * 0.12 * Math.min(1, t * 6); vic.yaw += Math.sin(t * 8) * 0.4 * Math.min(1, t * 6); });
    s.emettre(I + 0.36, {
      n: 40, etale: 0.62, additif: true, forme: 'etoile', couleurs: ['#ffe27a', '#ffffff', '#ffc04d'], taille: [0.17, 0.08], vie: [0.14, 0.2],
      pos: (i) => { const h = i * 0.55; return [M + 0.5 + Math.cos(h) * 0.34, 1.24, Math.sin(h) * 0.34]; },
    });
    s.son(I + 0.4, 'carillon', { force: 0.5, ton: 1.6 });

    // Le mur grince, penche, et s'abat.
    s.son(CHUTE - 0.22, 'grincement', { ton: 0.9 });
    s.vers(pm, CHUTE - 0.24, 0.22, { rz: -0.13 }, 'sin');
    s.vers(vic, CHUTE - 0.02, 0.1, { lx: 0.1, sy: 0.9 }, 'out');
    // petit coup d'épaule de la tour
    s.vers(att, CHUTE - 0.18, 0.16, { x: M - 0.42 }, 'in2');
    s.son(CHUTE - 0.02, 'coup', { ton: 0.8 });
    s.vers(pm, CHUTE, 0.28, { rz: -Math.PI / 2 }, 'in2');
    s.vers(vic, CHUTE + 0.09, 0.15, { sy: 0.16, lx: 0.1 }, 'lin');
    s.poser(vic, E - 0.005, { sy: 0.6, lx: 0 });
    s.eclater(V, E, { centre: [M + 0.5, -0.1, 0], force: 2.6, haut: 1.6, gravite: 8 });
    s.impact(E, [M + 0.6, 0.16, 0], { force: 1.3, ton: 0.65 });
    s.son(E, 'eboulement');
    s.frissonner(E, 0.25);
    s.poussiere(E, [M + 0.3, 0.05, 0], 36, 1.8);
    s.poussiere(E, [M + 0.9, 0.05, 0], 36, 1.8);
    s.copeaux(E, [M + 0.6, 0.15, 0], 34, 1.3);
    s.cadrer(CHUTE, 0.35, { x: -0.3, y: 0.45, d: 4.9, el: 14 * RAD, a: 12 * RAD });

    // Elle enjambe les ruines.
    s.bond(att, E + 0.36, 0.32, { x: 0 }, 0.42, { son: null });
    s.tomber(att, E + 0.68, [0, 0, 0], { force: 0.6 });
    s.son(E + 0.68, 'brique', { ton: 0.8 });
    s.cadrer(E + 0.4, 0.5, { x: -0.05, y: 0.5, d: 4.4 });
  },
};
