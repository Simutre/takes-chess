// Fait jouer chaque niveau contre le suivant : node outils/tournoi.js <niveau faible 0-3> <parties>
import { Chess } from 'chess.js';
import { Moteur } from '../src/ordi/moteur.js';
import { NIVEAUX } from '../src/ordi/niveaux.js';

const faible = Number(process.argv[2] ?? 0), parties = Number(process.argv[3] ?? 10);
const vite = (r) => ({ ...r, temps: Math.min(r.temps ?? 1000, 1800) / 12 }); // temps réduit, même rapport entre niveaux
const depart = new Chess().fen();
const score = { fort: 0, faible: 0, nulle: 0 };
let plusLong = 0;
for (let g = 0; g < parties; g++) {
  const c = new Chess(), joues = [];
  // deux coups au hasard pour varier les ouvertures
  while (joues.length < 2) { const v = c.moves({ verbose: true }), m = v[Math.floor(Math.random() * v.length)]; c.move(m); joues.push(m.from + m.to); }
  while (!c.isGameOver() && joues.length < 240) {
    const n = (c.turn() === 'w') === (g % 2 === 0) ? faible + 1 : faible;
    const m = new Moteur(depart);
    for (const u of joues) m.jouerUci(u);
    const t = performance.now();
    const u = m.choisir(vite(NIVEAUX[n].reglage));
    plusLong = Math.max(plusLong, performance.now() - t);
    c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    joues.push(u);
  }
  if (!c.isCheckmate()) score.nulle++;
  else score[(c.turn() === 'b') === (g % 2 === 0) ? 'fort' : 'faible']++;
}
console.log(`${NIVEAUX[faible + 1].nom} contre ${NIVEAUX[faible].nom} : ${score.fort} gagnées, ${score.nulle} nulles, ${score.faible} perdues ; coup le plus long ${Math.round(plusLong)} ms`);
