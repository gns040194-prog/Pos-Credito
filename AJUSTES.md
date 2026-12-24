# Lista de ajustes do Pós-Crédito

## Marca: Sublu
- **S.U.B.L.U.: Simples, Útil, Bonito, Leve e Único.** É a regra para todo app da marca.
- História: palavra que nasceu na época de escola, ninguém sabe de onde, e ficou.
- Slogan: *Sublu: apps simples, úteis e bonitos.*
- Plano: domínio da marca (ex.: `sublu.com.br`), Pós-Crédito em `poscredito.sublu.com.br`, e-mail `contato@sublu.com.br`, desenvolvedor "Sublu" na Play Store.
- [x] Domínio `sublu.com.br` comprado (2 anos), DNS no Registro.br, página da Sublu em `sublu.com.br` e app em `poscredito.sublu.com.br` com HTTPS.
- [ ] Próximo: APK.

## Para fazer
- [ ] **Bolha a partir de 3 notas (22/12/2026, pedido do Gui):** a linha "Bem avaliados pela sua bolha" no Início e a nota média da bolha na tela do título passam a aparecer com 3 notas de pessoas da bolha (antes, 4). O limite fica no banco: rodar `supabase/bolha-3-notas.sql` no Supabase (SQL Editor) ANTES de mergear o PR. O script só recria `bubble_stats` e `bubble_top` com o 3 (mesmo formato, as permissões continuam as mesmas). `bolha.sql` e `bolha-gosto.sql` também foram para 3, e os textos da bolha (Juntos e indicação aceita) dizem "3 ou mais avaliações". Teste em `tests/e2e/bolha-tres-notas.spec.js`. Para voltar a 4: trocar `>= 3` por `>= 4` nas duas linhas do script e rodar de novo.
- [ ] **Chamada de testadores (18/12/2026, temporária):** aviso no Início para quem usa pelo navegador (Android e computador, com e sem conta), com os dois passos do teste fechado (grupo `testadores-poscredito` e aceitar o teste na Play). Some no app instalado pela Play, no iPhone/iPad e no ×. Um convite por vez (19/12/2026): enquanto o aviso aparece, quem está sem conta não vê as boas-vindas com "Criar conta grátis" (no app da Play, no iPhone e depois do × elas aparecem). Quando o app for para a produção: desligar em `src/config.js` → `TESTER_CALL.enabled = false`; as boas-vindas voltam sozinhas.
- [ ] **Função `cinemas` protegida (07/12/2026):** publicar de novo a função `cinemas` no Supabase (Edge Functions → cinemas), agora com os arquivos `index.ts` e `guard.ts`. Até publicar, ela segue aberta para qualquer um.
- [ ] **Contador do tutorial:** rodar `supabase/tutorial-contador.sql` no Supabase (SQL Editor). Sem ele o app funciona normal, só não conta.
- [ ] **Opcional:** rodar `supabase/uso-diario-leitura.sql` para aparelhos ainda na versão antiga contarem no painel (testar num aparelho antigo).
- [x] **Modo visitante (07/12/2026):** `supabase/visitante.sql` rodado no Supabase em 07/12/2026. Sem ele o modo visitante funciona, mas não conta visitas, pedidos de conta nem cadastros vindos dele, e quem está sem conta não vê os totais de cena pós-créditos vindos das pessoas (só os do TMDB). Regra para manter ligado: entradas por 100 visitas pelo menos dobram (de ~9 para 18+) e contas novas com 1+ título seguem em 60% ou mais; se não subir, desligar em `src/config.js` → `VISITOR_MODE = false`.
- [x] **"Apoiar o desenvolvedor" (LIGADO em 21/12/2026):** o TMDB não respondeu até 20/12; pela decisão de 14/12 o apoio voluntário entrou mesmo assim. Um lugar só: última linha do Perfil, só para quem tem conta (visitante não vê). Pix com valor livre (chave aleatória do Banco Inter, nome no código "Guilherme Nogueira Souza", cidade SAO PAULO), botões "Copiar chave Pix" e "Copiar código Pix copia e cola", assinatura por Sublu. Não libera nada. Some no app instalado pela Play Store (regra de pagamentos do Google: só doações de entidades isentas de impostos ficam fora da cobrança da Play). Privacidade e termos atualizados. Para desligar: `src/config.js` → `SUPPORT.enabled: false`. Testes: `tests/e2e/apoio.spec.js`.
- [ ] **Painel:** falta adicionar `https://sublu.com.br/painel/**` nas Redirect URLs e reenviar a função `push` (script e chave já feitos).
- [ ] Celulares: entrar por `https://poscredito.sublu.com.br`, instalar de novo, reativar notificações e apagar o ícone antigo.
- [ ] Testar o e-mail `contato@sublu.com.br` (ImprovMX com "Forwarding" verde).
- [ ] Depois que todos usarem o endereço novo: tirar `https://gns040194-prog.github.io/pos-credito/` das Redirect URLs do Supabase.
- [ ] Quando a FENEEC anunciar a próxima Semana do Cinema: cadastrar no Table Editor → `app_events`.

