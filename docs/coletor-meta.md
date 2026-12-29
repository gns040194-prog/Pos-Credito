# Coletor das redes da Meta: passo a passo

O coletor (`coletor/meta.mjs`) roda no GitHub, uma vez por dia às 06:00 de São Paulo, lê os números
do Instagram, da Página do Facebook e do Threads na API oficial da Meta e grava no Supabase pela
função `coletor_social_save`. O painel (sublu.com.br/painel, página Redes) mostra esses números com a
origem "API Meta".

Regras que valem do começo ao fim:

- Tokens, chave do coletor e segredo do app vão **só** nos Secrets do GitHub. Nunca no chat, num
  e-mail, num arquivo do repositório ou no app. Única exceção: depois da primeira renovação, o
  token vigente do Threads fica guardado no Supabase, numa tabela fechada que só o coletor lê e
  grava com a própria chave — porque o GitHub não consegue trocar Secret sozinho. O Secret
  `THREADS_TOKEN` vira a semente e a reserva desse token (ver "Avisos antes de vencer").
- O coletor só grava números. A chave dele não lê nada e não apaga nada.
- O app da Meta fica em **modo de desenvolvimento**. Como só você usa, não precisa de análise da Meta.

Os nomes dos botões no painel da Meta mudam de vez em quando. Os nomes abaixo são os da
documentação de dezembro de 2026; se um botão estiver com outro nome, procure o mais parecido.

## Parte 1. Instagram e Facebook (um app)

1. Confira que o Instagram @poscreditoapp é conta profissional e está ligado à Página Pós-Crédito
   (Meta Business Suite > Configurações > Contas do Instagram). Você precisa ter uma função completa
   na Página (não serve só "Colaborador ao vivo").
2. Em developers.facebook.com, abra **Meus apps > Criar app** (ou use o app que você já criou, por
   exemplo "Sublu metricas"). Nos casos de uso, escolha o de gerenciar uma Página e o da API do
   Instagram com login do Facebook.
3. Em **Configurações do app > Básico**, copie o **ID do app** para o Secret **META_APP_ID** e a
   **Chave secreta do app** para o Secret **META_APP_SECRET**. O coletor usa os dois só para conferir
   todo dia se o token da Página ainda vale.
4. Abra **Ferramentas > Explorador da Graph API**. No alto à direita, escolha o seu app.
5. Em permissões, marque todas estas: `pages_show_list`, `pages_read_engagement`,
   `pages_read_user_content`, `read_insights`, `instagram_basic`, `instagram_manage_insights`. Se a
   Página estiver num portfólio empresarial, marque também `business_management`. Sem
   `pages_read_user_content` a Meta não entrega os posts da Página: o coletor grava seguidores e
   views do Facebook, deixa os posts de fora e mostra o motivo no aviso. Se a permissão não aparecer
   no Explorador, adicione-a antes no caso de uso de Página do app (**Casos de uso > Personalizar**).
6. Clique em **Gerar token de acesso** e entre com a sua conta. Quando a janela perguntar quais
   ativos o app pode usar, escolha a Página **Pós-Crédito** e o Instagram **@poscreditoapp**.
7. Deixe o token longo: abra **Ferramentas > Depurador de token de acesso**, cole o token e clique em
   **Estender token de acesso**. Copie esse token longo.
8. Pegue o token da Página direto pelo ID dela. O ID aparece no Facebook, na Página, em
   **Sobre > Transparência da Página** (ou nas configurações da Página no Meta Business Suite).
   No Explorador, cole o token longo do passo 7 no campo do token e rode:
   `ID_DA_PAGINA?fields=id,name,access_token,instagram_business_account`
   A resposta traz três coisas:
   - `id`: vai no Secret **META_PAGE_ID**;
   - `access_token`: vai no Secret **META_PAGE_TOKEN** (é o token da Página);
   - `instagram_business_account.id`: vai no Secret **META_IG_USER_ID**.

   Se a resposta não trouxer `access_token`, refaça a partir do passo 6, escolhendo a Página
   Pós-Crédito e o @poscreditoapp como ativos. Se ainda assim não vier, confira a sua função na Página
   (passo 1).
