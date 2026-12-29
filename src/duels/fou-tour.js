// Fou prend tour : un cercle de runes, trois incantations, et la forteresse s'enfonce comme dans l'eau.
import { RAD } from '../duel/plateau-duel.js';
import { runes, trou } from '../duel/accessoires.js';

export default {
  id: 'fou-tour',
  titre: 'Sables mouvants',
  attaquant: 'fou',
  victime: 'tour',
  duree: 3.6,
  distance: 1.75,
  mettreEnScene(s) {
    const { att, vic, A, teinteA } = s;
    s.assombrir(0, 0.6, 0.85);
    s.cadrer(-0.4, 0.45, { x: -0.8, y: 0.55, a: 12 * RAD, el: 12 * RAD, d: 4.7 });

    // La tour bombe la muraille. Le fou trace son cercle.
    s.etirer(vic, 0.04, 0.2, 1.07, 'depasse');
    s.etirer(vic, 0.36, 0.2, 1);
    s.son(0.1, 'brique', { force: 0.5, ton: 0.8 });
    s.vers(att, 0.1, 0.35, { y: 0.2, flash: 0.2 }, 'sin');
    s.effet(0.1, 0.62, (k) => { att.yaw += 2 * Math.PI * (0.5 - 0.5 * Math.cos(Math.PI * k)); });
    s.son(0.16, 'magie');
    const r = s.objet(runes(teinteA.vif, 0.9), 0.3, 2.85, { y: 0.018, sx: 0.01, sz: 0.01 }, (o, k, t) => {
      const e = Math.min(1, t * 4) * Math.min(1, (1 - k) * 9) * (0.8 + 0.2 * Math.sin(t * 14));
      o.children[0].material.opacity = e;
    });
    s.vers(r, 0.3, 0.45, { sx: 1, sz: 1 }, 'depasse');
    s.effet(0.3, 2.85, (k, t) => { r.ry = t * 0.9 + t * t * 0.35; });
    s.emettre(0.34, {
      n: 120, etale: 2.2, additif: true, couleurs: [teinteA.vif, teinteA.clair], taille: [0.07, 0.015], vie: [0.4, 0.9],
      pos: (i, a) => { const h = a() * 6.28, d = 0.84 + a() * 0.06; return [Math.cos(h) * d, 0.02, Math.sin(h) * d]; }, vit: (a) => [0, 0.6 + a() * 1.1, 0],
    });
    s.lumiere(0.35, 2.8, [0, 0.35, 0.9 * s.cote], teinteA.vif, 3.5);
    s.cadrer(0.35, 0.6, { x: -0.72, y: 0.55, d: 5.2, a: 18 * RAD, el: 17 * RAD });

    // Le sol devient une eau noire.
    const eau = s.objet(trou(0.46, teinteA.vif), 0.78, 2.3, { sx: 0.01, sz: 0.01 });
    s.vers(eau, 0.78, 0.25, { sx: 1, sz: 1 }, 'out');

    // Trois incantations, trois à-coups.
    [[0.98, -0.2], [1.38, -0.46], [1.78, -0.76]].forEach(([t, y], i) => {
      s.vers(att, t - 0.14, 0.12, { y: 0.42, sy: 1.1 }, 'out');
      s.vers(att, t - 0.02, 0.07, { y: 0.14, sy: 0.92, lx: 0.12 }, 'in2');
      s.vers(att, t + 0.08, 0.12, { sy: 1, lx: 0 }, 'inOut');
      s.son(t, 'tambour', { ton: 1 - i * 0.1, force: 0.9 + i * 0.1 });
      s.son(t + 0.02, 'grondement', { force: 0.7, ton: 1.1 - i * 0.12 });
      s.vers(vic, t, 0.22, { y }, 'depasse');
      s.vers(vic, t, 0.22, { lx: [0.1, -0.13, 0.08][i], lz: [-0.06, 0.09, -0.05][i] }, 'depasse');
      s.secouer(t, 0.05 + i * 0.015, 0.35);
      s.frissonner(t, 0.05 + i * 0.03);
      s.onde(t, 0.55, [0, 0, 0], { rayon: 1.5 + i * 0.3, couleur: teinteA.vif, force: 0.9 });
      s.onde(t + 0.08, 0.45, [0, 0, 0], { rayon: 1.0, couleur: teinteA.clair, force: 0.6 });
      s.halo(t, 0.3, () => A.point(1.15), teinteA.vif, 0.7);
      s.copeaux(t, [0, 0.1, 0], 12, 0.7);
      s.poussiere(t, [0, 0.03, 0], 10, 0.9);
    });
    // entre deux, elle se débat
    s.effet(1.12, 0.94, (k, t) => { vic.lz += Math.sin(t * 25) * 0.05; vic.y += 0.02 * Math.sin(t * 31); });
    s.son(1.2, 'grincement', { force: 0.7, ton: 0.75 });

    // Les créneaux surnagent un instant, puis tout disparaît.
    s.effet(2.02, 0.2, (k) => { vic.y += 0.09 * Math.sin(Math.PI * k); });
    s.vers(vic, 2.24, 0.34, { y: -1.15, lx: 0, lz: 0 }, 'in2');
    s.son(2.22, 'avale', { ton: 0.85 });
    s.poser(vic, 2.6, { visible: 0 });
    const F = 2.56;
    s.emettre(F, {
      n: 70, additif: true, couleurs: [teinteA.vif, teinteA.clair, '#ffffff'], taille: [0.12, 0.02], vie: [0.35, 0.8], g: 5.5,
      pos: (i, a) => { const h = a() * 6.28, d = a() * 0.3; return [Math.cos(h) * d, 0.04, Math.sin(h) * d]; }, vit: (a) => [(a() - 0.5) * 1.6, 2.2 + a() * 2.2, (a() - 0.5) * 1.6],
    });
    s.halo(F, 0.35, [0, 0.2, 0], teinteA.vif, 1.4);
    s.onde(F, 0.6, [0, 0, 0], { rayon: 2.2, couleur: teinteA.vif, force: 1 });
    s.vers(eau, F + 0.1, 0.2, { sx: 0.01, sz: 0.01 }, 'in2');
    s.son(F + 0.28, 'bouchon');

    // Le fou redescend et teste le sol du bout du socle avant de s'y poser.
    s.vers(att, F - 0.1, 0.3, { y: 0, flash: 0 }, 'inOut');
    s.cadrer(F, 0.5, { x: -0.15, y: 0.6, d: 4.5, a: 14 * RAD, el: 11 * RAD });
    s.bond(att, F + 0.34, 0.22, { x: -0.5 }, 0.12, { son: 'pas' });
    s.bond(att, F + 0.68, 0.2, { x: 0 }, 0.18);
    s.assombrir(F + 0.2, 0.5, 0.35);
  },
};