## Ideias adiadas
- [ ] Gerar **.apk** e publicar na **Google Play** (previsão: meados do próximo mês; US$ 25 da conta de desenvolvedor).
- [x] **Calendário** (Início → "Ver calendário" e Minha lista → aba Calendário): episódios, estreias do Quero assistir, temporadas novas e campanhas; 60 dias + "Saiu esta semana", filtros, 👥 e Google Agenda.
- [ ] **Widget** na tela do celular (depois do APK).
- [ ] Importar do **TV Time** (precisa de um arquivo de exemplo do export deles para acertar o formato).
- [ ] **"Colar lista" no Importar**: colar o texto do histórico da Crunchyroll (ou qualquer lista de nomes) → reconhecer animes/episódios → conferir e importar. Crunchyroll não tem exportação oficial; evitar ferramentas que pedem o token da conta. Alternativa completa: pedido de dados pela LGPD.
- [ ] Barra de busca no topo do Início (atalho para a Busca).
- [ ] Bolinha do perfil e sino também no topo da Busca e da Minha lista.

## Opcionais (só se precisar)
- [ ] Fechar **novos cadastros** no Supabase quando o grupo estiver completo
  (Authentication → Sign In / Providers → desmarcar "Allow new users to sign up").
- [ ] Publicar o login do Google para qualquer pessoa (logo, política de privacidade e verificação do Google).

