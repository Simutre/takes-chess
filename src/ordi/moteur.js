// Moteur d'échecs maison : aucun lien avec l'affichage ni avec chess.js.
// Échiquier 0x88 : case = rangée * 16 + colonne (a1 = 0) ; une case est hors plateau si case & 0x88.
// Pièces : 1 pion, 2 cavalier, 3 fou, 4 tour, 5 dame, 6 roi ; négatives pour les noirs.

const LETTRES = ' pnbrqk';
const MAT = 30000, INFINI = 32000;
const DIAG = [15, 17, -15, -17], DROIT = [1, -1, 16, -16], TOUTES = [...DIAG, ...DROIT];
const SAUTS = [14, 18, 31, 33, -14, -18, -31, -33];
const PAS = [null, null, SAUTS, DIAG, DROIT, TOUTES, TOUTES];

const caseDe = (s) => s.charCodeAt(0) - 97 + (Number(s[1]) - 1) * 16;
const nomDe = (c) => String.fromCharCode(97 + (c & 7)) + ((c >> 4) + 1);

// Un coup tient dans un entier : départ (7 bits), arrivée (7 bits), promotion (3 bits), nature (2 bits)
const EN_PASSANT = 1, ROQUE = 2, DOUBLE = 3;
const coder = (de, vers, promo = 0, nature = 0) => de | (vers << 7) | (promo << 14) | (nature << 17);
export const enUci = (m) => nomDe(m & 127) + nomDe((m >> 7) & 127) + ((m >> 14) & 7 ? LETTRES[(m >> 14) & 7] : '');

// ---------------------------------------------------------------- valeur des pièces et des cases

const DEBUT = [0, 90, 320, 335, 490, 960, 0];
const FINALE = [0, 115, 300, 325, 530, 970, 0];
const PHASE = [0, 0, 1, 1, 2, 4, 0];

/** Bonus de case vu par les blancs : r rangée 0-7, c colonne 0-7. */
function bonus(type, r, c) {
  const centre = 3.5 - Math.max(Math.abs(c - 3.5), Math.abs(r - 3.5)); // 0 au bord, 3 au centre
  const colonne = 3.5 - Math.abs(c - 3.5);
  switch (type) {
    case 1: return [r * 3 + (colonne >= 3 ? [0, -14, 4, 22, 28, 30, 34, 0][r] : colonne * 2 * (r > 2)), r * 7];
    case 2: return [centre * 15 - 30 - (r === 0 ? 10 : 0), centre * 11 - 22];
    case 3: return [centre * 8 - 10 - (r === 0 ? 12 : 0) + (r === 1 && (c === 1 || c === 6) ? 12 : 0), centre * 6 - 8];
    case 4: return [(r === 6 ? 20 : 0) + (r === 0 ? colonne * 3 : 0), r === 6 ? 14 : 0];
    case 5: return [centre * 3 - (r === 0 ? 2 : 0), centre * 9 - 12];
    default: return [r === 0 ? (c === 6 || c === 2 ? 34 : c === 7 || c === 1 || c === 0 ? 22 : 0) : -22 * Math.min(r, 3), centre * 14 - 24];
  }
}
const mg = new Int16Array(13 * 128), eg = new Int16Array(13 * 128);
for (let t = 1; t <= 6; t++) {
  for (let c = 0; c < 128; c++) {
    if (c & 0x88) continue;
    const [m, e] = bonus(t, c >> 4, c & 7);
    mg[(t + 6) * 128 + c] = DEBUT[t] + m;
    eg[(t + 6) * 128 + c] = FINALE[t] + e;
    mg[(6 - t) * 128 + (c ^ 112)] = -(DEBUT[t] + m);
    eg[(6 - t) * 128 + (c ^ 112)] = -(FINALE[t] + e);
  }
}

// Empreintes de position (deux fois 32 bits), tirées d'une suite fixe
let graine = 0x2545f491;
const tirage = () => { graine ^= graine << 13; graine ^= graine >>> 17; graine ^= graine << 5; return graine | 0; };
const cleA = Int32Array.from({ length: 13 * 128 }, tirage), cleB = Int32Array.from({ length: 13 * 128 }, tirage);
const etatA = Int32Array.from({ length: 160 }, tirage), etatB = Int32Array.from({ length: 160 }, tirage); // 0-127 en passant, 128+ roques, 159 trait

