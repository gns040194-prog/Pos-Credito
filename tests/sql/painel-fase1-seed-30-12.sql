-- Semente do "estado real de produção" para o caminho de teste da Fase 1 (usado por tests/sql/rodar-fase1-producao.sh).
-- Reproduz o que o formulário do painel gravou em 30/12/2026, do mesmo jeito que gravou: pela admin_social_save
-- (fonte manual), com o título completo no raw e SEM link — por isso o id de cada vídeo é "nome:<slug do título>",
-- inclusive os 2 que já existiam pelo id do link desde 24/12 (é essa a duplicidade que a limpeza resolve).
-- Conta do Kwai na leitura de 30/12: 127 seguidores, 995 curtidas no perfil (repetidos a cada salvamento, como no painel).
-- Números (views/curtidas/comentários/compartilhamentos) dos prints da Central de dados do Kwai de 30/12/2026.
\set ON_ERROR_STOP 1
set role authenticated;
select set_config('teste.uid', '00000000-0000-0000-0000-00000000000a', false);
select public.admin_social_save('kwai', $json${"seguidores": 127, "total_likes": 995, "posts": [
  {"id": "nome:abriu-a-hbo-max-esperando-harry-potter-e-nao-tem-episodio-hoje", "views": 1060, "likes": 51, "comments": 0, "shares": 21, "raw": {"titulo": "Abriu a HBO Max esperando Harry Potter e não tem episódio hoje?"}},
  {"id": "nome:faltam-2-dias-pra-harry-potter-voltar", "views": 983, "likes": 46, "comments": 0, "shares": 19, "raw": {"titulo": "Faltam 2 dias pra Harry Potter voltar"}},
  {"id": "nome:chris-evans-sequestrado-por-anya-taylor-joy-sacrificio-estreia-amanha", "views": 960, "likes": 44, "comments": 0, "shares": 18, "raw": {"titulo": "Chris Evans sequestrado por Anya Taylor-Joy — Sacrifício estreia AMANHÃ"}},
  {"id": "nome:voce-aguenta-9-dias-sem-episodio-novo", "views": 959, "likes": 46, "comments": 0, "shares": 18, "raw": {"titulo": "Você aguenta 9 dias sem episódio novo?"}},
  {"id": "nome:vai-ao-cinema-hoje-nao-levante-da-poltrona", "views": 875, "likes": 38, "comments": 0, "shares": 15, "raw": {"titulo": "Vai ao cinema hoje? Não levante da poltrona"}},
  {"id": "nome:sete-episodios-de-uma-vez-spirit-circle", "views": 817, "likes": 32, "comments": 0, "shares": 13, "raw": {"titulo": "Sete episódios de uma vez... Spirit Circle"}},
  {"id": "nome:e-hoje-harry-potter-voltou", "views": 794, "likes": 32, "comments": 0, "shares": 13, "raw": {"titulo": "É HOJE. Harry Potter voltou"}},
  {"id": "nome:voce-vai-passar-a-virada-dentro-de-um-episodio", "views": 779, "likes": 29, "comments": 0, "shares": 12, "raw": {"titulo": "Você vai passar a virada DENTRO de um episódio?"}},
  {"id": "nome:voce-sabe-quanto-tempo-da-sua-vida-ja-gastou-assistindo-filmes-e-series", "views": 731, "likes": 26, "comments": 0, "shares": 10, "raw": {"titulo": "Você sabe quanto tempo da sua vida já gastou assistindo filmes e séries?"}},
  {"id": "nome:hyrule-de-verdade-apareceu-essa-semana", "views": 727, "likes": 22, "comments": 0, "shares": 9, "raw": {"titulo": "Hyrule de verdade apareceu essa semana"}},
  {"id": "nome:o-tv-time-acabou-e-voce-ficou-orfao", "views": 698, "likes": 22, "comments": 0, "shares": 9, "raw": {"titulo": "O TV Time acabou e você ficou órfão?"}},
  {"id": "nome:seis-episodios-novos-cairam-hoje", "views": 613, "likes": 18, "comments": 0, "shares": 7, "raw": {"titulo": "Seis episódios novos caíram hoje"}},
  {"id": "nome:e-amanha-o-pirraca-cortado-dos-filmes-por-25-anos", "views": 602, "likes": 15, "comments": 0, "shares": 6, "raw": {"titulo": "É amanhã. O Pirraça, cortado dos filmes por 25 anos"}},
  {"id": "nome:janeiro-vai-lotar-sua-lista", "views": 558, "likes": 14, "comments": 0, "shares": 6, "raw": {"titulo": "Janeiro vai lotar sua lista"}},
  {"id": "nome:voce-sabia-que-hoje-tem-harry-potter-de-novo-mas-nao-e-episodio-novo", "views": 484, "likes": 12, "comments": 0, "shares": 4, "raw": {"titulo": "Você sabia que hoje tem Harry Potter de novo... mas não é episódio novo?"}},
  {"id": "nome:onde-assistir-brad-pitt-e-tony-ramos-estrearam", "views": 402, "likes": 7, "comments": 0, "shares": 3, "raw": {"titulo": "Onde assistir — Brad Pitt e Tony Ramos estrearam"}},
  {"id": "nome:amanha-22h-acaba-stranger-things", "views": 264, "likes": 9, "comments": 0, "shares": 3, "raw": {"titulo": "Amanhã, 22h, acaba Stranger Things"}},
  {"id": "nome:nota-no-chao-sucesso-no-topo", "views": 169, "likes": 7, "comments": 0, "shares": 3, "raw": {"titulo": "Nota no chão, sucesso no topo?"}}
]}$json$::jsonb);
reset role;
