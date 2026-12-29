// Dame prend tour : elle monte, aspire tout l'air du plateau, et retombe. L'onde de choc fait le reste.
import { RAD } from '../duel/plateau-duel.js';
import { courbes } from '../duel/chronologie.js';
import { bulle } from '../duel/accessoires.js';

export default {
  id: 'dame-tour',
  titre: 'Onde de choc',
  attaquant: 'dame',
  victime: 'tour',
  duree: 3.5,
  distance: 1.9,
  mettreEnScene(s) {
    const { att, vic, A, V, teinteA, teinteV } = s;
    const X = -1.9;
    s.assombrir(0, 0.8, 0.95);
    s.cadrer(-0.4, 0.45, { x: -0.95, y: 0.7, a: 12 * RAD, el: 8 * RAD, d: 5.2 });

    // La tour se campe : essaie un peu, pour voir.
    s.etirer(vic, 0.04, 0.12, 0.88);
    s.etirer(vic, 0.18, 0.1, 1.06);
    s.sauter(vic, 0.18, 0.16, {}, 0.08);
    s.son(0.34, 'brique', { ton: 0.75 });
    s.rebondir(vic, 0.34, 0.15);

    // Ascension en vrille ; l'air est aspiré vers elle.
    s.son(0.4, 'aura');
    s.son(0.62, 'montee', { force: 1.1 });
    s.etirer(att, 0.3, 0.14, 0.82);
    s.etirer(att, 0.44, 0.2, 1.12);
    s.vers(att, 0.44, 0.9, { y: 0.95, flash: 0.3 }, 'out');
    s.effet(0.44, 1.24, (k) => { att.yaw += 8 * Math.PI * k * k; });
    const coeur = () => A.point(0.7);
    s.emettre(0.5, {
      n: 260, etale: 0.85, additif: true, couleurs: [teinteA.vif, teinteA.clair, '#ffffff'], taille: [0.02, 0.11], vie: [0.34, 0.42],
      pos: (i, a) => { const h = i * 2.4, r = 1.5 + a() * 0.9; return [X + Math.cos(h) * r, 0.1 + a() * 2.2, Math.sin(h) * r]; },
      vit: (a, i) => { const h = i * 2.4; return [-Math.cos(h) * 4.4, 0.6, -Math.sin(h) * 4.4]; },
    });
    s.emettre(0.5, {
      n: 60, etale: 0.8, forme: 'fumee', couleurs: ['#efe5d0', '#c4b394'], alpha: 0.3, taille: [0.3, 0.08], vie: [0.4, 0.55],
      pos: (i, a) => { const h = i * 2.4, r = 1.6 + a() * 0.6; return [X + Math.cos(h) * r, 0.06, Math.sin(h) * r]; },
      vit: (a, i) => { const h = i * 2.4; return [-Math.cos(h) * 3, 0.9, -Math.sin(h) * 3]; },
    });
    s.halo(0.6, 1.1, coeur, teinteA.vif, (k, t) => 0.4 + 0.75 * k + 0.06 * Math.sin(t * 45), (k) => 0.75 * Math.min(1, k * 3));
    s.lumiere(0.6, 1.3, coeur, teinteA.vif, 13);
    // coquille qui se resserre
    for (const t of [0.7, 0.98, 1.22]) {
      s.accessoire(bulle(teinteA.vif), t, 0.36, (o, k) => {
        o.position.copy(coeur());
        o.scale.setScalar(0.35 + 1.5 * (1 - k) ** 1.6);
        o.material.uniforms.a.value = 0.8 * Math.sin(Math.PI * Math.min(1, k * 1.15));
      });
    }
    s.secouer(0.7, 0.025, 1.0);
    s.cadrer(0.5, 0.8, { x: -0.95, y: 1.25, d: 7.0, el: 5 * RAD }, 'sin');

    // La tour, attirée, se retient ; elle n'est plus si sûre d'elle.
    s.poser(vic, 0.72, { px: -0.27 });
    s.vers(vic, 0.74, 0.8, { lx: -0.17 }, 'in');
    s.trembler(vic, 0.7, 1.0, 0.05, 80);
    s.son(1.1, 'brique', { force: 0.6, ton: 1.3 });

    // Silence. Elle tombe comme une enclume.
    const E = 1.72;
    s.vers(att, 1.42, 0.14, { y: 1.12 }, 'out');
    s.vers(att, E - 0.13, 0.13, { y: 0 }, 'in2');
    s.vers(vic, 1.5, 0.12, { lx: 0 }, 'out');
    s.poser(vic, 1.62, { px: 0.27 });
    s.tomber(att, E, [X, 0, 0], { force: 1.5, teinte: teinteA.vif, ton: 0.65 });
    s.son(E, 'explosion', { force: 0.9, ton: 0.85 });
    s.son(E + 0.02, 'tonnerre', { force: 0.45, ton: 1.2 });
    s.secouer(E, 0.2, 0.9);
    s.frissonner(E, 0.38);
    s.halo(E, 0.4, [X, 0.3, 0], '#ffffff', 2.2);
    s.vers(att, E, 0.5, { flash: 0 }, 'out');

    // L'onde : un dôme et trois anneaux, qui balaient tout.
    s.accessoire(bulle(teinteA.vif), E, 0.62, (o, k) => {
      o.position.set(X, 0, 0);
      o.scale.setScalar(0.2 + 4.2 * courbes.out(k));
      o.material.uniforms.a.value = 1.4 * (1 - k) ** 1.2;
    });
    [[0, 4.6, teinteA.vif], [0.06, 3.8, teinteA.clair], [0.13, 3.0, '#ffffff']].forEach(([r, rayon, couleur]) =>
      s.onde(E + r, 0.65, [X, 0, 0], { rayon, couleur, force: 1, epaisseur: 0.1 }));
    s.emettre(E, {
      n: 130, forme: 'fumee', couleurs: ['#efe5d0', '#c4b394', '#948672'], alpha: 0.55, taille: [0.16, 0.6], vie: [0.4, 0.8], frein: 2.6,
      pos: (i) => { const h = (i / 130) * 6.28; return [X + Math.cos(h) * 0.35, 0.06, Math.sin(h) * 0.35]; },
      vit: (a, i) => { const h = (i / 130) * 6.28, v = 6 + a() * 3; return [Math.cos(h) * v, 0.3 + a() * 0.9, Math.sin(h) * v]; },
    });

    // La tour tient... une fraction de seconde, puis part en poudre.
    const P = E + 0.1, F = P + 0.2;
    s.vers(vic, P, 0.06, { lx: 0.24, sx: 0.94, flash: 0.35 }, 'out');
    s.effet(P, F - P, (k, t) => { vic.x += Math.sin(t * 120) * 0.03; });
    s.emettre(P, {
      n: 170, etale: 0.3, forme: 'copeau', couleurs: [teinteV.vif, '#c4b394', '#efe5d0', '#8d7f94'], taille: [0.07, 0.03], vie: [0.4, 0.8], g: 3,
      pos: (i, a) => [(a() - 0.5) * 0.4, a() * 0.9, (a() - 0.5) * 0.4], vit: (a) => [3 + a() * 4.5, 0.3 + a() * 1.8, (a() - 0.5) * 2.4],
    });
    s.son(P, 'fissure');
    s.eclater(V, F, { centre: [-0.8, 0.35, 0], force: 2.6, haut: 1.5, biais: [2.6, 0, 0], gravite: 7, tourne: 26, frein: 0.4 });
    s.vers(vic, F, 0.3, { flash: 0 }, 'out');
    s.son(F, 'eboulement', { force: 1 });
    s.emettre(F, {
      n: 60, forme: 'fumee', couleurs: ['#efe5d0', '#c4b394', '#a79a86'], alpha: 0.6, taille: [0.22, 0.85], vie: [0.5, 1.1], frein: 2.2,
      pos: (i, a) => [(a() - 0.5) * 0.4, a() * 0.9, (a() - 0.5) * 0.4], vit: (a) => [1.4 + a() * 4, 0.2 + a() * 1.2, (a() - 0.5) * 2.2],
    });
    s.secouer(F, 0.09, 0.5);
    s.cadrer(E - 0.06, 0.3, { x: -0.5, y: 0.7, d: 6.6, a: 8 * RAD, el: 10 * RAD }, 'out');

    // Retour au calme : elle glisse sur un plateau balayé.
    s.vers(att, 2.55, 0.46, { x: 0 }, 'inOut');
    s.effet(2.55, 0.46, (k) => { att.lx += 0.12 * Math.sin(2 * Math.PI * k); });
    s.poser(att, 2.5, { yaw: 0 });
    s.etirer(att, 1.9, 0.2, 1);
    s.trainee(A, 2.55, 0.44, { n: 120, hauteurs: [0, 0.3], couleurs: [teinteA.vif, teinteA.clair], taille: [0.1, 0.01], vie: [0.3, 0.7], alpha: 0.7 });
    s.son(2.58, 'glissade', { ton: 1.1, force: 0.4 });
    s.son(3.0, 'pose');
    s.rebondir(att, 3.0, 0.12);
    s.cadrer(2.6, 0.6, { x: -0.1, y: 0.65, d: 4.9, a: 14 * RAD });
    s.assombrir(2.3, 0.7, 0.3);
  },
};
