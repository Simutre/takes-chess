// Cavalier prend dame : il galope autour d'elle jusqu'à lever une tornade qui l'emporte.
import { RAD } from '../duel/plateau-duel.js';
import { tornade } from '../duel/accessoires.js';

export default {
  id: 'cavalier-dame',
  titre: 'L’œil du cyclone',
  attaquant: 'cavalier',
  victime: 'dame',
  duree: 3.6,
  distance: 1.5,
  mettreEnScene(s) {
    const { att, vic, A, teinteA, teinteV } = s;
    s.assombrir(0.1, 0.8, 0.7);
    s.cadrer(-0.4, 0.45, { x: -0.55, y: 0.65, a: 14 * RAD, el: 12 * RAD, d: 4.6 });
    s.son(0.02, 'hennissement');
    s.poser(att, 0, { px: -0.29 });
    s.vers(att, 0.02, 0.18, { lx: -22 * RAD }, 'depasse');
    s.vers(att, 0.24, 0.1, { lx: 0 }, 'in2');
    s.poser(att, 0.345, { px: 0 });

    // Galop circulaire : quatre tours et demi, de plus en plus vite.
    const G = 0.35, L = 2.35;
    const angle = (k) => Math.PI + 9 * Math.PI * (0.3 * k + 0.7 * k * k);
    s.effet(G, L - G, (k, t) => {
      const h = angle(k), entree = Math.min(1, t / 0.18), sortie = Math.min(1, (1 - k) / 0.08);
      const r = 1.5 - 0.42 * Math.min(1, k * 2);
      att.x = Math.cos(h) * r;
      att.z = Math.sin(h) * r;
      att.yaw = -h - Math.PI / 2 - (1 - entree) * (Math.PI / 2);
      att.y = 0.13 * Math.abs(Math.sin(h * 3.2)) * entree * sortie;
      const penche = (0.12 + 0.34 * k) * entree * sortie;
      att.lx = -Math.cos(h) * penche;
      att.lz = -Math.sin(h) * penche;
    });
    for (let i = 0, k = 0; k < 0.97; i++) {
      s.son(G + k * (L - G), 'sabot', { force: 0.65 + 0.3 * (i % 2), ton: 0.92 + 0.3 * k + (i % 2) * 0.1 });
      k += 0.075 - 0.045 * k;
    }
    s.trainee(A, G + 0.1, L - G - 0.1, { n: 900, hauteurs: [0, 0.25], couleurs: ['#d9cbb0', '#a89778', '#efe5d0'], forme: 'fumee', additif: false, taille: [0.1, 0.38], vie: [0.35, 0.8], alpha: 0.16, derive: 0.4 });
    s.trainee(A, G + 0.5, L - G - 0.5, { n: 700, hauteurs: [0.3, 1], couleurs: [teinteA.vif, teinteA.clair], taille: [0.14, 0.02], vie: [0.2, 0.5], alpha: 0.24, derive: 0.05 });
    s.cadrer(0.4, 0.8, { x: 0, y: 0.95, d: 6.0, a: 22 * RAD, el: 17 * RAD });

    // Le vent se lève.
    const V0 = 0.95, FIN = 2.95;
    s.son(V0, 'vent', { force: 0.9 });
    s.son(V0 + 0.9, 'vent', { force: 1.1, ton: 1.2 });
    const pc = s.objet(tornade('#d8cdb8', teinteA.clair), V0, FIN - V0, { sx: 0.35, sy: 0.05, sz: 0.35 }, (o, k, t) => {
      for (const { material: { uniforms: u } } of o.children) {
        u.t.value = t;
        u.a.value = Math.min(1, t / 0.5) * Math.min(1, (FIN - V0 - t) / 0.3);
      }
    });
    s.vers(pc, V0, 0.9, { sx: 0.95, sy: 1, sz: 0.95 }, 'inOut');
    s.vers(pc, 2.35, 0.6, { sx: 1.6, sy: 1.35, sz: 1.6 }, 'in2');
    s.emettre(V0 + 0.2, {
      n: 200, etale: 1.5, forme: 'copeau', couleurs: ['#efe5d0', '#c4b394', teinteV.vif], taille: [0.05, 0.03], vie: [0.4, 0.8],
      pos: (i) => { const h = -i * 1.9, r = 0.4 + (i % 10) * 0.07; return [Math.cos(h) * r, 0.1 + (i % 13) * 0.17, Math.sin(h) * r]; },
      vit: (a, i) => { const h = -i * 1.9; return [Math.sin(h) * 3, 1.4 + a() * 1.5, -Math.cos(h) * 3]; },
    });

    // La dame suit du regard, perd pied, puis décolle en toupie.
    s.effet(0.4, 0.9, (k, t) => { vic.yaw += Math.sin(t * 5.5) * 0.7 * Math.min(1, t * 4) * (1 - k); });
    s.effet(1.1, 0.5, (k, t) => { vic.lx += Math.sin(t * 22) * 0.13 * Math.sin(Math.PI * k); vic.lz += Math.cos(t * 19) * 0.13 * Math.sin(Math.PI * k); });
    const D = 1.6, M = 2.72;
    s.poser(vic, D, { py: 0.65 });
    s.effet(D, M - D + 0.02, (k, t) => {
      vic.yaw += 34 * t * (0.35 + 0.65 * k);
      vic.lx += Math.sin(t * 9) * 0.42 * k;
      vic.lz += Math.cos(t * 9) * 0.42 * k;
      vic.x += Math.sin(t * 7) * 0.42 * k;
      vic.z += Math.cos(t * 7) * 0.42 * k;
    });
    s.vers(vic, D, 0.75, { y: 1.35 }, 'inOut');
    s.vers(vic, 2.35, M - 2.35, { y: 4.6 }, 'in2');
    s.taille(vic, 2.45, M - 2.45, 0.2, 'in2');
    s.poser(vic, M, { visible: 0 });
    s.secouer(1.5, 0.04, 1.4);
    s.frissonner(1.7, 0.1);
    s.frissonner(2.3, 0.18);
    s.cadrer(1.5, 0.8, { y: 1.7, d: 7.6, a: 34 * RAD, el: 7 * RAD }, 'sin');
    s.son(2.36, 'elan', { ton: 0.8, force: 1.1 });
    s.halo(M, 0.4, [0, 4.9, 0], teinteV.clair, 1.3);
    s.emettre(M, { n: 9, pos: [0, 4.9, 0], ecart: 0.3, additif: true, forme: 'etoile', couleurs: ['#ffffff', teinteV.vif], taille: [0.75, 0.1], vie: [0.3, 0.6], vit: (a) => [(a() - 0.5) * 2, (a() - 0.5) * 2, (a() - 0.5) * 2] });
    s.son(M, 'carillon', { ton: 1.3, force: 0.7 });

    // Dérapage à droite de la case, puis il vient se planter dans l'œil du cyclone.
    s.poser(att, L, { x: 1.08, z: 0, y: 0, yaw: -Math.PI / 2, lx: 0, lz: 0 });
    s.vers(att, L, 0.26, { x: 1.3, z: 0.3 }, 'out');
    s.son(L, 'glissade');
    s.poussiere(L + 0.1, [1.15, 0.03, 0.1], 22, 1.1);
    s.vers(att, 2.62, 0.24, { yaw: 0 }, 'inOut');
    s.bond(att, 2.86, 0.26, { x: 0, z: 0 }, 0.3, { son: 'sabot' });
    s.poussiere(3.12, [0, 0.04, 0], 16, 1);
    s.cadrer(2.78, 0.5, { x: 0, y: 0.6, d: 4.5, a: 18 * RAD, el: 12 * RAD });
    s.emettre(2.9, {
      n: 14, etale: 0.3, forme: 'copeau', couleurs: [teinteV.vif, teinteV.clair], taille: [0.07, 0.05], vie: [0.6, 0.9], g: 1.1, frein: 1,
      pos: (i, a) => [(a() - 0.5) * 1.6, 1.5 + a() * 0.6, (a() - 0.5) * 1.6], vit: (a) => [a() - 0.5, 0, a() - 0.5],
    });
  },
};
