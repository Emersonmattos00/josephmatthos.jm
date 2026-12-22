# Relatório de conferência do catálogo — migração para Neon

Gerado em **2026-12-21T19:21:24.131Z** (UTC) · modo: **dry-run** · catálogo **v2026-12-21-v8**
Fonte: `src/data/mockData.js` — **nenhum dado foi gravado no Neon nesta execução.**

## 1. Resumo

| Métrica | Valor |
| --- | --- |
| Álbuns | **38** |
| Faixas | **433** |
| Faixas com MP3 cadastrado | 404 |
| Faixas sem MP3 (modo simulado) | 29 |
| Chaves de áudio distintas | 375 |
| Faixas com capa própria | 0 (todas herdam a capa do álbum) |
| Relacionamento por `album_id` | 433/433 |
| IDs preservados | faixas 1–1013 · álbuns 1–38 |

## 2. Validações

| Verificação | Situação | Detalhe |
| --- | --- | --- |
| Faixas no catálogo = 433 | OK | 433 |
| Álbuns no catálogo = 38 | OK | 38 |
| Relação faixa→álbum mapeada (433/433) | OK | 433/433 |
| Sem ids duplicados (faixas) | OK | 433/433 |
| Sem ids duplicados (álbuns) | OK | 38/38 |
| Sem slugs de álbum duplicados | OK | 38 |
| Sem posições repetidas dentro do álbum | OK | 433/433 |
| Chaves de áudio seguras (sem traversal) | OK | 375 chaves distintas |
| Faixas com MP3 cadastrado = 404 | OK | 404 |
| Faixas sem MP3 (modo simulado) = 29 | OK | 29 |
| Nenhuma faixa com capa própria (herdam capa do álbum) | OK | 0 faixas com capa própria |


## 3. Álbuns (ordem do catálogo)

