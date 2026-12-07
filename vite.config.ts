import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    proxy: {
      '/omsu-schedule-api': {
        target: 'https://eservice.omsu.ru',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/omsu-schedule-api/, '/schedule/backend'),
      },
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
});
