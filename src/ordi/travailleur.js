// Le calcul tourne à part, pour que les animations restent fluides.
import { Moteur } from './moteur.js';

onmessage = ({ data: { id, depart, coups, reglage } }) => {
  const m = new Moteur(depart);
  for (const u of coups) m.jouerUci(u); // toute la partie : le moteur voit ainsi les répétitions
  postMessage({ id, coup: m.choisir(reglage) });
};