## Feito recentemente
- [x] **Cena pós-créditos só em filmes (15/12/2026, aguardando o sim do Gui):** com a tela do título nova a informação de pós-créditos ficou grande sobre a imagem em todo título. A pedido do Gui: séries e animes não mostram mais nada de pós-créditos (nem o botão de contar; os votos já guardados ficam no banco, sem mudança). No filme, a pílula dourada sobre a imagem aparece só quando tem cena; "Sem cena pós-créditos" e "Ainda não sabemos, viu o filme? Conte" ficam numa linha discreta abaixo dos botões. Testes em `tests/e2e/tela-titulo.spec.js` e `tests/e2e/ajustes-rapidos.spec.js` (R2).
- [x] **Tela do título nova (15/12/2026, publicado):** só reorganização e polimento da tela que ele aprovou no quadro, nada de funcionalidade nova e nada no banco. Sem a capa no topo: a imagem de fundo do título cobre o alto da tela, com degradê vinho em cima e escuro embaixo; o nome grande fica por cima da imagem; uma linha com tipo, ano, duração (ou temporadas), classificação e gêneros, e outra com a nota do TMDB e a bolha. Pílulas sobre a imagem: cena pós-créditos (dourada) e situação da série. Botões de status maiores, com a seleção deslizando com um leve quique; Direção e estreia no Brasil logo abaixo dos botões; mais espaço entre os blocos, todos na ordem de hoje. Animações: a capa tocada no Início se expande para o topo do título; os cartões do Início entram em cascata só na primeira abertura; a seleção desliza também no filtro da Busca; com "reduzir movimento" ligado, tudo vira um esmaecer curto. Três pontos em aberto, resolvidos do jeito mais simples: 1) sem pílula "Nos cinemas" no topo (o bloco de cinemas já está logo abaixo dos botões); 2) título sem imagem de fundo usa a capa ampliada e desfocada (sem capa também, fica só o degradê); 3) no computador o mesmo desenho, com topo mais alto e nome maior, e o corpo segue em duas colunas. Testes em `tests/e2e/tela-titulo.spec.js` (e ajustes em `transicoes`, `ajustes-rapidos` e `reavaliacao`). Correção logo depois (aguardando o sim do Gui): no computador a imagem do topo cobria o começo da coluna da direita (Sinopse); agora a coluna fica por cima da imagem.
- [x] **Aviso de instalar fora da página do título (14/12/2026, aguardando o sim do Gui):** o aviso que flutua acima da barra de baixo cobria parte de "Onde assistir" na página do filme. Agora ele não aparece na página do título (nem nas temporadas) e volta nas outras telas; onde aparece, a tela ganha espaço embaixo para nada ficar escondido atrás dele. As regras de quando oferecer (2ª visita ou 2 títulos abertos, × esconde por 30 dias) não mudaram. Testes em `tests/e2e/instalar.spec.js` e `tests/e2e/ajustes-rapidos.spec.js` (R3).
- [x] **Passos baratos da reavaliação do site (14/12/2026, publicado):** só qualidade e velocidade, nada de funcionalidade nova. 1) O `index.html` avisa o navegador logo de cara que capas (`image.tmdb.org`) e dados (`api.themoviedb.org`) vêm do TMDB, para a primeira capa aparecer mais cedo. 2) No celular (até 767 px de largura) as capas das fileiras usam a versão de 185 px, que já fica nítida nos 112 px da fileira e pesa cerca de um terço da de 342 px; no tablet e no computador o navegador segue escolhendo pela tela. 3) R11 completo: o CSS ficou com 14 tamanhos de letra (eram 22): 10 só nas etiquetas da capa, 11, 12, 13, 15, 16, 18, 20, 22, 24, 28, 34, 40 e 52; a escala está anotada no topo do `src/index.css`. 4) Cache mais longo ficou de fora: o GitHub Pages não deixa mudar o tempo de cache (10 minutos fixos). Quem já abriu o app uma vez tem esses arquivos guardados pelo modo offline; para a nota do PageSpeed subir aqui, só trocando de hospedagem ou pondo um serviço como a Cloudflare na frente (decisão do Gui). Testes em `tests/e2e/reavaliacao.spec.js`.
- [x] **Ajustes médios do relatório do site M1, M3 a M7 (14/12/2026, aguardando o sim do Gui):** só reorganização e qualidade, nada de funcionalidade nova. M1: as fileiras do Início ficam com cara de Brasil: "Filmes em lançamento" só com estreias nos cinemas do Brasil, "Séries com episódios novos" só com séries de streaming no Brasil e sem jornal, reality, novela ou talk show; título estrangeiro sem nome em português sai das fileiras de destaque; o mesmo título aparece numa fileira só (a primeira de cima para baixo). M2 (marcar títulos antes de criar conta) ficou de fora: é funcionalidade nova. M3: na página do título, "Onde assistir" vem logo depois dos botões (filme e série) e a Dublagem vem antes do Elenco. M4: a Busca mostra só Todos, Filmes, Séries e Animes; categoria, época e streaming ficam no botão "Filtros" (abre sozinho quando há filtro escolhido, com "Limpar filtros"). M5: as fileiras de baixo só buscam capas quando a pessoa rola até perto; Minha lista, Perfil e Avisos carregam só quando abertos; desfoque com prefixo do Safari, altura de tela certa no iPhone e campos com letra de 16 px (sem zoom ao tocar); testes no motor do Safari (`npm run test:iphone`, `tests/e2e/iphone.spec.js`). M6: degradê vinho discreto no topo do Início e da tela de entrar (logo igual). M7: o app conta, só o total do dia, os toques no caminho até a conta (apresentação, Entrar do topo, botões do pedido de conta); o banco só passa a guardar depois de rodar `supabase/caminho-visitante.sql` (ainda não rodado; consulta do admin: `admin_visitor_path()`). Testes em `tests/e2e/ajustes-medios.spec.js`.
- [x] **Ajustes rápidos do relatório do site R1 a R16 (14/12/2026):** só reorganização e qualidade, nada de funcionalidade nova. R1: visitante vê no Início a frase "Onde assistir, cena pós-créditos e dublagem. Tudo num lugar." com o selo "100% gratuito, estamos em fase de testes" e o botão Criar conta grátis (fechável). R2: chip de cena pós-créditos logo abaixo do título, em todos os estados. R3: banner de instalação só depois da 2ª visita ou de abrir 2 títulos, e nunca na tela de entrada. R4: prévia ao compartilhar link (título, descrição, `public/og.png`) e descrição do manifesto. R5: a mesma data de estreia no Brasil na fita da capa e na página (lançamento nos cinemas antes da prévia). R6: botão principal na página do filme destacado (Quero ver se ainda não estreou, Assistindo em série, Já vi nos demais). R7: tela de entrar com a proposta, o selo e Criar conta do mesmo tamanho de Entrar. R8: retorno ao toque, foco visível no teclado e respeito a "reduzir movimento". R9: área de toque maior no ☆/✓ das capas e dica de uma linha. R10: relançamentos marcados e no fim de Nos cinemas. R11: tamanhos de letra reduzidos (10 só em etiquetas de capa, 11, 12, 13, 15, 16, 18). R12: personagens em português ("voz"), capas com legenda sem texto repetido para leitor de tela; ícone maskable conferido, sem mudança. R13/R14: capas leves (srcset), as 4 primeiras carregam primeiro, o resto sob demanda. R15: esqueleto das fileiras sem pulo de layout. R16: contraste do vermelho dos botões (4,7:1) e links "Ver tudo de …". Nada no banco. Testes em `tests/e2e/ajustes-rapidos.spec.js`.
- [x] **Proteção da função de cinemas (07/12/2026):** ela estava aberta para qualquer site ou robô, sem limite. Agora só aceita pedidos do app (poscredito.sublu.com.br, o endereço antigo e o computador de quem desenvolve) e no máximo 60 pedidos por minuto por aparelho; acima disso responde "tente em 1 minuto". O endereço de rede fica só na memória da função por 1 minuto, nada é gravado. Regras testadas em `tests/e2e/cinemas-protecao.spec.js`.
- [x] **Onde assistir na prévia do link de divulgação (04/12/2026):** a prévia mostra os streamings do título (ou onde alugar/comprar, se não houver streaming) e, se o filme estiver em cartaz, só "Nos cinemas" (ou "Nos cinemas a partir de 16 DEZ" se ainda vai estrear), sem dizer qual cinema nem buscar salas. Sem nada conhecido, o bloco não aparece. Só no link de divulgação; a prévia da indicação segue igual.
- [x] **Modo visitante + avisar cena pós-créditos (07/12/2026, exceção ao congelamento):** dá para usar sem conta: Início (só as fileiras públicas), busca, página do título, onde assistir, cinemas da região (a cidade fica só no aparelho), pessoas, dubladores e os totais de cena pós-créditos. Quero assistir, Já vi, episódios, favoritos, listas, Não curto, Juntos, Minha lista e Perfil pedem a conta ("Criar conta grátis / Já tenho conta / Agora não"). Quem toca em Quero assistir ou Já vi e cria a conta em até 30 minutos volta ao título já salvo. A tela de entrada ganhou "Dar uma olhada sem conta"; link de título, busca ou pessoa abre direto sem conta. Interruptor: `VISITOR_MODE` em `src/config.js`. Contadores só com totais (visitas por dia, pedidos por motivo, contas com `origem: visitante`), consulta do admin `admin_visitor_stats()`. Na página do título, quando não há informação de cena, aparece "Viu? Avise se tem cena pós-créditos" (sem conta pede a conta; com conta o aviso entra nos votos de sempre). Testes em `tests/e2e/visitante.spec.js`.
- [x] **Sem conta, abre direto no Início (07/12/2026, pedido do Gui):** quem não tem conta não vê mais a tela de entrada ao abrir o app: cai no Início, com uma barra de busca no topo ("Buscar filme, série ou anime…") que leva para a Busca. A tela de entrada fica no botão "Entrar" do topo e no endereço `#/entrar` (para quem já tem conta ir direto ao login). Atenção: desde então o contador da tela de login (`login_views`) só conta quem toca em Entrar ou abre `#/entrar`; as visitas sem conta ficam em `visitor_views`. Testes em `tests/e2e/visitante.spec.js`.
- [x] **Números das redes no painel da Sublu (22/12/2026, pedido do dono do app):** Instagram, Facebook, Threads e Kwai (TikTok fora) ficam guardados um retrato por coleta, para sempre: `social_snapshots` (seguidores, seguindo, posts, likes, views do dia, origem `api_meta`/`muse`/`manual`/`publico`) e `social_post_snapshots` (views, likes, comments, shares, saves de cada post), mais `social_coletas` (cada coleta, com falha registrada, para o painel avisar em vez de mostrar zero). Ninguém lê ou grava as tabelas direto: o formulário do painel (Kwai à mão) grava por `admin_social_save` (só administrador); os coletores (Muse e o coletor oficial da Meta) gravam por `coletor_social_save` com a chave própria de cada um (criada no SQL Editor com `coletor_nova_chave`, o banco guarda só o resumo dela), nunca com a service_role. Leitura do painel: `admin_social_stats(p_dias)`. São números das contas do próprio app, nada de usuário. Script `supabase/redes-sociais.sql`. Testes do banco em `tests/sql/` (rodam num Postgres comum em todo PR).
- [x] **Links de divulgação por rede (16/12/2026, pedido do dono do app; visitas e redes novas em 22/12/2026):** um link geral para cada rede, `https://poscredito.sublu.com.br/?de=instagram` (também `facebook`, `threads`, `kwai`, `whatsapp`; TikTok saiu em 21/12; a lista fica no painel, em `painel/projetos.js` do repositório Sublu). Cada abertura do link soma 1 visita no total do dia da rede (`count_link_view`, uma vez por aba, tabela `link_views` só com dia, rede e total); consulta do admin `admin_link_views()`. O app guarda só o nome da rede no aparelho por 7 dias e tira o `?de=` do endereço (`src/origem.js`). Ao entrar numa conta, chama `count_link_signup(p_rede)`: o servidor marca `rede` nos dados internos da conta só se ela foi criada nas últimas 24 h, uma vez, sem mexer em `origem`. Consulta do admin: `admin_link_signups()` (por rede: total, 90 dias, 30 dias, 7 dias, voltaram só com 3+). Script `supabase/links-por-rede.sql`. Testes em `tests/e2e/links-por-rede.spec.js`.
- [x] **Link de divulgação (04/12/2026, exceção ao congelamento):** para divulgar um título em grupos e redes sem que quem entra caia na sua bolha. No Compartilhar do título, só o admin vê "Link de divulgação" (endereço `#/divulga/filme/<id>` ou `#/divulga/serie/<id>`). A prévia mostra capa, sinopse e trailer com "Indicação do Pós-Crédito", sem nome de ninguém. Depois de criar a conta, a pessoa cai no título, que já entra no Quero assistir, e não é ligada a bolha nenhuma. Conta nova vinda do link ganha a marca `origem: divulgacao` (sem tabela nova) por `supabase/divulgacao.sql`; consulta do admin: `admin_promo_signups()` (total, 30 dias, 7 dias e quantas voltaram 2+ dias, esta só com 3+ contas).
- [x] **Primeiro uso mais curto (04/12/2026, exceção ao congelamento):** as 2 primeiras contas de fora entraram e não marcaram nada; o primeiro título só aparecia na 8ª tela do tutorial. Agora o tutorial abre direto em "Já viu algum destes?" (Pular leva ao Início); apelido e categorias vêm depois, opcionais; os 4 textos de apresentação saíram. No Início, quem tem menos de 3 títulos vê "Marque 3 que você já viu" (com ×). Contador anônimo por tela do tutorial (só o total do dia) em `supabase/tutorial-contador.sql`, consulta do admin: `admin_onboarding_steps()`.
- [x] **Aviso de instalar o app (03/12/2026, exceção ao congelamento):** na tela de entrada (e, para quem já entrou pelo navegador, acima da barra de baixo) aparece "Instale o Pós-Crédito". Android/Chrome: botão **Instalar** abre a mesma janela do menu "Instalar e criar atalho" (só aparece quando o navegador oferece). iPhone: balão com o caminho Compartilhar → "Adicionar à Tela de Início". Some para quem já instalou; o × (ou recusar na janela) esconde por 30 dias.
- [x] **Transições de tela (02/12/2026):** abrir uma tela desliza da direita, voltar desliza ao contrário, as abas da barra de baixo esmaecem e a capa tocada "voa" até a página do título. Recurso do próprio navegador (sem biblioteca); quem usa "reduzir movimento" no celular e navegadores sem suporte trocam de tela na hora, como antes.
- [x] **Versão nova chega sozinha (01/12/2026):** o app busca versão nova ao voltar para ele e recarrega; navegador que recusa o modo offline (dentro de WhatsApp, Instagram etc.) não vira mais aviso de erro; versão nos avisos sempre no horário de Brasília e com o código da publicação.
- [x] **Cena pós-créditos** (faz jus ao nome!): selo "Tem cena pós-créditos" / "Sem cena" / "sem informação" (sem spoiler, sem dizer onde), pelas etiquetas do TMDB + confirmação anônima de quem viu no cinema; lembrete "Fique até o fim" no quadro dos cinemas; pílula "✦ pós-créditos" nas capas em cartaz; séries: "Costuma ter".
- [x] Links para quem não tem conta: prévia do título (capa, sinopse, trailer, nota, quem convidou) + "Criar conta grátis"; depois do cadastro o título já entra no Quero assistir. Quem tem conta vai direto ao título com "Indicado por…".
- [x] "Porque você assistiu" agora mostra só as recomendações do TMDB. **Decisão: sem selo de spin-off** — o TMDB não tem esse dado e todas as regras de adivinhação (criador, estúdio, elenco) erravam em algum caso (ex.: The Tick em The Boys). Continuações de filmes seguem na caixa da coleção (dado oficial).
- [x] Painel da Sublu (`sublu.com.br/painel`, seletor de projeto), "Sugestões e problemas" no app (status + aviso quando vira "Feita"), pesquisa de satisfação (0–10, após 14 dias, no máx. a cada 90) e registro diário de uso; política de privacidade atualizada.
- [x] Supabase em dia (29/11/2026): `etapa2.sql`, `eventos.sql`, `juntos.sql`, `painel.sql`, `convites.sql`, `cenas.sql`, funções `cinemas`, `series` e `push`; Site URL = `https://poscredito.sublu.com.br/`.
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

