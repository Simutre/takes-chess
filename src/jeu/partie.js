// Règles et état de la partie. Aucun lien avec l'affichage.
import { Chess } from 'chess.js';
import { langue } from '../langue.js';

export const TYPES = { p: 'pion', n: 'cavalier', b: 'fou', r: 'tour', q: 'dame', k: 'roi' };
const LETTRES = { N: 'C', B: 'F', R: 'T', Q: 'D', K: 'R' };
const VALEURS = { pion: 1, cavalier: 3, fou: 3, tour: 5, dame: 9 };

export const sanFrancais = (san) => san.replace(/[NBRQK]/g, (l) => LETTRES[l]);

export class Partie {
  constructor(fen) {
    this.chess = fen ? new Chess(fen) : new Chess();
  }

  get fen() { return this.chess.fen(); }
  get pgn() { return this.chess.pgn(); }
  get trait() { return this.chess.turn(); }

  chargerPgn(pgn) { this.chess.loadPgn(pgn); }

  /** [{ case, type, couleur }] pour toutes les pièces en jeu. */
  plateau() {
    return this.chess.board().flat().filter(Boolean)
      .map((p) => ({ case: p.square, type: TYPES[p.type], couleur: p.color }));
  }

  pieceEn(c) {
    const p = this.chess.get(c);
    return p ? { type: TYPES[p.type], couleur: p.color } : null;
  }

  /** Destinations légales depuis une case, sans doublon pour les promotions. */
  destinations(c) {
    const vues = new Map();
    for (const m of this.chess.moves({ square: c, verbose: true })) {
      vues.set(m.to, { vers: m.to, prise: Boolean(m.captured), promotion: Boolean(m.promotion) });
    }
    return [...vues.values()];
  }

  /** Joue un coup et le décrit pour l'affichage ; null s'il est illégal. */
  jouer({ de, vers, promotion }) {
    let m;
    try {
      m = this.chess.move({ from: de, to: vers, promotion });
    } catch {
      return null;
    }
    return decrire(m);
  }

  annuler() {
    return Boolean(this.chess.undo());
  }

  /** Coups en notation d'échange (e2e4, e7e8q), comme dans la base en ligne. */
  uci() { return this.chess.history({ verbose: true }).map((m) => m.from + m.to + (m.promotion ?? '')); }

  jouerUci(u) { return this.jouer({ de: u.slice(0, 2), vers: u.slice(2, 4), promotion: u[4] }); }

  coups() { return this.chess.history({ verbose: true }).map(decrire); }

  caseRoiEnEchec() {
    if (!this.chess.inCheck()) return null;
    return this.chess.findPiece({ type: 'k', color: this.trait })[0] ?? null;
  }

  /** { fini, type, vainqueur } ; type : encours, echec, mat, pat, materiel, repetition, cinquante. */
  statut() {
    const c = this.chess;
    if (c.isCheckmate()) return { fini: true, type: 'mat', vainqueur: this.trait === 'w' ? 'b' : 'w' };
    if (c.isStalemate()) return { fini: true, type: 'pat' };
    if (c.isInsufficientMaterial()) return { fini: true, type: 'materiel' };
    if (c.isThreefoldRepetition()) return { fini: true, type: 'repetition' };
    if (c.isDraw()) return { fini: true, type: 'cinquante' };
    return { fini: false, type: c.inCheck() ? 'echec' : 'encours' };
  }

  /** Pièces prises par chaque camp, et avance matérielle des blancs. */
  prises() {
    const par = { w: [], b: [] };
    for (const m of this.coups()) if (m.victime) par[m.couleur].push(m.victime);
    for (const l of [par.w, par.b]) l.sort((a, b) => VALEURS[a] - VALEURS[b]);
    const total = (coul) => this.plateau()
      .reduce((s, p) => s + (p.couleur === coul ? VALEURS[p.type] ?? 0 : 0), 0);
    return { ...par, avance: total('w') - total('b') };
  }
}

function decrire(m) {
  const coup = {
    de: m.from,
    vers: m.to,
    couleur: m.color,
    type: TYPES[m.piece],
    victime: m.captured ? TYPES[m.captured] : null,
    caseVictime: m.captured ? m.to : null,
    promotion: m.promotion ? TYPES[m.promotion] : null,
    roque: null,
    san: langue === 'fr' ? sanFrancais(m.san) : m.san,
  };
  if (m.isEnPassant()) coup.caseVictime = m.to[0] + m.from[1];
  if (m.isKingsideCastle()) coup.roque = { de: `h${m.from[1]}`, vers: `f${m.from[1]}` };
  if (m.isQueensideCastle()) coup.roque = { de: `a${m.from[1]}`, vers: `d${m.from[1]}` };
  return coup;
}
