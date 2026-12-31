-- Painel Redes — Fase 1: limpeza do Kwai (31/12/2026). Cole no Supabase: SQL Editor > New query > Run.
-- COLE O ARQUIVO INTEIRO, sem apagar linhas de comentário nem recortar trechos.
-- Pré-requisitos: redes-sociais.sql, lancamentos/redes-2026-12-24.sql e painel-redes-fase1.sql já rodados. Pode rodar de novo: o que já foi feito é pulado com aviso.
-- O problema: em 30/12 os vídeos do Kwai foram digitados de novo no formulário, com o título completo e SEM o link.
-- Sem link, o formulário gera o id pelo nome ("nome:..."), então 2 vídeos que já existiam pelo id do link (lançados em 24/12)
-- viraram registro duplicado: o mesmo vídeo com dois ids, dois títulos e dois números. Este script mescla os 2 pares,
-- preservando TODAS as leituras (a de 24/12 vira leitura antiga do mesmo vídeo — histórico, não lixo).
-- Identidade conferida em 31/12/2026 nas páginas públicas do Kwai (título da página de cada link):
--   https://www.kwai.com/@poscreditoapp/video/5245717779131381948 = "Faltam 2 dias pra Harry Potter voltar"
--     (a leitura de 24/12 desse id: 886 views, 40 curtidas; a de 30/12, no registro duplicado: 983 views, 46 curtidas, 19 compartilhamentos)
--   https://www.kwai.com/@poscreditoapp/video/5194770805149895112 = "Onde assistir — Brad Pitt e Tony Ramos estrearam"
--     (24/12: 196 views, 3 curtidas; 30/12 duplicado: 402 views, 7 curtidas, 3 compartilhamentos)
-- As outras 5 linhas genéricas de 24/12 ("Faltam 3 dias", "Faltam 4 dias", "Faltam 6 dias", "Maratona 8 filmes",
-- "Doutor Destino maior estreia") NÃO são duplicatas: são vídeos mais antigos, fora da lista de prints de 30/12.
-- Elas ficam como registro próprio, marcadas "pendente" (título curto e sem data) até alguém identificar cada uma — nada é apagado.
-- Datas de publicação: as dos prints da Central de dados do Kwai enviados em 30/12 (dia conferido; a hora é meio-dia, aproximada).
-- Para desfazer uma mesclagem: update public.social_post_snapshots set post_id_externo = '<id de origem>' where rede = 'kwai'
--   and post_id_externo = '<id de destino>' and coletado_em < '<data da mesclagem>'; e update public.social_posts
--   set mesclado_em_id = null where rede = 'kwai' and post_id_externo = '<id de origem>'; (as leituras movidas ficam registradas em social_coletas.)

set search_path = public;
-- ===== GUARDA — pré-requisitos: falha rápida e nomeada, antes de qualquer leitura ou mudança =====
do $$ begin
  if to_regclass('public.social_posts') is null then
    raise exception 'Limpeza do Kwai parada: a tabela social_posts não existe — rode supabase/painel-redes-fase1.sql antes deste script';
  end if;
  if not exists (select 1 from social_posts where rede = 'kwai') then
    raise exception 'Limpeza do Kwai parada: nenhum vídeo do Kwai no registro canônico — confira se redes-sociais.sql e lancamentos/redes-2026-12-24.sql já rodaram';
  end if;
end $$;

-- ===== PARTE 0 — conferência (só leitura): os vídeos do Kwai e suas leituras antes da limpeza =====
select sp.post_id_externo, sp.titulo, sp.publicado_em, sp.mesclado_em_id,
       (select count(*) from social_post_snapshots s where s.rede = sp.rede and s.post_id_externo = sp.post_id_externo) as leituras,
       (select s.views from social_post_snapshots s where s.rede = sp.rede and s.post_id_externo = sp.post_id_externo order by s.coletado_em desc limit 1) as views_recentes
from social_posts sp where sp.rede = 'kwai' order by leituras desc, sp.titulo;

