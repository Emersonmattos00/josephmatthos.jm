# Relatório — Playlists do usuário (v2.7.0)

Data: 23/12/2026. Pedido: "Criação de playlist. Sistema parecido com
favoritos. Mas com opção de criar e excluir e editar playlist e outras
melhorias".

## 1. O que existia

A rota `server/routes/playlists.js` tinha CRUD parcial (listar sem faixas,
criar, adicionar/remover faixa, excluir) e o frontend não tinha NENHUMA
interface: o menu não exibia playlists e o schema
(`playlists` + `playlist_tracks`, posições únicas) estava pronto no Neon.

## 2. Entregue nesta versão

### Backend (`server/routes/playlists.js` reescrito)

| Método / rota | O que faz |
| --- | --- |
| `GET /api/playlists` | lista com as FAIXAS ordenadas por posição (antes só contagem) |
| `POST /api/playlists` | cria (nome 1–100, trim) |
| `PATCH /api/playlists/:id` | RENOMEAR (novo) |
| `PUT /api/playlists/:id/tracks` | define a ORDEM COMPLETA (novo; valida duplicados e existência no catálogo) |
| `POST /api/playlists/:id/tracks` | adiciona ao fim; já presente → move ao fim; re-numera 1..n em transação |
| `DELETE /api/playlists/:id/tracks/:trackId` | remove + re-numera (novo, em transação) |
| `DELETE /api/playlists/:id` | exclui (faixas caem por CASCADE) |

Escopo de dono (`user_id` da sessão) em TODAS as operações — seção 21.

### Frontend

| Item | Arquivo |
| --- | --- |
| Página Playlists: lista (cards com Tocar/Editar/Excluir), criação inline, renomear inline, exclusão com confirmação, EDITOR com setas ↑/↓, remoção por faixa, "Tocar playlist" | `src/components/PlaylistsPage.jsx` (novo) |
| Seletor "Adicionar à playlist" com aviso "já está" + criar-e-adicionar em um passo | `src/components/PlaylistPicker.jsx` (novo) |
| Ícone de lista ao lado do coração nas tabelas de faixas (prop `onAddToPlaylist`, opcional) | `src/components/TrackTable.jsx` |
| Encaminhamento da nova ação para Início, Faixas, Álbuns e Favoritos | os 4 componentes de página |
| Estado híbrido `playlists` (`jm-musica:v2:playlists`), fila de reprodução de playlist, sincronização ao entrar (união por nome, espelho do bloco de favoritos), poda de órfãos, logout limpa contexto | `src/App.jsx` |
| Cliente: `playlists`, `createPlaylist`, `renamePlaylist`, `setPlaylistTracks`, `addToPlaylist`, `removeFromPlaylist`, `deletePlaylist` | `src/lib/api.js` |
| Item **Playlists** no menu | `src/components/Layout.jsx` |

## 3. Decisões de arquitetura

1. **Prioridade de fila no player: RÁDIO → PLAYLIST → catálogo.** Cada
   contexto substitui o anterior sem toast (troca silenciosa); dentro da
   playlist, shuffle/repeat do player seguem valendo.
2. **Id local `local-…` → id numérico do servidor**: criar devolve o objeto
   local; quando o servidor confirma, o id é trocado preservando as faixas,
   que são reenviadas ao servidor. Nada se perde se a API cair no meio.
3. **Sincronização une POR NOME** (união de faixas, ordem do servidor
   primeiro) — o mesmo espírito do bloco de favoritos: nada é apagado em
   silêncio; remoções são sempre explícitas do usuário.
4. **PUT da ordem completa** em vez de trocas unitárias: uma chamada
   autoritativa, transacional, sem buracos de posição.

## 4. Validação executada aqui (build real + Chromium)

- Criar playlist → card com Tocar (desabilitado vazia)/Editar/Excluir.
- Adicionar 3 faixas pelo seletor (toast "Faixa adicionada à playlist.").
- Reordenar com seta ↑ (ordem mudou e as bordas desabilitam corretamente).
- Tocar playlist → selo "NA FILA"; NEXT seguiu A ORDEM DA PLAYLIST
  (Ser Não Ser → Ninguém → 20 Conquistar) e o botão Próxima desabilitou no
  fim da fila (repeat off) — comportamento honesto de fila.
- Renomear → "Treino Poético II" instantâneo.
- Excluir com confirmação → "0 playlists".
- `npx vite build` OK · `node --check` no servidor e nos testes.
- Um crash real foi encontrado E corrigido durante o teste (uso do objeto de
  contexto como array no indicador do player) — o ErrorBoundary da v1.1
  mostrou o cartão de recuperação em vez de tela preta; após o fix, todo o
  fluxo rodou sem erro de console.

## 5. Validação que depende do seu ambiente (Neon no ar)

`npm run test:server` com `JM_TEST_EMAIL`/`JM_TEST_PASSWORD` executa os 9
novos casos de playlists (401 visitante · criar · adicionar/listar ·
reordenar e conferir ordem · faixa inexistente 400 · renomear · remover
faixa · excluir · excluída não volta) além dos anteriores (fase 3 + rádio).
