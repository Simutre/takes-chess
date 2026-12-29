// Fou prend fou : tirs croisés et esquives, puis un bras de fer de lumière. Le perdant se fissure et éclate.
import { RAD } from '../duel/plateau-duel.js';
import { courbes } from '../duel/chronologie.js';

export default {
  id: 'fou-fou',
  titre: 'Schisme',
  attaquant: 'fou',
  victime: 'fou',
  duree: 3.6,
  distance: 2.0,
  mettreEnScene(s) {
    const { att, vic, A, V, teinteA, teinteV } = s;
    const X = -1; // milieu
    s.assombrir(-0.1, 0.6, 0.9);
    s.cadrer(-0.4, 0.45, { x: X, y: 0.68, a: 8 * RAD, el: 7 * RAD, d: 5.1 });
    const mitre = (acteur) => acteur.point(0.9);
    const camps = [[att, A, teinteA, 1], [vic, V, teinteV, -1]];

    // Garde : chacun allume sa mitre.
    s.son(0.02, 'magie', { force: 0.8 });
    for (const [p, acteur, teinte, signe] of camps) {
      s.pencher(p, 0.02, 0.16, -signe * 9, 'out', 0.24);
      s.redresser(p, 0.24, 0.1);
      s.vers(p, 0.1, 0.3, { flash: 0.07 }, 'in2');
      s.halo(0.1, 2.1, () => mitre(acteur), teinte.vif, (k, t) => 0.3 + 0.05 * Math.sin(t * 40), (k) => 0.7 * Math.min(1, k * 8));
      s.onde(0.2, 0.4, [p === att ? -2 : 0, 0, 0], { rayon: 0.9, couleur: teinte.vif, force: 0.8 });
    }

    // Un projectile de lumière, du tireur vers l'épaule de l'autre.
    const tir = (t, [p, , teinte, signe], esquive, hauteur) => {
      const de = p === att ? -1.85 : -0.15, vers = p === att ? 1.7 : -3.7, d = 0.24;
      const autre = p === att ? vic : att;
      const chemin = (k) => [de + (vers - de) * k, hauteur, 0];
      s.halo(t, d, chemin, teinte.vif, () => 0.3, () => 1);
      s.halo(t, d, chemin, '#ffffff', () => 0.13, () => 1);
      s.emettre(t, { n: 90, etale: 0, additif: true, couleurs: [teinte.vif, teinte.clair], taille: [0.14, 0.02], vie: [0.18, 0.34], pos: (i) => chemin(i / 90), ecart: 0.05 });
      s.vers(p, t, 0.05, { lx: -signe * 0.16 }, 'out');
      s.vers(p, t + 0.06, 0.14, { lx: 0 }, 'inOut');
      s.son(t, 'electrique', { ton: signe > 0 ? 1.15 : 0.95, force: 0.9 });
      s.son(t + 0.05, 'souffle', { force: 0.7, ton: 1.2 });
      s.lumiere(t, 0.24, (k) => chemin(k), teinte.vif, 7);
      // esquive de côté
      s.effet(t - 0.05, 0.36, (k) => { const e = Math.sin(Math.PI * k); autre.lz += esquive * 0.62 * e; autre.z += esquive * 0.16 * e; });
    };
    tir(0.46, camps[0], -s.cote, 0.88);
    tir(0.72, camps[1], s.cote, 0.92);
    tir(0.94, camps[0], s.cote, 0.8);
    tir(1.12, camps[1], -s.cote, 0.95);
    s.cadrer(0.4, 0.8, { a: -9 * RAD, d: 4.8 }, 'sin');

    // Ils s'arc-boutent, et les deux rayons se rencontrent.
    for (const [p, , , signe] of camps) {
      s.poser(p, 1.33, { px: -signe * 0.2, lx: 0, lz: 0 });
      s.vers(p, 1.34, 0.13, { lx: -signe * 0.24 }, 'out');
      s.vers(p, 1.47, 0.07, { lx: signe * 0.1 }, 'in2');
      s.vers(p, 1.34, 0.2, { flash: 0.18 }, 'in2');
    }
    const R = 1.54, F = 2.5, d = F - R;
    const contact = (k) => {
      const a = mitre(A), b = mitre(V);
      const u = 0.5 + 0.07 * Math.sin(k * 23) * (1 - k) - 0.17 * Math.sin(Math.PI * Math.min(1, k / 0.6)) + 0.5 * courbes.in(Math.max(0, (k - 0.4) / 0.45) > 1 ? 1 : Math.max(0, (k - 0.4) / 0.45));
      return a.lerp(b, Math.min(1, u));
    };
    s.son(R, 'rayon');
    s.son(R + 0.5, 'rayon', { ton: 1.2 });
    s.son(R, 'choc', { force: 0.6, ton: 0.75 });
    s.rayon(R, d, () => mitre(A), contact, teinteA.vif, 0.075);
    s.rayon(R, d * 0.86, () => mitre(V), (k) => contact(k * 0.86), teinteV.vif, 0.075);
    s.halo(R, d, contact, '#ffffff', (k, t) => 0.3 + 0.15 * k + 0.05 * Math.sin(t * 80), () => 1);
    s.halo(R, d, contact, teinteA.vif, (k, t) => 0.6 + 0.5 * k + 0.1 * Math.sin(t * 60), () => 0.6);
    s.lumiere(R, d + 0.1, contact, '#ffffff', 11);
    s.emettre(R, {
      n: 150, etale: d * 0.75, additif: true, couleurs: [teinteA.vif, teinteV.vif, '#ffffff'], taille: [0.08, 0.02], vie: [0.2, 0.45], g: 5,
      pos: (i, a) => [X + (a() - 0.5) * 0.6, 0.92, 0], vit: (a) => [(a() - 0.5) * 3, (a() - 0.25) * 4, (a() - 0.5) * 4],
    });
    s.secouer(R, 0.035, d + 0.2);
    s.trembler(att, R, d, 0.03, 100);
    s.trembler(vic, R, d, 0.05, 110);
    s.vers(att, R, 0.4, { x: -2.12 }, 'out');
    s.vers(att, R + 0.45, 0.4, { x: -1.85 }, 'inOut');
    s.vers(vic, R + 0.42, 0.5, { x: 0.2, lx: 0.3 }, 'in2');
    s.cadrer(R, 0.5, { d: 4.5, x: X, a: 5 * RAD });
    s.cadrer(R + 0.5, 0.4, { x: -0.35, d: 4.0 }, 'inOut');

    // Il encaisse, gonfle ; des fissures de lumière courent. Un silence...
    s.vers(vic, F - 0.18, 0.2, { flash: 1.0, sx: 1.14, sz: 1.14, sy: 1.05 }, 'in2');
    for (const [t, y] of [[2.24, 0.5], [2.34, 0.95], [2.43, 0.25], [2.5, 0.75]]) {
      s.son(t, 'bois', { ton: 1.6, force: 0.6 });
      s.etincelles(t, [0.12, y, 0.2 * s.cote], 12, 0.5, [teinteV.clair, '#ffffff']);
    }
    s.redresser(att, F, 0.16);
    const E = F + 0.16;
    s.vers(vic, F + 0.02, 0.12, { sx: 0.94, sz: 0.94, sy: 1.04 }, 'out');

    // ...et mille éclats.
    const c = [0.25, 0.65, 0];
    s.eclater(V, E, { centre: c, force: 4.2, haut: 1.6, gravite: 7, frein: 0.6, tourne: 24 });
    s.vers(vic, E, 0.4, { flash: 0.05 }, 'out');
    s.son(E, 'explosion', { force: 0.8, ton: 1.15 });
    s.son(E, 'verre');
    s.secouer(E, 0.17, 0.7);
    s.frissonner(E, 0.2);
    s.halo(E, 0.45, c, '#ffffff', 2);
    s.halo(E, 0.7, c, teinteV.vif, 2.4, 0.85);
    s.lumiere(E, 0.7, [0.2, 0.8, 0.8 * s.cote], teinteV.clair, 24);
    s.onde(E, 0.55, c, { rayon: 2.4, face: true, couleur: teinteV.clair, epaisseur: 0.06, force: 0.7 });
    s.onde(E, 0.6, [0.2, 0, 0], { rayon: 2.6, couleur: teinteV.vif, force: 0.8 });
    s.etincelles(E, c, 120, 1.4, [teinteV.vif, teinteV.clair, '#ffffff']);
    s.poussiere(E, [0.2, 0.1, 0], 26, 1.6);
    s.cadrer(E - 0.02, 0.3, { x: -0.3, y: 0.75, d: 5.3, a: 12 * RAD }, 'out');
    s.vers(att, E, 0.12, { lx: -0.14 }, 'out');
    s.vers(att, E + 0.14, 0.16, { lx: 0, flash: 0 }, 'inOut');

    s.bond(att, E + 0.42, 0.28, { x: 0 }, 0.26);
    s.son(E + 0.5, 'carillon', { force: 0.6 });
    s.assombrir(E + 0.1, 0.6, 0.35);
  },
};
