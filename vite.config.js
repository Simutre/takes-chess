import { defineConfig } from 'vite';
import { supabaseLocal } from './outils/base-locale.js';
import { EN } from './src/anglais.js';

// Version à envoyer aux portails de jeux : page en anglais dès le premier affichage.
const pagePortail = {
  name: 'page-portail',
  transformIndexHtml: (h) => h.replace('lang="fr"', 'lang="en"').replace('Mise en place des pièces…', 'Setting up the pieces…')
    .replace(/(<title>|<meta name="description" content=")([^<"]*)/g, (_, a, x) => a + (EN[x] ?? 'A 3D chess game where every capture becomes a duel.')),
};

export default defineConfig(({ mode }) => ({
  base: './', // chemins relatifs : fonctionne sous n'importe quel dépôt GitHub Pages
  plugins: [supabaseLocal(), mode === 'portail' && pagePortail],
  build: {
    outDir: mode === 'portail' ? 'dist-portail' : 'dist',
    chunkSizeWarningLimit: 900,
    rollupOptions: { input: { jeu: 'index.html', galerie: 'galerie.html' } },
  },
}));