9. Cole o token da Página no Depurador. Em **Expira** deve aparecer **Nunca**. Se aparecer uma data,
   volte ao passo 7. Se o Depurador mostrar uma data em **Acesso aos dados expira**, tudo bem: o
   coletor confere essa data todo dia e avisa 7 dias antes.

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

Na mesma visita ao SQL Editor, rode também o arquivo `supabase/coletor-threads-token.sql` (uma vez
só): é ele que permite ao coletor guardar e renovar sozinho o token do Threads. Sem ele, a coleta
do Threads continua funcionando pelo Secret, mas sem renovação automática.

## Parte 4. Secrets no GitHub

No repositório Pos-Credito, **Settings > Secrets and variables > Actions > New repository secret**:

| Secret | De onde vem |
| --- | --- |
| COLETOR_CHAVE | Parte 3 |
| META_PAGE_TOKEN | Parte 1, passo 8 |
| META_PAGE_ID | Parte 1, passo 8 |
| META_IG_USER_ID | Parte 1, passo 8 |
| META_APP_ID | Parte 1, passo 3 |
| META_APP_SECRET | Parte 1, passo 3 |
| THREADS_TOKEN | Parte 2, passo 7 |
| THREADS_USER_ID | Parte 2, passo 6 |

`VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` já existem (o app usa) e o coletor reaproveita. Tanto faz se a URL estiver com `/rest/v1/` no final: o coletor limpa, como o app.

## Parte 5. Primeiro teste e ligar todo dia

1. Em **Actions > Coletor das redes (Meta) > Run workflow**, rode uma vez na mão.
2. No log, cada rede mostra `ok` ou o motivo da falha. Uma rede sem Secrets aparece como `pulada`.
3. Abra sublu.com.br/painel > Redes. Os cards do Instagram, Facebook e Threads devem mostrar a
   coleta com origem "API Meta". Uma rede que falhou mostra o alerta vermelho com o motivo.
4. Para ligar a coleta diária: **Settings > Secrets and variables > Actions > Variables > New
   repository variable**, nome `COLETA_META_LIGADA`, valor `sim`. Para desligar, apague a variável.

## Avisos antes de vencer

O coletor confere os dois tokens todo dia. Quando faltam 7 dias ou menos para um deles parar de
funcionar, a execução fica vermelha e o GitHub te manda e-mail, dizendo qual Secret trocar.

**Token da Página** (META_PAGE_TOKEN): costuma não vencer, mas pode perder o acesso aos dados ou ser
invalidado (por exemplo, se você trocar a senha do Facebook ou sair da Página). Para trocar, refaça a
Parte 1 a partir do passo 6 e troque o Secret. Sem META_APP_ID e META_APP_SECRET essa conferência
fica desligada, e você só descobre quando a coleta falhar.

**Token do Threads** (THREADS_TOKEN): vale 60 dias, mas **o coletor renova sozinho**. Quando
faltam 30 dias ou menos para vencer, a coleta do dia troca o token por um novo de 60 dias e guarda
o novo no Supabase (SQL `supabase/coletor-threads-token.sql`, que precisa ter sido rodado uma vez
no SQL Editor). Daí em diante o coletor usa o token do banco; o Secret **THREADS_TOKEN** fica como
semente (a primeira coleta) e reserva: se o token do banco um dia morrer, gere um token novo pela
Parte 2 e troque **só o Secret** — o coletor volta a usá-lo e a renová-lo sozinho. O aviso de 7
dias continua existindo como rede de segurança: se ele aparecer, é porque a renovação automática
não resolveu (por exemplo, o SQL novo ainda não foi rodado, ou o token venceu de vez). Se o token
já venceu, refaça a Parte 2 a partir do passo 5 e troque o Secret.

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
