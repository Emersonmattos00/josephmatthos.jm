# Relatório da Fase 1 — Estabilização (v2.3.1)

Execução integral da Fase 1 do plano de correção — incluindo a continuação
da auditoria (persistência, dados e regras de negócio) — sobre os arquivos
originais, sem eliminar funcionalidades existentes. Este relatório lista o
que foi corrigido, o que foi validado no catálogo (com o R2 acessível) e os
testes realizados em navegador real.

## 0. Continuação da auditoria (itens 13–15) — implementado e testado

Itens já cobertos pela v2.3.0 (confirmados): 13.1 (versionamento que apagava
alterações — substituído pelo merge com túmulos), 13.2 parcial (moeda,
segundos, uid, escape do SVG), 15.2 (contagem de plays — agora pós-10 s) e
15.3 (repetição em três estados). Novos na v2.3.1:

| # | Correção | Teste realizado |
| - | -------- | --------------- |
| 15.1 | Faixas de álbum oculto saem da fila e da página de Faixas (por `albumId` + fallback título) | Álbum "Mundo Atual" marcado `published: false` via localStorage → contagem 433 → 423 faixas na página |
| 15.4/13.6 | Relacionamento por `albumId`: 433/433 faixas mapeadas no mockData; renomeação/exclusão de álbum pelo id; `saveTrack` resolve `albumId` automaticamente | Import ESM: `albumId != null` em 433 de 433 |
| 15.5 | Compra: trava anti-duplo-clique por produto (1 s), estoque nunca negativo (`Math.max(0, …)`), id do pedido com checagem de colisão | Revisão de código + fluxo de compra funcionando |
| 13.4 | Favoritos órfãos podados ao carregar | Favorito inexistente (id 999999) injetado → removido no reload |
| 13.2 | `parseDuration` estrito: `"4:90"` → 0, negativos → 0; guard `dur > 0` no fim simulado (sem cascata) | Teste direto: `4:90→0`, `4:03→243`, `1:02:03→3723`, `-3:00→0` |
| 13.3 | Toast: botão "Fechar notificação", limite de 200 caracteres + `title` integral, `break-words` | Toast aberto → botão fechar clica → toast some |
| 13.5 | Busca de faixas persistente + filtro de disponibilidade (Todas/Com áudio/Modo simulado) | Busca "aprendizado" sobrevive a navegação (localStorage) |

Observação: "Tocar álbum" toca a 1ª faixa e a fila global segue a ordem do
catálogo (álbuns em sequência) — comportamento mantido; fila contextual por
álbum fica para a Fase B de interface. Regras de negócio que exigem backend
(carrinho, reserva de estoque, estorno, comprovante, histórico central)
permanecem documentadas para a Fase C — nenhuma venda deve ser tratada como
receita real nesta versão demonstrativa.

## 1. Correções implementadas (código)

| # | Correção | Arquivos |
| - | -------- | -------- |
| 1 | Acesso público: visitante navega por Início/Faixas/Álbuns/Favoritos/Loja; "Painel" só aparece para o admin; "Entrar (admin)" abre o login sem parar a música | `src/App.jsx`, `src/components/Layout.jsx` |
| 2 | Botões sociais removidos da tela de acesso (entravam como admin com 1 clique); tela reidentificada como "Acesso administrativo" com botão "Voltar ao site sem entrar" | `src/components/Login.jsx` |
| 3 | Persistência: merge por `CATALOG_VERSION` preserva edições do painel, itens criados pelo admin e exclusões (túmulos); envelopes antigos `{v,data}` são desembrulhados | `src/App.jsx` |
| 4 | Contagem de play só após 10 s contínuos de execução (real ou simulado) | `src/App.jsx` |
| 5 | Toast: id monótono + guard de expiração (toast antigo não remove o novo) | `src/App.jsx`, `src/components/Toast.jsx` |
| 6 | Feedback de falha em `play()` (toast de erro + modo simulado) | `src/App.jsx` |
| 7 | Repetição em 3 modos (off / fila / faixa atual) com ícone e rótulos acessíveis | `src/App.jsx`, `src/components/PlayerBar.jsx` |
| 8 | Volume e mudo persistidos no navegador | `src/App.jsx` |
| 9 | `format.js` blindado (moeda/duração inválidas → 0, `uid()` sem NaN, SVG com escape XML) | `src/utils/format.js` |
| 10 | `allowedHosts` restrito no dev/preview do Vite | `vite.config.js` |
| 11 | `og:url` + imagens OG/Twitter absolutas (domínio em um só lugar, comentado no `index.html`) | `index.html` |
| 12 | Script de verificação reescrito: import ESM do catálogo (sem regex), timeout, retentativas, capas, relatórios | `scripts/verify-audio-urls.mjs` |

## 2. Validação do catálogo — R2 acessível (respondeu a tudo)

Executado com `node scripts/verify-audio-urls.mjs` (HEAD com timeout 15 s,
2 retentativas, 16 requisições simultâneas):

| Verificação | Resultado |
| ----------- | --------- |
| Faixas no catálogo | **433** (bate com a auditoria) |
| Álbuns no catálogo | **38** (bate com a auditoria) |
| Faixas com MP3 cadastrado | **404** (bate com a auditoria) |
| Faixas sem MP3 (modo simulado) | **29** (bate com a auditoria) |
| Endereços de MP3 distintos verificados | **375** |
| MP3 respondendo HTTP 200 | **375 de 375 — 100% OK** |
| MP3 com problema (404/410/rede) | **0** |
| Capas dos álbuns verificadas | **38 de 38 OK — 0 problemas** |

### Pontos levantados pela auditoria, agora com veredito empírico

