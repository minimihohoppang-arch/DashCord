import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative asset paths allow the same bundle to work locally and on GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [react()],
});