const DROITS = new Uint8Array(128).fill(15); // droits de roque conservés quand une case est touchée
DROITS[0] = 13; DROITS[4] = 12; DROITS[7] = 14; DROITS[112] = 7; DROITS[116] = 3; DROITS[119] = 11;

const TAILLE = 1 << 18;
const HORS_TEMPS = Symbol('hors temps');

export class Moteur {
  constructor(fen) {
    this.b = new Int8Array(128);
    this.pile = [];
    this.tA = new Int32Array(TAILLE);
    this.tCoup = new Int32Array(TAILLE);
    this.tInfo = new Int32Array(TAILLE); // profondeur * 4 + nature
    this.tNote = new Int16Array(TAILLE);
    this.histoire = new Int32Array(128 * 128);
    this.tueurs = new Int32Array(128);
    this.charger(fen);
  }

  charger(fen) {
    const [plateau, trait, roques, ep, demi] = fen.split(' ');
    this.b.fill(0);
    this.roi = { 1: 0, '-1': 0 };
    plateau.split('/').forEach((l, i) => {
      let c = (7 - i) * 16;
      for (const x of l) {
        if (x >= '1' && x <= '8') { c += Number(x); continue; }
        const t = LETTRES.indexOf(x.toLowerCase()), p = x === x.toLowerCase() ? -t : t;
        if (t === 6) this.roi[Math.sign(p)] = c;
        this.b[c++] = p;
      }
    });
    this.trait = trait === 'w' ? 1 : -1;
    this.roques = [...'KQkq'].reduce((s, l, i) => s | (roques.includes(l) ? 1 << i : 0), 0);
    this.ep = ep && ep !== '-' ? caseDe(ep) : -1;
    this.demi = Number(demi ?? 0);
    this.hA = this.hB = 0;
    for (let c = 0; c < 128; c++) if (this.b[c]) this.bascule(this.b[c], c);
    this.hA ^= etatA[128 + this.roques]; this.hB ^= etatB[128 + this.roques];
    if (this.trait < 0) { this.hA ^= etatA[159]; this.hB ^= etatB[159]; }
    if (this.ep >= 0) { this.hA ^= etatA[this.ep]; this.hB ^= etatB[this.ep]; }
    this.pile.length = 0;
  }

  bascule(p, c) { const i = (p + 6) * 128 + c; this.hA ^= cleA[i]; this.hB ^= cleB[i]; }

  /** La case est-elle attaquée par le camp donné ? */
  attaquee(c, camp) {
    const b = this.b;
    for (const d of [15, 17]) { const x = c - camp * d; if (!(x & 0x88) && b[x] === camp) return true; }
    for (const d of SAUTS) { const x = c + d; if (!(x & 0x88) && b[x] === 2 * camp) return true; }
    for (let i = 0; i < 8; i++) {
      const d = TOUTES[i], glisse = i < 4 ? 3 : 4;
      let x = c + d;
      if (!(x & 0x88) && b[x] === 6 * camp) return true;
      while (!(x & 0x88)) {
        const p = b[x] * camp;
        if (p) { if (p === glisse || p === 5) return true; break; }
        x += d;
      }
    }
    return false;
  }

  enEchec() { return this.attaquee(this.roi[this.trait], -this.trait); }