| id | Título | slug | Ano | Capa (R2) | Faixas | Sem áudio |
| --- | --- | --- | --- | --- | --- | --- |
| 14 | Mentalidade de Ouro Vol. 1 | mentalidade-de-ouro-vol-1 | 2026 | `assets/img/mentalidadedeourov1.webp` | 5 | 0 |
| 15 | Mentalidade de Ouro Vol. 2 | mentalidade-de-ouro-vol-2 | 2026 | `assets/img/mentalidadedeourov2.webp` | 10 | 0 |
| 16 | Mentalidade de Ouro Vol. 3 | mentalidade-de-ouro-vol-3 | 2026 | `assets/img/mentalidadedeourov3.webp` | 10 | 0 |
| 17 | Mentalidade de Ouro Vol. 4 | mentalidade-de-ouro-vol-4 | 2026 | `assets/img/mentalidadedeourov4.webp` | 10 | 0 |
| 18 | Mentalidade de Ouro Vol. 5 | mentalidade-de-ouro-vol-5 | 2026 | `assets/img/mentalidadedeourov5.webp` | 17 | 4 |
| 27 | Poesia Viva | poesia-viva | 2026 | `assets/img/poesiaviva.webp` | 9 | 0 |
| 12 | Jardim do Coração | jardim-do-coracao | 2026 | `assets/img/jardimdocoracao.webp` | 11 | 1 |
| 6 | Caminho, Direção | caminho-direcao | 2026 | `assets/img/caminhodirecao.webp` | 10 | 0 |
| 30 | Ressignifique! | ressignifique | 2026 | `assets/img/ressignifique.webp` | 10 | 1 |
| 2 | Abismo do Coração | abismo-do-coracao | 2026 | `assets/img/abismodocoracao.webp` | 10 | 0 |
| 25 | Ocultos da Alma | ocultos-da-alma | 2026 | `assets/img/ocultosdaalma.webp` | 10 | 4 |
| 3 | Ainda Dá Tempo | ainda-da-tempo | 2026 | `assets/img/aindadatempo.webp` | 11 | 0 |
| 24 | O Instante | o-instante | 2026 | `assets/img/oinstante.webp` | 15 | 0 |
| 9 | Espelho da Alma | espelho-da-alma | 2026 | `assets/img/espelhodaalma.webp` | 14 | 0 |
| 28 | Prisões Invisíveis | prisoes-invisiveis | 2026 | `assets/img/prisoesinvisiveis.webp` | 12 | 0 |
| 4 | Apocalipse da Emoção | apocalipse-da-emocao | 2026 | `assets/img/apocalipsedaemocao.webp` | 12 | 0 |
| 11 | História Infinita | historia-infinita | 2026 | `assets/img/historiainfinita.webp` | 11 | 0 |
| 33 | Íntima Relação | intima-relacao | 2026 | `assets/img/intimarelacao.webp` | 11 | 3 |
| 8 | Dilemas | dilemas | 2026 | `assets/img/dilemas.webp` | 12 | 0 |
| 29 | Razão do Coração | razao-do-coracao | 2026 | `assets/img/razaodocoracao.webp` | 12 | 3 |
| 22 | Nada Acabou | nada-acabou | 2026 | `assets/img/nadaacabou.webp` | 12 | 1 |
| 26 | Peso da Caneta | peso-da-caneta | 2026 | `assets/img/pesodacaneta.webp` | 10 | 0 |
| 21 | Máquina do Tempo | maquina-do-tempo | 2026 | `assets/img/maquinadotempo.webp` | 10 | 1 |
| 5 | Boom, Boom, Bap | boom-boom-bap | 2026 | `assets/img/boomboombap.webp` | 10 | 0 |
| 23 | O Despertar | o-despertar | 2026 | `assets/img/odespertar.webp` | 12 | 4 |
| 10 | Eu Comigo | eu-comigo | 2026 | `assets/img/eucomigo.webp` | 10 | 0 |
| 13 | Mar de Inquirições | mar-de-inquiricoes | 2026 | `assets/img/mardeinquiricoes.webp` | 10 | 2 |
| 7 | Contraditório | contraditorio | 2026 | `assets/img/contraditorio.webp` | 15 | 0 |
| 20 | Mundo Atual | mundo-atual | 2026 | `assets/img/mundoatual.webp` | 10 | 1 |
| 32 | Tornado da Arte | tornado-da-arte | 2026 | `assets/img/tornadodaarte.webp` | 9 | 2 |
| 31 | Tempo Indomável | tempo-indomavel | 2026 | `assets/img/tempoindomavel.webp` | 9 | 0 |
| 1 | A Lógica da Consciência | a-logica-da-consciencia | 2026 | `assets/img/alogicadaconsciencia.webp` | 10 | 0 |
| 36 | O Elo da Trajetória | o-elo-da-trajetoria | 2026 | `assets/img/oelodatrajetoria.webp` | 16 | 1 |
| 19 | Mentalidade de Ouro (The Best) | mentalidade-de-ouro-the-best | 2026 | `assets/img/mentalidadedeourothebest.webp` | 13 | 0 |
| 35 | Conexão Perdida | conexao-perdida | 2026 | `assets/img/conexaoperdida.webp` | 10 | 0 |
| 37 | Ou Não Será? | ou-nao-sera | 2026 | `assets/img/ounaosera.webp` | 10 | 0 |
| 34 | O Tempo é Tempo | o-tempo-e-tempo | 2026 | `assets/img/otempoetempo.webp` | 10 | 0 |
| 38 | The Best Of Joseph Matthos | the-best-of-joseph-matthos | 2026 | `assets/img/thebestofjosephmatthos.webp` | 25 | 1 |

## 4. Faixas sem endereço de áudio (29) — modo simulado

