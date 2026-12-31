# Painel Redes — Fase 1: base limpa

Implementação da Fase 1 da proposta aprovada em 31/12/2026 (arquitetura em 3 camadas; Fase 1 = arrumar a base).
Arquivos: `supabase/painel-redes-fase1.sql` (modelo canônico + funções), `supabase/lancamentos/painel-fase1-kwai.sql`
(limpeza do Kwai), `tests/sql/painel-fase1.sql` (roteiro de testes, ligado no `tests/sql/rodar.sh`).

## Mapa: onde as coisas vivem hoje

| Peça | Onde |
|---|---|
| Página do painel (sublu.com.br/painel, seção Redes) | Repositório **Sublu** (site), `painel/redes.js` + `painel/projetos.js` — **não** é este repositório |
| Dados das redes | **Este** Supabase (projeto Pos-credito): `social_snapshots` (conta/dia), `social_post_snapshots` (leituras por post), `social_coletas` (registro de coletas), `social_coletor_chaves` |
| Escrita | Formulário do painel → `admin_social_save` (só admin, fonte `manual`); coletores → `coletor_social_save` (chave própria, fontes `api_meta`/`muse`). As duas chamam `_social_save` |
| Leitura da página | `admin_social_stats(dias)`, `admin_link_views()`, `admin_link_signups()` (links `?de=rede`) |
| Contas do app | `auth.users` (total já existia no `admin_stats` do painel do app; a marca de rede do link fica em `raw_app_meta_data ->> 'rede'`, de `links-por-rede.sql`) |

Como o formulário monta o id de um vídeo manual (`painel/redes.js`, `dadosManuais`): **com link, o id é o link**;
sem link, é `nome:<slug do nome digitado>`. Foi aí que nasceu a duplicidade de 30/12: os mesmos vídeos entraram
sem link (id pelo título completo) já existindo pelo id do link desde 24/12.

## O modelo canônico (o que a Fase 1 cria)

Nova tabela **`social_posts`** — um registro por vídeo, para sempre:

- identidade: `(rede, post_id_externo)` único; o id preferido é o da plataforma (link/ID real), `nome:<slug>` só quando não há link;
- `titulo` completo, `publicado_em` (data de publicação — obrigatória daqui para a frente), `url`;
- etiquetas: `formato` (lista fechada: `noticia-quente`, `contagem-regressiva`, `dica-episodio`, `lista`, `bastidores`,
  `camera`, `tutorial-app`, `opiniao`, `outro`) e `tema` (slug livre, ex.: `harry-potter`);
- `impulsionado` separado do orgânico (antes era só um `pago` escondido no `raw` da leitura);
- `pendente`: identificação a confirmar (título curto/sem data) — aparece marcado, não some nem duplica;
- `mesclado_em_id`: quando um registro é mesclado em outro, ele vira **apelido** do destino.

As leituras continuam em `social_post_snapshots` (snapshot datado com `fonte`) — histórico não é apagado nunca.
A mesclagem só reaponta as leituras para o id destino e marca o apelido; desfazer é reapontar de volta
(instrução no cabeçalho do script de limpeza).

Manutenção automática: `_social_save` (redefinido, mesmo comportamento + 2 passos) resolve o id canônico de cada
post antes de gravar — leitura que chega por um apelido mesclado cai no vídeo certo — e faz o upsert do registro
em `social_posts` (completa título/data/link sem apagar o que já se sabe; título novo só substitui se for mais longo).

Funções novas (todas só para administrador, no padrão das existentes):

- `admin_social_mesclar_posts(rede, id_origem, id_destino)` — mescla com registro em `social_coletas`;
- `admin_social_post_editar(rede, id, titulo, publicado_em, formato, tema, impulsionado, pendente)` — corrige o registro;
- `admin_social_videos(dias)` — leitura da camada "vídeo a vídeo": um registro por vídeo, última leitura,
  ganhos de 24 h e 7 dias, idade e etiquetas (a página atual segue com `admin_social_stats`, sem quebra);
- `admin_social_contas(meta)` — o scorecard de contas (abaixo).

> Atenção: `painel-redes-fase1.sql` redefine `_social_save`. Se `redes-sociais.sql` for rodado de novo,
> rode `painel-redes-fase1.sql` em seguida.

## Limpeza do Kwai — e uma correção de rota

Dos 7 registros genéricos de 24/12, **só 2 eram duplicatas** dos vídeos digitados em 30/12 — os dois que tinham
o link como id. Os outros 5 (`Faltam 3 dias`, `Faltam 4 dias`, `Faltam 6 dias`, `Maratona 8 filmes`,
`Doutor Destino maior estreia`) são vídeos mais antigos, fora da lista de prints de 30/12: viram registro próprio
marcado `pendente`, sem mesclar com nada.

