// Fou prend pion : une bénédiction un peu trop forte. Le pion s'évapore, l'auréole reste.
import * as THREE from 'three';
import { RAD } from '../duel/plateau-duel.js';
import { aureole } from '../duel/accessoires.js';

export default {
  id: 'fou-pion',
  titre: 'Ainsi soit-il',
  attaquant: 'fou',
  victime: 'pion',
  duree: 3.4,
  distance: 1.6,
  mettreEnScene(s) {
    const { att, vic, A, V, teinteA } = s;
    s.assombrir(0.1, 0.6, 0.85);
    s.cadrer(-0.4, 0.45, { x: -0.8, y: 0.6, a: 10 * RAD, el: 9 * RAD, d: 4.4 });

    // Le fou s'incline, solennel ; le pion, poli, s'incline aussi.
    s.pencher(att, 0.04, 0.24, 20, 'sin', 0.24);
    s.redresser(att, 0.42, 0.2);
    s.pencher(vic, 0.24, 0.16, -20, 'sin', 0.2);
    s.redresser(vic, 0.5, 0.14);
    s.son(0.1, 'carillon', { force: 0.6, ton: 0.75 });

    // La lumière s'amasse à la pointe de sa mitre.
    const pointe = () => A.point(1.17);
    s.son(0.55, 'aura', { force: 0.9 });
    s.etirer(att, 0.62, 0.42, 1.1);
    s.vers(att, 0.62, 0.42, { y: 0.16, flash: 0.28 }, 'sin');
    s.halo(0.6, 0.62, pointe, teinteA.vif, (k, t) => 0.2 + 0.75 * k + 0.05 * Math.sin(t * 50), (k) => Math.min(1, k * 3));
    s.halo(0.6, 0.62, pointe, '#ffffff', (k) => 0.08 + 0.3 * k, () => 1);
    s.emettre(0.58, {
      n: 90, etale: 0.42, additif: true, couleurs: [teinteA.vif, '#ffffff'], taille: [0.02, 0.09], vie: [0.18, 0.28],
      pos: (i) => { const h = i * 2.4; return [-1.6 + Math.cos(h) * 0.7, 1.3 + Math.sin(i * 1.3) * 0.5, Math.sin(h) * 0.7]; },
      vit: (a, i) => { const h = i * 2.4; return [-Math.cos(h) * 2.8, -Math.sin(i * 1.3) * 2, -Math.sin(h) * 2.8]; },
    });
    s.lumiere(0.6, 1.9, () => pointe(), teinteA.vif, 9);
    s.cadrer(0.55, 0.6, { y: 0.85, d: 4.8, el: 5 * RAD });

    // Rayon. Le pion rougeoie, décolle, puis se défait par le haut.
    const R = 1.2, F = 2.3;
    s.vers(att, R - 0.07, 0.07, { lx: 13 * RAD, px: 0.1 }, 'in2');
    s.son(R, 'rayon');
    s.son(R + 0.5, 'rayon', { ton: 1.18 });
    s.rayon(R, F - R - 0.12, pointe, (k) => V.point(0.55).add(new THREE.Vector3(0, 0.2 * k, 0)), teinteA.vif, 0.06);
    s.halo(R, F - R - 0.05, () => V.point(0.5), teinteA.vif, (k, t) => 0.7 + 0.5 * k + 0.07 * Math.sin(t * 60), () => 0.75);
    s.impact(R, [-0.12, 0.6, 0], { force: 0.7, couleurs: [teinteA.clair, teinteA.vif, '#ffffff'], son: null });
    s.secouer(R, 0.025, F - R);
    s.vers(vic, R, 0.5, { flash: 0.95 }, 'in2');
    s.trembler(vic, R, F - R - 0.2, 0.045, 95);
    s.vers(vic, R + 0.15, 0.85, { y: 0.42 }, 'sin');
    s.effet(R + 0.1, F - R - 0.1, (k) => { vic.yaw += 9 * k * k; });
    // évaporation : il s'amincit pendant que les étincelles montent
    s.vers(vic, 1.62, F - 1.62, { sx: 0.02, sz: 0.02, sy: 1.75 }, 'in');
    s.emettre(1.42, {
      n: 420, etale: 0.85, additif: true, couleurs: [teinteA.vif, teinteA.clair, '#ffffff', '#ffb36b'], taille: [0.09, 0.015], vie: [0.5, 1.0], frein: 1,
      pos: (i, a) => { const h = a() * 6.28, y = a(), r = 0.23 * (1 - 0.6 * y); return [Math.cos(h) * r, 0.2 + y * 0.85, Math.sin(h) * r]; },
      vit: (a) => [(a() - 0.5) * 0.9, 1.0 + a() * 1.9, (a() - 0.5) * 0.9],
    });
    s.emettre(1.6, {
      n: 26, etale: 0.6, forme: 'fumee', couleurs: ['#fff3d8', '#e9dcc4'], alpha: 0.3, taille: [0.15, 0.5], vie: [0.5, 0.9],
      pos: (i, a) => [(a() - 0.5) * 0.3, 0.4 + a() * 0.5, (a() - 0.5) * 0.3], vit: (a) => [(a() - 0.5) * 0.3, 0.9 + a() * 0.6, (a() - 0.5) * 0.3],
    });
    s.son(1.66, 'evapore');
    s.poser(vic, F, { visible: 0 });
    s.halo(F - 0.06, 0.35, [0, 0.95, 0], '#ffffff', 0.9);

    // Ne reste qu'une auréole, qui monte au ciel.
    const o = s.objet(aureole(), F - 0.04, 1.3, { y: 1.05, sx: 0.01, sy: 0.01, sz: 0.01 });
    const cible = { sx: 1, sy: 1, sz: 1 };
    s.vers(o, F - 0.04, 0.25, cible, 'depasse');
    s.effet(F, 1.2, (k, t) => { o.rx = -Math.PI / 2 + Math.sin(t * 7) * 0.22; });
    s.vers(o, F + 0.35, 0.85, { y: 2.9 }, 'in2');
    s.taille(o, F + 0.95, 0.25, 0.01, 'in2');
    s.son(F + 0.02, 'carillon', { ton: 1.25 });

    // Le fou regagne le sol, suit l'auréole des yeux et prend la place, recueilli.
    s.vers(att, F - 0.12, 0.25, { y: 0, lx: 0, flash: 0 }, 'inOut');
    s.etirer(att, F - 0.1, 0.2, 1);
    s.cadrer(F - 0.1, 0.5, { x: -0.45, y: 0.95, d: 4.9, el: 7 * RAD });
    s.bond(att, F + 0.32, 0.28, { x: 0 }, 0.2);
    s.pencher(att, F + 0.7, 0.16, -13, 'out', 0.24);
    s.redresser(att, F + 0.92, 0.14);
    s.assombrir(F + 0.1, 0.6, 0.35);
  },
};