| id | Título | Álbum | Duração |
| --- | --- | --- | --- |
| 187 | Fique Perto de Mim (Elly Matthos) | Mentalidade de Ouro Vol. 5 | 158s |
| 198 | Um Lindo Momento | Mentalidade de Ouro Vol. 5 | 30s |
| 183 | A Questão É! Full (feat. Elly Matthos) | Mentalidade de Ouro Vol. 5 | 211s |
| 196 | Saudosa Lembrança (feat. Elly Matthos) | Mentalidade de Ouro Vol. 5 | 144s |
| 131 | Jardim do Coração | Jardim do Coração | 198s |
| 317 | Homem | Ressignifique! | 343s |
| 261 | Amor no Céu (Elly Matthos) | Ocultos da Alma | 297s |
| 263 | Eclipse (Elly Matthos) | Ocultos da Alma | 136s |
| 269 | Sua Consciência (Elly Matthos) | Ocultos da Alma | 253s |
| 265 | Onde Está o Homem? (Elly Matthos) | Ocultos da Alma | 266s |
| 349 | Sentinela (feat. Elly Matthos) | Íntima Relação | 215s |
| 350 | Ser ou Não Ser | Íntima Relação | 30s |
| 342 | Até Quando? (feat. Elly Matthos) | Íntima Relação | 244s |
| 303 | Apressado | Razão do Coração | 261s |
| 312 | Razão do Coração | Razão do Coração | 30s |
| 313 | Tac, Clique | Razão do Coração | 214s |
| 226 | Meu Lugar No Mundo | Nada Acabou | 311s |
| 212 | A Natureza Ensina | Máquina do Tempo | 30s |
| 236 | Fique Fora da Vitrine | O Despertar | 312s |
| 237 | Interação | O Despertar | 246s |
| 239 | Outra Versão | O Despertar | 287s |
| 243 | Queria Ser Alguém | O Despertar | 180s |
| 141 | Gritos Silenciosos | Mar de Inquirições | 174s |
| 142 | Mar de Inquirições | Mar de Inquirições | 137s |
| 202 | Aprendizado | Mundo Atual | 211s |
| 337 | Incoerente | Tornado da Arte | 220s |
| 341 | Tornado da Arte | Tornado da Arte | 197s |
| 416 | Sonho e Durmo (feat. Elly Matthos) | O Elo da Trajetória | 194s |
| 505 | Sonho e Durmo | The Best Of Joseph Matthos | 194s |

## 5. Durações de 30 s a conferir (15) — possível placeholder

| id | Título | Álbum |
| --- | --- | --- |
| 198 | Um Lindo Momento | Mentalidade de Ouro Vol. 5 |
| 248 | Cotejo da Vida | O Instante |
| 100 | Olhos de Prazer | Espelho da Alma |
| 40 | Quem Ama Vive | Apocalipse da Emoção |
| 35 | Comigo Mesmo (feat. Elly Matthos) | Apocalipse da Emoção |
| 350 | Ser ou Não Ser | Íntima Relação |
| 79 | Amor Importante | Dilemas |
| 312 | Razão do Coração | Razão do Coração |
| 212 | A Natureza Ensina | Máquina do Tempo |
| 53 | Velho Homem | Boom, Boom, Bap |
| 108 | Instante do Momento | Eu Comigo |
| 146 | Único, Singular | Mar de Inquirições |
| 64 | Anonimato e Fama | Contraditório |
| 211 | Sonhar Insano | Mundo Atual |
| 4 | Favela Viva | A Lógica da Consciência |

## 6. Próximos passos

1. Revisar este relatório (contagens batem com a auditoria: 433 / 38 / 404 / 29).
2. Criar o projeto no Neon e aplicar `server/db/migrations/001_schema.sql` (`node scripts/run-migrations.mjs`).
3. Gravar o catálogo: `node scripts/migrate-catalog-to-neon.mjs --apply` (exige `DATABASE_URL`).
4. Conferir no Neon com `server/db/migrations/004_verify.sql`.
5. O catálogo local (`mockData.js`) permanece intacto — só deixa de ser a fonte
   depois que a conferência no Neon for aprovada.
