import { defineConfig } from 'vite';
import { supabaseLocal } from './outils/base-locale.js';

export default defineConfig({
  base: './', // chemins relatifs : fonctionne sous n'importe quel dépôt GitHub Pages
  plugins: [supabaseLocal()],
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: { input: { jeu: 'index.html', galerie: 'galerie.html' } },
  },
});
