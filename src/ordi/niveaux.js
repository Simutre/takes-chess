// Du plus faible au plus fort. Chaque niveau porte le nom d'une pièce.
export const NIVEAUX = [
  { piece: 'pion', nom: 'Pion', force: 'Débutant', reglage: { profondeur: 1, flou: 160, etourderie: 0.3 } },
  { piece: 'cavalier', nom: 'Cavalier', force: 'Facile', reglage: { profondeur: 2, flou: 90, etourderie: 0.08 } },
  { piece: 'fou', nom: 'Fou', force: 'Moyen', reglage: { profondeur: 3, flou: 40 } },
  { piece: 'tour', nom: 'Tour', force: 'Difficile', reglage: { profondeur: 5, temps: 900 } },
  { piece: 'dame', nom: 'Dame', force: 'Expert', reglage: { temps: 1800 } },
];
