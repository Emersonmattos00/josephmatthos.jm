# Relatório — Rádio Joseph Matthos (v2.6.0)

Data: 23/12/2026. Pedido: "Crie a rádio Joseph Matthos com embaralhando de
todas as músicas disponíveis 408 músicas para assinantes premium".

## 1. Número real da rotação

O catálogo atual tem **406 faixas publicadas com áudio** (433 no total · 27
simuladas sem MP3), conferido por script em `src/data/mockData.js` — não 408.
O número NÃO foi fixado no código: a rotação é **dinâmica** (consulta as
faixas publicadas com áudio existentes no momento), então sobe sozinha quando
novas faixas ganharem MP3.

## 2. O que foi entregue

### Backend (`server/`)

| Item | Arquivo |
| --- | --- |
| `GET /api/radio` — sequência embaralhada de todas as faixas publicadas com `audio_key`, Fisher-Yates puro | `server/routes/radio.js` (novo) |
| Registro da rota + log de inicialização | `server/index.js` |
| Regra de acesso (seção 21): assinatura ativa recalculada NO SERVIDOR (`status='active' AND expires_at > NOW()`) ou papel `admin`; visitante 401; sem plano 403 `PREMIUM_REQUIRED` | `server/routes/radio.js` |
| Cada toque continua autorizado individualmente por `/api/stream/:id` (URL assinada R2, 60 s, Range) — a rádio não emite mídia, só a ordem | existente, sem mudança |
| Testes: visitante 401 · logado sem assinatura 403 · webhook ativa `monthly` → 200 sem repetição · mesma rotação em ordens diferentes | `scripts/test-server.mjs` |

### Frontend (`src/`)

| Item | Arquivo |
| --- | --- |
| Cliente `api.radio()` | `src/lib/api.js` |
| Página da rádio: selo NO AR, faixa no ar, "A seguir na rotação" (5 próximas com capas), Pausar/Próxima, Nova sequência, Sair; cartões de acesso (visitante → Entrar; sem plano → oferta de planos) | `src/components/RadioPage.jsx` (novo) |
| Estado da rádio + `startRadio`/`stopRadio`/`reshuffleRadio`, interseção servidor↔catálogo local, próxima/anterior/fim-de-faixa seguindo a rotação, reshuffle automático no fim do ciclo, `hasNext` sempre verdadeiro na rádio, logout encerra a rádio | `src/App.jsx` |
| Item **Rádio** no menu (ícone de rádio) | `src/components/Layout.jsx` |

## 3. Decisões de arquitetura

1. **Premium = assinatura ativa** — os planos reais são
   `monthly/quarterly/semiannual/annual` (nenhum se chama "premium"); o selo
   premium do projeto já é a assinatura ativa validada no servidor, e foi
   essa regra aplicada (aluguéis são por faixa e não dão acesso à rádio).
2. **Shuffle no servidor para assinantes, reshuffle local nos ciclos
   seguintes** — a rotação inicial vem do servidor; ao completar o ciclo o
   front reembaralha a MESMA rotação localmente (a autorização de cada toque
   continua sendo do `/api/stream`, então não há risco de acesso).
3. **Modo demonstração sem API** — coerente com o híbrido do projeto: sem
   API no ar, a rádio toca o catálogo embutido com o aviso "demonstração"
   visível; com API, é exclusiva de assinantes. Zero regressão.
4. **Radio ignora repeat-one** — estação de rádio é contínua por natureza;
   o modo de repetição do usuário volta a valer ao sair da rádio.

## 4. Validação executada aqui

- `npx vite build` OK (1.595 módulos).
- Servidor local (`vite preview` + Chromium real): página Rádio carrega com
  "406 faixas com áudio"; **Iniciar a rádio** toca faixa 1/406 com áudio real
  (progresso avançando, "áudio real" no PlayerBar); **Próxima** avançou
  1→2→3 com faixas e álbuns diferentes; **Nova sequência** voltou a 1/406 com
  outra faixa; **Sair da rádio** mostra o aviso e desliga a rotação. Zero
  erros de console em todo o fluxo.
- `node --check` nos 3 arquivos de servidor alterados.

## 5. Validação que depende do seu ambiente (com Neon no ar)

`cd server && npm start` + `npm run test:server` com
`PAYMENT_WEBHOOK_SECRET` e `JM_TEST_EMAIL`/`JM_TEST_PASSWORD` definidos
executam os 4 novos casos da rádio (401/403/200 sem repetição/shuffle real).
Sem esses dados aqui (sandbox sem credenciais Neon), os casos rodam no seu
ambiente — o relatório da Fase 3 (v2.5.0) tinha 26/26 verificações OK e a
rádio acrescenta as suas.

## 6. Como promover um assinante para testar

- Painel de teste: `npm run pay:confirm -- subscription --email SEU_EMAIL --plan monthly`
  (assina o webhook de teste que ativa a assinatura no banco), ou
- Gateway real em produção: o webhook do pagamento ativa sozinho.