  /** Coups possibles sans vérifier si le roi reste en prise. */
  generer(prisesSeules = false) {
    const { b, trait: t } = this, l = [];
    const pion = (de, vers, nature) => {
      if ((vers >> 4) === (t > 0 ? 7 : 0)) for (const p of prisesSeules ? [5] : [5, 2, 4, 3]) l.push(coder(de, vers, p));
      else l.push(coder(de, vers, 0, nature));
    };
    for (let c = 0; c < 120; c++) {
      if (c & 0x88) { c += 7; continue; }
      const p = b[c] * t;
      if (p <= 0) continue;
      if (p === 1) {
        const av = c + 16 * t;
        if (!b[av] && (!prisesSeules || (av >> 4) === (t > 0 ? 7 : 0))) {
          pion(c, av, 0);
          if ((c >> 4) === (t > 0 ? 1 : 6) && !b[av + 16 * t] && !prisesSeules) l.push(coder(c, av + 16 * t, 0, DOUBLE));
        }
        for (const x of [av - 1, av + 1]) {
          if (x & 0x88) continue;
          if (b[x] * t < 0) pion(c, x, 0);
          else if (x === this.ep) l.push(coder(c, x, 0, EN_PASSANT));
        }
        continue;
      }
      for (const d of PAS[p]) {
        let x = c + d;
        while (!(x & 0x88)) {
          const v = b[x] * t;
          if (v > 0) break;
          if (v < 0 || !prisesSeules) l.push(coder(c, x));
          if (v < 0 || p === 2 || p === 6) break;
          x += d;
        }
      }
    }
    if (!prisesSeules) {
      const r = t > 0 ? 0 : 112, droits = t > 0 ? this.roques : this.roques >> 2;
      if (droits & 3 && b[r + 4] === 6 * t && !this.attaquee(r + 4, -t)) {
        if (droits & 1 && b[r + 7] === 4 * t && !b[r + 5] && !b[r + 6] && !this.attaquee(r + 5, -t)) l.push(coder(r + 4, r + 6, 0, ROQUE));
        if (droits & 2 && b[r] === 4 * t && !b[r + 1] && !b[r + 2] && !b[r + 3] && !this.attaquee(r + 3, -t)) l.push(coder(r + 4, r + 2, 0, ROQUE));
      }
    }
    return l;
  }

  /** Joue le coup ; s'il laisse le roi en prise, l'annule et renvoie false. */
  jouer(m) {
    const { b, trait: t } = this;
    const de = m & 127, vers = (m >> 7) & 127, promo = (m >> 14) & 7, nature = m >> 17;
    const p = b[de], caseV = nature === EN_PASSANT ? vers - 16 * t : vers, victime = b[caseV];
    this.pile.push({ m, victime, roques: this.roques, ep: this.ep, demi: this.demi, hA: this.hA, hB: this.hB });
    if (victime) { this.bascule(victime, caseV); b[caseV] = 0; }
    this.bascule(p, de);
    b[de] = 0;
    b[vers] = promo ? promo * t : p;
    this.bascule(b[vers], vers);
    if (p === 6 * t) this.roi[t] = vers;
    if (nature === ROQUE) {
      const [a, z] = vers > de ? [vers + 1, vers - 1] : [vers - 2, vers + 1];
      b[z] = b[a]; b[a] = 0;
      this.bascule(b[z], a); this.bascule(b[z], z);
    }
    if (this.ep >= 0) { this.hA ^= etatA[this.ep]; this.hB ^= etatB[this.ep]; }
    this.ep = -1;
    // la case en passant ne compte que si un pion adverse peut vraiment s'en servir
    if (nature === DOUBLE && ((!((vers + 1) & 0x88) && b[vers + 1] === -t) || (!((vers - 1) & 0x88) && b[vers - 1] === -t))) {
      this.ep = vers - 16 * t;
      this.hA ^= etatA[this.ep]; this.hB ^= etatB[this.ep];
    }
    const r = this.roques & DROITS[de] & DROITS[vers];
    if (r !== this.roques) {
      this.hA ^= etatA[128 + this.roques] ^ etatA[128 + r];
      this.hB ^= etatB[128 + this.roques] ^ etatB[128 + r];
      this.roques = r;
    }
    this.demi = p === t || victime ? 0 : this.demi + 1;
    this.trait = -t;
    this.hA ^= etatA[159]; this.hB ^= etatB[159];
    if (this.attaquee(this.roi[t], -t)) { this.annuler(); return false; }
    return true;
  }

