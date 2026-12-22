import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/ui-directory/',
  plugins: [react()],
  build: { outDir: '../public/ui-directory', emptyOutDir: true },
});
