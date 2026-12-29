// Pion prend tour : il repère la mauvaise brique, la retire du bout du nez... et toute la tour suit.
import * as THREE from 'three';
import { RAD } from '../duel/plateau-duel.js';
import { brique } from '../duel/accessoires.js';

export default {
  id: 'pion-tour',
  titre: 'La brique de trop',
  attaquant: 'pion',
  victime: 'tour',
  duree: 3.55,
  distance: 1.25,
  mettreEnScene(s) {
    const { att, vic, V } = s;
    s.cadrer(-0.4, 0.45, { x: -0.55, y: 0.5, a: 6 * RAD, el: 8 * RAD, d: 3.9 });

    // Il inspecte la muraille : un coup d'œil en haut, un coup d'œil en bas.
    s.pencher(att, 0.02, 0.16, -16, 'out', 0.22);
    s.redresser(att, 0.3, 0.1);
    s.bond(att, 0.42, 0.18, { x: -0.72 }, 0.14, { son: 'pas' });
    s.pencher(att, 0.64, 0.12, 17, 'out', 0.22);
    // toc, toc
    for (const t of [0.78, 0.92]) {
      s.effet(t - 0.05, 0.1, (k) => { att.x += 0.07 * Math.sin(Math.PI * k); });
      s.son(t, 'brique', { force: 0.6, ton: 1.3 });
      s.copeaux(t, [-0.3, 0.42, 0], 4, 0.4);
    }

    // La brique vient, millimètre par millimètre.
    const b = brique(V.materiaux.corps, 0.2, 0.11, 0.19);
    const vide = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.1), new THREE.MeshBasicMaterial({ color: '#ffb54d' }));
    vide.rotation.y = -Math.PI / 2;
    const Y = 0.4;
    const pb = s.objet(b, 1.02, 2.4, { x: -0.13, y: Y });
    s.accessoire(vide, 1.02, 1.0, (o) => o.position.set(-0.206, Y, 0));
    s.cadrer(0.95, 0.4, { x: -0.5, y: 0.45, d: 2.9 });
    for (const [t, x, d] of [[1.04, -0.27, 0.14], [1.22, -0.33, 0.14], [1.4, -0.62, 0.1]]) {
      s.vers(pb, t, d, { x }, 'out');
      s.vers(att, t, d, { x: x - 0.45 }, 'out');
      s.son(t, 'glissade', { force: 0.7, ton: 1.25 });
      s.trembler(vic, t, 0.12, 0.012, 90);
      s.poussiere(t, [-0.32, Y, 0], 5, 0.35);
    }
    s.son(1.42, 'bouchon');
    s.redresser(att, 1.42, 0.14, 'out');
    // il la fait sauter par-dessus son épaule
    s.sauter(pb, 1.52, 0.36, { x: -0.95, y: 0.055, z: 0.6 * s.cote, rz: 7.85, ry: 0.5 }, 0.55);
    s.son(1.88, 'brique', { force: 0.7 });
    s.poussiere(1.88, [-0.95, 0.03, 0.6 * s.cote], 7, 0.5);
    s.taille(pb, 3.1, 0.28, 0.001, 'in2');

    // Silence. La tour hésite ; le pion lève lentement la tête.
    s.cadrer(1.5, 0.45, { x: -0.6, y: 0.55, d: 4.6 });
    s.pencher(att, 1.72, 0.2, -13, 'out', 0.22);
    s.poser(vic, 1.65, { px: -0.27 });
    s.effet(1.66, 0.5, (k, t) => { vic.lx -= 0.12 * k * k + Math.sin(t * 46) * 0.018 * k; vic.x += Math.sin(t * 70) * 0.008 * k; });
    s.son(1.7, 'grincement', { ton: 0.8 });
    s.emettre(1.66, {
      n: 34, etale: 0.46, forme: 'copeau', taille: [0.045, 0.03], vie: [0.4, 0.7], g: 7,
      pos: (i, a) => { const h = a() * 6.28; return [Math.cos(h) * 0.27, 0.35 + a() * 0.55, Math.sin(h) * 0.27]; },
    });
    s.redresser(att, 1.96, 0.08);
    s.bond(att, 2.06, 0.18, { x: -1.32 }, 0.22, { son: 'pas' });
    s.etirer(att, 2.28, 0.1, 0.72);

    // Tout s'écroule, rang après rang.
    const E = 2.16;
    s.briser(V, E, {
      gravite: 9.5, rebond: 0.22, fin: 3.7, disparition: 0.3,
      avant: {
        duree: 0.12,
        mouvement: (c, i, k) => new THREE.Matrix4().makeTranslation(-0.03 * k, -0.11 * k * k * Math.min(1, c.y * 1.6), 0),
      },
      vitesse: (c, i, a) => ({
        v: [c.x * (1.5 + 2.4 * c.y) + (a() - 0.62) * 1.1, 0.1 + a() * 0.7 * c.y, c.z * (1.5 + 2.4 * c.y) + (a() - 0.5) * 0.9],
        w: [(a() - 0.5) * 9, (a() - 0.5) * 6, (a() - 0.5) * 9],
      }),
    });
    s.son(E, 'fissure', { force: 0.8, ton: 0.8 });
    s.son(E + 0.1, 'eboulement');
    s.son(E + 0.34, 'impact', { ton: 0.6, force: 0.7 });
    s.secouer(E + 0.06, 0.1, 0.9);
    s.frissonner(E + 0.28, 0.12);
    s.poussiere(E + 0.08, [0, 0.12, 0], 40, 1.3);
    s.poussiere(E + 0.32, [0, 0.05, 0], 46, 1.7);
    s.cadrer(E, 0.4, { x: -0.25, y: 0.4, d: 4.5, el: 13 * RAD }, 'out');

    // Il rouvre un œil, puis grimpe fièrement sur les gravats.
    s.etirer(att, 2.74, 0.12, 1);
    s.bond(att, 2.98, 0.26, { x: 0 }, 0.42);
    s.effet(3.3, 0.2, (k) => { att.yaw += 2 * Math.PI * (0.5 - 0.5 * Math.cos(Math.PI * k)); });
  },
};
