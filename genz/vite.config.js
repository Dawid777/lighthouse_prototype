import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The Lighthouse Gen Z prototype: a standalone app with its own Vercel project (root directory genz/).
export default defineConfig({ plugins: [react()], base: '/' });
