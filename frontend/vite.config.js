import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const BACKEND = 'http://127.0.0.1:4000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Same job as web-server/server.js in Docker: pass API calls and WebSockets to the API
    proxy: {
      '/api': BACKEND,
      '/ws': { target: BACKEND, ws: true },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.js', 'web-server/**/*.test.js'],
    coverage: {
      include: ['src/utils/**/*.js', 'src/models/**/*.js', 'web-server/server.js'],
      exclude: ['**/*.test.js'],
      reporter: ['text', 'json-summary', 'html'],
    },
  },
});
