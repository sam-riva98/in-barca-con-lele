import { defineConfig } from 'vite';

// base './' così la build funziona anche aperta da una sottocartella o da hosting statico.
export default defineConfig({
  base: './',
  server: { port: 5173, open: false },
});