  annuler() {
    const { b } = this, s = this.pile.pop(), t = -this.trait;
    const de = s.m & 127, vers = (s.m >> 7) & 127, nature = s.m >> 17;
    b[de] = (s.m >> 14) & 7 ? t : b[vers];
    b[vers] = 0;
    if (s.victime) b[nature === EN_PASSANT ? vers - 16 * t : vers] = s.victime;
    if (b[de] === 6 * t) this.roi[t] = de;
    if (nature === ROQUE) {
      const [a, z] = vers > de ? [vers + 1, vers - 1] : [vers - 2, vers + 1];
      b[a] = b[z]; b[z] = 0;
    }
    this.trait = t;
    this.roques = s.roques; this.ep = s.ep; this.demi = s.demi; this.hA = s.hA; this.hB = s.hB;
  }

  coupsLegaux() { return this.generer().filter((m) => this.jouer(m) && (this.annuler(), true)); }

  jouerUci(u) {
    const m = this.coupsLegaux().find((x) => enUci(x) === u);
    if (m === undefined) throw new Error(`coup illégal : ${u}`);
    this.jouer(m);
  }

  /** Nombre de suites de n demi-coups : sert à vérifier les règles. */
  compter(n) {
    if (!n) return 1;
    let s = 0;
    for (const m of this.generer()) if (this.jouer(m)) { s += this.compter(n - 1); this.annuler(); }
    return s;
  }

  // ---------------------------------------------------------------- évaluation

  /** Note de la position, en centièmes de pion, pour le camp au trait. */
  evaluer() {
    const { b } = this;
    let m = 0, e = 0, phase = 0, fousB = 0, fousN = 0, matB = 0, matN = 0;
    const pB = new Int8Array(10), pN = new Int8Array(10), basB = new Int8Array(10).fill(9), hautN = new Int8Array(10).fill(-1);
    const hautB = new Int8Array(10).fill(-1), basN = new Int8Array(10).fill(9), tours = [];
    for (let c = 0; c < 120; c++) {
      if (c & 0x88) { c += 7; continue; }
      const p = b[c];
      if (!p) continue;
      const i = (p + 6) * 128 + c, t = p > 0 ? p : -p, f = (c & 7) + 1, r = c >> 4;
      m += mg[i]; e += eg[i]; phase += PHASE[t];
      if (p > 0) matB += FINALE[t]; else matN += FINALE[t];
      if (p === 1) { pB[f]++; if (r < basB[f]) basB[f] = r; if (r > hautB[f]) hautB[f] = r; }
      else if (p === -1) { pN[f]++; if (r > hautN[f]) hautN[f] = r; if (r < basN[f]) basN[f] = r; }
      else if (p === 3) fousB++; else if (p === -3) fousN++;
      else if (t === 4) tours.push(p, f);
      if (t === 3 || t === 4) { // cases libres devant les pièces à longue portée
        let n = 0;
        for (const d of PAS[t]) for (let x = c + d; !(x & 0x88) && !b[x]; x += d) n++;
        const v = (n - 6) * 3 * (p > 0 ? 1 : -1);
        m += v; e += v;
      }
    }
    if (fousB > 1) { m += 25; e += 45; } if (fousN > 1) { m -= 25; e -= 45; }
    for (let f = 1; f < 9; f++) {
      if (pB[f]) {
        if (pB[f] > 1) { m -= 10; e -= 22; }
        if (!pB[f - 1] && !pB[f + 1]) { m -= 13; e -= 14; }
        const r = hautB[f];
        if (hautN[f] <= r && hautN[f - 1] <= r && hautN[f + 1] <= r) { m += r * r; e += r * r * 3; } // pion passé
      }
      if (pN[f]) {
        if (pN[f] > 1) { m += 10; e += 22; }
        if (!pN[f - 1] && !pN[f + 1]) { m += 13; e += 14; }
        const r = basN[f], a = 7 - r;
        if (basB[f] >= r && basB[f - 1] >= r && basB[f + 1] >= r) { m -= a * a; e -= a * a * 3; }
      }
    }
    for (let i = 0; i < tours.length; i += 2) {
      const s = tours[i] > 0 ? 1 : -1, f = tours[i + 1];
      if (!(s > 0 ? pB : pN)[f]) m += s * ((s > 0 ? pN : pB)[f] ? 12 : 24);
    }
    for (const s of [1, -1]) { // pions devant le roi
      const k = this.roi[s];
      for (const d of [15, 16, 17]) {
        const x = k + s * d;
        if (!(x & 0x88) && b[x] !== s) m -= s * (!((x + 16 * s) & 0x88) && b[x + 16 * s] === s ? 7 : 16);
      }
    }
    if (Math.abs(matB - matN) > 350 && Math.min(matB, matN) < 400) { // finale gagnée : pousser le roi adverse au bord
      const s = matB > matN ? 1 : -1, g = this.roi[s], p = this.roi[-s];
      const bord = Math.max(Math.abs((p & 7) - 3.5), Math.abs((p >> 4) - 3.5));
      e += s * (bord * 22 + (14 - Math.abs((g & 7) - (p & 7)) - Math.abs((g >> 4) - (p >> 4))) * 7);
    }
    phase = Math.min(24, phase);
    return Math.round((m * phase + e * (24 - phase)) / 24) * this.trait + 10;
  }

