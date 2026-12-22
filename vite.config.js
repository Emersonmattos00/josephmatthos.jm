import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Servidor na porta 3000 (padrão do ambiente de preview).
// allowedHosts restrito: libera apenas localhost e os hosts usados pelo
// preview do sandbox e pelos domínios da Vercel (recomendação da auditoria;
// antes aceitava qualquer host). Em produção a Vercel serve o dist estático,
// então isto só afeta npm run dev / npm run preview.
const ALLOWED_HOSTS = ['localhost', '127.0.0.1', '.space-z.ai', '.vercel.app'];

// Proxy /api → API Node (server/index.js, Fase 2). MESMA ORIGEM no dev:
// o navegador fala com :3000 e o Vite repassa para a API — sem CORS e com
// cookies do Better Auth funcionando naturalmente (sessão por cookie).
// O redirecionamento 302 de /api/stream/:id (URL assinada do R2) também
// atravessa o proxy: o elemento <audio> segue o Location absoluto do R2.
// Alvo configurável por API_PROXY_TARGET (padrão http://localhost:8787).
const API_TARGET = process.env.API_PROXY_TARGET || 'http://localhost:8787';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: ALLOWED_HOSTS,
    proxy: {
      '/api': {
        target: API_TARGET,
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: ALLOWED_HOSTS,
    proxy: {
      '/api': {
        target: API_TARGET,
        changeOrigin: true,
      },
    },
  },
});
