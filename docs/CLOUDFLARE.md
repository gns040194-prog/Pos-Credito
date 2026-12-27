# Mudar o Pós-Crédito para a Cloudflare Pages

**Por quê:** quando alguém manda uma indicação pelo WhatsApp, a prévia mostra o filme (imagem de fundo, nome, ano, onde assistir e o começo da sinopse) em vez da imagem genérica do Pós-Crédito. O GitHub Pages não consegue montar uma prévia diferente para cada indicação; a Cloudflare Pages consegue, no plano grátis.

**O que não muda:** o endereço continua `poscredito.sublu.com.br`, os links antigos (`#/indicacao/...`) continuam valendo, o app da Play continua abrindo em tela cheia, o Supabase continua o mesmo. Enquanto você não fizer os passos abaixo, nada muda: o app segue no GitHub Pages e o Compartilhar segue mandando o link antigo.

**Link novo:** `poscredito.sublu.com.br/i/<código>`. Ele mostra a prévia do filme e, ao abrir, cai na mesma tela de indicação de antes.

## Passo a passo (uma vez só)

1. **Criar a conta grátis na Cloudflare** em https://dash.cloudflare.com/sign-up (é você que cria; plano Free, não pede cartão).
2. **Copiar o Account ID:** no painel da Cloudflare, menu **Workers e Pages** → na direita aparece **Account ID** → copiar.
3. **Criar a chave para o GitHub publicar:** canto superior direito (seu perfil) → **Perfil** → **Tokens de API** → **Criar token** → **Criar token personalizado**.
   - Nome: `GitHub Pos-Credito`
   - Permissões: **Conta** → **Cloudflare Pages** → **Editar**
   - Recursos da conta: **Incluir** → sua conta
   - **Continuar** → **Criar token** → copiar (ela só aparece uma vez).
4. **Guardar as duas no GitHub:** repositório `Pos-Credito` → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**, duas vezes:
   - Nome `CLOUDFLARE_API_TOKEN`, valor: a chave do passo 3.
   - Nome `CLOUDFLARE_ACCOUNT_ID`, valor: o Account ID do passo 2.
5. **Juntar o PR** (Merge). A publicação roda sozinha (aba **Actions**, "Publicar"). Ela publicava nos dois lugares (desde 27/12/2026, só na Cloudflare): GitHub Pages e Cloudflare (projeto `pos-credito`, endereço provisório `pos-credito-8jy.pages.dev`; é esse o nome que a Cloudflare deu ao projeto, não `pos-credito.pages.dev`). Se os segredos ainda não existirem, o passo da Cloudflare só é pulado, sem erro.
6. **Conferir no endereço provisório:** abrir `https://pos-credito-8jy.pages.dev` no celular. O app tem que abrir normal.
7. **Ligar o domínio na Cloudflare primeiro:** Cloudflare → **Workers e Pages** → `pos-credito` → **Domínios personalizados** → **Configurar um domínio** → `poscredito.sublu.com.br` → continuar. Ela vai mostrar um registro CNAME para criar; deixe essa tela aberta.
8. **Trocar o apontamento no Registro.br:** registro.br → `sublu.com.br` → **DNS** → editar zona → no registro `poscredito` (tipo CNAME), trocar `gns040194-prog.github.io` por `pos-credito-8jy.pages.dev` → salvar. Pode levar de minutos a algumas horas.
9. **Esperar o "Ativo"** na tela do passo 7 (a Cloudflare emite o HTTPS sozinha).
10. **Testar:**
    - `https://poscredito.sublu.com.br` abre o app.
    - `https://poscredito.sublu.com.br/.well-known/assetlinks.json` e `https://pos-credito-8jy.pages.dev/.well-known/assetlinks.json` abrem um texto (sem ele o app da Play mostraria a barra do navegador). A publicação confere esse arquivo antes de subir para a Cloudflare (`tests/conferir-assetlinks.mjs`) e para se ele faltar.
    - O app da Play abre em tela cheia.
    - No app, Compartilhar → Indicar para alguém → mandar para você mesmo no WhatsApp. A prévia tem que mostrar o filme. (O WhatsApp guarda prévias antigas; teste com um filme que você ainda não mandou.)
11. **Depois de uns dias tudo certo (opcional):** no GitHub, **Settings** → **Pages** → tirar o domínio personalizado. Não precisa ter pressa.

**Se der errado:** até 27/12/2026 dava para voltar o CNAME para `gns040194-prog.github.io`. Agora o GitHub Pages saiu da publicação (para o repositório poder ficar privado; no plano grátis o GitHub Pages só funciona com repositório público), então essa reserva não existe mais. Se a Cloudflare falhar, a correção é na própria Cloudflare (ou reativar o GitHub Pages com o repositório público de novo).

## Opcional: logo do Pós-Crédito no canto da imagem

Sem isso a prévia mostra só a imagem de fundo do filme (já funciona). Com isso, aparece o logo pequeno no canto.

1. Publicar a função `previa-imagem` no Supabase **sem** checagem de login (ela só desenha imagem de indicação que existe, e não mostra quem indicou):
   ```
   npx supabase functions deploy previa-imagem --project-ref nkbhczojcednyzczbbkv --no-verify-jwt
   ```
2. No GitHub → **Settings** → **Secrets and variables** → **Actions** → aba **Variables** → **New repository variable**:
   - Nome `PREVIA_IMAGEM_URL`
   - Valor `https://nkbhczojcednyzczbbkv.supabase.co/functions/v1/previa-imagem`
3. Rodar a publicação de novo (Actions → Publicar → Run workflow).

Se a função do logo cair, demorar mais de 2,5 s ou responder algo que não é imagem, a prévia usa o fundo do TMDB direto (sem logo), para o WhatsApp nunca ficar sem imagem. Em 26/12/2026 ela respondia erro em todo pedido porque o `imagescript` do npm não roda no Supabase; o código agora usa a versão para Deno, mas só vale depois de publicar a função de novo com o comando do passo 1.

## Como funciona (para quem mexer depois)

- `functions/i/[id].js` (Cloudflare Pages Function) atende `/i/<código>`. A lógica está em `servidor/previa.js`: busca a indicação em `invite_preview` (Supabase, chave pública), busca o título no TMDB e devolve um HTML com as tags de prévia e um redirecionamento para `/#/indicacao/<código>`. Quem indicou nunca aparece na prévia. Se algo falhar, devolve a prévia genérica e redireciona igual.
- A publicação da Cloudflare grava `previa-ligada.txt` com "sim". O Compartilhar (`src/bubble.js`) só manda o link novo quando esse arquivo existe; no GitHub Pages ele não existe e o link antigo continua. `LINK_COM_PREVIA = false` em `src/config.js` desliga o link novo de vez.
- `public/404.html` leva `/i/<código>` para a indicação se a função não responder.
- Segredos usados pela função: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `TMDB_TOKEN` (copiados dos segredos `VITE_*` do GitHub na publicação), `PREVIA_IMAGEM_URL` (opcional).
- Imagens vêm do TMDB, mesma situação do resto do app (o TMDB ainda não respondeu sobre uso comercial).
- Testes: `tests/e2e/previa-link.spec.js` e `tests/e2e/assetlinks.spec.js`.
- Pastas com ponto (`.well-known`) só vão para a Cloudflare porque o artefato `dist` usa `include-hidden-files: true` no `deploy.yml`. Sem isso o `upload-artifact` deixa elas de fora sem avisar (foi o que aconteceu em 26/12/2026).