## Segurança (varredura de 30/11/2026)
- [x] Função push só aceita pedidos do próprio banco (senha interna `push_key`).
- [x] Apelidos visíveis só para quem tem ligação (bolha, Assistir junto, Escolher juntos, avisos).
- [x] Funções do banco fechadas para quem não tem login (menos a prévia de convite); sugestões, pesquisa (1 a cada 30 dias), registro diário e Escolher juntos travados; Assistir junto com limite de 500 episódios por envio; pg_net fora da área pública.
- [x] Script `seguranca.sql` rodado e função push publicada (notificação testada: chegou). Security Advisor: de 61 para 29 avisos, todos esperados.
- [x] Senhas vazadas: só no plano Pro. No lugar: senha mínima de 8 caracteres com letras e números (Supabase + app).
- [ ] Antes da Play Store: decidir se a chave do TMDB passa a ficar escondida atrás de uma função do Supabase (hoje fica visível no código do app, como na maioria dos apps que usam TMDB).
- Avisos que continuam no Security Advisor de propósito: "Signed-In Users Can Execute SECURITY DEFINER Function" (o app precisa delas, e cada uma confere quem pede) e `invite_preview` aberta (prévia de convite para quem não tem conta).

## Recomendações na época certa (30/11/2026)
- [x] Sugeridos e "Porque você assistiu": recente = últimos 6 anos; série antiga ainda no ar conta como recente; clássico só para quem tem pelo menos 2 títulos antigos na lista; título antigo aberto libera parecidos da mesma época.
- [x] O app aprende o ano de cada título (filme: lançamento; série: último episódio ou "no ar").
- [ ] **Você:** rodar `supabase/ano.sql` (1 linha) para o ano ficar salvo na conta.