  // ---------------------------------------------------------------- recherche

  repetee() {
    const { pile } = this;
    for (let i = pile.length - 2, k = 2; i >= 0 && k <= this.demi; i -= 1, k++) {
      if (pile[i].hA === this.hA && pile[i].hB === this.hB) return true;
    }
    return false;
  }

  trier(l, premier, haut) {
    const { b } = this, note = (m) => {
      if (m === premier) return 1e9;
      const v = Math.abs(b[(m >> 7) & 127]), promo = (m >> 14) & 7;
      if (v || promo || m >> 17 === EN_PASSANT) return 1e8 + (v || 1) * 100 + promo * 90 - Math.abs(b[m & 127]);
      if (m === this.tueurs[haut]) return 9e7;
      return this.histoire[(m & 127) * 128 + ((m >> 7) & 127)];
    };
    return l.map((m) => [note(m), m]).sort((x, y) => y[0] - x[0]);
  }

  tic() {
    if ((++this.noeuds & 1023) === 0 && performance.now() > this.limite) throw HORS_TEMPS;
  }

  calme(alpha, beta, haut) {
    this.tic();
    const echec = haut < 90 && this.enEchec();
    let mieux = -INFINI;
    if (!echec) {
      mieux = this.evaluer();
      if (mieux >= beta) return mieux;
      if (mieux > alpha) alpha = mieux;
    }
    const socle = mieux;
    let legal = false;
    for (const [, m] of this.trier(this.generer(!echec), 0, haut)) {
      if (!echec && !((m >> 14) & 7) && socle + FINALE[Math.abs(this.b[(m >> 7) & 127]) || 1] + 180 < alpha) continue;
      if (!this.jouer(m)) continue;
      legal = true;
      const n = -this.calme(-beta, -alpha, haut + 1);
      this.annuler();
      if (n > mieux) { mieux = n; if (n > alpha) alpha = n; if (n >= beta) break; }
    }
    return echec && !legal ? haut - MAT : mieux;
  }