Correção importante: circulou a hipótese de que a linha antiga de **886 views** seria o vídeo
"Abriu a HBO Max esperando Harry Potter…" (1.060 views). **Não é.** Verificado de três jeitos em 31/12/2026:

1. a página pública do link `kwai.com/@poscreditoapp/video/5245717779131381948` tem o título
   **"Faltam 2 dias pra Harry Potter voltar"** (e 46 curtidas, o número de 30/12 desse vídeo);
2. o próprio lançamento de 24/12 grava esse id com o título "Faltam 2 dias";
3. o vídeo de 1.060 views é de **27/12** — não pode ter leitura em 24/12.

Mesclagens feitas pelo script (leitura de 24/12 preservada como histórico do mesmo vídeo):

| Vídeo | Destino (canônico) | Origem (apelido) | Leituras unidas |
|---|---|---|---|
| Faltam 2 dias pra Harry Potter voltar (23/12) | id do link `…/5245717779131381948` | `nome:faltam-2-dias-pra-harry-potter-voltar` | 886 (24/12) + 983 (30/12) |
| Onde assistir — Brad Pitt e Tony Ramos estrearam (24/12) | id do link `…/5194770805149895112` | `nome:onde-assistir-…` | 196 (24/12) + 402 (30/12) |

O script também grava `publicado_em`, `formato` e `tema` dos 18 vídeos dos prints de 30/12
(datas dos prints da Central de dados; hora aproximada ao meio-dia).

## Scorecard de contas: automático, meta de 5/mês

`admin_social_contas(5)` lê **na hora** de `auth.users` (nenhuma digitação, nenhum passo manual):

- `total_contas` (sem os administradores, como já fazia `painel-contas-novas.sql`);
- `novas_mes_atual` e `novas_mes_anterior` (mês civil, America/Sao_Paulo), `novas_30d`;
- `meta_mensal` (parâmetro, padrão **5** — meta aprovada em 31/12/2026) e `faltam_meta`;
- `por_rede_mes`: contas do mês pela marca `rede` do link `?de=` (e `sem-rede`).

Integração na página (repositório Sublu, fica para a passada de front): em `painel/redes.js`, ler
`admin_social_contas()` junto das três leituras atuais e mostrar total + "novas no mês / meta" no topo da
seção Redes (camada 1 da proposta). O número se atualiza sozinho a cada abertura do painel — ninguém digita
e ninguém precisa pedir atualização.

## Formato único (padrão da base, vale para todas as redes)

- data/hora sempre em America/Sao_Paulo (`dia` = data SP; `coletado_em` = instante);
- contador é inteiro no banco (milhar com ponto e forma curta "12,5 mil" são só apresentação, na tela);
- ausência de dado é `null` ("—" na tela, com o motivo), nunca zero inventado;
- todo número carrega `fonte` (`api_meta` | `muse` | `manual` | `publico`) e `coletado_em` — o selo de
  frescor/origem da página continua valendo, agora também por vídeo em `admin_social_videos`;
- taxa comparável entre redes: por 1.000 views, uma casa decimal (apresentação);
- orgânico × impulsionado: campo `impulsionado` no registro do vídeo, nunca somado sem marcação.

## Como rodar (produção, quando aprovado)

1. Supabase (SQL Editor), nesta ordem: `supabase/painel-redes-fase1.sql` → conferir a PARTE 0 de
   `supabase/lancamentos/painel-fase1-kwai.sql` → rodar o script de limpeza inteiro.
2. Conferir a PARTE 4 do script de limpeza: esperado 23 vídeos canônicos do Kwai (18 + 5 pendentes),
   2 apelidos mesclados, e os 2 vídeos do link com 2 leituras cada.
3. Testes automáticos: `tests/sql/rodar.sh` (roda no CI a cada PR) inclui a Fase 1 por último —
   script 2× (idempotência), limpeza do Kwai e o roteiro `tests/sql/painel-fase1.sql`.

## Fora desta fase / pendente

- **Front do painel** (repositório Sublu): exibir o scorecard de contas, a leitura `admin_social_videos`
  e os botões de editar/mesclar usando as funções novas — a base (esta fase) já sustenta os três.
- **Threads**: continua zerado até o PR #62 + setup do Guilherme (fora do escopo, como combinado).
- **Identificar os 5 vídeos pendentes do Kwai** (título completo + data): depende de abrir o perfil e
  conferir um a um; com `admin_social_post_editar` a correção é de um comando por vídeo.
- **Rodar em produção**: os scripts estão prontos e testados no roteiro, mas nada foi rodado no banco
  real — SQL em produção e merge de PR seguem passando pelo Guilherme.
