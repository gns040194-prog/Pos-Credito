# Coletor das redes da Meta: passo a passo

O coletor (`coletor/meta.mjs`) roda no GitHub, uma vez por dia às 06:00 de São Paulo, lê os números
do Instagram, da Página do Facebook e do Threads na API oficial da Meta e grava no Supabase pela
função `coletor_social_save`. O painel (sublu.com.br/painel, página Redes) mostra esses números com a
origem "API Meta".

Regras que valem do começo ao fim:

- Tokens, chave do coletor e segredo do app vão **só** nos Secrets do GitHub. Nunca no chat, num
  e-mail, num arquivo do repositório ou no app.
- O coletor só grava números. A chave dele não lê nada e não apaga nada.
- O app da Meta fica em **modo de desenvolvimento**. Como só você usa, não precisa de análise da Meta.

Os nomes dos botões no painel da Meta mudam de vez em quando. Os nomes abaixo são os da
documentação de dezembro de 2026; se um botão estiver com outro nome, procure o mais parecido.

## Parte 1. Instagram e Facebook (um app)

1. Confira que o Instagram @poscreditoapp é conta profissional e está ligado à Página Pós-Crédito
   (Meta Business Suite > Configurações > Contas do Instagram). Você precisa ser administrador da Página.
2. Em developers.facebook.com, abra **Meus apps > Criar app**. Nome sugerido: "Sublu Painel".
   Nos casos de uso, escolha o de gerenciar uma Página e o da API do Instagram com login do Facebook.
3. Abra **Ferramentas > Explorador da Graph API**. No alto à direita, escolha o app "Sublu Painel".
4. Em permissões, marque: `pages_show_list`, `pages_read_engagement`, `read_insights`,
   `instagram_basic`, `instagram_manage_insights`. Se a Página estiver num portfólio empresarial,
   marque também `business_management`.
5. Clique em **Gerar token de acesso**, entre com a sua conta e, quando perguntar, escolha a Página
   Pós-Crédito e o Instagram @poscreditoapp.
6. Deixe o token longo: abra **Ferramentas > Depurador de token de acesso**, cole o token e clique em
   **Estender token de acesso**. Use esse token longo no passo seguinte.
7. De volta ao Explorador, com o token longo, rode:
   `me/accounts?fields=id,name,access_token,instagram_business_account`
   Na linha da Página Pós-Crédito você vai ver três coisas:
   - `id`: vai no Secret **META_PAGE_ID**;
   - `access_token`: vai no Secret **META_PAGE_TOKEN** (é o token da Página);
   - `instagram_business_account.id`: vai no Secret **META_IG_USER_ID**.
8. Cole o token da Página no Depurador. Em "Expira" deve aparecer **Nunca**. Se aparecer uma data,
   volte ao passo 6.

## Parte 2. Threads (um segundo app)

A API do Threads tem caso de uso próprio, então fica num app separado.

1. Em **Meus apps > Criar app**, crie "Sublu Threads" com o caso de uso **Acessar a API do Threads**.
2. Nas permissões do caso de uso, deixe `threads_basic` e adicione `threads_manage_insights`.
3. Em **Funções do app > Funções > Adicionar pessoas**, escolha **Testador do Threads** e coloque
   @poscreditoapp.
4. No Threads (app ou threads.com), entre com @poscreditoapp e abra **Configurações > Conta >
   Permissões do site > Convites**. Aceite o convite. Se não aparecer, espere alguns minutos.
5. No **Explorador da Graph API**, troque o seletor do alto à esquerda para o Threads, escolha o app
   "Sublu Threads" e clique em **Gerar token de acesso do Threads**.
6. Ainda no Explorador, rode `me?fields=id,username`. O `id` vai no Secret **THREADS_USER_ID**.
7. Cole o token no Depurador de token. Se a validade for de cerca de 60 dias, ele já é o longo.
   Se for de poucas horas, troque pelo longo no terminal do seu computador pessoal (o segredo do app
   fica em **Configurações do app > Básico**):

   ```
   curl "https://graph.threads.net/access_token?grant_type=th_exchange_token&client_secret=SEGREDO_DO_APP&access_token=TOKEN_CURTO"
   ```

   No Windows, use `curl.exe` no lugar de `curl`. O `access_token` da resposta vai no Secret
   **THREADS_TOKEN**. Feche o terminal depois.

## Parte 3. Chave do coletor no Supabase

No Supabase (projeto Pos-credito) > SQL Editor, rode esta linha uma vez:

```
select coletor_nova_chave('meta', 'api_meta');
```

O resultado começa com `sublu_coletor_`. Ele aparece só desta vez (o banco guarda só uma versão
embaralhada). Cole direto no Secret **COLETOR_CHAVE**. Se perder, é só rodar a linha de novo: a chave
antiga para de valer.

## Parte 4. Secrets no GitHub

No repositório Pos-Credito, **Settings > Secrets and variables > Actions > New repository secret**:

| Secret | De onde vem |
| --- | --- |
| COLETOR_CHAVE | Parte 3 |
| META_PAGE_TOKEN | Parte 1, passo 7 |
| META_PAGE_ID | Parte 1, passo 7 |
| META_IG_USER_ID | Parte 1, passo 7 |
| THREADS_TOKEN | Parte 2, passo 7 |
| THREADS_USER_ID | Parte 2, passo 6 |

`VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` já existem (o app usa) e o coletor reaproveita.

## Parte 5. Primeiro teste e ligar todo dia

1. Em **Actions > Coletor das redes (Meta) > Run workflow**, rode uma vez na mão.
2. No log, cada rede mostra `ok` ou o motivo da falha. Uma rede sem Secrets aparece como `pulada`.
3. Abra sublu.com.br/painel > Redes. Os cards do Instagram, Facebook e Threads devem mostrar a
   coleta com origem "API Meta". Uma rede que falhou mostra o alerta vermelho com o motivo.
4. Para ligar a coleta diária: **Settings > Secrets and variables > Actions > Variables > New
   repository variable**, nome `COLETA_META_LIGADA`, valor `sim`. Para desligar, apague a variável.

## Renovar o token do Threads

O token da Página não vence. O do Threads vale 60 dias. O coletor confere a validade todo dia e,
quando faltam 7 dias ou menos, a execução fica vermelha e o GitHub te manda e-mail.

Para renovar (o token atual ainda precisa estar valendo), no terminal do seu computador pessoal:

```
curl "https://graph.threads.com/refresh_access_token?grant_type=th_refresh_token&access_token=TOKEN_ATUAL"
```

Troque o Secret **THREADS_TOKEN** pelo `access_token` da resposta. Se o token já venceu, refaça a
Parte 2 a partir do passo 5.

## O que o coletor lê

- **Instagram:** seguidores, seguindo, total de posts, views do dia (`views`), alcance, toques no
  link da bio e, nos últimos 25 posts, views, curtidas, comentários, compartilhamentos e salvamentos.
- **Facebook:** seguidores, views do dia (`page_media_view`, que substituiu as impressões em
  novembro de 2025) e, nos últimos 25 posts, views (`post_media_view`), reações, comentários e
  compartilhamentos.
- **Threads:** seguidores, visitas ao perfil e cliques em links do dia e, nos últimos 25 posts, views,
  curtidas, respostas e reposts mais citações. As views da conta no Threads são visitas ao perfil,
  então o painel soma só as views dos posts.

Uma métrica que a Meta não devolve fica vazia, nunca zero, e o motivo vai em `raw.avisos`.
