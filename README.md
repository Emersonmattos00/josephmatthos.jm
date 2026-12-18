# Joseph Matthos Música

Site oficial do artista **Joseph Matthos** — catálogo de faixas e álbuns com player
de música, favoritos, loja oficial e painel administrativo, tudo em uma SPA
React + Vite + Tailwind CSS.

Versão 1.1.0 — resultado da **auditoria completa** do código original: todos os
bugs encontrados foram corrigidos e as melhorias abaixo foram implementadas.

## Como rodar

```bash
npm install
npm run dev      # desenvolvimento (http://localhost:5173)
npm run build    # produção (gera dist/)
npm run preview  # serve o build de produção
```

> Ambiente de demonstração: a autenticação e as compras são simuladas e
> **nenhum dado é enviado a servidores** — tudo fica no `localStorage`
> (chaves com prefixo `jm-musica:v2:`).

## Funcionalidades

- **Login** com validação de e-mail real + botões sociais simulados.
- **Player estilo Spotify** (barra fixa no rodapé):
  - progresso no topo (parte tocada branca), controles à esquerda
    (aleatório, anterior, play/pause, próxima, repetir), capa, título/álbum,
    tempo atual/total;
  - fila de reprodução, volume com mudo e fechar;
  - se a faixa tiver **Endereço do áudio (MP3)** cadastrado no painel, toca o
    arquivo real; sem áudio, o tempo é simulado (1 s por segundo) a partir da
    duração cadastrada;
  - **cada faixa tocada incrementa o contador de plays** de verdade.
- **Faixas** com busca sem acentuação/caixa ("verdade" encontra "Verdade").
- **Álbuns** em grade + página de detalhe com faixas filtradas e "Tocar álbum".
- **Favoritos** persistidos por navegador (coração nas tabelas de faixas).
- **Loja** com fluxo de compra funcional: estoque decrementa, pedido é
  registrado (aparece em "Seus pedidos" e no painel) e feedback via toast.
- **Painel administrativo**:
  - estatísticas **calculadas dos dados reais** (reproduções, faixas,
    favoritos, pedidos, receita, estoque baixo);
  - abas **Faixas / Álbuns / Produtos** com CRUD completo (adicionar, editar,
    excluir com confirmação) e validação de campos;
  - aba **Pedidos** com atualização de status e exclusão;
  - aba **Site** para editar nome do artista, banner, textos e rodapé.
- **Responsivo**: sidebar no desktop e gaveta (drawer) com overlay no mobile;
  tabelas com rolagem horizontal; player compacto no mobile.
- **Acessibilidade**: aria-labels nos botões de ícone, `aria-pressed` nos
  alternadores, `aria-current` na navegação, `aria-sort` nas colunas, slider
  do progresso operável por teclado (setas), toasts com `aria-live`,
  foco visível e suporte a `prefers-reduced-motion`.

## Estrutura

```
src/
  App.jsx               # estado central, player, CRUD e navegação
  components/
    Layout.jsx          # sidebar desktop + drawer mobile
    Login.jsx           # autenticação simulada com validação
    Home.jsx            # hero, destaque, álbuns, sobre
    TracksPage.jsx      # catálogo com busca
    AlbumsPage.jsx      # grade + detalhe do álbum
    FavoritesPage.jsx   # favoritos persistidos
    StorePage.jsx       # loja com fluxo de compra
    AdminPanel.jsx      # estatísticas + CRUD + conteúdo do site
    TrackTable.jsx      # tabela única de faixas (antes: 3 duplicadas)
    PlayerBar.jsx       # barra do player estilo Spotify
    Toast.jsx           # notificações com aria-live
  hooks/
    useLocalStorage.js  # estado persistido (sobrevive ao F5)
  utils/
    format.js           # moeda, duração, datas, busca normalizada
  data/
    mockData.js         # catálogo inicial (álbuns, faixas, produtos, site)
```

## Autor

© Emerson José de Mello Mattos — Joseph Matthos. Todos os direitos reservados.
