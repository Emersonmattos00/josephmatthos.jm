import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Servidor na porta 3000 (padrão do ambiente de preview) e host liberado
// para acesso via gateway — antes o dev server só respondia em localhost.
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: true,
  },
});
