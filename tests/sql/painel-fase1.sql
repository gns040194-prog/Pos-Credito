-- Testes de supabase/painel-redes-fase1.sql e do efeito de supabase/lancamentos/painel-fase1-kwai.sql (rode com tests/sql/rodar.sh).
-- Ordem no rodar.sh: redes-sociais.sql, lançamento de 24/12, painel-redes-fase1.sql (2x) e a limpeza do Kwai já rodaram.
-- A duplicidade de 30/12 é simulada aqui com admin_social_save, do mesmo jeito que o formulário do painel grava.
\set ON_ERROR_STOP 1
create function pg_temp.ok(c boolean, msg text) returns void language plpgsql as $$ begin if c is not true then raise exception 'FALHA: %', msg; end if; raise notice 'ok    %', msg; end $$;
create function pg_temp.erro(cmd text, trecho text, msg text) returns void language plpgsql as $$ begin begin execute cmd; exception when others then if position(trecho in sqlerrm) > 0 then raise notice 'ok    %', msg; return; end if; raise exception 'FALHA: % (erro foi: %)', msg, sqlerrm; end; raise exception 'FALHA: % (não deu erro)', msg; end $$;
grant execute on all functions in schema pg_temp to anon, authenticated;

-- ===== Registro canônico nasceu do que já existia =====
select pg_temp.ok((select count(*) from social_posts where rede = 'kwai') >= 7, 'base limpa: os 7 vídeos do Kwai de 24/12 viraram registro canônico');
select pg_temp.ok((select pendente from social_posts where rede = 'kwai' and post_id_externo = 'nome:doutor-destino-maior-estreia'), 'base limpa: vídeo antigo sem data e sem link fica marcado pendente, não some');
select pg_temp.ok((select impulsionado from social_posts where rede = 'tiktok' and post_id_externo = 'nome:nao-sai-da-sala'), 'base limpa: impulsionado de 24/12 (pago no raw) virou campo do registro');
set role anon;
select pg_temp.erro('select * from public.social_posts', 'permission denied', 'quem está sem conta não lê o registro canônico');
reset role;

-- ===== Simula a duplicidade de 30/12 e mescla pela função =====
set role authenticated;
select set_config('teste.uid', '00000000-0000-0000-0000-00000000000a', false);
select public.admin_social_save('kwai', '{"posts":[{"id":"nome:faltam-2-dias-pra-harry-potter-voltar","views":983,"likes":46,"comments":0,"shares":19,"raw":{"titulo":"Faltam 2 dias pra Harry Potter voltar"}}]}'::jsonb);
-- As conferências diretas nas tabelas rodam como dono: social_posts não tem leitura direta para authenticated (só pelas funções de admin, como desenhado).
reset role;
select pg_temp.ok((select count(*) from social_posts where rede = 'kwai' and mesclado_em_id is null and post_id_externo in ('nome:faltam-2-dias-pra-harry-potter-voltar', 'https://www.kwai.com/@poscreditoapp/video/5245717779131381948')) = 2, 'duplicidade simulada: mesmo vídeo em 2 registros (link e nome)');
set role authenticated;
select public.admin_social_mesclar_posts('kwai', 'nome:faltam-2-dias-pra-harry-potter-voltar', 'https://www.kwai.com/@poscreditoapp/video/5245717779131381948');
reset role;
select pg_temp.ok((select count(*) from social_post_snapshots where rede = 'kwai' and post_id_externo = 'https://www.kwai.com/@poscreditoapp/video/5245717779131381948') = 2, 'mesclagem: as 2 leituras (886 de 24/12 e 983 de 30/12) ficaram no mesmo vídeo');
select pg_temp.ok((select views from social_post_snapshots where rede = 'kwai' and post_id_externo = 'https://www.kwai.com/@poscreditoapp/video/5245717779131381948' order by coletado_em limit 1) = 886, 'mesclagem: a leitura antiga foi preservada, não apagada');
select pg_temp.ok((select mesclado_em_id is not null from social_posts where rede = 'kwai' and post_id_externo = 'nome:faltam-2-dias-pra-harry-potter-voltar'), 'mesclagem: a origem virou apelido do destino');
select pg_temp.ok((select titulo from social_posts where rede = 'kwai' and post_id_externo = 'https://www.kwai.com/@poscreditoapp/video/5245717779131381948') = 'Faltam 2 dias pra Harry Potter voltar', 'mesclagem: o destino ficou com o título completo');
-- Gravar de novo pelo nome antigo cai no vídeo certo (a duplicidade não volta pelo formulário)
set role authenticated;
select public.admin_social_save('kwai', '{"posts":[{"id":"nome:faltam-2-dias-pra-harry-potter-voltar","views":990,"likes":47,"raw":{"titulo":"Faltam 2 dias pra Harry Potter voltar"}}]}'::jsonb);
reset role;
select pg_temp.ok((select views from social_post_snapshots where rede = 'kwai' and post_id_externo = 'https://www.kwai.com/@poscreditoapp/video/5245717779131381948' order by coletado_em desc limit 1) = 990 and not exists (select 1 from social_post_snapshots where rede = 'kwai' and post_id_externo = 'nome:faltam-2-dias-pra-harry-potter-voltar'), 'apelido resolve: leitura nova pelo nome antigo cai no registro do link, sem duplicar');
set role authenticated;
select pg_temp.ok((public.admin_social_mesclar_posts('kwai', 'nome:faltam-2-dias-pra-harry-potter-voltar', 'https://www.kwai.com/@poscreditoapp/video/5245717779131381948') ->> 'ja_mesclado')::boolean, 'mesclar de novo o mesmo par: não faz nada, sem erro');

