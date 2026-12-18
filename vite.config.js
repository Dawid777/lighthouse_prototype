import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'node:path';

// Separate prototypes, one build: the customer web app at / (Lighthouse 2.0, after the Gen Z direction; Lighthouse 1.0 at /v1/,
// frozen in src-v1/, which the iOS app, the consoles and the labs keep using), the iOS app at /ios/, and the internal consoles at
// /compliance/ and /support/, the Home dashboard variants at /home-lab/, and the iOS tab iterations at /ios-lab/.
// /ios-2/ is the iOS app, version 2 (Dec 16, 2026): a phone-first app of its own in src/mobile/, on the same data as the web app.
// /desktop/ is that app for a computer (Dec 16, 2026): the same screens with a Sidebar, columns and side panels (src/mobile/desktop.css).
export default defineConfig({
  plugins: [react()],
  base: '/',
  build: {
    rollupOptions: {
      input: {
        app: resolve(__dirname, 'index.html'),
        v1: resolve(__dirname, 'v1/index.html'),
        compliance: resolve(__dirname, 'compliance/index.html'),
        support: resolve(__dirname, 'support/index.html'),
        ios: resolve(__dirname, 'ios/index.html'),
        'ios-2': resolve(__dirname, 'ios-2/index.html'),
        desktop: resolve(__dirname, 'desktop/index.html'),
        'ios-3': resolve(__dirname, 'ios-3/index.html'),
        'ios-4': resolve(__dirname, 'ios-4/index.html'),
        'ios-5': resolve(__dirname, 'ios-5/index.html'),
        'ios-6': resolve(__dirname, 'ios-6/index.html'),
        'ios-7': resolve(__dirname, 'ios-7/index.html'),
        'ios-8': resolve(__dirname, 'ios-8/index.html'),
        'ios-9': resolve(__dirname, 'ios-9/index.html'),
        'ios-12': resolve(__dirname, 'ios-12/index.html'),
        'ios-13': resolve(__dirname, 'ios-13/index.html'),
        'ios-14': resolve(__dirname, 'ios-14/index.html'),
        'ios-15': resolve(__dirname, 'ios-15/index.html'),
        'home-lab': resolve(__dirname, 'home-lab/index.html'),
        'ios-lab': resolve(__dirname, 'ios-lab/index.html'),
      },
    },
  },
});
