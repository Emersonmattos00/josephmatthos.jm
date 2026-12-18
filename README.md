# Joseph Matthes Música

Site oficial do artista **Joseph Matthes** — hip hop poético. Catálogo de faixas e álbuns, player, favoritos, loja oficial e painel do artista com CRUD completo.

## Stack

- [React 18](https://react.dev/) + [Vite 6](https://vite.dev/)
- [Tailwind CSS 3](https://tailwindcss.com/) + lucide-react (ícones)
- Persistência local via `localStorage` (sem backend nesta versão)

## Como rodar

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # produção em dist/
npm run preview  # serve o build na porta 3000
```

## Funcionalidades

### Site público
- **Login** (demonstração): validação de e-mail real; sessão persiste após F5.
- **Início**: hero com estatísticas reais do catálogo, álbuns clicáveis (abrem o detalhe), faixas em destaque conforme flag **Destaque** do painel (fallback: mais ouvidas) e botão "Ouvir agora" que toca de verdade.
- **Faixas**: busca sem acentuação obrigatória ("albuns" encontra "Álbuns"), contador de resultados, limpar busca, ordenação por coluna.
- **Álbuns**: grade + **detalhe do álbum** com capa, descrição, ano, faixas na **ordem cadastrada** e "Tocar álbum".
- **Favoritos**: lista com duração total e "Tocar favoritas"; CTA para explorar quando vazio.
- **Loja**: produtos com descrição/categoria/preço formatado (Intl), alertas de estoque baixo, estado "Esgotado", compra que **gera pedido e baixa estoque**.
- **Player** (barra inferior estilo Spotify): play/pause, próxima/anterior, progresso clicável e via teclado (setas), auto-avanço de faixa, contagem de plays. Toca **MP3 real** quando a faixa tem endereço de áudio; sem áudio, avança de forma simulada a partir da duração cadastrada.

### Painel do artista
- **Resumo**: todas as métricas calculadas do estado real (antes havia números fixos no código) + alertas de estoque baixo.
- **Site**: configuração de textos/banners com validação, descartar alterações e feedback com toast.
- **Faixas / Álbuns / Produtos**: CRUD completo com modais Novo/Editar (modelo do painel original): título, álbum com "Sem álbum (single)", **endereço do áudio (MP3)**, capa, **duração em segundos**, **ordem no álbum**, descrição, categoria, preço, estoque e flags **Destaque**/**Publicado**.
- **Publicado/Rascunho**: conteúdo não publicado aparece no painel (badge "Rascunho") e fica **oculto do site público**.
- **Pedidos**: compras da loja aparecem automaticamente com status **Processando → Enviado → Entregue** (botão "Avançar status").

### Qualidade
- Acessibilidade: `aria-label` em todos os botões de ícone, `aria-current` na navegação, labels associados (`htmlFor`), foco visível global, slider do player operável por teclado, `aria-live` nos toasts e respeito a `prefers-reduced-motion`.
- Responsivo: sidebar fixa no desktop; no mobile, barra superior + gaveta (fecha com Esc/overlay).
- Sem dependências além de React, lucide-react e Tailwind.

## Estrutura

```
src/
  App.jsx                  # estado global, engine do player, CRUD e compras
  components/
    Layout.jsx             # shell responsivo (sidebar/drawer)
    Login.jsx              # entrada com validação
    Home.jsx  TracksPage.jsx  AlbumsPage.jsx  FavoritesPage.jsx  StorePage.jsx
    AdminPanel.jsx         # painel com abas, CRUD e modais
    PlayerBar.jsx          # player fixo (MP3 real ou simulado)
    TrackTable.jsx         # tabela de faixas compartilhada (ordenação/estados vazios)
    Toast.jsx              # notificações com aria-live
  hooks/useLocalStorage.js # estado persistido com prefixo de versão
  utils/format.js          # moeda, duração, datas, busca sem acentos, placeholder de capa
  data/mockData.js         # catálogo inicial (modelo do painel)
```

## Armazenamento (localStorage)

Chaves com prefixo `jm-musica:v2:` — `session`, `favorites`, `config`, `tracks`, `albums`, `products`, `orders`. Para zerar a demo: limpe as chaves `jm-musica:v2:*` do navegador.

> Alterar dados nos componentes `useState` padrão de `App.jsx` (via `useLocalStorage`). Não alterar a estrutura sem trocar o prefixo de versão.

## Próximos passos sugeridos

- Backend real (autenticação, storage de áudio/capa e pedidos) — o modelo de dados já espelha o painel original.
- Upload de MP3/capa em vez de URL externa.
- Testes automatizados (Vitest + Testing Library) sobre `TrackTable`, `AdminPanel` e o engine do player.
