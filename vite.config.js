import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Servidor na porta 3000 (padrão do ambiente de preview).
// allowedHosts restrito: libera apenas localhost e os hosts usados pelo
// preview do sandbox e pelos domínios da Vercel (recomendação da auditoria;
// antes aceitava qualquer host). Em produção a Vercel serve o dist estático,
// então isto só afeta npm run dev / npm run preview.
const ALLOWED_HOSTS = ['localhost', '127.0.0.1', '.space-z.ai', '.vercel.app'];

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: ALLOWED_HOSTS,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: ALLOWED_HOSTS,
  },
});