-- ===== PARTE 1 — as duas mesclagens =====
-- 1A) "Faltam 2 dias pra Harry Potter voltar": origem = registro "nome:..." de 30/12; destino = id do link (24/12).
do $$ declare v_origem text; v_destino text := 'https://www.kwai.com/@poscreditoapp/video/5245717779131381948'; n int; d_id bigint; begin
  if not exists (select 1 from social_posts where rede = 'kwai' and post_id_externo = v_destino) then raise exception 'destino não encontrado: %', v_destino; end if;
  select count(*), min(post_id_externo) into n, v_origem from social_posts where rede = 'kwai' and mesclado_em_id is null and post_id_externo like 'nome:%' and titulo ilike 'Faltam 2 dias pra Harry Potter voltar%';
  if n = 0 then raise notice 'Faltam 2 dias: nenhum registro duplicado encontrado (já mesclado?) — nada feito.';
  elsif n > 1 then raise exception 'Faltam 2 dias: % registros casam com o título — confira a PARTE 0 e ajuste o script', n;
  else
    select id into d_id from social_posts where rede = 'kwai' and post_id_externo = v_destino;
    update social_post_snapshots set post_id_externo = v_destino where rede = 'kwai' and post_id_externo = v_origem;
    get diagnostics n = row_count;
    update social_posts set titulo = (select titulo from social_posts where rede = 'kwai' and post_id_externo = v_origem), publicado_em = timestamptz '2026-12-23 12:00:00-03', url = coalesce(url, v_destino), atualizado_em = now() where rede = 'kwai' and post_id_externo = v_destino;
    update social_posts set mesclado_em_id = d_id, atualizado_em = now() where rede = 'kwai' and post_id_externo = v_origem;
    insert into social_coletas (rede, fonte, ok, mensagem) values ('kwai', 'manual', true, left('mesclagem de vídeos: ' || v_origem || ' → ' || v_destino || ' (' || n || ' leitura(s) movida(s), histórico preservado)', 300));
    raise notice 'Faltam 2 dias: % leitura(s) movida(s) de % para o id do link.', n, v_origem;
  end if;
end $$;
-- 1B) "Onde assistir — Brad Pitt e Tony Ramos estrearam": origem = registro "nome:..." de 30/12; destino = id do link (24/12).
do $$ declare v_origem text; v_destino text := 'https://www.kwai.com/@poscreditoapp/video/5194770805149895112'; n int; d_id bigint; begin
  if not exists (select 1 from social_posts where rede = 'kwai' and post_id_externo = v_destino) then raise exception 'destino não encontrado: %', v_destino; end if;
  select count(*), min(post_id_externo) into n, v_origem from social_posts where rede = 'kwai' and mesclado_em_id is null and post_id_externo like 'nome:%' and titulo ilike 'Onde assistir%Brad Pitt e Tony Ramos%';
  if n = 0 then raise notice 'Onde assistir (Brad Pitt/Tony Ramos): nenhum registro duplicado encontrado (já mesclado?) — nada feito.';
  elsif n > 1 then raise exception 'Onde assistir: % registros casam com o título — confira a PARTE 0 e ajuste o script', n;
  else
    select id into d_id from social_posts where rede = 'kwai' and post_id_externo = v_destino;
    update social_post_snapshots set post_id_externo = v_destino where rede = 'kwai' and post_id_externo = v_origem;
    get diagnostics n = row_count;
    update social_posts set titulo = (select titulo from social_posts where rede = 'kwai' and post_id_externo = v_origem), publicado_em = timestamptz '2026-12-24 12:00:00-03', url = coalesce(url, v_destino), atualizado_em = now() where rede = 'kwai' and post_id_externo = v_destino;
    update social_posts set mesclado_em_id = d_id, atualizado_em = now() where rede = 'kwai' and post_id_externo = v_origem;
    insert into social_coletas (rede, fonte, ok, mensagem) values ('kwai', 'manual', true, left('mesclagem de vídeos: ' || v_origem || ' → ' || v_destino || ' (' || n || ' leitura(s) movida(s), histórico preservado)', 300));
    raise notice 'Onde assistir: % leitura(s) movida(s) de % para o id do link.', n, v_origem;
  end if;
end $$;

-- ===== PARTE 2 — data de publicação, formato e tema dos 18 vídeos dos prints de 30/12 =====
-- Só preenche o que está vazio (não sobrescreve correção manual). Casa pelo começo do título completo.
update social_posts sp set publicado_em = coalesce(sp.publicado_em, (v.dia + interval '12 hours') at time zone 'America/Sao_Paulo'),
                           formato = coalesce(sp.formato, v.formato), tema = coalesce(sp.tema, v.tema),
                           pendente = false, atualizado_em = now()
