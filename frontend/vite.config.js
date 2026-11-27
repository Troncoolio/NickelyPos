import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Puerto fijo 3000 tanto en desarrollo (npm run dev) como en el modo
// que usa el auto-arranque (npm run preview, sirve la carpeta dist/).
export default defineConfig({
  plugins: [react()],
  server: { port: 3000, strictPort: true },
  preview: { port: 3000, strictPort: true },
});
