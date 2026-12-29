# Takes

Un jeu d'échecs en 3D où chaque prise devient un duel : 30 animations, une par couple attaquant / victime.

**Jouer : https://simutre.github.io/takes-chess/**

- Contre l'ordinateur (cinq niveaux), à deux sur le même écran, ou en ligne avec un lien d'invitation
- Règles complètes des échecs
- Galerie pour revoir chaque duel

## Développement

```
npm install
npm run dev
npm test
npm run build
```

Sans projet Supabase configuré dans `src/enligne/config.js`, le serveur de développement utilise une base locale.
La base en ligne se crée avec `supabase/schema.sql`.

Le site publié est le contenu de `dist`, sur la branche `gh-pages`.

Sources des sons, polices et bibliothèques : [CREDITS.md](CREDITS.md).