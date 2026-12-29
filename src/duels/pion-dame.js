// Pion prend dame : il s'emplit de lumière, grandit en trois bonds et l'écrase, au son des trompettes.
import { RAD } from '../duel/plateau-duel.js';
import { courbes } from '../duel/chronologie.js';

export default {
  id: 'pion-dame',
  titre: 'Le jour de gloire',
  attaquant: 'pion',
  victime: 'dame',
  duree: 3.6,
  distance: 1.6,
  mettreEnScene(s) {
    const { att, vic, A, V, teinteA, teinteV } = s;
    const X = -1.6;
    s.assombrir(0.1, 0.5, 0.75);
    s.cadrer(-0.4, 0.45, { x: -0.8, y: 0.62, a: 10 * RAD, el: 8 * RAD, d: 4.4 });

    // La dame le toise et se détourne ; lui tremble, puis serre les dents.
    s.pencher(vic, 0.0, 0.22, 11, 'out', 0.26);
    s.vers(vic, 0.22, 0.24, { yaw: Math.PI + 1.1 }, 'inOut');
    s.trembler(att, 0.05, 0.4, 0.02, 80);
    s.etirer(att, 0.05, 0.3, 0.84);

    // La lumière afflue vers lui.
    s.son(0.3, 'montee', { force: 1 });
    s.emettre(0.28, {
      n: 190, etale: 0.75, additif: true, couleurs: [teinteA.vif, teinteA.clair, '#ffffff'], taille: [0.03, 0.12], vie: [0.28, 0.42],
      pos: (i) => { const h = i * 2.4, r = 1.25; return [X + Math.cos(h) * r, 0.5 + Math.sin(i * 1.7) * 0.75, Math.sin(h) * r]; },
      vit: (a, i) => { const h = i * 2.4; return [-Math.cos(h) * 3.1, -Math.sin(i * 1.7) * 1.7, -Math.sin(h) * 3.1]; },
    });
    s.vers(att, 0.3, 0.6, { flash: 0.4 }, 'in2');
    s.halo(0.4, 1.9, () => A.point(0.5), teinteA.vif, (k, t) => 0.7 + 1.3 * k + 0.07 * Math.sin(t * 40), (k) => 0.55 * Math.min(1, k * 5) * (1 - k ** 6));
    s.lumiere(0.4, 2.2, [X, 1, 0.6], teinteA.vif, 9);

    // Trois poussées de croissance.
    const tailles = [1.35, 1.85, 2.5];
    [0.72, 0.98, 1.24].forEach((t, i) => {
      const k = tailles[i], avant = i ? tailles[i - 1] : 1;
      s.vers(att, t - 0.08, 0.08, { sx: avant * 1.08, sz: avant * 1.08, sy: avant * 0.84 }, 'out');
      s.taille(att, t, 0.18, k, 'depasse');
      s.onde(t, 0.45, [X, 0, 0], { rayon: 1.2 + i * 0.5, couleur: teinteA.vif, force: 0.9 });
      s.poussiere(t, [X, 0.03, 0], 12 + i * 6, 0.9 + i * 0.3);
      s.secouer(t, 0.035 + i * 0.025, 0.3);
      s.son(t, 'tambour', { force: 0.7 + i * 0.15, ton: 1 + i * 0.12 });
      s.son(t, 'souffle', { force: 0.8, ton: 0.8 - i * 0.12 });
    });
    s.cadrer(0.6, 0.8, { x: -0.8, y: 1.05, d: 5.7, a: 20 * RAD, el: 2 * RAD });

    // Elle se retourne... et rapetisse d'effroi.
    s.vers(vic, 1.02, 0.16, { yaw: Math.PI, lx: 0 }, 'out');
    s.etirer(vic, 1.2, 0.08, 1.14);
    s.etirer(vic, 1.34, 0.22, 0.8);
    s.trembler(vic, 1.24, 0.8, 0.028, 85);

    // Saut du géant, puis l'écrasement.
    const S = 1.52, I = 2.06;
    s.vers(att, S - 0.1, 0.12, { sy: 2.0, sx: 2.75, sz: 2.75 }, 'out');
    s.vers(att, S + 0.02, 0.1, { sy: 2.75, sx: 2.38, sz: 2.38 }, 'out');
    s.vers(att, S + 0.02, 0.34, { y: 1.95, x: -0.25 }, 'out');
    s.vers(att, S + 0.36, 0.06, { x: 0 }, 'inOut');
    s.vers(att, S + 0.4, I - S - 0.4, { y: 0 }, 'in2');
    s.son(S + 0.02, 'elan', { ton: 0.6, force: 1.1 });
    s.cadrer(S - 0.05, 0.36, { x: -0.1, y: 2.05, d: 9.6, a: 12 * RAD, el: 5 * RAD });
    s.trainee(A, S + 0.04, I - S - 0.04, { n: 700, hauteurs: [0, 0.8], couleurs: [teinteA.vif, teinteA.fonce], taille: [0.4, 0.05], vie: [0.2, 0.5], alpha: 0.2, derive: 0.2 });
    s.eclater(V, I - 0.04, { centre: [0, 0.5, 0], force: 4.2, haut: 1.6, gravite: 8, fin: 3.4 });
    s.vers(att, I, 0.05, { sy: 1.9, sx: 2.85, sz: 2.85 }, 'out');
    s.taille(att, I + 0.06, 0.3, 2.5, 'depasse');
    s.son(I, 'explosion', { force: 0.75, ton: 0.8 });
    s.son(I, 'impact', { ton: 0.6 });
    s.son(I + 0.1, 'fanfare');
    s.secouer(I, 0.24, 0.8);
    s.frissonner(I, 0.42);
    s.poussiere(I, [0, 0.05, 0], 60, 2.4);
    s.onde(I, 0.7, [0, 0, 0], { rayon: 4, couleur: teinteA.vif, force: 1 });
    s.onde(I + 0.08, 0.6, [0, 0, 0], { rayon: 2.4, couleur: teinteV.vif, force: 0.7 });
    s.etincelles(I, [0, 0.2, 0], 90, 1.5, [teinteA.vif, teinteA.clair, teinteV.vif]);
    s.lumiere(I, 0.6, [0, 1, 1], teinteA.vif, 22);
    s.cadrer(I - 0.02, 0.35, { x: 0, y: 0.95, d: 6.4, el: 6 * RAD }, 'out');

    // Confettis d'or, salut au public, et il reprend sa taille.
    s.emettre(I + 0.2, {
      n: 150, etale: 0.7, forme: 'copeau', couleurs: ['#ffd06a', '#ff7b6b', '#7cc7ff', '#fff3cf', '#b98cff'], taille: [0.085, 0.06], vie: [0.8, 1.2], g: 3.4, frein: 1.2, alpha: 1,
      pos: (i, a) => [(a() - 0.5) * 2.8, 1.75 + a() * 0.7, (a() - 0.5) * 2],
      vit: (a) => [(a() - 0.5) * 1.6, a() * 0.6, (a() - 0.5) * 1.6],
    });
    s.effet(I + 0.42, 0.34, (k) => { att.y += 0.5 * Math.sin(Math.PI * k); att.yaw += 2 * Math.PI * courbes.sin(k); });
    s.son(I + 0.76, 'impact', { force: 0.6, ton: 0.8 });
    s.secouer(I + 0.76, 0.05, 0.3);
    s.taille(att, 3.02, 0.34, 1, 'ressort');
    s.vers(att, 2.7, 0.5, { flash: 0 }, 'out');
    s.son(3.02, 'bouchon', { ton: 1.2 });
    s.onde(3.02, 0.35, [0, 0, 0], { rayon: 1.3, couleur: teinteA.vif, force: 0.6 });
    s.cadrer(2.9, 0.5, { y: 0.5, d: 4.4, el: 12 * RAD });
    s.assombrir(I + 0.1, 0.6, 0.3);
  },
};
