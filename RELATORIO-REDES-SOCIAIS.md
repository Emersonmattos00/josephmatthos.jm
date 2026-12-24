# Relatório — Redes Sociais de Joseph Matthos (v2.8.2)

Data: 25/12/2026. Pedidos: (1) "gostaria de colocar as redes sociais de
joseph matthos na plataforma… redes sociais abaixo de ouvir agora e
explorar faixas, alinhado a esquerda"; (2) "deixe somente como está na
imagem em mais nenhum lugar, remova o flutuante lateral"; (3) "quero os
icones das redes sociais 28x28".

## 1. O que foi entregue

As **7 redes oficiais** enviadas pelo artista aparecem em **UM único lugar**:
no **hero da página inicial**, abaixo dos botões "Ouvir agora"/"Explorar
faixas" e das estatísticas, **alinhado à esquerda** — exatamente como na
imagem de referência. Com 28×28 px a fileira cabe em uma linha só no
celular; em telas muito estreitas o `flex-wrap` quebra em duas linhas sem
perder o alinhamento.

Na **v2.8.2** os círculos passaram de 40×40 para **28×28 px** (glifo 14 px,
mesma proporção), a pedido do artista. O **widget flutuante do canto
inferior direito foi removido** na v2.8.1 ("remova o flutuante lateral") —
as redes sociais não aparecem em nenhuma outra página ou posição do site.

Links (abrem em nova aba, `rel="noopener noreferrer"`):

Spotify (`/artist/6CoZAvrQxUxB0Gx5aAXZlo`) · YouTube (`@josephmatthos`) ·
Amazon Music (`/artists/B0H7Z173V1/joseph-matthos`) · Facebook
(`profile.php?id=61593112378384`) · TikTok (`@joseph.matthos`) · Apple Music
(`/joseph-matthos/6802310570`) · Audiomack (`/josephmatthos`).

## 2. Arquivos

| Arquivo | Mudança |
| --- | --- |
| `src/data/socialLinks.js` | **Novo** — fonte única dos links, nomes e cores. Para trocar/adicionar uma rede basta editar este arquivo |
| `src/components/SocialLinks.jsx` | **Novo** — glifos SVG oficiais (Simple Icons; "f" do Facebook em Font Awesome; Audiomack oficial v13) e a fileira do hero. Na v2.8.1 a variante "dock" e os tooltips foram retirados; na v2.8.2 os círculos ficaram **28×28 px** (`h-7 w-7`, glifo `w-3.5 h-3.5`) |
| `src/components/SocialDock.jsx` | Criado na v2.8.0 e **excluído na v2.8.1** (widget flutuante removido a pedido) |
| `src/components/Home.jsx` | Import + `<SocialLinks>` após as estatísticas do hero |
| `src/App.jsx` | Montagem do `SocialDock` (v2.8.0) **desfeita** na v2.8.1 |
| `package.json` | Versão 2.7.0 → 2.8.0 (redes sociais) → 2.8.1 (remoção do flutuante) → 2.8.2 (ícones 28×28) |

## 3. Decisões técnicas

- **Acessibilidade**: `aria-label` "Joseph Matthos no {rede}" em cada link,
  `aria-label` na navegação, anel de foco visível (roxo) para navegação por
  teclado.
- **Glifos**: círculos com a cor da marca e símbolo em branco, **28×28 px**
  (`h-7 w-7` do Tailwind = 1,75 rem = 28 px) com glifo de 14 px — mesma
  proporção de 50% que havia nos círculos de 40 px. O YouTube é exceção de
  propósito — o próprio logotipo (retângulo vermelho + play branco) é o
  botão, como na referência. O caminho do Audiomack é o sorriso oficial da
  marca (Simple Icons v13), rede que o snippet enviado não cobria.
- **Nenhuma dependência nova**: os ícones continuam SVG inline.

## 4. Testes executados (build de produção, `vite preview`)

1. Desktop 1440×900: fileira do hero alinhada à esquerda após as
   estatísticas; os 7 botões medidos por script com `getBoundingClientRect`:
   **exatamente 28×28 px**; **nenhum elemento fixo lateral no DOM**;
   0 erros de console/página.
2. Celular 390×844: com os 28×28 px a fileira cabe em **1 linha única**,
   alinhada à esquerda, sem sobrepor o cartão do player.
3. Os 7 links conferidos por script: `href`, `target="_blank"` e
   `rel="noopener noreferrer"` corretos.
4. Busca por `SocialDock` em `src/`: nenhuma referência restante.

## 5. Publicação

Enviar o conteúdo do pacote para o repositório
`Emersonmattos00/josephmatthos.jm` (branch `main`): o Vercel detecta o push
e publica sozinho, como nas versões anteriores.