  chercher(prof, alpha, beta, haut, nulPermis = true) {
    if (this.demi >= 100 || this.repetee()) return 0;
    const echec = this.enEchec();
    if (echec && haut < 60) prof++;
    if (prof <= 0) return this.calme(alpha, beta, haut);
    this.tic();
    const i = this.hB & (TAILLE - 1);
    let premier = 0;
    if (this.tA[i] === this.hA && this.tCoup[i]) {
      premier = this.tCoup[i];
      const info = this.tInfo[i], note = this.tNote[i], nature = info & 3;
      // les notes de mat dépendent de la hauteur : elles ne servent qu'à trier
      if (info >> 2 >= prof && Math.abs(note) < MAT - 200 && (nature === 0 || (nature === 1 ? note >= beta : note <= alpha))) return note;
    }
    const t = this.trait;
    if (nulPermis && !echec && prof >= 3 && beta < MAT - 200 && this.aDesPieces(t) && this.evaluer() >= beta) {
      // passer son tour : si la position reste gagnante, inutile de creuser
      const { ep, hA, hB } = this;
      this.trait = -t; this.hA ^= etatA[159]; this.hB ^= etatB[159];
      if (ep >= 0) { this.hA ^= etatA[ep]; this.hB ^= etatB[ep]; this.ep = -1; }
      let n;
      try { n = -this.chercher(prof - 3, -beta, -beta + 1, haut + 1, false); } finally { this.trait = t; this.ep = ep; this.hA = hA; this.hB = hB; }
      if (n >= beta) return beta;
    }
    const depart = alpha;
    let mieux = -INFINI, choix = 0, rang = 0;
    for (const [, m] of this.trier(this.generer(), premier, haut)) {
      const calme = !this.b[(m >> 7) & 127] && !((m >> 14) & 7);
      if (!this.jouer(m)) continue;
      rang++;
      let n;
      if (rang === 1) n = -this.chercher(prof - 1, -beta, -alpha, haut + 1);
      else {
        const moins = calme && !echec && prof >= 3 && rang > 4 ? (rang > 14 ? 2 : 1) : 0;
        n = -this.chercher(prof - 1 - moins, -alpha - 1, -alpha, haut + 1);
        if (n > alpha && (moins || n < beta)) n = -this.chercher(prof - 1, -beta, -alpha, haut + 1);
      }
      this.annuler();
      if (n > mieux) {
        mieux = n; choix = m;
        if (n > alpha) alpha = n;
        if (n >= beta) {
          if (calme) { this.tueurs[haut] = m; this.histoire[(m & 127) * 128 + ((m >> 7) & 127)] += prof * prof; }
          break;
        }
      }
    }
    if (!rang) return echec ? haut - MAT : 0;
    this.tA[i] = this.hA; this.tCoup[i] = choix; this.tNote[i] = mieux;
    this.tInfo[i] = prof * 4 + (mieux >= beta ? 1 : mieux <= depart ? 2 : 0);
    return mieux;
  }

  aDesPieces(t) {
    for (let c = 0; c < 120; c++) if (!(c & 0x88) && this.b[c] * t > 1 && this.b[c] * t < 6) return true;
    return false;
  }

  /**
   * Choisit un coup. flou : hasard ajouté à chaque note, en centièmes de pion ;
   * etourderie : probabilité de jouer un coup sans regarder.
   */
  choisir({ profondeur = 30, temps = 1000, flou = 0, etourderie = 0 }, hasard = Math.random) {
    const coups = this.coupsLegaux();
    if (!coups.length) return null;
    if (coups.length === 1) return enUci(coups[0]);
    if (hasard() < etourderie) return enUci(coups[Math.floor(hasard() * coups.length)]);
    const depart = this.pile.length;
    const base = this.b.slice(), garde = { trait: this.trait, roques: this.roques, ep: this.ep, demi: this.demi, hA: this.hA, hB: this.hB, roi: { ...this.roi } };
    this.noeuds = 0;
    this.limite = performance.now() + temps;
    this.histoire.fill(0);
    this.tueurs.fill(0);
    let ordre = this.trier(coups, 0, 0).map(([, m]) => m), choix = ordre[0];
    try {
      for (let p = 1; p <= profondeur; p++) {
        let alpha = -INFINI, mieux = null;
        const notes = new Map();
        for (const m of ordre) {
          this.jouer(m);
          // avec du flou, chaque coup a besoin de sa note exacte
          let n = -this.chercher(p - 1, -INFINI, flou || mieux === null ? INFINI : -alpha, 1);
          this.annuler();
          if (flou && Math.abs(n) < MAT - 200) n += (hasard() - hasard()) * flou;
          notes.set(m, n);
          if (n > alpha) { alpha = n; mieux = m; }
        }
        choix = mieux;
        ordre = [mieux, ...ordre.filter((m) => m !== mieux)];
        this.profondeurAtteinte = p;
        if (alpha > MAT - 200 && MAT - alpha <= p) break; // mat trouvé, au plus court
      }
    } catch (e) {
      if (e !== HORS_TEMPS) throw e;
      this.pile.length = depart; // recherche coupée en plein calcul : on remet la position
      this.b.set(base);
      Object.assign(this, garde);
    }
    return enUci(choix);
  }
}
