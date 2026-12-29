// Roi prend tour : un coup de sceptre au sol, et la terre s'ouvre sous la forteresse.
import { RAD } from '../duel/plateau-duel.js';
import { sceptreTenu, crevasse } from '../duel/accessoires.js';

export default {
  id: 'roi-tour',
  titre: 'La faille',
  attaquant: 'roi',
  victime: 'tour',
  duree: 3.6,
  distance: 1.8,
  mettreEnScene(s) {
    const { att, vic, teinteV } = s;
    const X0 = -1.42;
    s.assombrir(0.1, 0.7, 0.7);
    s.cadrer(-0.4, 0.45, { x: -0.85, y: 1.12, a: 12 * RAD, el: 8 * RAD, d: 6.4 });

    // Le roi lève son sceptre très haut, à deux mains (façon de parler).
    const sc = sceptreTenu(s, 0.04, 2.9, { x: 0.38, z: 0.1 * s.cote });
    s.son(0.06, 'royal', { force: 0.6 });
    s.vers(sc, 0.26, 0.42, { y: 0.95 }, 'out');
    s.poser(att, 0.26, { px: -0.3 });
    s.vers(att, 0.26, 0.42, { y: 0.22, lx: -0.1, sy: 1.06, flash: 0.12 }, 'out');
    s.halo(0.46, 0.4, () => [att.x + sc.x, att.y + sc.y + 0.98, sc.z], '#ff9a3c', 0.6);
    s.effet(0.3, 0.4, (k, t) => { vic.lz += 0.05 * Math.sin(t * 24) * k; });

    const I = 0.84;
    s.vers(sc, I - 0.09, 0.09, { y: 0.0 }, 'in2');
    s.vers(att, I - 0.09, 0.09, { y: 0, lx: 0.09, sy: 0.96 }, 'in2');
    s.vers(att, I + 0.12, 0.25, { lx: 0, sy: 1, flash: 0 }, 'inOut');
    s.son(I, 'sceptre', { ton: 0.85 });
    s.impact(I, [X0, 0.05, 0.1 * s.cote], { force: 1, ton: 0.7 });
    s.frissonner(I, 0.2);
    s.poussiere(I, [X0, 0.04, 0], 22, 1.1);

    // La fissure court vers la tour en zigzag, puis bâille.
    const T = I + 0.36, OUVRE = 1.36, FERME = 2.62;
    const f = s.objet(crevasse(X0, 0.62, s.alea, { largeur: 0.11, gueule: { x: 0, r: 0.52 } }), I, FERME + 0.2 - I, { sz: 0.12 }, (o, k, t) => {
      const u = Math.min(1, t / (T - I)) ** 1.3;
      o.scale.x = Math.max(0.01, u);
      o.position.x = X0 * (1 - u);
    });
    s.son(I + 0.02, 'fissure', { ton: 0.8 });
    s.son(I + 0.1, 'grondement', { force: 1.1 });
    s.secouer(I + 0.05, 0.05, 1.8);
    for (let i = 0; i < 9; i++) {
      const u = i / 8, t = I + (T - I) * u ** 0.77;
      s.copeaux(t, [X0 + (0 - X0) * u, 0.04, 0], 9, 0.7);
      s.emettre(t, { n: 10, pos: [X0 + (0 - X0) * u, 0.02, 0], ecart: 0.1, additif: true, couleurs: ['#ff7a2a', '#ffc04d'], taille: [0.11, 0.02], vie: [0.3, 0.6], g: 3, vit: (a) => [(a() - 0.5), 1.2 + a() * 1.6, (a() - 0.5)] });
    }
    s.cadrer(I + 0.06, 0.55, { x: -0.45, y: 0.55, d: 4.7, a: 22 * RAD, el: 19 * RAD });
    // la tour sursaute quand la fente passe sous elle
    s.sauter(vic, T - 0.02, 0.16, {}, 0.12);
    s.son(T + 0.14, 'brique');
    s.vers(f, OUVRE, 0.34, { sz: 1 }, 'depasse');
    s.son(OUVRE, 'brique', { ton: 0.6, force: 1.1 });
    s.son(OUVRE + 0.02, 'eboulement', { ton: 0.8, force: 0.7 });
    s.lumiere(OUVRE, FERME - OUVRE + 0.2, [0, 0.25, 0.4 * s.cote], '#ff7a2a', 13);
    s.halo(OUVRE, FERME - OUVRE, [0, 0.05, 0], '#ff6a1a', (k, t) => 0.75 + 0.07 * Math.sin(t * 25), (k) => 0.5 * Math.sin(Math.PI * Math.min(1, k * 1.05)));
    s.emettre(OUVRE, {
      n: 150, etale: FERME - OUVRE, additif: true, couleurs: ['#ff7a2a', '#ffc04d', '#ff4a1a'], taille: [0.09, 0.015], vie: [0.5, 1.1],
      pos: (i, a) => [(a() - 0.5) * 0.8, 0.02, (a() - 0.5) * 0.6], vit: (a) => [(a() - 0.5) * 0.5, 0.9 + a() * 1.5, (a() - 0.5) * 0.5],
    });

    // Elle vacille au-dessus du vide, bascule, s'accroche...
    s.poser(vic, OUVRE + 0.1, { px: 0, py: 0.1 });
    s.vers(vic, OUVRE + 0.1, 0.2, { y: -0.16, lx: 0.3, lz: 0.16 * s.cote }, 'out');
    s.vers(vic, OUVRE + 0.34, 0.2, { y: -0.3, lx: -0.28, lz: -0.1 * s.cote }, 'inOut');
    s.son(OUVRE + 0.36, 'brique', { ton: 0.9 });
    s.effet(OUVRE + 0.3, 0.42, (k, t) => { vic.lx += 0.06 * Math.sin(t * 42); });
    // ...et la terre l'avale.
    const S = 2.12;
    s.vers(vic, S, 0.42, { y: -1.35, lx: 0.12, lz: 0 }, 'in2');
    s.son(S, 'avale', { ton: 0.75, force: 0.9 });
    s.poser(vic, S + 0.43, { visible: 0 });
    s.emettre(S + 0.32, { n: 60, pos: [0, 0.03, 0], ecart: 0.4, additif: true, couleurs: ['#ff7a2a', '#ffc04d', '#fff2c0'], taille: [0.15, 0.02], vie: [0.4, 0.9], g: 5, vit: (a) => [(a() - 0.5) * 2, 2.4 + a() * 2.4, (a() - 0.5) * 2] });

    // La faille se referme d'un claquement.
    s.vers(f, FERME - 0.05, 0.13, { sz: 0.02 }, 'in2');
    s.son(FERME + 0.06, 'porte', { ton: 0.75, force: 1.1 });
    s.son(FERME + 0.06, 'impact', { ton: 0.6 });
    s.secouer(FERME + 0.07, 0.14, 0.45);
    s.frissonner(FERME + 0.07, 0.2);
    s.poussiere(FERME + 0.07, [0, 0.03, 0], 34, 1.4);
    s.poussiere(FERME + 0.07, [-0.8, 0.03, 0], 14, 0.8);
    s.copeaux(FERME + 0.07, [0, 0.05, 0], 22, 1, [teinteV.vif, '#c4b394', '#efe5d0']);

    // Le roi vérifie la solidité du sol, puis s'installe.
    s.poser(att, 2.7, { px: 0 });
    s.bond(att, FERME + 0.34, 0.3, { x: 0 }, 0.2);
    s.cadrer(FERME + 0.1, 0.5, { x: -0.1, y: 0.7, d: 4.8, a: 14 * RAD, el: 12 * RAD });
    s.assombrir(FERME, 0.6, 0.3);
  },
};
