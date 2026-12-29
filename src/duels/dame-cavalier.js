// Dame prend cavalier : rodéo. Un lasso d'énergie, deux tours au-dessus de l'échiquier, et l'atterrissage.
import * as THREE from 'three';
import { RAD } from '../duel/plateau-duel.js';
import { anneau } from '../duel/accessoires.js';

export default {
  id: 'dame-cavalier',
  titre: 'Rodéo',
  attaquant: 'dame',
  victime: 'cavalier',
  duree: 3.6,
  distance: 1.9,
  mettreEnScene(s) {
    const { att, vic, A, V, teinteA } = s;
    const X = -1.9;
    s.assombrir(0.1, 0.6, 0.55);
    s.cadrer(-0.4, 0.45, { x: -0.95, y: 0.98, a: 12 * RAD, el: 9 * RAD, d: 6.0 });

    // Le cheval piaffe, la dame fait tourner sa boucle.
    s.poser(vic, 0.05, { px: 0.29 });
    s.vers(vic, 0.06, 0.18, { lx: 20 * RAD }, 'depasse');
    s.vers(vic, 0.3, 0.1, { lx: 0 }, 'in2');
    s.son(0.06, 'hennissement', { force: 0.8 });
    s.son(0.4, 'sabot');
    s.poser(vic, 0.42, { px: 0 });
    const L = 0.92, C = 1.14; // lancer, capture
    const main = () => A.point(1.3);
    const tour = (t) => 13 * t + 6 * t * t;
    const boucle = (t) => { // centre de la boucle au-dessus de la dame
      const h = tour(t);
      return new THREE.Vector3(X + Math.cos(h) * 0.34, 1.78 + 0.05 * Math.sin(h * 2), Math.sin(h) * 0.34);
    };
    s.son(0.14, 'aura', { force: 0.7 });
    for (const t of [0.2, 0.44, 0.64, 0.8]) s.son(t, 'elan', { ton: 1 + t * 0.4, force: 0.6 });
    s.effet(0.1, L - 0.1, (k, t) => { att.lx += 0.09 * Math.cos(tour(t)); att.lz += 0.09 * Math.sin(tour(t)); });
    const FIN = 2.86;
    const centre = new THREE.Vector3();
    const place = (t) => {
      if (t < L) centre.copy(boucle(t - 0.1));
      else if (t < C) {
        const k = (t - L) / (C - L);
        centre.copy(boucle(L - 0.1)).lerp(V.point(0.6), k);
        centre.y += 0.45 * Math.sin(Math.PI * k);
      } else centre.copy(V.point(0.6));
      return centre;
    };
    for (const [e, coul, op] of [[0.016, '#ffffff', 1], [0.045, teinteA.vif, 0.45]]) {
      s.accessoire(anneau(1, e / 0.35, coul, op), 0.1, FIN - 0.1, (o, k, t0) => {
        const t = t0 + 0.1;
        o.position.copy(place(t));
        const serre = Math.min(1, Math.max(0, (t - C) / 0.1));
        o.scale.setScalar(Math.min(1, t0 / 0.2) * (0.42 - 0.2 * serre));
        o.rotation.set(-Math.PI / 2 + 0.16 * Math.sin(t * 16) * (1 - serre) + vic.lz, 0.16 * Math.cos(t * 16) * (1 - serre) - vic.lx, 0);
      });
    }
    s.rayon(0.1, FIN - 0.1, main, (k, t) => place(t + 0.1).clone(), teinteA.vif, 0.022);

    // Lancer, capture !
    s.pencher(att, L - 0.08, 0.1, 12, 'out', 0.3);
    s.son(L, 'elan', { ton: 1.3, force: 1.1 });
    s.son(C, 'electrique');
    s.son(C, 'coup', { ton: 1.1 });
    s.etincelles(C, [0, 0.6, 0], 40, 0.8, [teinteA.vif, teinteA.clair]);
    s.vers(vic, C, 0.08, { sx: 0.88, sz: 0.88, sy: 1.1 }, 'out');
    s.son(C + 0.06, 'hennissement', { ton: 1.15 });
    s.effet(C + 0.02, 0.4, (k, t) => { vic.lx += Math.sin(t * 34) * 0.14; vic.y += 0.08 * Math.abs(Math.sin(t * 24)); });

    // Elle tire, le cheval décolle, et tourne, et tourne.
    const T = 1.54, E = 2.8;
    s.pencher(att, T - 0.2, 0.16, -12, 'out', 0.3);
    s.redresser(att, T, 0.16);
    s.poser(att, T + 0.16, { px: 0 });
    s.poser(vic, T, { px: 0, py: 0.6 });
    const angle = (k) => 4 * Math.PI * (0.35 * k * k + 0.65 * k * k * k);
    s.effet(T, E - T, (k) => {
      const h = angle(k), montee = Math.min(1, k / 0.35), chute = Math.max(0, (k - 0.9) / 0.1);
      const r = 1.9 - 0.25 * Math.sin(Math.PI * k);
      vic.x = X + Math.cos(h) * r;
      vic.z = -s.cote * Math.sin(h) * r;
      vic.y = 1.55 * montee * montee * (3 - 2 * montee) * (1 - chute ** 2);
      // la tête vers la dame, le socle vers l'extérieur
      const incline = 1.15 * montee * (1 - chute);
      vic.lx = -incline * Math.cos(h);
      vic.lz = incline * s.cote * Math.sin(h);
      att.yaw += s.cote * h;
      att.lx -= 0.1 * Math.cos(h) * montee * (1 - chute);
      att.lz += 0.1 * s.cote * Math.sin(h) * montee * (1 - chute);
    });
    s.trainee(V, T + 0.25, E - T - 0.25, { n: 520, hauteurs: [0, 1], couleurs: [teinteA.vif, teinteA.fonce], taille: [0.2, 0.02], vie: [0.18, 0.42], alpha: 0.4, derive: 0.1 });
    s.son(T + 0.1, 'vent', { force: 0.7, ton: 1.2 });
    [1.9, 2.2, 2.42, 2.6].forEach((t, i) => s.son(t, 'souffle', { ton: 0.9 + i * 0.12, force: 0.9 }));
    s.cadrer(T - 0.1, 0.5, { x: -1.5, y: 1.05, d: 8.0, a: 14 * RAD, el: 20 * RAD });
    s.cadrer(2.5, 0.3, { x: -0.8, y: 0.7, d: 5.8, el: 12 * RAD });

    // BAM.
    s.eclater(V, E, { centre: [0, 0.1, 0], force: 3.2, haut: 1.8, gravite: 8, tourne: 20 });
    s.impact(E, [0, 0.25, 0], { force: 1.4, ton: 0.7 });
    s.son(E, 'explosion', { force: 0.5 });
    s.son(E, 'fissure');
    s.frissonner(E, 0.28);
    s.poussiere(E, [0, 0.05, 0], 48, 1.9);
    s.copeaux(E, [0, 0.15, 0], 34, 1.4);
    s.onde(E, 0.6, [0, 0, 0], { rayon: 3, couleur: teinteA.vif, force: 0.9 });

    // Elle remet sa couronne droite et s'avance.
    s.poser(att, E + 0.02, { yaw: 0 });
    s.bond(att, E + 0.4, 0.28, { x: 0 }, 0.24);
    s.son(E + 0.68, 'carillon', { force: 0.4 });
    s.assombrir(E, 0.5, 0.3);
    s.cadrer(E + 0.36, 0.4, { x: -0.1, y: 0.65, d: 4.8 });
  },
};
