# Lista de ajustes do Pós-Crédito

## Marca: Sublu
- **S.U.B.L.U.: Simples, Útil, Bonito, Leve e Único.** É a regra para todo app da marca.
- História: palavra que nasceu na época de escola, ninguém sabe de onde, e ficou.
- Slogan: *Sublu: apps simples, úteis e bonitos.*
- Plano: domínio da marca (ex.: `sublu.com.br`), Pós-Crédito em `poscredito.sublu.com.br`, e-mail `contato@sublu.com.br`, desenvolvedor "Sublu" na Play Store.
- [ ] Conferir `sublu` no registro.br e no INPI → comprar domínio → página da Sublu → mudar endereço do app → APK.

## Para fazer
- [ ] **Rodar `supabase/juntos.sql`** (Escolher juntos: baralho, votos, match) e reenviar a função `push` (abre o link certo dos avisos).
- [ ] **Rodar `supabase/eventos.sql`** (tabela de campanhas, ex.: Semana do Cinema) e cadastrar cada edição no Table Editor quando a FENEEC anunciar.
- [ ] **Reenviar a função `series` no Supabase** (avisos de estreia de filmes e séries do "Quero assistir").
- [ ] **Atualizar a função `push` no Supabase** (texto "Já vi", aviso de indicação assistida e avisos de séries).
  Supabase → Edge Functions → push → Code → colar o código de `supabase/functions/push/index.ts` → Deploy
  (depois conferir se "Verify JWT" continua desligado).

## Ideias adiadas
- [ ] Gerar **.apk** e publicar na **Google Play** (previsão: meados do próximo mês; US$ 25 da conta de desenvolvedor).
- [ ] **Calendário** de lançamentos e episódios das suas séries.
- [ ] **Widget** na tela do celular (depois do APK).
- [ ] Importar do **TV Time** (precisa de um arquivo de exemplo do export deles para acertar o formato).
- [ ] **"Colar lista" no Importar**: colar o texto do histórico da Crunchyroll (ou qualquer lista de nomes) → reconhecer animes/episódios → conferir e importar. Crunchyroll não tem exportação oficial; evitar ferramentas que pedem o token da conta. Alternativa completa: pedido de dados pela LGPD.
- [ ] Barra de busca no topo do Início (atalho para a Busca).
- [ ] Bolinha do perfil e sino também no topo da Busca e da Minha lista.

## Opcionais (só se precisar)
- [ ] Fechar **novos cadastros** no Supabase quando o grupo estiver completo
  (Authentication → Sign In / Providers → desmarcar "Allow new users to sign up").
- [ ] Publicar o login do Google para qualquer pessoa (logo, política de privacidade e verificação do Google).

## Pendente rápido
- [ ] Preencher `CONTACT_EMAIL` em `src/config.js` quando o e-mail do app existir (ativa o "Fale conosco" e o contato na política).

## Feito recentemente
- [x] Série toda assistida: caixa de episódios recolhe ("Ver episódios ▾") e aparece "Porque você assistiu X" com spin-offs primeiro (mesmos criadores, ou nome + estúdio); gêneros de séries em português.
- [x] Aba **Juntos**: Escolher juntos (arrastar capas, match quando todos curtem, grupo até 8, filtros de tipo/gênero/streaming, ↑ já vi), Assistindo junto (filmes, séries e animes) e a bolha.
- [x] Campanhas (Semana do Cinema): cartão no Início 7 dias antes, fileira própria durante (com ×), linha no quadro dos cinemas e aviso no sininho no 1º dia (função `series`).
- [x] Pré-estreia: "Já vi" na página do filme libera 7 dias antes da estreia no Brasil.
- [x] Lançamentos: capa cinza com faixa "EM BREVE · data" para o que ainda não estreou; selo "🎬 Nos cinemas" até 60 dias (pela cidade, se escolhida); aviso no sininho no dia da estreia (função `series` → reenviar no Supabase).
- [x] Etapa 4: Perfil em blocos (Preferências, Social, Minha conta, Sobre), excluir conta (função `delete_my_account` no `etapa2.sql`), política de privacidade e termos (abertos sem login em `#/privacidade` e `#/termos`).
- [x] Etapa 3: estatísticas detalhadas (gêneros, países, streamings, atores) e Retrospectiva do ano com imagem para compartilhar. Data em que viu passa a ser guardada (coluna `watched_at` no `etapa2.sql`).
- [x] Cidade, Início e spoiler sincronizados entre aparelhos (tabela `user_settings` no `etapa2.sql`).
- [x] Etapa 2: listas personalizadas, "Vi de novo" e meia estrela (script `etapa2.sql`).
- [x] Etapa 1: +1 episódio e proteção contra spoiler.
- [x] Avisos diários de séries (7h): episódio novo hoje, temporada nova, cancelada/finalizada — função `series` + `series-diaria.sql`.
- [x] Cinemas: fileira "Em cartaz nos cinemas" e redes que passam o filme na sua cidade (via função "cinemas" e Ingresso.com).
- [x] Personalizar início com arrastar e soltar; botões fixos.
- [x] Importar de outro app: IMDb (notas, watchlist e episódios), Letterboxd (.zip) e Netflix (histórico, com episódios), com tela de conferência.
- [x] Fileira "Quero assistir" no Início.
- [x] Tutorial do primeiro acesso com opção "Deixar com a minha cara" (apelido, categorias e títulos já vistos); "Ver tutorial de novo" no Perfil.
- [x] Início personalizável (mostrar/esconder/reordenar), categorias opcionais, atores e vozes favoritos; já vistos somem do Início.
- [x] Dublagem brasileira (Dublagem Wiki): seção no título e página do dublador com os trabalhos agrupados por ator.
- [x] Página de ator/diretor, selo "Em breve" para títulos não lançados.
- [x] Página dos filmes: Quero assistir/Já vi, classificação indicativa, estreia no Brasil, diretor, trailer, onde assistir no alto, sinopse com "ler mais" e coleção/franquia.
- [x] Perfil novo com "Seus números" dentro; bolinha do perfil no topo do Início; menu com Início, Buscar e Minha lista.
- [x] Voltar de um título mantém a lista e a posição da rolagem.
- [x] Busca nova: categorias, filtros de tipo/categoria/época, "Já vi" nas capas, rolagem infinita.
- [x] "Já vi" em séries marca todos os episódios lançados; fileira "Dê sua nota".
- [x] Sugeridos para você, "Ver mais", lançamentos e acompanhamento de séries (próximos episódios e novidades).
- [x] Status "Assistido" renomeado para "Já vi".
- [x] Página do título compacta (episódios no topo, status 2×2, compartilhar no topo).
