import test from 'node:test';
import assert from 'node:assert/strict';
import { Partie } from '../src/jeu/partie.js';
import { Controleur } from '../src/jeu/controleur.js';

const jouer = (p, ...coups) => coups.map((c) => {
  const [de, vers, promotion] = c.split(' ');
  const r = p.jouer({ de, vers, promotion });
  assert.ok(r, `coup refusé : ${c}`);
  return r;
}).at(-1);

test('coups légaux de départ, et refus des coups illégaux', () => {
  const p = new Partie();
  assert.deepEqual(p.destinations('e2').map((d) => d.vers).sort(), ['e3', 'e4']);
  assert.deepEqual(p.destinations('e7'), []);
  assert.equal(p.jouer({ de: 'e2', vers: 'e5' }), null);
  assert.equal(p.plateau().length, 32);
});

test('mat du berger', () => {
  const p = new Partie();
  const c = jouer(p, 'e2 e4', 'e7 e5', 'd1 h5', 'b8 c6', 'f1 c4', 'g8 f6', 'h5 f7');
  assert.equal(c.san, 'Dxf7#');
  assert.deepEqual(p.statut(), { fini: true, type: 'mat', vainqueur: 'w' });
  assert.equal(p.caseRoiEnEchec(), 'e8');
});

test('échec : seules les parades sont permises', () => {
  const p = new Partie('4k3/8/8/8/8/8/4r3/R3K3 w - - 0 1');
  assert.equal(p.statut().type, 'echec');
  assert.deepEqual(p.destinations('a1'), []);
  assert.ok(p.destinations('e1').some((d) => d.vers === 'e2' && d.prise));
});

test('pat', () => {
  assert.equal(new Partie('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1').statut().type, 'pat');
});

test('roques des deux côtés : la tour suit', () => {
  const p = new Partie('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  assert.deepEqual(jouer(p, 'e1 g1').roque, { de: 'h1', vers: 'f1' });
  assert.deepEqual(jouer(p, 'e8 c8').roque, { de: 'a8', vers: 'd8' });
  assert.equal(p.pieceEn('d8').type, 'tour');
});

test('prise en passant : la victime n’est pas sur la case d’arrivée', () => {
  const p = new Partie();
  const c = jouer(p, 'e2 e4', 'a7 a6', 'e4 e5', 'd7 d5', 'e5 d6');
  assert.equal(c.caseVictime, 'd5');
  assert.equal(c.victime, 'pion');
  assert.equal(p.pieceEn('d5'), null);
});

test('promotion, avec prise, choix de la pièce', () => {
  const p = new Partie('1n2k3/P7/8/8/8/8/8/4K3 w - - 0 1');
  assert.equal(p.destinations('a7').length, 2);
  assert.equal(p.jouer({ de: 'a7', vers: 'b8' }), null);
  const c = jouer(p, 'a7 b8 n');
  assert.equal(c.promotion, 'cavalier');
  assert.equal(p.pieceEn('b8').type, 'cavalier');
});

test('nulles : matériel et répétition', () => {
  assert.equal(new Partie('4k3/8/8/8/8/8/8/4K3 w - - 0 1').statut().type, 'materiel');
  const p = new Partie();
  for (let i = 0; i < 2; i++) jouer(p, 'g1 f3', 'g8 f6', 'f3 g1', 'f6 g8');
  assert.equal(p.statut().type, 'repetition');
});

// ------------------------------------------------ l'animation ne touche jamais à la partie

class FausseScene {
  constructor(mode) { this.mode = mode; this.reflet = null; }
  animer(coup, duel) {
    if (!duel || this.mode === 'complet') return new Promise((r) => setTimeout(r, 1));
    return new Promise((r) => { this.fin = r; });
  }
  passer() { this.fin?.(); }
  synchroniser(p) { this.reflet = p; }
}

const COUPS = ['e2 e4', 'd7 d5', 'e4 d5', 'd8 d5', 'b1 c3', 'd5 g2', 'f1 g2', 'c8 h3', 'g2 b7', 'h3 f1', 'b7 a8', 'f1 e2', 'd1 e2']
  .map((c) => { const [de, vers] = c.split(' '); return { de, vers }; });

async function derouler(mode) {
  const partie = new Partie();
  const scene = new FausseScene(mode);
  const c = new Controleur(partie, scene, { animations: mode !== 'sans' });
  const fens = [];
  for (const coup of COUPS) {
    const promesse = c.jouer(coup);
    const pendant = partie.fen;
    assert.equal(await c.jouer({ de: 'a2', vers: 'a3' }), null, 'aucun coup pendant une animation');
    if (mode === 'passe') c.passer();
    assert.ok(await promesse);
    assert.equal(partie.fen, pendant, 'la fin de l’animation ne change rien');
    assert.deepEqual(scene.reflet, partie.plateau());
    fens.push(partie.fen);
  }
  return fens;
}

test('duel complet, passé ou désactivé : parties identiques', async () => {
  const complet = await derouler('complet');
  assert.deepEqual(await derouler('passe'), complet);
  assert.deepEqual(await derouler('sans'), complet);
});

test('annuler pendant un duel', async () => {
  const partie = new Partie('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1');
  const avant = partie.fen;
  const scene = new FausseScene('passe');
  const c = new Controleur(partie, scene);
  const promesse = c.jouer({ de: 'e4', vers: 'd5' });
  c.modifier((p) => p.annuler());
  await promesse;
  assert.equal(partie.fen, avant);
  assert.deepEqual(scene.reflet, partie.plateau());
  assert.equal(c.occupe, false);
});
