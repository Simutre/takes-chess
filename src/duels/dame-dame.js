// Dame prend dame : révérence, envol en double spirale, trois chocs, rayon contre rayon,
// explosion, puis la gagnante fond sur la case.
import { RAD } from '../duel/plateau-duel.js';
import { courbes } from '../duel/chronologie.js';

const CX = -0.75, HAUT = 1.75;
const CHOCS = [1.02, 1.32, 1.6];
const cloche = (t, c, l) => Math.exp(-(((t - c) / l) ** 2));

export default {
  id: 'dame-dame',
  titre: 'Le grand duel aérien',
  attaquant: 'dame',
  victime: 'dame',
  duree: 3.6,
  distance: 1.5,
  mettreEnScene(s) {
    const { att, vic, A, V, teinteA, teinteV } = s;
    const camps = [
      { p: att, acteur: A, teinte: teinteA, signe: -1, x0: -1.5 },
      { p: vic, acteur: V, teinte: teinteV, signe: 1, x0: 0 },
    ];
    s.assombrir(-0.2, 0.7, 0.85);
    s.cadrer(-0.4, 0.45, { x: CX, y: 0.68, a: 12 * RAD, el: 9 * RAD, d: 4.3 });

    // Révérence glaciale, puis les auras s'allument.
    for (const { p, signe, teinte, x0 } of camps) {
      s.vers(p, 0.04, 0.17, { lx: -signe * 13 * RAD }, 'out');
      s.vers(p, 0.24, 0.14, { lx: 0 }, 'inOut');
      s.vers(p, 0.2, 0.3, { flash: 0.14 }, 'in2');
      s.etirer(p, 0.32, 0.12, 0.84);
      s.etirer(p, 0.45, 0.12, 1.16);
      s.etirer(p, 0.62, 0.25, 1);
      s.onde(0.24, 0.45, [x0, 0, 0], { rayon: 0.95, couleur: teinte.vif, force: 0.9 });
      s.onde(0.46, 0.5, [x0, 0, 0], { rayon: 1.5, couleur: teinte.vif, force: 1 });
      s.lumiere(0.2, 1.6, () => p.x !== undefined ? [p.x, p.y + 0.7, 0.5] : [0, 0, 0], teinte.vif, 5);
      s.emettre(0.2, {
        n: 60, etale: 0.3, additif: true, couleurs: [teinte.vif, teinte.clair], taille: [0.09, 0.02], vie: [0.3, 0.7],
        pos: (i, a) => { const h = a() * 6.28; return [x0 + Math.cos(h) * 0.42, 0.03, Math.sin(h) * 0.42]; },
        vit: (a) => [0, 1.2 + a() * 2.2, 0],
      });
      s.poussiere(0.46, [x0, 0.03, 0], 14, 1);
    }
    s.son(0.12, 'aura');
    s.son(0.46, 'souffle', { ton: 0.7 });
    s.son(0.46, 'impact', { force: 0.5, ton: 1.3 });

    // Envol : deux spirales qui se resserrent à chaque choc.
    const debut = 0.45, fin = 1.92;
    s.effet(debut, fin - debut, (k, e) => {
      const t = debut + e;
      const angle = 2 * Math.PI * 3 * (0.35 * k + 0.65 * courbes.sin(k));
      const montee = courbes.out(Math.min(1, e / 0.6));
      let serre = 0;
      for (const c of CHOCS) serre = Math.max(serre, cloche(t, c, 0.085));
      const r = 0.75 + 0.42 * Math.sin(Math.PI * Math.min(1, k * 1.05)) * (1 - serre) - 0.5 * serre;
      for (const { p, signe } of camps) {
        const h = angle + (signe < 0 ? Math.PI : 0);
        const dx = Math.cos(h), dz = Math.sin(h);
        p.x = CX + dx * r;
        p.z = dz * r;
        p.y = HAUT * montee + 0.24 * Math.sin(h * 0.5 + (signe < 0 ? 1.2 : 0)) * montee * (1 - serre);
        p.py = 0.6;
        const penche = (0.32 + 0.45 * serre) * montee;
        p.lx = -dx * penche;
        p.lz = -dz * penche;
        p.yaw += angle * 1.5 * signe;
      }
    });
    for (const { acteur, teinte } of camps) {
      s.trainee(acteur, debut, fin - debut, { n: 1500, hauteurs: [0.05, 1.25], couleurs: [teinte.vif, teinte.fonce, teinte.fonce], taille: [0.24, 0.03], vie: [0.2, 0.55], alpha: 0.3, derive: 0.08 });
    }
    CHOCS.forEach((t, i) => {
      const f = 0.8 + i * 0.25;
      const y = HAUT * courbes.out(Math.min(1, (t - debut) / 0.6)) + 0.75;
      s.son(t, 'choc', { force: 0.75 + i * 0.12, ton: 1 + i * 0.16 });
      s.secouer(t, 0.05 + i * 0.022, 0.3);
      s.etincelles(t, [CX, y, 0], 40 + i * 14, f, [teinteA.vif, '#ffffff', teinteV.vif]);
      s.onde(t, 0.38, [CX, y, 0], { rayon: 1.2 + i * 0.35, face: true, couleur: '#ffffff', force: 0.75, epaisseur: 0.1 });
      s.halo(t, 0.2, [CX, y, 0], '#ffffff', 1.1 * f);
      s.lumiere(t, 0.25, [CX, y, 0.4], '#ffffff', 9);
    });
    s.cadrer(0.3, 0.5, { y: 1.95, d: 6.6, a: 26 * RAD, el: 3 * RAD });
    s.cadrer(0.9, 1.0, { a: -14 * RAD, d: 5.7, el: 8 * RAD, y: 2.35 }, 'sin');

    // Elles se séparent ; chacune prend son élan.
    s.poser(att, fin, { x: -1.5, y: HAUT, z: 0, py: 0.6 });
    s.poser(vic, fin, { x: 0, y: HAUT, z: 0, py: 0.6 });
    s.vers(att, fin, 0.24, { x: -2.35, y: HAUT + 0.08 }, 'out');
    s.vers(vic, fin, 0.24, { x: 0.85, y: HAUT + 0.08 }, 'out');
    s.cadrer(fin, 0.3, { x: CX, y: 2.35, d: 6.5, a: 6 * RAD, el: 5 * RAD });
    const tete = (acteur) => acteur.point(1.16);
    for (const { p, signe, acteur, teinte } of camps) {
      s.vers(p, fin, 0.2, { lx: signe * 24 * RAD }, 'out');
      s.vers(p, fin + 0.2, 0.08, { lx: -signe * 26 * RAD }, 'in2');
      s.vers(p, fin, 0.26, { flash: 0.32 }, 'in2');
      s.halo(fin, 0.28, () => tete(acteur), teinte.vif, (k) => 0.7 * k, (k) => k);
      s.emettre(fin + 0.02, {
        n: 26, etale: 0.18, additif: true, couleurs: [teinte.vif, '#ffffff'], taille: [0.03, 0.1], vie: [0.1, 0.2],
        pos: (i, a) => [(signe < 0 ? -2.7 : 1.2) + (a() - 0.5) * 0.8, HAUT + 1.2 + (a() - 0.5) * 0.8, (a() - 0.5) * 0.8],
      });
    }

    // Rayon contre rayon : le point de contact hésite, puis bascule vers la victime.
    const R = fin + 0.28, X = 2.72, dr = X - R;
    const contact = (k) => {
      const a = tete(A), b = tete(V);
      const pousse = 0.5 + 0.06 * Math.sin(k * 26) * (1 - k) - 0.1 * Math.sin(Math.PI * Math.min(1, k / 0.55)) + 0.5 * courbes.in(Math.max(0, (k - 0.45) / 0.55));
      return a.lerp(b, Math.min(1, pousse));
    };
    s.son(R, 'rayon');
    s.son(R, 'choc', { force: 0.6, ton: 0.7 });
    s.rayon(R, dr, () => tete(A), contact, teinteA.vif, 0.085);
    s.rayon(R, dr, () => tete(V), contact, teinteV.vif, 0.085);
    s.halo(R, dr, contact, '#ffffff', (k, t) => 0.34 + 0.22 * k + 0.05 * Math.sin(t * 80), () => 1);
    s.halo(R, dr, contact, teinteA.vif, (k, t) => 0.75 + 0.5 * k + 0.1 * Math.sin(t * 60), () => 0.7);
    s.lumiere(R, dr + 0.1, contact, '#ffffff', 12);
    s.emettre(R, {
      n: 90, etale: dr * 0.9, additif: true, couleurs: [teinteA.vif, teinteV.vif, '#ffffff'], taille: [0.09, 0.02], vie: [0.2, 0.45], g: 4,
      pos: (i, a) => [CX - 0.1 + (a() - 0.5) * 0.5, HAUT + 1.12, 0],
      vit: (a) => [(a() - 0.5) * 3, (a() - 0.4) * 4, (a() - 0.5) * 4],
    });
    s.secouer(R, 0.035, dr + 0.3);
    s.trembler(att, R, dr, 0.025, 100);
    s.trembler(vic, R + 0.1, dr - 0.1, 0.06, 110);
    s.vers(vic, R + 0.22, dr - 0.22, { x: 1.0, lx: 20 * RAD, flash: 0.9 }, 'in2');
    s.cadrer(R + 0.1, dr - 0.1, { d: 6.7, x: -0.45 }, 'in2');

    // Explosion.
    const E = [1.0, HAUT + 0.75, 0];
    s.briser(V, X, {
      gravite: 5.2, frein: 0.5, disparition: 0.35, fin: 3.72,
      vitesse: (c, i, a) => {
        const x = c.x - E[0], y = c.y - E[1], z = c.z + (a() - 0.5) * 0.4, l = Math.hypot(x, y, z) + 0.15, v = 2.2 + a() * 2.4;
        return { v: [(x / l) * v + 0.9, (y / l) * v * 0.8 + 1.3, (z / l) * v * 1.2], w: [(a() - 0.5) * 22, (a() - 0.5) * 22, (a() - 0.5) * 22] };
      },
    });
    s.son(X, 'explosion');
    s.secouer(X, 0.17, 0.75);
    s.frissonner(X, 0.1);
    s.halo(X, 0.5, E, '#ffffff', 2.6);
    s.halo(X, 0.85, E, teinteV.vif, 3.2, 0.9);
    s.lumiere(X, 0.8, [0.8, HAUT + 0.7, 0.8], teinteV.clair, 26);
    s.onde(X, 0.6, E, { rayon: 3.1, face: true, couleur: teinteV.clair, epaisseur: 0.09, force: 1 });
    s.onde(X + 0.05, 0.6, E, { rayon: 2.2, couleur: teinteV.vif, epaisseur: 0.2, force: 0.8 });
    s.etincelles(X, E, 130, 1.5, [teinteV.vif, teinteV.clair, '#ffffff']);
    s.emettre(X, {
      n: 34, pos: E, ecart: 0.5, forme: 'fumee', couleurs: ['#4a3f58', '#6b5d7c', '#2f2938'], alpha: 0.55, taille: [0.3, 0.95], vie: [0.5, 1.0], frein: 3,
      vit: (a) => [(a() - 0.5) * 4, (a() - 0.4) * 4, (a() - 0.5) * 4],
    });

    s.vers(vic, X, 0.45, { flash: 0.1 }, 'out');

    // Un souffle de recul, puis elle fond sur la case.
    s.vers(att, X, 0.22, { lx: -16 * RAD, x: -2.45, flash: 0.12 }, 'out');
    s.vers(att, X + 0.2, 0.1, { lx: 34 * RAD, y: HAUT + 0.22 }, 'inOut');
    const P = X + 0.28;
    s.son(P, 'souffle', { ton: 1.2, force: 1.1 });
    s.vers(att, P, 0.17, { x: 0, y: 0 }, 'in2');
    s.vers(att, P + 0.06, 0.11, { lx: 0 }, 'in2');
    s.etirer(att, P, 0.12, 1.22);
    s.trainee(A, P, 0.17, { n: 420, hauteurs: [0, 1.3], couleurs: [teinteA.vif, teinteA.fonce, teinteA.clair], taille: [0.32, 0.03], vie: [0.2, 0.5], alpha: 0.38, derive: 0.1 });
    s.cadrer(X + 0.2, 0.3, { x: 0.05, y: 0.85, d: 5.1, a: 16 * RAD, el: 12 * RAD }, 'inOut');
    const B = P + 0.17;
    s.etirer(att, B, 0.05, 1);
    s.rebondir(att, B, 0.28, 0.5);
    s.son(B, 'impact', { ton: 0.8 });
    s.secouer(B, 0.13, 0.5);
    s.frissonner(B, 0.24);
    s.onde(B, 0.6, [0, 0, 0], { rayon: 2.8, couleur: teinteA.vif, force: 1 });
    s.onde(B + 0.07, 0.55, [0, 0, 0], { rayon: 1.7, couleur: teinteA.clair, force: 0.7 });
    s.lumiere(B, 0.6, [0, 0.9, 0.6], teinteA.vif, 14);
    s.poussiere(B, [0, 0.04, 0], 34, 1.5);
    s.etincelles(B, [0, 0.12, 0], 46, 1, [teinteA.vif, teinteA.clair, '#ffffff']);

    // Pluie d'éclats dorés, silence.
    s.son(B + 0.16, 'carillon', { force: 0.8 });
    s.emettre(B, {
      n: 90, etale: 0.35, additif: true, forme: 'etoile', couleurs: [teinteA.vif, teinteA.clair], taille: [0.13, 0.05], vie: [0.4, 0.8], g: 0.7,
      pos: (i, a) => { const h = a() * 6.28, r = 0.3 + a() * 1.2; return [Math.cos(h) * r, 0.3 + a() * 1.7, Math.sin(h) * r]; },
    });
    s.vers(att, B + 0.05, 0.4, { flash: 0 }, 'out');
    s.assombrir(B, 0.5, 0.4);
  },
};
