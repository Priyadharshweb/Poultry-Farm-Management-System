import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The Spring Boot backend only allows CORS from http://localhost:5173 and :3000,
// so the dev server is pinned to 5173 (it fails loudly instead of silently moving to 5174).
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
  preview: { port: 5173, strictPort: true },
});
