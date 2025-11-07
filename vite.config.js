import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { join } from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  base: './',
  root: join(process.cwd(), 'renderer', 'src'),
  publicDir: join(process.cwd(), 'renderer', 'public'),
  build: {
    outDir: join(process.cwd(), 'build'),
    emptyOutDir: true,
    sourcemap: true,
    rollupOptions: {
      input: {
        index: join(process.cwd(), 'renderer', 'src', 'index.jsx')
      }
    }
  },
  resolve: {
    alias: {
      '@': join(process.cwd(), 'renderer', 'src')
    }
  },
  server: {
    port: 5173
  }
});