## Não curto (30/11/2026)
- [x] Segurar o dedo numa capa das recomendações = 🙅 Não curto, com Desfazer; no computador, botãozinho 🙅 ao passar o mouse (e botão direito como atalho). Dica discreta (texto certo para celular ou computador) só até o primeiro uso.
- [x] Página do título: link "🙅 Não curto" (só fora das listas).
- [x] Some de: Sugeridos, Porque você assistiu, Explorar → Sugeridos, Bem avaliados pela bolha e Escolher juntos (do baralho de todos). Busca, Em alta e Em cartaz continuam mostrando.
- [x] Aprende: 2+ "Não curto"/notas 1–2★ no mesmo gênero fazem esse gênero aparecer menos.
- [x] Perfil → "🙅 Não curto (N)" para mostrar de novo. Privado; guardado nas configurações (sem SQL).

## Retrospectiva: a voz do ano (30/11/2026)
- [x] Cartão "A voz do seu ano" (depois do "Rosto do seu ano"): dublador(a) que mais apareceu entre os 8 personagens principais dos títulos vistos no ano (Dublagem Wiki), mínimo 2 títulos, até 3 personagens, "(se você assistiu dublado 😄)". Entra no resumo final e na imagem de compartilhar.

## Base técnica (30/11/2026) — sem recursos novos por enquanto
- [x] Testes automáticos no projeto (`npm test`, 9 testes: recomendações/época, Não curto no celular e no PC, calendário, retrospectiva/voz do ano, senha, prévia de convite, espaço no aparelho). Rodam antes de cada publicação.
- [x] Espaço no aparelho: lixo de versões antigas apagado ao abrir; acima de ~3,5 MB limpa cache; se encher, apaga cache e salva a lista (nunca apaga dados).
- [x] Telas pouco usadas carregam só quando abertas (abertura: 728 KB → 632 KB; o resto é React/Supabase).
- [x] Erro achado pelos testes: no Android, segurar a capa podia marcar 2 títulos como Não curto. Corrigido.
- [x] Aviso de erros: registro técnico sem dados pessoais (`app_errors`, apaga em 90 dias), aviso para o admin (máx. 5/hora), tela amigável no lugar da tela branca e recarga automática quando sai versão nova. Privacidade atualizada.
- [ ] **Você:** rodar `supabase/erros.sql`. Ver detalhes dos erros: Supabase → Table Editor → `app_errors`.
- [ ] Próximos: plano B se Ingresso.com ou Dublagem Wiki pararem; rever fileiras do Início com a opinião dos testadores.