-- ===== Editar registro (data, etiquetas) =====
select public.admin_social_post_editar('kwai', 'https://www.kwai.com/@poscreditoapp/video/5245717779131381948', null, now() - interval '7 days', 'contagem-regressiva', 'harry-potter', null, false);
reset role;
select pg_temp.ok((select formato = 'contagem-regressiva' and tema = 'harry-potter' and publicado_em between now() - interval '8 days' and now() - interval '6 days' and not pendente from social_posts where rede = 'kwai' and post_id_externo = 'https://www.kwai.com/@poscreditoapp/video/5245717779131381948'), 'editar: data, formato e tema gravados no registro');
set role authenticated;
select pg_temp.erro('select public.admin_social_post_editar(''kwai'', ''x'', null, null, ''formato-livre'', null, null, null)', 'formato inválido', 'editar: formato fora da lista é recusado');
set role authenticated;
select set_config('teste.uid', '00000000-0000-0000-0000-00000000000b', false);
select pg_temp.erro('select public.admin_social_mesclar_posts(''kwai'', ''a'', ''b'')', 'sem acesso', 'mesclar: conta comum não mescla');
select pg_temp.erro('select public.admin_social_contas()', 'sem acesso', 'scorecard: conta comum não lê as contas do app');
reset role;

-- ===== Leitura vídeo a vídeo: um registro por vídeo, apelido fora =====
set role authenticated;
select set_config('teste.uid', '00000000-0000-0000-0000-00000000000a', false);
select pg_temp.ok(exists (select 1 from jsonb_array_elements((public.admin_social_videos(30)::jsonb) -> 'videos') e where e ->> 'id' = 'https://www.kwai.com/@poscreditoapp/video/5245717779131381948' and (e ->> 'views')::int = 990), 'vídeo a vídeo: o vídeo mesclado aparece uma vez, com a leitura mais recente');
select pg_temp.ok(not exists (select 1 from jsonb_array_elements((public.admin_social_videos(30)::jsonb) -> 'videos') e where e ->> 'id' = 'nome:faltam-2-dias-pra-harry-potter-voltar'), 'vídeo a vídeo: o apelido mesclado não aparece como outro vídeo');
reset role;

-- ===== Scorecard de contas: automático de auth.users, meta 5/mês =====
insert into auth.users (id, created_at, raw_app_meta_data) values ('00000000-0000-0000-0000-0000000000f1', now(), '{"rede":"kwai"}'), ('00000000-0000-0000-0000-0000000000f2', now() - interval '40 days', '{"rede":"kwai"}');
set role authenticated;
select set_config('teste.uid', '00000000-0000-0000-0000-00000000000a', false);
-- Captura o resultado como admin (a função é security definer) e confere como dono:
-- authenticated não lê auth.users direto, igual à produção.
select set_config('teste.contas', public.admin_social_contas()::text, false);
reset role;
select pg_temp.ok((current_setting('teste.contas')::json ->> 'total_contas')::int = (select count(*) from auth.users u where u.id not in (select user_id from app_admins)), 'scorecard: total de contas bate com auth.users, sem digitação e sem os admins');
select pg_temp.ok((current_setting('teste.contas')::json ->> 'meta_mensal')::int = 5, 'scorecard: meta padrão de 5 contas novas por mês');
select pg_temp.ok((current_setting('teste.contas')::json -> 'por_rede_mes' ->> 'kwai')::int >= 1, 'scorecard: conta nova do mês pelo link do Kwai aparece no recorte por rede');
select pg_temp.ok((current_setting('teste.contas')::json ->> 'novas_mes_atual')::int >= 1 and (current_setting('teste.contas')::json ->> 'faltam_meta')::int = greatest(5 - (current_setting('teste.contas')::json ->> 'novas_mes_atual')::int, 0), 'scorecard: novas do mês e distância até a meta calculados na hora');
