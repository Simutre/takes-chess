import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { Moteur, enUci } from '../src/ordi/moteur.js';
import { NIVEAUX } from '../src/ordi/niveaux.js';

const DEPART = new Chess().fen();
const suite = (g) => () => { g = (g * 1103515245 + 12345) & 0x7fffffff; return g / 0x80000000; };

test('nombre de positions atteignables : valeurs de référence', () => {
  for (const [fen, n, attendu] of [
    [DEPART, 4, 197281],
    ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 3, 97862],
    ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 4, 43238],
    ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467],
  ]) assert.equal(new Moteur(fen).compter(n), attendu, fen);
});

test('mêmes coups légaux que chess.js sur des parties au hasard, et annulation exacte', () => {
  for (let g = 1; g <= 12; g++) {
    const c = new Chess(), m = new Moteur(DEPART), h = suite(g * 7919);
    for (let i = 0; i < 120 && !c.isGameOver(); i++) {
      const v = c.moves({ verbose: true }).map((x) => x.from + x.to + (x.promotion ?? ''));
      const avant = [...m.b, m.hA, m.hB, m.ep, m.roques].join();
      assert.deepEqual(m.coupsLegaux().map(enUci).sort(), [...v].sort(), c.fen());
      assert.equal([...m.b, m.hA, m.hB, m.ep, m.roques].join(), avant);
      const u = v[Math.floor(h() * v.length)];
      c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      m.jouerUci(u);
    }
  }
});

test('trouve les mats et prend une pièce offerte', () => {
  const dame = NIVEAUX[4].reglage;
  assert.equal(new Moteur('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1').choisir(dame), 'a1a8');
  assert.equal(new Moteur('k7/8/8/3q4/8/4N3/8/K7 w - - 0 1').choisir(NIVEAUX[3].reglage), 'e3d5');
  // mat en deux : 1.Dg8+ Txg8 2.Cf7#
  assert.equal(new Moteur('r6k/6pp/7N/8/2Q5/8/6PP/6K1 w - - 0 1').choisir(dame), 'c4g8');
});

test('rend toujours un coup légal, même coupé par le temps, et sans changer la position', () => {
  const m = new Moteur('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1');
  const avant = [...m.b, m.hA, m.hB, m.trait, m.pile.length].join();
  const u = m.choisir({ temps: 60 });
  assert.equal([...m.b, m.hA, m.hB, m.trait, m.pile.length].join(), avant);
  assert.ok(m.coupsLegaux().map(enUci).includes(u));
});

test('gagne la finale dame contre roi seul', () => {
  const c = new Chess('8/8/3k4/8/8/3K4/8/6Q1 w - - 0 1'), joues = [], depart = c.fen();
  while (!c.isGameOver() && joues.length < 60) {
    const m = new Moteur(depart);
    joues.forEach((u) => m.jouerUci(u));
    const u = m.choisir({ temps: 120 });
    c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    joues.push(u);
  }
  assert.ok(c.isCheckmate(), c.fen());
});