## Painel: contas novas (30/11/2026)
- [x] Bloco "Contas novas · 30 dias" (média/mediana de títulos, % com 1/5/20, o que usaram no começo; sem admins; médias só com 3+ contas) e ativos estimados pelo que marcaram.
- [ ] **Você:** rodar `supabase/painel-contas-novas.sql`.

## Erro corrigido: painel não contava o uso (30/11/2026)
- [x] O registro diário (`user_days`) usava "insere ou ignora", que exige permissão de leitura que a tabela não tem: falhava calado desde o começo e o painel mostrava 0 em "usaram nos últimos 7 dias"/"voltaram". Agora é inserção simples ("já existe" conta como sucesso) e, se falhar, vai para o aviso de erros. Teste novo: `tests/e2e/uso.spec.js`. Os dias anteriores não foram registrados (não dá para recuperar).


## Pesquisa de satisfação: "O que você mais curte?" (23/12/2026)
- [x] Depois de uma nota 9 ou 10, no lugar da caixa de texto aparecem toques: Cenas pós-créditos, Dublagem, Onde assistir, Assistir junto e Estreias, mais uma linha opcional ("Em uma linha"). Nota até 8 continua com a caixa de texto.
- [x] A pesquisa só aparece com **30 dias de conta** (eram 14), para a pessoa ter usado o app antes de dar nota (pedido do Gui, 23/12).
- [x] Sem script no Supabase: o que a pessoa tocou vai no mesmo campo de comentário (ex.: "Mais curte: Dublagem, Estreias · texto").
- [x] Testes em `tests/e2e/satisfacao.spec.js`.

