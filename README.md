# Pós-Crédito

**App:** https://gns040194-prog.github.io/Pos-Credito/

App (PWA) para registrar filmes e séries: busca com capas, temporadas e episódios (dados do TMDB),
status (Quero assistir / Assistindo / Assistido / Abandonei), favoritos, notas de 1 a 5, anotações,
onde assistir no Brasil e estatísticas. Funciona sem internet e sincroniza com o Supabase quando volta a conexão.

## Recursos
- Marcar episódio a episódio, **temporada inteira**, **série toda**, **"até aqui"** (inclui temporadas anteriores)
  e **seleção de vários episódios** de uma vez.
- Status da série muda sozinho: ao marcar o 1º episódio vira "Assistindo"; ao completar todos, "Assistido".
- Cada pessoa tem a própria lista (protegida por RLS no banco).
- Offline: tudo é salvo no aparelho na hora; capas e páginas já abertas ficam em cache.

## Configuração (uma vez)

### 1. TMDB (catálogo)
1. Crie uma conta em themoviedb.org.
2. Configurações → API → solicite uma chave (uso pessoal).
3. Copie o **"Token de leitura da API" (API Read Access Token)** — o texto longo que começa com `eyJ`.

### 2. Supabase (login e dados)
1. Crie uma conta em supabase.com e um projeto novo (região São Paulo).
2. **SQL Editor → New query**: cole o conteúdo de `supabase/schema.sql` e clique em **Run**.
3. **Project Settings → API**: copie a **Project URL** e a chave **anon public**.
4. **Authentication → URL Configuration**: em *Site URL* e *Redirect URLs* coloque o endereço do app
   (ex.: `https://gns040194-prog.github.io/Pos-Credito/`).

### 2b. Login com Google
1. Google Cloud → projeto `pos-credito-app` → Google Auth Platform (modo **Testando**).
2. **Público → Usuários de teste**: adicione o Gmail de cada pessoa (até 100).
3. Cliente OAuth do tipo **Aplicativo da Web**: origem `https://gns040194-prog.github.io`,
   redirecionamento = Callback URL do Supabase (`…/auth/v1/callback`).
4. Supabase → Authentication → Sign In / Providers → **Google**: ative e cole Client ID e Secret.

### 3. GitHub (hospedagem gratuita)
1. **Settings → Secrets and variables → Actions → New repository secret**, crie:
   `VITE_TMDB_TOKEN`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
2. **Settings → Pages → Source: GitHub Actions**.
3. Cada envio para `main` publica o app automaticamente.

### 4. Instalar no Android
Abra o endereço no Chrome → menu ⋮ → **Instalar app** (ou "Adicionar à tela inicial").

## Desenvolvimento
```bash
cp .env.example .env   # preencha as chaves
npm install
npm run dev
```

Este app usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.
