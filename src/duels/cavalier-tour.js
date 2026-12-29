// Cavalier prend tour : galop, saut périlleux au-dessus des créneaux, puis il retombe
// comme une hache et fend la tour en deux.
import * as THREE from 'three';
import { RAD } from '../duel/plateau-duel.js';

export default {
  id: 'cavalier-tour',
  titre: 'La hache tombée du ciel',
  attaquant: 'cavalier',
  victime: 'tour',
  duree: 3.45,
  distance: 2.05,
  mettreEnScene(s) {
    const { att, vic, A, teinteA } = s;

    // Il gratte le sol ; la tour se hausse, sûre d'elle.
    s.cadrer(-0.4, 0.4, { x: -0.95, y: 0.6, a: 14 * RAD, el: 11 * RAD, d: 4.9 });
    s.poser(att, 0, { px: 0.28 });
    for (const t of [0.04, 0.26]) {
      s.vers(att, t, 0.09, { lx: 11 * RAD }, 'out');
      s.vers(att, t + 0.1, 0.1, { lx: 0 }, 'inOut');
      s.son(t + 0.06, 'sabot', { force: 0.6, ton: 0.9 });
      s.son(t + 0.06, 'glissade', { force: 0.3 });
      s.emettre(t + 0.06, {
        n: 10, pos: [-2.2, 0.03, 0], ecart: 0.12, forme: 'fumee', alpha: 0.5, taille: [0.08, 0.3], vie: [0.35, 0.7], frein: 3,
        vit: (a) => [-1 - a() * 1.2, 0.4 + a() * 0.7, (a() - 0.5) * 0.8],
      });
    }
    s.etirer(vic, 0.22, 0.24, 1.09, 'depasse');
    s.etirer(vic, 0.62, 0.2, 1);

    // Il se cabre...
    s.poser(att, 0.48, { px: -0.29 });
    s.vers(att, 0.48, 0.22, { lx: -30 * RAD }, 'depasse');
    s.son(0.5, 'hennissement');
    s.vers(att, 0.76, 0.1, { lx: 0 }, 'in2');
    s.poser(att, 0.87, { px: 0 });

    // ...et charge en deux foulées.
    s.cadrer(0.76, 0.5, { x: -0.6, y: 0.62, d: 4.3 });
    [[0.86, -1.5], [1.0, -0.98]].forEach(([t, x], i) => {
      s.sauter(att, t, 0.14, { x }, 0.16);
      s.effet(t, 0.14, (k) => { att.lx += Math.sin(2 * Math.PI * k) * -0.2; });
      s.son(t, 'sabot', { force: 0.9 });
      s.son(t + 0.05, 'sabot', { force: 0.8, ton: 1.15 });
      s.poussiere(t, [-2.05 + i * 0.55, 0.03, 0], 9, 0.6);
    });
    s.trembler(vic, 0.95, 0.4, 0.016);

    // Appel, puis saut périlleux au-dessus des créneaux.
    const S = 1.14;
    s.etirer(att, S, 0.09, 0.72);
    s.son(S + 0.09, 'impact', { force: 0.45 });
    s.son(S + 0.09, 'souffle', { force: 1, ton: 0.8 });
    s.poussiere(S + 0.09, [-0.98, 0.03, 0], 18, 1);
    s.etirer(att, S + 0.09, 0.12, 1.2);
    s.vers(att, S + 0.09, 0.56, { y: 1.72 }, 'out');
    s.vers(att, S + 0.09, 0.56, { x: 0 }, 'sin');
    s.poser(att, S + 0.1, { py: 0.5 });
    s.vers(att, S + 0.13, 0.56, { lx: 360 * RAD }, 'inOut');
    s.etirer(att, S + 0.3, 0.25, 1);
    s.trainee(A, S + 0.1, 0.6, { n: 420, hauteurs: [0.05, 1], couleurs: [teinteA.vif, teinteA.clair, teinteA.fonce], taille: [0.2, 0.03], vie: [0.2, 0.5], alpha: 0.32, derive: 0.1 });
    s.cadrer(S - 0.04, 0.5, { x: 0, y: 1.4, d: 5.9, a: 48 * RAD, el: 12 * RAD });

    // Suspendu un instant : la tour lève les yeux.
    const H = S + 0.74;
    s.etirer(att, H - 0.1, 0.14, 0.86);
    s.vers(vic, H - 0.16, 0.12, { sy: 0.93, sx: 1.04, sz: 1.04 }, 'out');
    s.etincelles(H - 0.04, [0.12, 2.6, 0], 8, 0.4, [teinteA.clair, teinteA.vif]);
    s.son(H - 0.06, 'carillon', { force: 0.4, ton: 1.5 });

    // Chute et fendage.
    s.etirer(att, H + 0.04, 0.09, 1.25, 'in2');
    s.vers(att, H + 0.04, 0.11, { y: 0.8 }, 'in2');
    s.trainee(A, H + 0.04, 0.22, { n: 200, hauteurs: [0.1, 1.1], couleurs: [teinteA.clair, teinteA.vif], taille: [0.26, 0.03], vie: [0.2, 0.45], alpha: 0.4, derive: 0.1 });
    const I = H + 0.15;
    s.son(I, 'impact');
    s.son(I, 'fissure');
    s.secouer(I, 0.09, 0.3);
    s.etincelles(I, [0, 0.92, 0], 40, 1.1);
    s.onde(I, 0.4, [0, 0.95, 0], { rayon: 1.5, couleur: teinteA.clair, force: 0.7 });
    s.lumiere(I, 0.4, [0, 1.3, 0], teinteA.vif, 10);
    s.vers(att, I, 0.05, { sy: 0.85, sx: 1.08, sz: 1.08 }, 'out');
    s.vers(vic, I, 0.05, { sy: 0.86, sx: 1.1, sz: 1.06 }, 'out');
    // la fente lumineuse court le long de la tour
    s.emettre(I, {
      n: 50, etale: 0.1, additif: true, couleurs: ['#ffffff', teinteA.vif], taille: [0.16, 0.05], vie: [0.1, 0.25],
      pos: (i, a) => { const u = i / 50; return [(a() < 0.5 ? -1 : 1) * 0.25, 0.9 * (1 - u), Math.sin(u * 21) * 0.035]; },
    });

    const F = I + 0.11;
    const pivot = (cote) => new THREE.Vector3(0, 0, cote * 0.27);
    s.briser(s.V, F, {
      gravite: 9.5, rebond: 0.28, disparition: 0.4, fin: 3.62,
      avant: {
        duree: 0.4,
        mouvement(c, i, k) {
          const cote = Math.abs(c.z) > 0.02 ? Math.sign(c.z) : (i % 2 ? 1 : -1);
          const p = pivot(cote);
          return new THREE.Matrix4().makeTranslation(p.x, p.y, p.z + cote * 0.1 * k)
            .multiply(new THREE.Matrix4().makeRotationX(cote * (0.1 * k + 1.12 * k ** 2.3)))
            .multiply(new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z));
        },
      },
      vitesse: (c, i, a) => ({ v: [(a() - 0.5) * 1.3, a() * 0.9, (a() - 0.5) * 0.8], w: [(a() - 0.5) * 7, (a() - 0.5) * 7, (a() - 0.5) * 7] }),
    });
    s.vers(att, F, 0.1, { y: 0 }, 'in2');
    s.etirer(att, F, 0.08, 1.12);
    const B = F + 0.1;
    s.etirer(att, B, 0.05, 1);
    s.rebondir(att, B, 0.34, 0.5);
    s.son(B, 'impact', { ton: 0.75 });
    s.son(B + 0.12, 'eboulement');
    s.secouer(B, 0.13, 0.65);
    s.frissonner(B, 0.2);
    s.onde(B, 0.55, [0, 0, 0], { rayon: 2.3, couleur: teinteA.vif, force: 0.75 });
    s.poussiere(B, [0, 0.05, 0], 34, 1.4);
    s.copeaux(B, [0, 0.3, 0], 26, 1.1);
    s.cadrer(I, 0.35, { y: 0.55, d: 4.4, a: 56 * RAD, el: 15 * RAD }, 'out');
    for (const z of [-0.8, 0.8]) s.poussiere(F + 0.42, [0, 0.05, z], 20, 1.1);
    s.secouer(F + 0.42, 0.05, 0.35);
    s.son(F + 0.42, 'impact', { ton: 0.6, force: 0.6 });

    // Au milieu des gravats, il se cabre une dernière fois.
    s.poser(att, 2.72, { px: -0.29, py: 0 });
    s.poser(att, 2.72, { lx: 0 });
    s.vers(att, 2.72, 0.26, { lx: -24 * RAD }, 'depasse');
    s.son(2.74, 'hennissement', { ton: 0.95, force: 0.9 });
    s.vers(att, 3.08, 0.14, { lx: 0 }, 'in2');
    s.son(3.21, 'sabot');
    s.poussiere(3.21, [0.25, 0.03, 0], 8, 0.5);
    s.rebondir(att, 3.22, 0.1, 0.25);
    s.cadrer(2.6, 0.7, { d: 4.0, a: 34 * RAD, y: 0.6 });
  },
};
