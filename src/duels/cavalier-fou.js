// Cavalier prend fou : il monte tout droit, tourne à angle droit (en L, évidemment) et retombe sur le bouclier.
import { RAD } from '../duel/plateau-duel.js';
import { bulle } from '../duel/accessoires.js';

export default {
  id: 'cavalier-fou',
  titre: 'Le coup du L',
  attaquant: 'cavalier',
  victime: 'fou',
  duree: 3.3,
  distance: 1.6,
  mettreEnScene(s) {
    const { att, vic, A, V, teinteA, teinteV } = s;
    s.cadrer(-0.4, 0.45, { x: -0.8, y: 0.65, a: 10 * RAD, el: 9 * RAD, d: 4.5 });

    // Le fou se prépare à une attaque de face, le cheval piaffe.
    for (const t of [0.06, 0.24]) {
      s.effet(t, 0.14, (k) => { att.y += 0.07 * Math.sin(Math.PI * k); });
      s.son(t + 0.14, 'sabot', { force: 0.8, ton: 1 + t });
      s.poussiere(t + 0.14, [-1.6, 0.03, 0], 6, 0.5);
    }
    s.pencher(vic, 0.1, 0.2, -10, 'out', 0.24);

    // Première barre du L : à la verticale.
    const S = 0.6, H = 1.78;
    s.etirer(att, S - 0.16, 0.16, 0.66);
    s.etirer(att, S, 0.08, 1.3);
    s.vers(att, S, 0.26, { y: H }, 'out');
    s.etirer(att, S + 0.16, 0.12, 1);
    s.son(S, 'elan', { ton: 1.1 });
    s.son(S, 'impact', { force: 0.4, ton: 1.2 });
    s.poussiere(S, [-1.6, 0.03, 0], 18, 1);
    s.redresser(vic, S + 0.04, 0.1);
    s.pencher(vic, S + 0.16, 0.2, 12, 'out', 0.24);
    s.cadrer(S - 0.1, 0.42, { y: 1.55, d: 7.4, a: 4 * RAD, el: 4 * RAD });

    // Arrêt net. Seconde barre : à l'horizontale.
    const T = S + 0.46;
    s.vers(att, T - 0.12, 0.1, { sx: 0.8, sy: 1.1, sz: 1.1 }, 'out');
    s.vers(att, T, 0.16, { x: 0 }, 'inOut');
    s.vers(att, T, 0.08, { sx: 1.35, sy: 0.86, sz: 0.86 }, 'out');
    s.vers(att, T + 0.1, 0.1, { sx: 1, sy: 1, sz: 1 }, 'inOut');
    s.son(T, 'souffle', { ton: 1.2, force: 1.1 });
    // le tracé du L reste suspendu dans l'air
    const trait = (t, a, b) => s.emettre(t, {
      n: 130, etale: 0.16, additif: true, couleurs: [teinteA.vif, teinteA.clair], taille: [0.15, 0.05], vie: [0.7, 1.0], alpha: 0.5,
      pos: (i, r) => { const u = i / 130; return [a[0] + (b[0] - a[0]) * u + (r() - 0.5) * 0.04, a[1] + (b[1] - a[1]) * u, (r() - 0.5) * 0.04]; },
    });
    trait(S + 0.02, [-1.6, 0.2], [-1.6, H + 0.5]);
    trait(T, [-1.6, H + 0.5], [0, H + 0.5]);
    s.etincelles(T, [-1.6, H + 0.5, 0], 16, 0.6, [teinteA.vif, teinteA.clair]);
    s.etincelles(T + 0.16, [0, H + 0.5, 0], 16, 0.6, [teinteA.vif, teinteA.clair]);

    // Le fou comprend trop tard et dresse un bouclier.
    const B = T + 0.12, I = 1.72;
    s.redresser(vic, B, 0.08);
    s.etirer(vic, B + 0.04, 0.14, 0.84);
    s.son(B, 'magie', { ton: 1.1 });
    const pd = s.objet(bulle(teinteV.vif), B, I - B + 0.08, { y: 0.45, sx: 0.01, sy: 0.01, sz: 0.01 }, (o, k, t) => { o.material.uniforms.a.value = 1.1 + 0.4 * Math.sin(t * 30); });
    s.taille(pd, B, 0.2, 0.88);
    s.lumiere(B, 0.6, [0, 1, 0.8], teinteV.vif, 7);
    s.effet(T + 0.16, 0.26, (k, t) => { att.y += 0.05 * Math.sin(t * 24); att.lz += 0.09 * Math.sin(t * 24); });

    // Chute sur le dôme : il résiste un instant, puis vole en éclats.
    s.etirer(att, I - 0.24, 0.1, 0.82);
    s.vers(att, I - 0.13, 0.13, { y: 1.3 }, 'in2');
    s.etirer(att, I - 0.13, 0.1, 1.25);
    s.trainee(A, I - 0.13, 0.13, { n: 200, hauteurs: [0, 1.1], couleurs: [teinteA.clair, teinteA.vif], taille: [0.26, 0.03], alpha: 0.35, derive: 0.1 });
    s.impact(I, [0, 1.3, 0], { force: 0.9, couleurs: [teinteV.clair, teinteV.vif, '#ffffff'], son: 'choc', ton: 1.2 });
    s.vers(pd, I, 0.05, { sy: 0.7, sx: 1.0, sz: 1.0 }, 'out');
    s.trembler(att, I, 0.08, 0.05, 120);
    const E = I + 0.08;
    s.son(E, 'verre', { force: 1.1 });
    s.emettre(E, {
      n: 90, forme: 'copeau', additif: true, couleurs: [teinteV.vif, teinteV.clair, '#ffffff'], taille: [0.13, 0.05], vie: [0.4, 0.8], g: 5,
      pos: (i) => { const h = i * 2.4, c = (i % 30) / 30, r = Math.sqrt(1 - c * c); return [Math.cos(h) * r * 0.9, 0.4 + c * 0.9, Math.sin(h) * r * 0.9]; },
      vit: (a, i) => { const h = i * 2.4; return [Math.cos(h) * (1 + a() * 2), 0.6 + a() * 2, Math.sin(h) * (1 + a() * 2)]; },
    });
    s.vers(att, E, 0.1, { y: 0 }, 'in2');
    const F = E + 0.1;
    s.eclater(V, F - 0.05, { centre: [0, 0.5, 0], force: 2.9, haut: 1.3, gravite: 8.5 });
    s.etirer(att, F, 0.05, 1);
    s.tomber(att, F, [0, 0, 0], { force: 1.15, teinte: teinteA.vif });
    s.son(F, 'fissure');
    s.copeaux(F, [0, 0.3, 0], 24, 1.1);
    s.lumiere(F, 0.4, [0, 0.8, 0.7], teinteA.vif, 12);
    s.cadrer(I - 0.16, 0.34, { x: 0, y: 0.65, d: 4.6, a: 16 * RAD, el: 11 * RAD }, 'out');

    // Il s'ébroue : les derniers éclats tombent de sa crinière.
    s.effet(F + 0.62, 0.4, (k, t) => { att.yaw += Math.sin(t * 42) * 0.32 * (1 - k); att.lz += Math.sin(t * 42) * 0.08 * (1 - k); });
    s.son(F + 0.62, 'hennissement', { force: 0.8, ton: 0.95 });
    s.emettre(F + 0.64, {
      n: 22, etale: 0.25, forme: 'copeau', additif: true, couleurs: [teinteV.vif, '#ffffff'], taille: [0.07, 0.03], vie: [0.3, 0.6], g: 6,
      pos: (i, a) => [(a() - 0.5) * 0.3, 0.9, (a() - 0.5) * 0.3], vit: (a) => [(a() - 0.5) * 3, 1 + a(), (a() - 0.5) * 3],
    });
  },
};
