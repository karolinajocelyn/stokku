import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // Saat "npm run dev", request /api diteruskan ke gateway Docker di http://localhost
  server: { proxy: { '/api': 'http://localhost' } },
});
