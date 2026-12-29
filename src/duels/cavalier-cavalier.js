// Cavalier prend cavalier : une vraie joute. Première passe pour rien, la seconde est la bonne.
import { RAD } from '../duel/plateau-duel.js';
import { lance } from '../duel/accessoires.js';

const C = -0.65; // centre de la lice

export default {
  id: 'cavalier-cavalier',
  titre: 'La joute',
  attaquant: 'cavalier',
  victime: 'cavalier',
  duree: 3.6,
  distance: 2.3,
  mettreEnScene(s) {
    const { att, vic, V, teinteA, teinteV } = s;
    s.assombrir(0, 0.5, 0.55);
    s.cadrer(-0.4, 0.5, { x: C, y: 0.62, a: 6 * RAD, el: 9 * RAD, d: 6.9 });
    s.vers(vic, 0, 0.3, { x: 1.0 }, 'inOut');
    s.son(0, 'glissade', { force: 0.5 });

    // Salut des jouteurs, les lances apparaissent.
    const fin = 2.12;
    const camps = [
      { p: att, teinte: teinteA, signe: 1, piste: 0.26 * s.cote, casse: 3.0 },
      { p: vic, teinte: teinteV, signe: -1, piste: -0.26 * s.cote, casse: fin },
    ];
    for (const c of camps) {
      s.poser(c.p, 0.08, { px: -c.signe * 0.29 });
      s.vers(c.p, 0.08, 0.2, { lx: -c.signe * 24 * RAD }, 'depasse');
      s.vers(c.p, 0.42, 0.12, { lx: 0 }, 'in2');
      s.son(0.54, 'sabot', { ton: c.signe > 0 ? 1 : 0.85 });
      // la lance flotte contre le flanc, côté adversaire, et s'abaisse à la charge
      c.l = s.objet(lance(c.teinte.vif), 0.3, c.casse - 0.3, { rz: 1.25, sx: 0.01, sy: 0.01, sz: 0.01 }, (o, k, t, p) => {
        const flanc = c.p.z * c.piste > 0 ? -Math.sign(c.piste) : s.cote;
        o.position.set(c.p.x + Math.cos(c.p.yaw) * 0.1, c.p.y + 0.62, c.p.z + 0.27 * flanc);
        o.rotation.set(0, c.p.yaw, p.rz, 'YXZ');
      });
      s.taille(c.l, 0.3, 0.22, 1);
      s.vers(c.l, 0.62, 0.22, { rz: 0.04 }, 'inOut');
    }
    s.son(0.12, 'hennissement');
    s.son(0.32, 'lame', { force: 0.8, ton: 0.8 });
    s.son(0.36, 'royal', { force: 0.7, ton: 1.12 });

    // Une charge : trois foulées, chacun sur sa piste.
    const charge = (c, t0, t1, x1, sens) => {
      const n = 3, d = (t1 - t0) / n;
      s.vers(c.p, t0, t1 - t0, { x: x1 }, 'in2');
      s.vers(c.p, t0, (t1 - t0) * 0.5, { z: c.piste }, 'inOut');
      for (let i = 0; i < n; i++) {
        const t = t0 + i * d;
        s.effet(t, d, (k) => { c.p.y += 0.15 * Math.sin(Math.PI * k); c.p.lx -= Math.sin(2 * Math.PI * k) * 0.14 * sens; });
        s.son(t, 'sabot', { force: 0.9, ton: c.signe > 0 ? 1 : 0.88 });
        s.son(t + 0.05, 'sabot', { force: 0.7, ton: 1.15 });
      }
      s.emettre(t0, {
        n: 34, etale: t1 - t0, forme: 'fumee', alpha: 0.45, taille: [0.1, 0.36], vie: [0.4, 0.8], frein: 3,
        pos: (i, a) => [x1 - sens * 1.7 * a(), 0.04, c.piste],
        vit: (a) => [a() - 0.5, 0.4 + a() * 0.6, (a() - 0.5) * 1.2],
      });
    };

    // Première passe : les lances se frôlent.
    s.poser(att, 0.7, { px: 0 });
    s.poser(vic, 0.7, { px: 0 });
    charge(camps[0], 0.74, 1.14, C - 0.1, 1);
    charge(camps[1], 0.74, 1.14, C + 0.1, -1);
    s.cadrer(0.8, 0.4, { d: 4.7 });
    s.impact(1.1, [C, 0.72, 0], { force: 0.8, son: 'choc', ton: 1.3, couleurs: ['#ffffff', teinteA.vif, teinteV.vif] });
    // ils se croisent et font demi-tour au bout de la lice
    s.vers(att, 1.14, 0.3, { x: 1.05 }, 'out2');
    s.vers(vic, 1.14, 0.3, { x: -2.3 }, 'out2');
    s.vers(att, 1.3, 0.24, { yaw: Math.PI }, 'inOut');
    s.vers(vic, 1.3, 0.24, { yaw: 2 * Math.PI }, 'inOut');
    for (const x of [1.05, -2.3]) {
      s.poussiere(1.42, [x, 0.03, 0], 14, 0.9);
      s.son(1.42, 'glissade', { force: 0.6, ton: x > 0 ? 1.1 : 0.9 });
    }
    s.cadrer(1.14, 0.4, { d: 5.9 });
    s.son(1.46, 'montee', { force: 0.7, ton: 1.5 });

    // Seconde passe : la lance de l'attaquant passe sous la garde.
    const I = 1.98;
    charge(camps[0], 1.58, I, C + 0.62, -1);
    charge(camps[1], 1.58, I, C - 0.42, 1);
    s.vers(vic, 1.78, 0.2, { z: 0 }, 'inOut');
    s.vers(att, 1.78, 0.2, { z: 0 }, 'inOut');
    s.vers(camps[1].l, 1.84, 0.14, { rz: 0.5 }, 'inOut');
    s.cadrer(1.66, 0.34, { x: C - 0.2, y: 0.7, d: 4.2, a: -10 * RAD });
    s.impact(I, [C - 0.2, 0.66, 0], { force: 1.4, couleurs: [teinteA.clair, teinteA.vif, '#ffffff'] });
    s.son(I, 'choc', { ton: 0.85 });
    s.frissonner(I, 0.12);
    s.vers(camps[1].l, I, 0.14, { rz: 2.6 }, 'out');
    s.vers(att, I, 0.1, { x: C + 0.5 }, 'out');

    // Désarçonné, il part en vrille et se brise au sol.
    s.poser(vic, I, { px: 0, py: 0.5 });
    s.sauter(vic, I + 0.05, 0.46, { x: C - 1.55, y: 0.05 }, 0.72);
    s.vers(vic, I + 0.05, 0.46, { lx: -215 * RAD }, 'out2');
    s.son(I + 0.06, 'hennissement', { ton: 1.3, force: 0.8 });
    const B = I + 0.51;
    s.eclater(V, B, { centre: [C - 1.55, 0, 0], force: 2, haut: 1.5, biais: [-0.7, 0, 0], gravite: 8.5 });
    s.impact(B, [C - 1.55, 0.2, 0], { force: 0.9, couleurs: [teinteV.clair, teinteV.vif, '#ffffff'], ton: 0.75 });
    s.son(B, 'fissure', { force: 0.8 });
    s.poussiere(B, [C - 1.55, 0.05, 0], 30, 1.4);
    s.cadrer(I + 0.04, 0.4, { x: C - 0.6, y: 0.6, d: 5.2, a: 0 }, 'out');

    // Le vainqueur salue, lance levée, puis rejoint la case.
    s.vers(camps[0].l, I + 0.3, 0.3, { rz: 1.35 }, 'depasse');
    s.vers(att, B + 0.02, 0.24, { yaw: 2 * Math.PI }, 'inOut');
    s.taille(camps[0].l, 2.84, 0.16, 0.01, 'in2');
    s.bond(att, B + 0.32, 0.22, { x: 0 }, 0.22, { son: 'sabot' });
    s.poser(att, B + 0.58, { yaw: 0, px: -0.29 });
    s.vers(att, B + 0.6, 0.18, { lx: -20 * RAD }, 'depasse');
    s.vers(att, B + 0.86, 0.12, { lx: 0 }, 'in2');
    s.son(B + 0.98, 'sabot');
    s.cadrer(B + 0.2, 0.5, { x: -0.1, y: 0.6, d: 4.4, a: 14 * RAD, el: 12 * RAD });
  },
};
