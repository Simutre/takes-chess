// Demande un coup à l'ordinateur, sans bloquer la page.
import { NIVEAUX } from './niveaux.js';

let travailleur = null;
let numero = 0;
const attentes = new Map();

function echouer(e) {
  travailleur?.terminate();
  travailleur = null;
  for (const { rejeter } of attentes.values()) rejeter(e);
  attentes.clear();
}

/** depart : position initiale (FEN) ; coups : toute la partie en notation d'échange. */
export function reflechir(depart, coups, niveau) {
  if (!travailleur) {
    travailleur = new Worker(new URL('./travailleur.js', import.meta.url), { type: 'module' });
    travailleur.onmessage = ({ data }) => { attentes.get(data.id)?.tenir(data.coup); attentes.delete(data.id); };
    travailleur.onerror = echouer;
  }
  return new Promise((tenir, rejeter) => {
    const id = ++numero;
    attentes.set(id, { tenir, rejeter });
    travailleur.postMessage({ id, depart, coups, reglage: NIVEAUX[niveau].reglage });
  });
}

/** Abandonne le calcul en cours (partie quittée, coup annulé). */
export function oublier() {
  if (attentes.size) echouer(new Error('oublié'));
}
