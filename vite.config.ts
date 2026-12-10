import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': new URL('./src', import.meta.url).pathname } },
  // Dev: forward API calls to the local server (npm run server).
  server: { proxy: { '/api': process.env.API_PROXY_TARGET ?? 'http://localhost:3001' } },
  test: { environment: 'node' },
});
