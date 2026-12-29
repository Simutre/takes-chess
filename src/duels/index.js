// Registre : tout fichier « attaquant-victime.js » de ce dossier est pris en compte seul.
import defaut from './defaut.js';

const fichiers = import.meta.glob('./*-*.js', { eager: true, import: 'default' });
export const DUELS = Object.fromEntries(Object.values(fichiers).map((d) => [d.id, d]));

export const trouverDuel = (attaquant, victime) => DUELS[`${attaquant}-${victime}`] ?? defaut;
