// Fou prend dame : quatre chaînes jaillissent du sol, le ciel se ferme, et la foudre tranche.
import * as THREE from 'three';
import { RAD } from '../duel/plateau-duel.js';
import { chaine, tendre, eclair, runes } from '../duel/accessoires.js';

export default {
  id: 'fou-dame',
  titre: 'Jugement dernier',
  attaquant: 'fou',
  victime: 'dame',
  duree: 3.6,
  distance: 2.0,
  mettreEnScene(s) {
    const { att, vic, A, V, teinteA, teinteV } = s;
    s.assombrir(0, 1.1, 1);
    s.cadrer(-0.4, 0.45, { x: -0.95, y: 0.72, a: 12 * RAD, el: 8 * RAD, d: 5.0 });

    // La dame ricane ; le fou frappe le sol de son socle.
    s.pencher(vic, 0.02, 0.14, 9, 'out', 0.28);
    s.effet(0.1, 0.4, (k, t) => { vic.y += 0.04 * Math.abs(Math.sin(t * 24)) * (1 - k); });
    s.redresser(vic, 0.42, 0.12);
    s.sauter(att, 0.2, 0.26, {}, 0.32);
    const D = 0.46;
    s.tomber(att, D, [-2, 0, 0], { force: 0.7, teinte: teinteA.vif, ton: 1 });
    s.vers(att, D, 0.4, { flash: 0.24 }, 'out');

    // Les chaînes : elles sortent, claquent, se tendent.
    const ancres = [[-0.72, 0.62], [0.72, 0.62], [0.72, -0.62], [-0.72, -0.62]];
    const T = 2.12;
    ancres.forEach(([x, z], i) => {
      const t = 0.6 + i * 0.13;
      const a = new THREE.Vector3(x, 0, z), h = 0.55 + 0.2 * (i % 2);
      const vers = (dt) => {
        const p = V.point(h), k = Math.min(1, dt / 0.17);
        const haut = new THREE.Vector3(x * 1.1, 1.5, z * 1.1);
        // fouet : la pointe passe par le haut avant de saisir la dame
        return new THREE.Vector3().addScaledVector(a, (1 - k) ** 2).addScaledVector(haut, 2 * k * (1 - k)).addScaledVector(p, k * k);
      };
      s.accessoire(chaine(teinteA.fonce), t, T - t, (o, k, dt) => tendre(o, a, vers(dt), 0.12 * Math.max(0, 1 - dt / 0.35)));
      s.son(t, 'chaine', { force: 0.75, ton: 0.9 + i * 0.08 });
      s.poussiere(t, [x, 0.03, z], 7, 0.6);
      s.halo(t, 0.3, [x, 0.05, z], teinteA.vif, 0.5);
      s.etincelles(t + 0.17, [x * 0.2, h, z * 0.2], 12, 0.5, [teinteA.vif, teinteA.clair]);
      s.vers(vic, t + 0.17, 0.08, { lx: x * 0.16, lz: z * 0.16 }, 'out');
      s.secouer(t + 0.17, 0.03, 0.15);
    });
    s.vers(vic, 1.18, 0.14, { lx: 0, lz: 0 }, 'out');
    s.cadrer(0.5, 0.7, { x: -0.55, y: 0.75, d: 4.7, a: 24 * RAD, el: 13 * RAD });

    // Elle se débat, les maillons grincent.
    s.poser(vic, 1.2, { px: 0 });
    s.effet(1.22, 0.86, (k, t) => {
      const e = 0.5 + 0.5 * Math.sin(k * 8);
      vic.lx += Math.sin(t * 27) * 0.085 * e;
      vic.lz += Math.cos(t * 23) * 0.085 * e;
      vic.y += Math.abs(Math.sin(t * 13)) * 0.045 * e;
    });
    s.son(1.24, 'chaine', { force: 0.7, ton: 0.8 });
    s.son(1.6, 'chaine', { force: 0.8, ton: 0.95 });

    // Il s'élève, bras au ciel (s'il en avait) ; les nuages tournent au-dessus d'elle.
    s.son(1.02, 'montee', { force: 1.1 });
    s.vers(att, 1.0, 0.7, { y: 0.55, flash: 0.3 }, 'sin');
    s.effet(1.0, 1.05, (k) => { att.yaw += 4 * Math.PI * k * k; });
    const HAUT = 3.2;
    s.emettre(0.9, {
      n: 90, etale: 1.0, forme: 'fumee', couleurs: ['#3b4152', '#565d73', '#2b2f3d'], alpha: 0.5, taille: [0.5, 1.15], vie: [0.9, 1.5],
      pos: (i) => { const h = i * 2.4, r = 0.25 + (i % 9) * 0.15; return [Math.cos(h) * r, HAUT - 0.5 + (i % 5) * 0.08, Math.sin(h) * r]; },
      vit: (a, i) => { const h = i * 2.4; return [-Math.sin(h) * 0.9, 0, Math.cos(h) * 0.9]; },
    });
    const cercle = s.objet(runes(teinteA.vif, 0.8), 1.1, T - 1.1 + 0.15, { y: HAUT - 0.75, sx: 0.01, sz: 0.01 }, (o, k, t) => { o.children[0].material.opacity = 0.7 * Math.min(1, t * 3); });
    s.vers(cercle, 1.1, 0.4, { sx: 1, sz: 1 }, 'depasse');
    s.effet(1.1, 1.3, (k, t) => { cercle.ry = -t * 2.6; });
    s.cadrer(1.15, 0.75, { x: -0.5, y: 1.5, d: 8.3, a: 18 * RAD, el: 3 * RAD }, 'sin');
    for (const t of [1.42, 1.78]) s.halo(t, 0.12, [0.2, HAUT - 0.3, 0], '#cfe0ff', 1.3, 0.7);

    // Il s'abat : la foudre.
    s.vers(att, T - 0.1, 0.1, { y: 0.12, lx: 0.14 }, 'in2');
    const cime = new THREE.Vector3(0, HAUT, 0);
    s.accessoire(eclair(cime, new THREE.Vector3(0, 0.05, 0), s.alea, teinteA.vif, 0.018), T, 0.1, () => {});
    s.accessoire(eclair(cime, new THREE.Vector3(0, 0.05, 0), s.alea, '#9ec4ff', 0.013), T + 0.14, 0.07, () => {});
    s.accessoire(eclair(cime, new THREE.Vector3(0, 0.05, 0), s.alea, teinteA.vif, 0.022), T + 0.24, 0.12, () => {});
    s.son(T, 'tonnerre');
    s.son(T, 'electrique', { ton: 0.8 });
    s.vers(vic, T, 0.03, { flash: 1.5, sy: 1.08 }, 'lin');
    s.trembler(vic, T, 0.3, 0.09, 140);
    s.halo(T, 0.28, [0, 0.8, 0], '#ffffff', 2.0);
    s.lumiere(T, 0.55, [0, 1.4, 0.9 * s.cote], '#dfe9ff', 34);
    s.secouer(T, 0.2, 0.9);
    s.frissonner(T, 0.28);
    s.onde(T, 0.6, [0, 0, 0], { rayon: 3, couleur: '#dfe9ff', force: 1 });

    // Au second coup elle éclate, calcinée.
    const E = T + 0.26;
    s.eclater(V, E, { centre: [0, 0.4, 0], force: 3.3, haut: 1.7, gravite: 8, tourne: 20 });
    s.vers(vic, E, 0.4, { flash: 0 }, 'out');
    s.son(E, 'fissure', { ton: 0.85 });
    s.halo(E, 0.5, [0, 0.6, 0], teinteA.vif, 2.4, 0.9);
    s.etincelles(E, [0, 0.5, 0], 110, 1.4, [teinteA.vif, '#ffffff', teinteV.vif]);
    s.onde(E, 0.7, [0, 0, 0], { rayon: 3.4, couleur: teinteA.vif, force: 0.9 });
    s.poussiere(E, [0, 0.05, 0], 34, 1.7);
    s.emettre(E + 0.05, {
      n: 26, etale: 0.5, forme: 'fumee', couleurs: ['#2c2a33', '#4a4752'], alpha: 0.45, taille: [0.2, 0.7], vie: [0.6, 1.0],
      pos: (i, a) => [(a() - 0.5) * 0.4, 0.1, (a() - 0.5) * 0.4], vit: (a) => [(a() - 0.5) * 0.4, 0.8 + a() * 0.7, (a() - 0.5) * 0.4],
    });
    s.cadrer(T + 0.02, 0.4, { x: -0.3, y: 0.85, d: 5.6, a: 16 * RAD, el: 8 * RAD }, 'out');

    // Il redescend dans la fumée et prend la place.
    s.vers(att, T + 0.1, 0.4, { y: 0, lx: 0 }, 'inOut');
    s.vers(att, T + 0.3, 0.6, { flash: 0 }, 'out');
    s.bond(att, T + 0.92, 0.28, { x: 0 }, 0.26);
    s.cadrer(T + 0.75, 0.5, { x: -0.05, y: 0.6, d: 4.5 });
    s.assombrir(T + 0.4, 0.8, 0.35);
  },
};
