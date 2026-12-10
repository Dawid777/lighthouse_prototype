import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

// Separate prototypes, one build: the customer web app at /, the iOS app at /ios/, and the internal consoles at
// /compliance/ and /support/, the Home dashboard variants at /home-lab/, and the iOS tab iterations at /ios-lab/.
export default defineConfig({
  plugins: [react()],
  base: '/',
  build: {
    rollupOptions: {
      input: {
        app: resolve(__dirname, 'index.html'),
        compliance: resolve(__dirname, 'compliance/index.html'),
        support: resolve(__dirname, 'support/index.html'),
        ios: resolve(__dirname, 'ios/index.html'),
        'home-lab': resolve(__dirname, 'home-lab/index.html'),
        'ios-lab': resolve(__dirname, 'ios-lab/index.html'),
      },
    },
  },
});