- **Caminhos "suspeitos"** (`mentalidadedeourov3/ninguem..mp3`,
  `maquinadotempo/ainda-da-tempo..mp3`, `ounaosera/Sumidouro.mp3`):
  **todos respondem 200 no R2** — os arquivos existem com esses nomes
  (pontos duplicados e maiúscula inclusive). Nenhuma correção de caminho é
  necessária; não troque os nomes no catálogo sem renomear os objetos.
- **29 faixas sem endereço de áudio**: confirmadas (lista completa no fim
  deste relatório e no output do script). Permanecem em modo simulado até o
  envio dos MP3 ao bucket.
- **15 faixas com duração 30 s**: flagged para conferência com os arquivos
  reais (algumas têm MP3 e a duração real já prevalece no player, pois o
  player usa a duração do próprio arquivo quando ele carrega).
- **Coletânea The Best Of**: reutiliza os endereços dos álbuns originais e
  todos respondem 200. Sem duplicidade de IDs (0 duplicados na checagem
  estrutural da auditoria, reproduzida pelo import ESM).

## 3. Testes em navegador real (Chromium via agent-browser, dev server Vite)

| Teste | Resultado |
| ----- | --------- |
| Visitante abre o site **sem login** e vê a Home | OK |
| Menu do visitante (desktop e mobile): Início, Faixas, Álbuns, Favoritos, Loja + "Entrar (admin)" — **sem Painel** | OK |
| Tocar faixa com MP3 ("Ser Não Ser"): elemento `<audio>` carrega `ser-nao-ser.mp3`, `paused=false`, `readyState=4` | OK |
| Próxima faixa: fila avança e o MP3 seguinte toca automaticamente | OK |
| Favoritar como visitante: `jm-musica:v2:favorites = [151]` e coração preenchido na tabela | OK |
| Repetição: ciclo desligado → "Repetir fila inteira" → "Repetir faixa atual" → desligado, com rótulos de acessibilidade | OK |
| Tela de acesso: e-mail de visitante → "Acesso restrito ao e-mail do administrador." | OK |
| Login do admin (`emerson.mattos00@gmail.com`): entra, "Painel" aparece, "Conectado: …" no menu | OK |
| Painel administrativo abre | OK |
| Recarregar (F5): sessão do admin persiste, sem tela de login | OK |
| "Sair": volta ao modo visitante, Painel some | OK |
| Faixa sem MP3 ("Fique Perto de Mim (Elly Matthos)"): toca em modo simulado (sem `src` no áudio), badge de modo simulado visível | OK |
| Contagem de play: após ~12 s de execução contínua, `plays` de 0 → 1 | OK |
| Volume: teclado ajusta 0.80 → 0.78, valor persiste após F5 | OK |
| Console e page errors: **limpos** em todas as telas testadas | OK |
| `npm run build` (produção): compila sem erros | OK |

## 4. O que permanece para as próximas fases (conforme o plano)

- **Fase 2 — Infraestrutura**: autenticação real (Supabase/Auth ou
  equivalente), banco de dados central, APIs administrativas, R2 privado com
  URLs assinadas, upload real pelo painel, histórico de reprodução no
  servidor (o contador local agora é honesto, mas ainda é local).
- **Fase 3 — Monetização**: gateway de pagamento (pedidos pendentes +
  webhook), assinaturas, aluguel e licenças temporárias. A loja continua
  sendo demonstração — nenhum pedido deve ser tratado como receita real.
- [2026-12-22, v2.4.1] `api/save-data.js` foi REMOVIDA na auditoria (nunca foi chamada pelo frontend e era superfície de ataque sem uso). Nota histórica: não era chamada pelo frontend (por design,
  até existir autenticação de servidor).

## 5. 29 faixas pendentes de envio de MP3 (modo simulado)

```
id 187  Fique Perto de Mim (Elly Matthos)        — Mentalidade de Ouro Vol. 5
id 198  Um Lindo Momento                          — Mentalidade de Ouro Vol. 5
id 183  A Questão É! Full (feat. Elly Matthos)    — Mentalidade de Ouro Vol. 5
id 196  Saudosa Lembrança (feat. Elly Matthos)    — Mentalidade de Ouro Vol. 5
id 131  Jardim do Coração                         — Jardim do Coração
id 317  Homem                                     — Ressignifique!
id 261  Amor no Céu (Elly Matthos)                — Ocultos da Alma
id 263  Eclipse (Elly Matthos)                    — Ocultos da Alma
id 269  Sua Consciência (Elly Matthos)            — Ocultos da Alma
id 265  Onde Está o Homem? (Elly Matthos)         — Ocultos da Alma
id 349  Sentinela (feat. Elly Matthos)            — Íntima Relação
id 350  Ser ou Não Ser                            — Íntima Relação
id 342  Até Quando? (feat. Elly Matthos)          — Íntima Relação
id 303  Apressado                                 — Razão do Coração
id 312  Razão do Coração                          — Razão do Coração
id 313  Tac, Clique                               — Razão do Coração
id 226  Meu Lugar No Mundo                        — Nada Acabou
id 212  A Natureza Ensina                         — Máquina do Tempo
id 236  Fique Fora da Vitrine                     — O Despertar
id 237  Interação                                 — O Despertar
id 239  Outra Versão                              — O Despertar
id 243  Queria Ser Alguém                         — O Despertar
id 141  Gritos Silenciosos                        — Mar de Inquirições
id 142  Mar de Inquirições                        — Mar de Inquirições
id 202  Aprendizado                               — Mundo Atual
id 337  Incoerente                                — Tornado da Arte
id 341  Tornado da Arte                           — Tornado da Arte
id 416  Sonho e Durmo (feat. Elly Matthos)        — O Elo da Trajetória
id 505  Sonho e Durmo                             — The Best Of Joseph Matthos
```
