-- Conferência do caminho de produção da Fase 1 (rode com tests/sql/rodar-fase1-producao.sh).
-- O banco deste caminho nasceu SÓ com o estado real de produção: imitação do Supabase (base.sql),
-- redes-sociais.sql (as 4 tabelas que existem de verdade), o lançamento de 24/12 e a semente de 30/12.
-- Depois rodaram painel-redes-fase1.sql (2x) e a limpeza do Kwai (2x) — aqui se confere o resultado final.
\set ON_ERROR_STOP 1
create function pg_temp.ok(c boolean, msg text) returns void language plpgsql as $$ begin if c is not true then raise exception 'FALHA: %', msg; end if; raise notice 'ok    %', msg; end $$;
grant execute on all functions in schema pg_temp to anon, authenticated;

-- ===== O registro canônico nasceu do estado real (nada de social_posts antes da Fase 1) =====
select pg_temp.ok((select count(*) from social_posts where rede = 'kwai' and mesclado_em_id is null) = 23, 'produção: 23 vídeos canônicos do Kwai (18 dos prints + 5 antigos)');
select pg_temp.ok((select count(*) from social_posts where rede = 'kwai' and mesclado_em_id is not null) = 2, 'produção: 2 apelidos mesclados');
select pg_temp.ok((select count(*) from social_post_snapshots where rede = 'kwai') = 25, 'produção: as 25 leituras do Kwai foram preservadas (7 de 24/12 + 18 de 30/12), nada apagado');

-- ===== As duas mesclagens uniram as leituras certas =====
select pg_temp.ok((select count(*) from social_post_snapshots where rede = 'kwai' and post_id_externo = 'https://www.kwai.com/@poscreditoapp/video/5245717779131381948') = 2, 'produção: "Faltam 2 dias" ficou com 2 leituras no id do link');
select pg_temp.ok((select min(views) from social_post_snapshots where rede = 'kwai' and post_id_externo = 'https://www.kwai.com/@poscreditoapp/video/5245717779131381948') = 886 and (select max(views) from social_post_snapshots where rede = 'kwai' and post_id_externo = 'https://www.kwai.com/@poscreditoapp/video/5245717779131381948') = 983, 'produção: leituras de 886 (24/12) e 983 (30/12) juntas no mesmo vídeo');
select pg_temp.ok((select titulo from social_posts where rede = 'kwai' and post_id_externo = 'https://www.kwai.com/@poscreditoapp/video/5245717779131381948') = 'Faltam 2 dias pra Harry Potter voltar', 'produção: destino da mesclagem ficou com o título completo');
select pg_temp.ok((select count(*) from social_post_snapshots where rede = 'kwai' and post_id_externo = 'https://www.kwai.com/@poscreditoapp/video/5194770805149895112') = 2, 'produção: "Onde assistir — Brad Pitt e Tony Ramos" ficou com 2 leituras no id do link');
select pg_temp.ok((select min(views) from social_post_snapshots where rede = 'kwai' and post_id_externo = 'https://www.kwai.com/@poscreditoapp/video/5194770805149895112') = 196 and (select max(views) from social_post_snapshots where rede = 'kwai' and post_id_externo = 'https://www.kwai.com/@poscreditoapp/video/5194770805149895112') = 402, 'produção: leituras de 196 (24/12) e 402 (30/12) juntas no mesmo vídeo');
select pg_temp.ok((select titulo from social_posts where rede = 'kwai' and post_id_externo = 'https://www.kwai.com/@poscreditoapp/video/5194770805149895112') = 'Onde assistir — Brad Pitt e Tony Ramos estrearam', 'produção: segundo destino ficou com o título completo');

-- ===== Os 5 antigos que NÃO são duplicata: registro próprio, pendente, sem mesclar =====
select pg_temp.ok((select count(*) from social_posts where rede = 'kwai' and mesclado_em_id is null and pendente and post_id_externo in ('nome:faltam-3-dias', 'nome:faltam-4-dias', 'nome:faltam-6-dias', 'nome:maratona-8-filmes', 'nome:doutor-destino-maior-estreia')) = 5, 'produção: os 5 vídeos antigos de 24/12 marcados pendente, nenhum mesclado');

-- ===== Datas e etiquetas dos 18 vídeos dos prints =====
select pg_temp.ok((select count(*) from social_posts where rede = 'kwai' and mesclado_em_id is null and publicado_em is not null) = 18, 'produção: os 18 vídeos dos prints ganharam data de publicação');
select pg_temp.ok((select count(*) from social_posts where rede = 'kwai' and mesclado_em_id is null and formato is not null and tema is not null) = 18, 'produção: os 18 vídeos dos prints ganharam formato e tema');
select pg_temp.ok((select count(*) from social_posts where rede = 'kwai' and mesclado_em_id is null and publicado_em is null) = 5, 'produção: sem data de publicação só os 5 pendentes (como na PARTE 4 do script de limpeza)');

-- ===== Scorecard de contas no banco que subiu do estado real =====
set role authenticated;
select set_config('teste.uid', '00000000-0000-0000-0000-00000000000a', false);
select set_config('teste.contas', public.admin_social_contas()::text, false);
reset role;
select pg_temp.ok((current_setting('teste.contas')::json ->> 'total_contas')::int = (select count(*) from auth.users u where u.id not in (select user_id from app_admins)), 'produção: total de contas do scorecard bate com auth.users sem os admins');
select pg_temp.ok((current_setting('teste.contas')::json ->> 'meta_mensal')::int = 5, 'produção: meta padrão de 5 contas novas por mês no scorecard');