## Busca: filtro por streaming (02/12/2026)
- [x] Na busca, ao lado de "Todas as épocas", escolha "Todos os streamings" ou um deles (Netflix, Prime Video, Disney+, Max, Globoplay, Apple TV+, Paramount+, Crunchyroll). Fica no endereço, como os outros filtros.
- [x] Vale para o Brasil e só para assinatura (não conta aluguel/compra). Dados do TMDB/JustWatch, os mesmos de "Onde assistir no Brasil".
- [x] Leve: o app só consulta o streaming de cada título quando o filtro está ligado, e guarda na memória enquanto o app está aberto. Com filtro, a fileira "Pessoas" some.
- [x] Teste novo: `tests/e2e/busca.spec.js`.
- [x] **Correção (03/12/2026):** o seletor só aparecia depois de digitar, então ao abrir a Busca não se via streaming nenhum. Agora a Busca abre com "Por streaming" (botões); tocar num deles mostra os mais populares dele no Brasil, com Todos/Filmes/Séries/Animes, numa consulta só ao TMDB (sem consultar título por título). Tocar de novo desliga e as Categorias voltam. Páginas de categoria continuam sem esse filtro (decisão do dono). Teste novo no mesmo arquivo.

## Convite de conta mais claro (23/12/2026)
- [x] Quem está sem conta e toca em "Quero assistir" ou "Já vi" vê a **capa e o nome do título** no pedido de conta, com a linha "Conta grátis em 1 toque…".
- [x] Botões do pedido: **"Continuar com Google"** (vai direto ao Google, sem passar pela tela de entrar), "Usar e-mail", "Já tenho conta" e "Agora não". O título tocado continua guardado para entrar na lista depois do cadastro.
- [x] Sem script no Supabase: o Google conta como "pedido-criar", igual ao "Usar e-mail". A tela do Google mostra o endereço do Supabase (já era assim na tela de entrar).
- [x] As telas inteiras sem conta (Juntos, Minha lista, Perfil) continuam com "Criar conta grátis".
- [x] Testes em `tests/e2e/visitante.spec.js`.

