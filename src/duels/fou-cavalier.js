// Fou prend cavalier : hypnotisé, le cheval se balance, recule d'un pas, de deux... et le sol n'est plus là.
import { RAD } from '../duel/plateau-duel.js';
import { spirale, trou } from '../duel/accessoires.js';

export default {
  id: 'fou-cavalier',
  titre: 'Regarde-moi bien',
  attaquant: 'fou',
  victime: 'cavalier',
  duree: 3.6,
  distance: 1.75,
  mettreEnScene(s) {
    const { att, vic, teinteA } = s;
    const TX = 0.98; // centre du trou
    s.assombrir(0.1, 0.7, 0.8);
    s.cadrer(-0.4, 0.45, { x: -0.8, y: 0.62, a: 12 * RAD, el: 9 * RAD, d: 4.7 });

    // Le cheval renâcle ; le fou reste de marbre, et la spirale s'ouvre.
    s.poser(vic, 0.02, { px: 0.29 });
    s.vers(vic, 0.04, 0.2, { lx: 17 * RAD }, 'depasse');
    s.vers(vic, 0.3, 0.12, { lx: 0 }, 'in2');
    s.son(0.04, 'hennissement', { force: 0.8 });
    s.son(0.42, 'sabot');
    s.etirer(att, 0.2, 0.25, 1.08);
    s.son(0.36, 'hypnose', { force: 1.1 });
    const sp = s.objet(spirale([teinteA.vif, teinteA.fonce], 0.5), 0.36, 2.2, { x: -1.22, y: 0.95, ry: Math.PI / 2 - 0.62 * s.cote, sx: 0.01, sy: 0.01, sz: 0.01 }, (o, k, t) => { o.rotateZ(-t * 7.5); });
    s.taille(sp, 0.36, 0.35, 1, 'depasse');
    s.effet(0.7, 1.7, (k, t) => { const e = 1 + 0.07 * Math.sin(t * 10); sp.sx *= e; sp.sy *= e; });
    s.halo(0.4, 2.1, [-1.2, 0.95, 0], teinteA.vif, (k, t) => 0.75 + 0.1 * Math.sin(t * 10), (k) => 0.38 * Math.min(1, k * 6) * Math.min(1, (1 - k) * 6));
    s.lumiere(0.4, 2.1, [-1.0, 0.95, 0.4 * s.cote], teinteA.vif, 7);
    // des anneaux partent vers le cheval
    for (let i = 0; i < 6; i++) {
      s.emettre(0.66 + i * 0.26, {
        n: 26, additif: true, couleurs: [teinteA.vif, teinteA.clair], taille: [0.08, 0.05], vie: [0.5, 0.52], alpha: 0.7,
        pos: (j) => { const h = (j / 26) * 6.28; return [-1.15, 0.92 + Math.sin(h) * 0.2, Math.cos(h) * 0.2]; },
        vit: (a, j) => { const h = (j / 26) * 6.28; return [1.9, Math.sin(h) * 0.25, Math.cos(h) * 0.25]; },
      });
    }

    // Balancement au même rythme, l'un guidant l'autre.
    s.poser(vic, 0.55, { px: 0 });
    s.effet(0.6, 1.6, (k, t) => {
      const e = Math.min(1, t * 1.6) * Math.min(1, (1 - k) * 6);
      att.lz += Math.sin(t * 7) * 0.13 * e;
      vic.lz += Math.sin(t * 7 - 0.7) * 0.2 * e;
      vic.yaw += Math.sin(t * 7 - 0.9) * 0.25 * e;
    });

    // Derrière lui, le sol s'ouvre sans bruit.
    const t0 = 1.02;
    const pt = s.objet(trou(0.44, teinteA.vif), t0, 2.05, { x: TX, sx: 0.01, sy: 1, sz: 0.01 });
    s.vers(pt, t0, 0.4, { sx: 1, sz: 1 }, 'depasse');
    s.son(t0, 'grondement', { force: 0.45, ton: 1.3 });
    s.emettre(t0 + 0.1, {
      n: 50, etale: 1.1, additif: true, couleurs: [teinteA.vif, teinteA.fonce], taille: [0.07, 0.02], vie: [0.3, 0.7],
      pos: (i, a) => { const h = a() * 6.28; return [TX + Math.cos(h) * 0.42, 0.03, Math.sin(h) * 0.42]; }, vit: (a) => [0, 0.5 + a() * 0.8, 0],
    });
    s.cadrer(0.95, 0.7, { x: -0.05, y: 0.62, d: 5.7, a: 20 * RAD, el: 15 * RAD });

    // Il recule, pas à pas, docile.
    [[1.28, 0.24], [1.56, 0.47], [1.84, 0.7]].forEach(([t, x], i) => {
      s.sauter(vic, t, 0.2, { x }, 0.07);
      s.son(t + 0.2, 'sabot', { force: 0.8, ton: 0.95 - i * 0.05 });
      s.poussiere(t + 0.2, [x, 0.03, 0], 5, 0.4);
    });

    // La spirale s'éteint : il cligne des yeux, vacille au bord... trop tard.
    const C = 2.16;
    s.taille(sp, C - 0.04, 0.18, 0.01, 'in2');
    s.son(C, 'bouchon', { force: 0.6, ton: 1.3 });
    s.poser(vic, C + 0.02, { px: 0.05 });
    s.effet(C + 0.02, 0.4, (k, t) => { vic.lx += 0.16 * k + Math.sin(t * 28) * 0.12 * (1 - k * 0.5); });
    s.etirer(vic, C + 0.05, 0.1, 1.1);
    s.son(C + 0.1, 'hennissement', { ton: 1.2 });
    const T = C + 0.42;
    s.vers(vic, T, 0.16, { x: TX, lx: 0.55 }, 'out2');
    s.etirer(vic, T, 0.1, 1.2);
    s.vers(vic, T + 0.04, 0.32, { y: -1.75 }, 'in2');
    s.vers(vic, T + 0.12, 0.2, { sx: 0.8, sz: 0.8, lx: 0.25 }, 'in2');
    s.son(T + 0.02, 'elan', { ton: 0.65 });
    s.poser(vic, T + 0.37, { visible: 0 });
    s.emettre(T + 0.24, {
      n: 34, additif: true, couleurs: [teinteA.vif, teinteA.clair], taille: [0.11, 0.02], vie: [0.3, 0.6], g: 5,
      pos: (i, a) => { const h = a() * 6.28; return [TX + Math.cos(h) * 0.3, 0.05, Math.sin(h) * 0.3]; }, vit: (a) => [(a() - 0.5) * 1.4, 2 + a() * 1.6, (a() - 0.5) * 1.4],
    });

    // Le trou se referme d'un coup sec ; un bruit sourd, très loin, tout en bas.
    s.vers(pt, T + 0.36, 0.13, { sx: 0.01, sz: 0.01 }, 'in2');
    s.son(T + 0.46, 'bouchon');
    s.poussiere(T + 0.48, [TX, 0.04, 0], 12, 0.8);
    s.son(T + 0.64, 'impact', { force: 0.35, ton: 0.7 });
    s.secouer(T + 0.64, 0.02, 0.2);

    // Le fou époussette sa mitre et prend la case.
    s.cadrer(T + 0.2, 0.5, { x: -0.1, y: 0.6, d: 4.5, a: 14 * RAD, el: 11 * RAD });
    s.etirer(att, T + 0.1, 0.15, 1);
    s.bond(att, T + 0.42, 0.28, { x: 0 }, 0.24);
    s.assombrir(T + 0.3, 0.5, 0.35);
  },
};
