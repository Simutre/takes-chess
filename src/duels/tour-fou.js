// Tour prend fou : un canon sort des créneaux. Il esquive le premier boulet. Pas le second.
import { RAD } from '../duel/plateau-duel.js';
import { canon, boulet } from '../duel/accessoires.js';

export default {
  id: 'tour-fou',
  titre: 'Artillerie lourde',
  attaquant: 'tour',
  victime: 'fou',
  duree: 3.6,
  distance: 2.1,
  mettreEnScene(s) {
    const { att, vic, V, teinteV } = s;
    const X = -2.1, Y = 0.98;
    s.cadrer(-0.4, 0.45, { x: -1.0, y: 0.7, a: 12 * RAD, el: 9 * RAD, d: 5.4 });

    // Le canon monte des créneaux et cherche sa cible.
    s.son(0.04, 'grincement', { ton: 1.15 });
    s.etirer(att, 0.02, 0.16, 0.92);
    s.etirer(att, 0.2, 0.14, 1);
    const pc = s.objet(canon(), 0.06, 3.0, { x: X, y: 0.55 }, (o, k, t, p) => {
      // solidaire de la tour, recul compris
      o.position.x = att.x + p.x - X - Math.sin(-att.lx) * 0.9;
      o.position.y = p.y + att.y;
      o.rotation.z = p.rz - att.lx;
    });
    s.vers(pc, 0.08, 0.26, { y: Y }, 'depasse');
    s.vers(pc, 0.36, 0.1, { rz: 0.3 }, 'inOut');
    s.vers(pc, 0.5, 0.12, { rz: -0.1 }, 'inOut');
    s.son(0.5, 'brique', { force: 0.4, ton: 1.5 });
    s.pencher(vic, 0.2, 0.2, 10, 'out', 0.24);
    s.redresser(vic, 0.5, 0.14);

    // Mèche.
    const meche = (t, d) => {
      s.emettre(t, {
        n: Math.round(d * 260), etale: d, additif: true, couleurs: ['#fff2c0', '#ffb347', '#ff7a2a'], taille: [0.07, 0.015], vie: [0.12, 0.28], g: 3,
        pos: () => [X - 0.08, Y + 0.16, 0], vit: (a) => [(a() - 0.6) * 2.2, 0.8 + a() * 1.8, (a() - 0.5) * 2],
      });
      s.halo(t, d, [X - 0.08, Y + 0.16, 0], '#ffb347', (k, x) => 0.2 + 0.07 * Math.sin(x * 70), () => 0.9);
      s.son(t, 'electrique', { ton: 1.6, force: 0.35 });
    };
    meche(0.6, 0.32);

    const tir = (t, force) => {
      s.son(t, 'canon', { force });
      s.halo(t, 0.16, [X + 0.6, Y, 0], '#fff0c0', 1.5);
      s.halo(t, 0.3, [X + 0.55, Y, 0], '#ff9a3c', 1.4);
      s.lumiere(t, 0.3, [X + 0.8, Y + 0.2, 0.4 * s.cote], '#ffb86b', 20);
      s.emettre(t, {
        n: 60, pos: [X + 0.5, Y, 0], ecart: 0.12, forme: 'fumee', couleurs: ['#d8d2c8', '#a39d95', '#efeae0'], alpha: 0.6, taille: [0.14, 0.75], vie: [0.5, 1.1], frein: 3.5,
        vit: (a) => [1.5 + a() * 4.2, (a() - 0.35) * 1.3, (a() - 0.5) * 1.6],
      });
      s.etincelles(t, [X + 0.5, Y, 0], 34, 1);
      s.secouer(t, 0.12 * force, 0.45);
      s.frissonner(t, 0.1);
      // recul
      s.poser(att, t, { px: -0.27 });
      s.vers(att, t, 0.07, { x: X - 0.16, lx: -0.2 }, 'out');
      s.vers(att, t + 0.1, 0.24, { x: X, lx: 0 }, 'inOut');
      s.vers(pc, t, 0.05, { sx: 0.72 }, 'out');
      s.vers(pc, t + 0.08, 0.2, { sx: 1 }, 'inOut');
      s.poussiere(t, [X, 0.03, 0], 12, 0.9);
    };

    // Premier tir : il se cambre, le boulet lui frôle le nez.
    const T1 = 0.94;
    tir(T1, 0.85);
    const b1 = s.objet(boulet(), T1, 0.62, { x: X + 0.5, y: Y });
    s.vers(b1, T1, 0.62, { x: 5.6, y: 0.75 }, 'lin');
    s.son(T1 + 0.12, 'souffle', { ton: 1.3, force: 1.1 });
    s.poser(vic, T1 + 0.05, { px: 0.05 });
    s.vers(vic, T1 + 0.05, 0.12, { lx: 0.95 }, 'out');
    s.effet(T1 + 0.17, 0.26, (k, t) => { vic.lx += 0.05 * Math.sin(t * 40); });
    s.vers(vic, T1 + 0.42, 0.18, { lx: 0 }, 'depasse');
    s.cadrer(T1 + 0.02, 0.3, { x: -0.7, d: 5.0, a: 4 * RAD });
    // soulagé, il se redresse et fait le malin
    s.effet(1.62, 0.42, (k, t) => { vic.lz += Math.sin(t * 22) * 0.12 * (1 - k); vic.y += 0.05 * Math.abs(Math.sin(t * 15)); });
    s.son(1.64, 'pas', { ton: 1.3, force: 0.7 });
    s.son(1.84, 'pas', { ton: 1.45, force: 0.7 });

    // La tour ajuste. Un temps. Feu.
    meche(1.6, 0.44);
    s.vers(pc, 1.7, 0.2, { rz: -0.19 }, 'inOut');
    s.son(1.72, 'brique', { force: 0.4, ton: 1.4 });
    const T2 = 2.06, I = T2 + 0.15;
    s.cadrer(1.62, 0.4, { x: -0.95, y: 0.75, d: 5.2, a: 16 * RAD });
    tir(T2, 1.05);
    const b2 = s.objet(boulet(), T2, 0.16, { x: X + 0.5, y: Y - 0.08 });
    s.vers(b2, T2, 0.15, { x: -0.18, y: 0.66 }, 'lin');
    s.emettre(T2, { n: 40, forme: 'fumee', couleurs: ['#d8d2c8'], alpha: 0.4, taille: [0.09, 0.26], vie: [0.3, 0.6], pos: (i) => [X + 0.5 + (i / 40) * 1.5, Y - 0.08 - (i / 40) * 0.24, 0], ecart: 0.04 });
    s.vers(vic, I - 0.02, 0.03, { lx: 0.2, sx: 0.75 }, 'lin');

    // Touché.
    s.impact(I, [-0.08, 0.68, 0], { force: 1.5, son: 'explosion' });
    s.son(I, 'fissure', { force: 0.9 });
    s.eclater(V, I + 0.015, { centre: [-0.35, 0.55, 0], force: 3.4, haut: 1.4, biais: [2.1, 0, 0], gravite: 8, tourne: 22 });
    s.halo(I, 0.45, [0, 0.65, 0], '#ff9a3c', 2.1, 0.9);
    s.onde(I, 0.55, [0, 0, 0], { rayon: 2.6, couleur: '#ffd39a', force: 0.8 });
    s.frissonner(I, 0.2);
    s.poussiere(I, [0.1, 0.1, 0], 34, 1.7);
    s.copeaux(I, [0.1, 0.5, 0], 34, 1.4, [teinteV.vif, '#c4b394', '#efe5d0']);
    s.cadrer(T2 + 0.08, 0.3, { x: -0.45, y: 0.65, d: 5.6, a: 14 * RAD }, 'out');

    // Un rond de fumée, le canon rentre, la tour prend possession du terrain.
    s.vers(pc, 2.55, 0.12, { rz: 0.35 }, 'out');
    s.emettre(2.6, {
      n: 34, forme: 'fumee', couleurs: ['#e8e3da', '#cfc9be'], alpha: 0.55, taille: [0.09, 0.2], vie: [0.6, 0.75],
      pos: (i) => { const h = (i / 34) * 6.28; return [X + 0.48, Y + 0.24 + Math.sin(h) * 0.07, Math.cos(h) * 0.07]; },
      vit: (a, i) => { const h = (i / 34) * 6.28; return [0.5, 0.45 + Math.sin(h) * 0.32, Math.cos(h) * 0.32]; },
    });
    s.son(2.58, 'soupir', { ton: 1.3 });
    s.vers(pc, 2.74, 0.16, { y: 0.5, rz: 0 }, 'in2');
    s.poser(att, 2.9, { px: 0 });
    s.bond(att, 2.98, 0.32, { x: 0 }, 0.3, { son: null });
    s.tomber(att, 3.3, [0, 0, 0], { force: 0.6 });
    s.cadrer(2.85, 0.5, { x: -0.1, y: 0.5, d: 4.5 });
  },
};
