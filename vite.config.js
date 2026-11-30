import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

// Separate prototypes, one build: the customer web app at /, and the internal consoles at /compliance/ and /support/.
// (The iOS app prototype joins as /ios/.)
export default defineConfig({
  plugins: [react()],
  base: '/',
  build: {
    rollupOptions: {
      input: {
        app: resolve(__dirname, 'index.html'),
        compliance: resolve(__dirname, 'compliance/index.html'),
        support: resolve(__dirname, 'support/index.html'),
      },
    },
  },
});
