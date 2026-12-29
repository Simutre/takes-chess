// Chronologie sans état : l'image à l'instant t ne dépend que de t.
// On peut donc ralentir, rembobiner ou interrompre un duel sans effet de bord.

export const courbes = {
  lin: (k) => k,
  in: (k) => k * k * k,
  in2: (k) => k * k,
  out: (k) => 1 - (1 - k) ** 3,
  out2: (k) => 1 - (1 - k) ** 2,
  inOut: (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2),
  sin: (k) => 0.5 - 0.5 * Math.cos(Math.PI * k),
  expo: (k) => (k >= 1 ? 1 : 1 - 2 ** (-10 * k)),
  depasse: (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2,
  recule: (k) => 2.7 * k ** 3 - 1.7 * k * k,
  ressort: (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2 ** (-9 * k) * Math.sin((k * 9 - 0.75) * (2 * Math.PI / 3))),
};

export class Chronologie {
  constructor() {
    this.poses = [];
    this.clips = [];
    this.evenements = [];
    this.trie = true;
  }

  /** Crée un jeu de valeurs animables. */
  pose(base) {
    const p = { ...base };
    this.poses.push({ base, p });
    return p;
  }

  /** Mène des valeurs vers une cible, depuis là où elles en sont. */
  vers(pose, t, duree, cible, courbe = 'inOut') {
    const f = typeof courbe === 'function' ? courbe : courbes[courbe];
    const cles = Object.keys(cible);
    this.ajouter(t, duree, true, (k) => {
      const e = f(k);
      for (const c of cles) pose[c] += (cible[c] - pose[c]) * e;
    });
  }

  /** Effet actif seulement entre t et t + durée : fn(k de 0 à 1, secondes écoulées). */
  effet(t, duree, fn) {
    this.ajouter(t, duree, false, fn);
  }

  ajouter(t, duree, reste, fn) {
    this.clips.push({ t, duree, reste, fn, n: this.clips.length });
    this.trie = false;
  }

  evenement(t, fn) {
    this.evenements.push({ t, fn });
  }

  evaluer(t) {
    if (!this.trie) {
      this.clips.sort((a, b) => a.t - b.t || a.n - b.n);
      this.trie = true;
    }
    for (const { base, p } of this.poses) Object.assign(p, base);
    for (const c of this.clips) {
      if (t < c.t) break;
      const ecoule = t - c.t;
      if (ecoule >= c.duree && !c.reste) continue;
      c.fn(c.duree > 0 ? Math.min(1, ecoule / c.duree) : 1, ecoule);
    }
  }

  /** Déclenche les événements situés dans ]avant, apres]. */
  declencher(avant, apres) {
    for (const e of this.evenements) if (e.t > avant && e.t <= apres) e.fn();
  }
}

/** Générateur pseudo-aléatoire : un duel est identique à chaque lecture. */
export function hasard(graine) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
