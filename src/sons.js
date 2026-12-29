// Bruitages : de vrais enregistrements libres, mixés par outils/sons/fabriquer.py (voir CREDITS.md).
// Chaque nom a une ou plusieurs prises ; la hauteur et le niveau varient un peu à chaque fois.

const DOSSIER = `${import.meta.env?.BASE_URL ?? './'}sons/`;

const CLE_VOLUME = 'takes-volume'; // commun au jeu et à la galerie

export class Sons {
  constructor() {
    this.actif = true;
    this.volume = 1;
    try { const v = localStorage.getItem(CLE_VOLUME); if (v !== null) this.volume = Math.min(1, Math.max(0, Number(v) || 0)); } catch { /* stockage refusé */ }
    this.ctx = null;
    this.prises = new Map(); // nom -> AudioBuffer[]
    this.derniere = new Map();
    // Les fichiers arrivent en fond ; ils seront décodés au premier geste.
    this.fichiers = typeof fetch === 'function' && typeof window !== 'undefined' ? this.telecharger() : Promise.resolve([]);
  }

  async telecharger() {
    try {
      const index = await (await fetch(`${DOSSIER}index.json`)).json();
      const liste = Object.entries(index).flatMap(([nom, n]) => Array.from({ length: n }, (_, i) => [nom, i]));
      const lots = await Promise.all(liste.map(async ([nom, i]) => {
        const r = await fetch(`${DOSSIER}${nom}-${i}.mp3`);
        return r.ok ? [nom, await r.arrayBuffer()] : null;
      }));
      return lots.filter(Boolean);
    } catch (e) {
      console.warn('Bruitages indisponibles', e);
      return [];
    }
  }

  /** À appeler lors d'un geste de l'utilisateur (exigence des navigateurs). */
  reveiller() {
    if (!this.ctx) {
      const C = window.AudioContext ?? window.webkitAudioContext;
      if (!C) return;
      const c = this.ctx = new C();
      this.maitre = c.createGain();
      this.maitre.gain.value = 0.9;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.ratio.value = 6;
      comp.attack.value = 0.002;
      comp.release.value = 0.18;
      this.sortie = c.createGain(); // après le compresseur : baisser le volume ne change pas le mixage
      this.sortie.gain.value = this.volume ** 2;
      this.maitre.connect(comp).connect(this.sortie).connect(c.destination);

      // Petite salle en bois : réverbération courte et sombre.
      const n = c.sampleRate, ir = c.createBuffer(2, Math.round(n * 1.1), n);
      for (let v = 0; v < 2; v++) {
        const d = ir.getChannelData(v);
        let doux = 0;
        for (let i = 0; i < d.length; i++) {
          const u = i / d.length;
          doux += ((Math.random() * 2 - 1) - doux) * (0.5 - 0.42 * u);
          d[i] = doux * (1 - u) ** 3.5;
        }
      }
      this.salle = c.createConvolver();
      this.salle.buffer = ir;
      const retour = c.createGain();
      retour.gain.value = 0.2;
      this.salle.connect(retour).connect(this.maitre);
      this.nouveauBus();
      this.decodage = this.decoder();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  async decoder() {
    for (const [nom, octets] of await this.fichiers) {
      try {
        const tampon = await this.ctx.decodeAudioData(octets);
        // Certains décodeurs laissent un blanc en tête : on démarre pile sur l'attaque.
        const d = tampon.getChannelData(0);
        let i = 0;
        while (i < d.length && Math.abs(d[i]) < 0.004) i++;
        const prise = { tampon, debut: Math.max(0, i / tampon.sampleRate - 0.001) };
        this.prises.set(nom, [...(this.prises.get(nom) ?? []), prise]);
      } catch { /* prise illisible : les autres suffisent */ }
    }
  }

  nouveauBus() {
    this.bus = this.ctx.createGain();
    this.bus.connect(this.maitre);
    this.bus.connect(this.salle);
  }

  /** v de 0 à 1 ; au carré, car l'oreille perçoit mal les écarts en haut de l'échelle. */
  regler(v) {
    this.volume = v;
    this.sortie?.gain.setTargetAtTime(v ** 2, this.ctx.currentTime, 0.02);
    try { localStorage.setItem(CLE_VOLUME, String(v)); } catch { /* stockage refusé */ }
  }

  /** Relie un curseur de 0 à 100 ; un bruit de pièce fait entendre le niveau choisi. */
  relier(curseur) {
    const remplir = () => curseur.style.setProperty('--plein', `${curseur.value}%`);
    curseur.value = Math.round(this.volume * 100);
    curseur.disabled = !this.actif;
    remplir();
    curseur.oninput = () => { this.reveiller(); this.regler(curseur.value / 100); remplir(); };
    curseur.onchange = () => this.jouer('pose');
  }

  /** Coupe net les sons en cours (duel passé). */
  couper() {
    if (!this.ctx) return;
    const vieux = this.bus, t = this.ctx.currentTime;
    vieux.gain.setTargetAtTime(0, t, 0.03);
    setTimeout(() => vieux.disconnect(), 250);
    this.nouveauBus();
  }

  jouer(nom, { force = 1, ton = 1 } = {}) {
    if (!this.actif || !this.ctx || this.ctx.state !== 'running') return;
    const prises = this.prises.get(nom);
    if (!prises) return;
    // Jamais deux fois de suite la même prise.
    let i = Math.floor(Math.random() * prises.length);
    if (prises.length > 1 && i === this.derniere.get(nom)) i = (i + 1) % prises.length;
    this.derniere.set(nom, i);
    const { tampon, debut } = prises[i];
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = tampon;
    s.playbackRate.value = ton * (MUSICAUX.has(nom) ? 1 : 0.96 + Math.random() * 0.08);
    g.gain.value = force * (0.92 + Math.random() * 0.16);
    s.connect(g).connect(this.bus);
    s.start(0, debut);
  }
}

// Sons accordés : pas de variation de hauteur.
const MUSICAUX = new Set(['echec', 'fin', 'promotion', 'carillon', 'fanfare', 'royal', 'drame', 'aura', 'magie', 'evapore', 'hypnose', 'gong', 'montee']);
