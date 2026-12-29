// Dame prend fou : il lance son plus beau sort. Elle le lui renvoie. Il le lui renvoie. Elle le lui renvoie...
import { RAD } from '../duel/plateau-duel.js';

export default {
  id: 'dame-fou',
  titre: 'Retour à l’envoyeur',
  attaquant: 'dame',
  victime: 'fou',
  duree: 3.5,
  distance: 2.2,
  mettreEnScene(s) {
    const { att, vic, V, teinteA, teinteV } = s;
    const G = -1.78, D = -0.42; // où la balle est frappée, côté dame et côté fou
    s.assombrir(0, 0.6, 0.85);
    s.cadrer(-0.4, 0.45, { x: -1.1, y: 0.75, a: 8 * RAD, el: 8 * RAD, d: 5.5 });

    // Le fou concentre un sort violet au-dessus de sa mitre.
    s.son(0.04, 'magie');
    s.vers(vic, 0.06, 0.4, { y: 0.12, flash: 0.14 }, 'sin');
    s.emettre(0.06, {
      n: 70, etale: 0.35, additif: true, couleurs: [teinteV.vif, teinteV.clair], taille: [0.02, 0.09], vie: [0.18, 0.26],
      pos: (i) => { const h = i * 2.4; return [D + Math.cos(h) * 0.6, 0.95 + Math.sin(i * 1.7) * 0.5, Math.sin(h) * 0.6]; },
      vit: (a, i) => { const h = i * 2.4; return [-Math.cos(h) * 2.6, -Math.sin(i * 1.7) * 2.1, -Math.sin(h) * 2.6]; },
    });

    // Les échanges : [instant, côté]. De plus en plus vite.
    const coups = [[0.54, D], [0.86, G], [1.16, D], [1.42, G], [1.64, D], [1.82, G], [1.97, D], [2.1, G]];
    const SMASH = 2.3, E = 2.42;
    const chemin = [...coups, [SMASH, G], [E, 0]];
    const balle = (t) => {
      if (t < coups[0][0]) return [D, 0.95, 0];
      let i = 0;
      while (i < chemin.length - 2 && t >= chemin[i + 1][0]) i++;
      const [t0, x0] = chemin[i], [t1, x1] = chemin[i + 1];
      const k = Math.min(1, (t - t0) / (t1 - t0));
      const cloche = x0 === x1 ? 0.28 : 0.5 * Math.min(1, (t1 - t0) / 0.3);
      return [x0 + (x1 - x0) * k, 0.9 + cloche * Math.sin(Math.PI * k) - (i === chemin.length - 2 ? 0.2 * k : 0), 0];
    };
    const debut = 0.1, d = E - debut;
    const rang = (t) => coups.filter(([x]) => x <= t).length;
    const taille = (k) => { const t = debut + k * d; return Math.min(1, (t - debut) / 0.35) * (0.24 + 0.035 * rang(t)); };
    // la balle passe du violet du fou aux couleurs de la dame à chaque renvoi
    const aElle = (k) => (coups.reduce((n, [t, x]) => (t <= debut + k * d ? (x === G ? 1 : 0) : n), 0));
    s.halo(debut, d, (k) => balle(debut + k * d), teinteV.vif, (k) => 1.7 * taille(k), (k) => 0.95 * (1 - aElle(k)));
    s.halo(debut, d, (k) => balle(debut + k * d), teinteA.vif, (k) => 1.7 * taille(k), (k) => 0.95 * aElle(k));
    s.halo(debut, d, (k) => balle(debut + k * d), '#ffffff', (k) => 0.8 * taille(k), () => 1);
    s.lumiere(debut, d + 0.4, (k) => balle(debut + k * (d + 0.4)), teinteV.clair, 9);
    for (const [cote, teinte] of [[G, teinteA], [D, teinteV]]) {
      coups.forEach(([t, x], i) => {
        if (x !== cote) return;
        const t1 = chemin[i + 1][0], n = Math.round((t1 - t) * 330);
        for (let j = 0; j < n; j++) {
          const u = t + ((t1 - t) * j) / n;
          s.emettre(u, { n: 1, pos: balle(u), ecart: 0.12, additif: true, couleurs: [teinte.vif, teinte.clair], taille: [0.17, 0.02], vie: [0.16, 0.34], alpha: 0.8 });
        }
      });
    }

    coups.forEach(([t, x], i) => {
      const dame = x === G, teinte = dame ? teinteA : teinteV;
      const p = dame ? att : vic, signe = dame ? 1 : -1;
      const f = 0.5 + i * 0.08;
      if (i > 0) {
        s.impact(t, [x, 0.9, 0], { force: f, couleurs: [teinte.clair, teinte.vif, '#ffffff'], son: 'choc', ton: 0.95 + i * 0.07 });
        s.son(t, dame ? 'coup' : 'bois', { ton: 1.1 + i * 0.05, force: 0.7 });
      } else {
        s.son(t, 'elan', { ton: 1.2 });
        s.son(t, 'electrique', { ton: 0.9 });
      }
      // coup droit : recul juste avant, fouetté à l'instant du choc
      const a = Math.min(0.12, i ? (t - coups[i - 1][0]) * 0.45 : 0.12);
      s.vers(p, t - a, a * 0.6, { lx: -signe * 0.16 }, 'out');
      s.vers(p, t - a * 0.4, a * 0.4, { lx: signe * 0.18 }, 'in2');
      s.vers(p, t + 0.02, 0.1, { lx: 0 }, 'inOut');
      const demi = Math.min(0.24, (chemin[i + 1][0] - t) * 1.1);
      if (dame) s.effet(t - 0.05, demi, (k) => { att.yaw += 2 * Math.PI * k; });
      else if (i > 1) s.effet(t - 0.03, demi, (k) => { vic.yaw -= 2 * Math.PI * k; });
    });
    // le fou panique un peu plus à chaque fois
    s.effet(1.2, 1.1, (k, t) => { vic.x += Math.sin(t * 40) * 0.035 * k; vic.y += Math.abs(Math.sin(t * 19)) * 0.09 * k; });
    s.vers(vic, 1.0, 1.2, { x: 0.12 }, 'sin');
    s.cadrer(0.6, 1.4, { d: 5.3, y: 0.95, a: -5 * RAD }, 'sin');

    // La dame garde la balle, une demi-seconde de trop... et smash.
    s.vers(att, 2.12, 0.16, { y: 0.5, sy: 1.1 }, 'out');
    s.vers(att, SMASH - 0.03, 0.06, { lx: 0.26 }, 'in2');
    s.effet(2.12, 0.24, (k) => { att.yaw += 2 * Math.PI * k; });
    s.son(2.12, 'montee', { ton: 1.7, force: 0.7 });
    s.son(SMASH, 'choc', { ton: 0.9 });
    s.impact(SMASH, [G, 0.95, 0], { force: 0.9, couleurs: [teinteA.clair, teinteA.vif, '#ffffff'], son: 'coup' });
    s.vers(vic, 2.2, 0.14, { sy: 0.84, sx: 1.08, sz: 1.08, lx: 0.12 }, 'out'); // « oh non »

    // Le fou explose.
    s.vers(vic, E - 0.02, 0.02, { sy: 1, sx: 1, sz: 1, flash: 0.9 }, 'lin');
    s.eclater(V, E, { centre: [-0.35, 0.5, 0], force: 3.8, haut: 1.8, biais: [1.7, 0, 0], gravite: 8, tourne: 24 });
    s.vers(vic, E, 0.35, { flash: 0 }, 'out');
    const c = [0.05, 0.7, 0];
    s.son(E, 'explosion');
    s.son(E, 'verre', { force: 0.7 });
    s.halo(E, 0.4, c, '#ffffff', 1.8);
    s.halo(E, 0.65, c, teinteA.vif, 2.4, 0.9);
    s.lumiere(E, 0.6, [0, 0.9, 0.7 * s.cote], teinteA.vif, 24);
    s.onde(E, 0.55, c, { rayon: 2.3, face: true, couleur: teinteA.clair, epaisseur: 0.06, force: 0.7 });
    s.onde(E, 0.6, [0, 0, 0], { rayon: 2.8, couleur: teinteA.vif, force: 0.9 });
    s.etincelles(E, c, 110, 1.4, [teinteA.vif, teinteV.vif, '#ffffff']);
    s.poussiere(E, [0.1, 0.1, 0], 28, 1.6);
    s.secouer(E, 0.16, 0.7);
    s.frissonner(E, 0.22);
    s.cadrer(SMASH, 0.3, { x: -0.6, y: 0.75, d: 5.8, a: 10 * RAD }, 'out');

    // Jeu, set et match.
    s.vers(att, SMASH + 0.06, 0.26, { y: 0, sy: 1, lx: 0 }, 'inOut');
    s.effet(E + 0.24, 0.24, (k) => { att.lx += 0.14 * Math.sin(Math.PI * k); });
    s.bond(att, E + 0.58, 0.28, { x: 0 }, 0.26);
    s.son(E + 0.5, 'carillon', { force: 0.6, ton: 1.1 });
    s.cadrer(E + 0.4, 0.5, { x: -0.1, y: 0.65, d: 4.8 });
    s.assombrir(E + 0.1, 0.6, 0.35);
  },
};