from (values
  ('Abriu a HBO Max esperando Harry Potter', date '2026-12-27', 'dica-episodio', 'harry-potter'),
  ('Faltam 2 dias pra Harry Potter voltar', date '2026-12-23', 'contagem-regressiva', 'harry-potter'),
  ('Chris Evans sequestrado por Anya Taylor-Joy', date '2026-12-29', 'noticia-quente', 'sacrificio'),
  ('Você aguenta 9 dias sem episódio novo', date '2026-12-25', 'contagem-regressiva', 'harry-potter'),
  ('Vai ao cinema hoje', date '2026-12-28', 'dica-episodio', 'cinema'),
  ('Sete episódios de uma vez', date '2026-12-28', 'noticia-quente', 'spirit-circle'),
  ('É HOJE. Harry Potter voltou', date '2026-12-25', 'noticia-quente', 'harry-potter'),
  ('Você vai passar a virada DENTRO de um episódio', date '2026-12-29', 'noticia-quente', 'stranger-things'),
  ('Você sabe quanto tempo da sua vida já gastou', date '2026-12-27', 'tutorial-app', 'pos-credito'),
  ('Hyrule de verdade apareceu essa semana', date '2026-12-26', 'noticia-quente', 'zelda'),
  ('O TV Time acabou e você ficou órfão', date '2026-12-28', 'noticia-quente', 'tv-time'),
  ('Seis episódios novos caíram hoje', date '2026-12-27', 'noticia-quente', 'os-assassinatos-de-are'),
  ('É amanhã. O Pirraça', date '2026-12-24', 'bastidores', 'harry-potter'),
  ('Janeiro vai lotar sua lista', date '2026-12-27', 'lista', 'calendario-estreias'),
  ('Você sabia que hoje tem Harry Potter de novo', date '2026-12-28', 'bastidores', 'harry-potter'),
  ('Onde assistir', date '2026-12-24', 'noticia-quente', 'estreias-streaming'),
  ('Amanhã, 22h, acaba Stranger Things', date '2026-12-30', 'camera', 'stranger-things'),
  ('Nota no chão, sucesso no topo', date '2026-12-30', 'opiniao', 'sacrificio')
) v(prefixo, dia, formato, tema)
where sp.rede = 'kwai' and sp.mesclado_em_id is null and sp.titulo ilike v.prefixo || '%';

-- ===== PARTE 3 — as 5 linhas genéricas de 24/12 que NÃO são duplicatas: registro próprio, identificação pendente =====
update social_posts set pendente = true, atualizado_em = now()
where rede = 'kwai' and mesclado_em_id is null
  and post_id_externo in ('nome:faltam-3-dias', 'nome:faltam-4-dias', 'nome:faltam-6-dias', 'nome:maratona-8-filmes', 'nome:doutor-destino-maior-estreia');

-- ===== PARTE 4 — conferência final (só leitura) =====
-- Esperado: 23 registros canônicos do Kwai (18 dos prints + 5 antigos pendentes), 2 apelidos mesclados,
-- e os dois vídeos do link com 2 leituras cada (24/12 e 30/12).
select count(*) filter (where mesclado_em_id is null) as videos_canonicos,
       count(*) filter (where mesclado_em_id is not null) as apelidos_mesclados,
       count(*) filter (where mesclado_em_id is null and publicado_em is null) as sem_data_publicacao,
       count(*) filter (where mesclado_em_id is null and pendente) as pendentes
from social_posts where rede = 'kwai';
select sp.titulo, sp.publicado_em::date as publicado, sp.formato, sp.tema,
       (select count(*) from social_post_snapshots s where s.rede = sp.rede and s.post_id_externo = sp.post_id_externo) as leituras,
       (select s.views from social_post_snapshots s where s.rede = sp.rede and s.post_id_externo = sp.post_id_externo order by s.coletado_em desc limit 1) as views_recentes
from social_posts sp where sp.rede = 'kwai' and sp.mesclado_em_id is null order by views_recentes desc nulls last;