## Contador da tela de login (03/12/2026)
- [x] Cada abertura da tela de entrar/criar conta soma 1 no total do dia (tabela `login_views`). Não guarda quem abriu: sem IP, sem e-mail, sem identificador. Recarregar na mesma aba não conta de novo; quem já está logado e a troca de senha não contam. Se o servidor falhar, a tela de login segue normal. Política de privacidade atualizada.
- [x] Teste novo: `tests/e2e/visitas.spec.js`.
- [ ] **Você:** rodar `supabase/visitas-login.sql`. Ver os números: SQL Editor → `select day, n from login_views order by day desc;` (no painel: função `admin_login_views()`, aberturas e contas novas por dia, só para admin).

## Capas do tutorial: "Marcar depois" (23/12/2026)
- [x] Na tela das capas, com nada marcado, o botão de baixo dizia só "Continuar". Agora diz **"Marcar depois"**, com a linha "Dá para marcar pelo ✓ das capas no Início." Ao marcar um título, volta o "Pronto (n vistos)". Sem botão novo e sem script no Supabase: quem tocou em "Marcar depois" = apelido menos marcou no contador do tutorial.
- [x] Teste novo em `tests/e2e/primeiro-uso.spec.js`.

## Erro corrigido: recuperar e trocar senha (16/12/2026)
- [x] **Link de recuperação do e-mail:** só funcionava no mesmo navegador onde a pessoa pediu (o app esperava uma "chave" guardada ali). Aberto em outro navegador ou app, não chegava à tela de nova senha. Agora o pedido sai num formato que abre em qualquer navegador; o app tira a entrada do endereço na hora e abre "Nova senha" (com confirmação). Ao salvar, mostra "Senha nova salva!" e entra no app. Sem mudar nada nas configurações do Supabase.
- [x] **Link gasto ou vencido:** antes abria uma tela vazia. Agora a tela de entrada avisa e explica como pedir outro. Qualquer endereço desconhecido do app volta para o Início.
- [x] **Minha conta:** a linha do e-mail parecia botão e não fazia nada; agora é só informação. Nova linha "Trocar senha" (só para quem entrou com e-mail e senha): pede a senha atual, a nova e a confirmação. Quem entrou só com Google não vê a opção (a senha é a da conta Google).
- [x] Testes novos: `tests/e2e/recuperar-senha.spec.js`, `tests/e2e/conta-senha.spec.js` e um no `iphone.spec.js`.
- Links de recuperação enviados antes desta correção continuam sem servir: peça um novo.

## Erro corrigido: capa repetida no Escolher juntos (24/12/2026)
- [x] A tela do match se atualiza a cada 4 segundos. Às vezes essa atualização chegava com os votos de antes do último voto chegar ao servidor, e a capa já respondida (curti, não ou já vi) voltava para o topo do baralho. Agora o app guarda os votos dados naquela tela e nunca mostra de novo uma capa já respondida, mesmo se a atualização chegar atrasada. Se o voto não for salvo por falta de internet, a capa volta (como antes), com o aviso.
- [x] Capa de título que já está como visto, assistindo ou abandonado na sua lista sai do baralho na hora.
- [x] Teste novo: `tests/e2e/match-sem-repetir.spec.js`. Sem script no Supabase.
