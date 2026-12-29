// Langue de l'interface. Le jeu est écrit en français ; l'anglais est un dictionnaire dont la clé est le texte français.
import { EN } from './anglais.js';

const CLE = 'takes-langue';
const dansPage = typeof document !== 'undefined';
/** Version destinée aux portails de jeux : npm run portail */
export const PORTAIL = import.meta.env?.MODE === 'portail';

function choisie() {
  if (!dansPage) return 'fr';
  try { const l = localStorage.getItem(CLE); if (l === 'fr' || l === 'en') return l; } catch { /* stockage refusé */ }
  return navigator.language?.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

export const langue = choisie();

/** Traduit un texte ; {x} est remplacé par valeurs.x. */
export function t(texte, valeurs) {
  const s = langue === 'en' ? EN[texte] ?? texte : texte;
  return valeurs ? s.replace(/\{(\w+)\}/g, (_, k) => valeurs[k]) : s;
}

export function changerLangue() {
  try { localStorage.setItem(CLE, langue === 'fr' ? 'en' : 'fr'); } catch { return; }
  location.reload();
}

function traduirePage() {
  document.documentElement.lang = langue;
  document.title = t(document.title);
  const marche = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (marche.nextNode()) {
    const n = marche.currentNode, propre = n.data.trim();
    if (propre && propre in EN) n.data = n.data.replace(propre, () => EN[propre]);
  }
  for (const e of document.querySelectorAll('[aria-label]')) e.ariaLabel = t(e.ariaLabel);
}

if (dansPage) {
  if (langue === 'en') traduirePage();
  const b = document.getElementById('langue');
  if (b) { b.textContent = langue === 'fr' ? 'English' : 'Français'; b.lang = langue === 'fr' ? 'en' : 'fr'; b.onclick = changerLangue; }
  // Les portails de jeux n'acceptent pas les liens sortants : les crédits restent, en texte.
  if (PORTAIL) for (const a of document.querySelectorAll('.credits a')) a.replaceWith(`${a.textContent} (${a.href.replace('https://', '')})`);
}
