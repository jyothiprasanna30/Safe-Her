import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the Vite dev server proxies API calls to Express, so the app is same-origin everywhere.
const api = process.env.VITE_API_PROXY || 'http://localhost:10000';
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { '/api': api, '/health': api } },
  build: { outDir: 'dist', sourcemap: false }
});
