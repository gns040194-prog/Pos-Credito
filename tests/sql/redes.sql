-- Testes de supabase/links-por-rede.sql e supabase/redes-sociais.sql (rode com tests/sql/rodar.sh).
\set ON_ERROR_STOP 1
create function pg_temp.ok(c boolean, msg text) returns void language plpgsql as $$ begin if c is not true then raise exception 'FALHA: %', msg; end if; raise notice 'ok    %', msg; end $$;
-- Roda um comando que tem que dar erro, e o erro tem que conter o trecho.
create function pg_temp.erro(cmd text, trecho text, msg text) returns void language plpgsql as $$ begin begin execute cmd; exception when others then if position(trecho in sqlerrm) > 0 then raise notice 'ok    %', msg; return; end if; raise exception 'FALHA: % (erro foi: %)', msg, sqlerrm; end; raise exception 'FALHA: % (não deu erro)', msg; end $$;
grant execute on all functions in schema pg_temp to anon, authenticated;

-- ===== Visitas por link de rede =====
set role anon;
select public.count_link_view('instagram'); select public.count_link_view('instagram'); select public.count_link_view('kwai');
select public.count_link_view('<script>'); select public.count_link_view('X');
select pg_temp.erro('select * from public.link_views', 'permission denied', 'quem está sem conta não lê a tabela de visitas');
select pg_temp.erro('select public.admin_link_views()', 'permission denied', 'quem está sem conta não lê o total de visitas');
reset role;
select pg_temp.ok((select n from link_views where rede = 'instagram') = 2, 'visita do link soma no dia da rede');
select pg_temp.ok((select count(*) from link_views) = 2, 'nome de rede fora do formato não conta');
insert into link_views (day, rede, n) select (now() at time zone 'America/Sao_Paulo')::date, 'lixo-' || g, 1 from generate_series(1, 50) g;
set role anon; select public.count_link_view('nova-rede'); select public.count_link_view('kwai'); reset role;
select pg_temp.ok(not exists (select 1 from link_views where rede = 'nova-rede'), 'com 50 nomes no dia, nome novo não entra (contra lixo)');
select pg_temp.ok((select n from link_views where rede = 'kwai') = 2, 'rede que já tem visita no dia continua contando');
set role authenticated;
select set_config('teste.uid', '00000000-0000-0000-0000-00000000000b', false);
select pg_temp.erro('select public.admin_link_views()', 'sem acesso', 'conta comum não lê as visitas por rede');
select set_config('teste.uid', '00000000-0000-0000-0000-00000000000a', false);
select pg_temp.ok((public.admin_link_views() -> 'instagram' ->> 'semana')::int = 2, 'admin lê as visitas por rede (7 dias)');
select pg_temp.ok((public.admin_link_views() -> 'instagram' ->> 'tres_meses')::int = 2, 'admin lê as visitas por rede (90 dias)');
reset role;

-- ===== Contas por link de rede (o que já existia, com 90 dias) =====
insert into auth.users (id, created_at, raw_app_meta_data) values ('00000000-0000-0000-0000-0000000000c1', now() - interval '40 days', '{"rede":"threads"}'), ('00000000-0000-0000-0000-0000000000c2', now() - interval '2 days', '{"rede":"threads"}');
set role authenticated; select set_config('teste.uid', '00000000-0000-0000-0000-00000000000a', false);
select pg_temp.ok((public.admin_link_signups() -> 'threads' ->> 'tres_meses')::int = 2 and (public.admin_link_signups() -> 'threads' ->> 'mes')::int = 1, 'contas por rede: 90 dias e 30 dias');
reset role;

-- ===== Tabelas das redes fechadas =====
set role authenticated; select set_config('teste.uid', '00000000-0000-0000-0000-00000000000a', false);
select pg_temp.erro('select * from public.social_snapshots', 'permission denied', 'nem o admin lê a tabela direto (só pela função)');
select pg_temp.erro($q$insert into public.social_snapshots (rede, fonte, seguidores) values ('kwai', 'manual', 1)$q$, 'permission denied', 'ninguém grava direto na tabela');
select pg_temp.erro('select * from public.social_coletor_chaves', 'permission denied', 'ninguém lê as chaves dos coletores');
select pg_temp.erro($q$select public.coletor_nova_chave('x1', 'muse')$q$, 'permission denied', 'só o dono do banco cria chave de coletor');
reset role;

-- ===== Formulário do painel (Kwai e TikTok à mão) =====
set role authenticated; select set_config('teste.uid', '00000000-0000-0000-0000-00000000000b', false);
select pg_temp.erro($q$select public.admin_social_save('kwai', '{"seguidores": 10}')$q$, 'sem acesso', 'conta comum não grava pelo formulário');
select set_config('teste.uid', '00000000-0000-0000-0000-00000000000a', false);
select pg_temp.ok((public.admin_social_save('kwai', '{"seguidores": 59, "posts": [{"id": "https://k.kwai.com/v/1", "url": "https://k.kwai.com/v/1", "views": 300, "likes": 20}]}') ->> 'posts')::int = 1, 'admin grava seguidores e 1 vídeo do Kwai');
select pg_temp.ok((public.admin_social_save('tiktok', '{"seguidores": 0, "total_likes": 56, "posts": [{"id": "nome:nao-sai-da-sala", "views": 13300, "likes": null, "raw": {"titulo": "NÃO SAI DA SALA", "exibido": {"views": "13.3K"}, "pago": true}}]}') ->> 'posts')::int = 1, 'TikTok voltou (24/12): admin grava conta e vídeo sem link, pelo nome');
select pg_temp.erro($q$select public.admin_social_save('orkut', '{"seguidores": 1}')$q$, 'rede inválida', 'rede fora da lista recusada');
select pg_temp.erro($q$select public.admin_social_save('kwai', '{"seguidores": -1}')$q$, 'número inválido', 'número negativo recusado');
select pg_temp.erro($q$select public.admin_social_save('kwai', '{"seguidores": "abc"}')$q$, 'número inválido', 'texto no lugar de número recusado');
select pg_temp.erro($q$select public.admin_social_save('kwai', '{"seguidores": 1.5}')$q$, 'número inválido', 'número quebrado recusado');
select pg_temp.erro($q$select public.admin_social_save('kwai', '{}')$q$, 'nenhum número', 'formulário vazio não grava zero');
select pg_temp.erro($q$select public.admin_social_save('kwai', '{"posts": [{"views": 3}]}')$q$, 'post sem id', 'vídeo sem link recusado');
select pg_temp.erro($q$select public.admin_social_save('kwai', '{"posts": [{"id": "a", "url": "javascript:alert(1)", "views": 3}]}')$q$, 'check', 'link de vídeo precisa ser https');
select pg_temp.erro($q$select public.admin_social_save('kwai', '{"dia": "2020-01-01", "seguidores": 3}')$q$, 'dia fora', 'dia antigo recusado');
reset role;
select pg_temp.ok((select fonte from social_snapshots where rede = 'kwai') = 'manual', 'formulário grava com origem manual');
select pg_temp.ok((select count(*) from social_coletas where rede = 'kwai' and ok) = 1, 'formulário registra a coleta');

-- ===== Coletor com chave própria (Muse / Meta) =====
select set_config('teste.chave', public.coletor_nova_chave('muse', 'muse'), false);
select pg_temp.ok(current_setting('teste.chave') ~ '^sublu_coletor_[0-9a-f]{64}$', 'chave do coletor com 64 caracteres aleatórios');
select pg_temp.ok((select hash from social_coletor_chaves where nome = 'muse') <> current_setting('teste.chave'), 'o banco guarda só o resumo da chave, não a chave');
set role anon;
select pg_temp.erro($q$select public.coletor_social_save('chave-errada', 'instagram', '{"seguidores": 1}')$q$, 'chave do coletor inválida', 'chave errada não grava');
select pg_temp.ok((public.coletor_social_save(current_setting('teste.chave'), 'instagram', jsonb_build_object('dia', ((now() at time zone 'America/Sao_Paulo')::date - 1)::text, 'seguidores', 412, 'views', 900, 'posts', jsonb_build_array(jsonb_build_object('id', 'p1', 'url', 'https://www.instagram.com/p/p1/', 'publicado_em', (now() - interval '1 day')::text, 'views', 500, 'likes', 40, 'comments', 3, 'shares', 2, 'saves', 5, 'raw', jsonb_build_object('legenda', 'A série de Harry Potter chega dia 25 ' || repeat('x', 100), 'tipo', 'reel'))))) ->> 'conta')::boolean, 'coletor grava a conta e os posts com a chave');
select pg_temp.ok((public.coletor_social_save(current_setting('teste.chave'), 'threads', '{"erro": "token sem a permissão threads_manage_insights"}') ->> 'registrado') = 'falha', 'falha do coletor fica registrada (sem gravar zero)');
select pg_temp.erro($q$select public.coletor_social_save(current_setting('teste.chave'), 'orkut', '{"seguidores": 1}')$q$, 'rede inválida', 'coletor também recusa rede fora da lista');
reset role;
select pg_temp.ok((select fonte from social_snapshots where rede = 'instagram') = 'muse', 'coletor grava com a origem da chave dele (muse)');
select pg_temp.ok(not exists (select 1 from social_snapshots where rede = 'threads'), 'falha não vira número');
update social_coletor_chaves set ativa = false where nome = 'muse';
set role anon;
select pg_temp.erro($q$select public.coletor_social_save(current_setting('teste.chave'), 'instagram', '{"seguidores": 1}')$q$, 'chave do coletor inválida', 'chave desligada para de gravar');
reset role;
update social_coletor_chaves set ativa = true where nome = 'muse';

-- ===== Leitura do painel =====
-- histórico: Instagram 8 e 31 dias atrás; post p1 coletado ontem às mesmas horas de hoje menos 24 h (ganho em 24 h)
insert into social_snapshots (rede, dia, coletado_em, seguidores, fonte) values ('instagram', (now() at time zone 'America/Sao_Paulo')::date - 8, now() - interval '8 days', 400, 'api_meta'), ('instagram', (now() at time zone 'America/Sao_Paulo')::date - 31, now() - interval '31 days', 350, 'api_meta');
insert into social_post_snapshots (rede, post_id_externo, url, publicado_em, coletado_em, views, likes, fonte) values ('instagram', 'p1', 'https://www.instagram.com/p/p1/', now() - interval '1 day', now() - interval '25 hours', 380, 30, 'muse');
set role authenticated; select set_config('teste.uid', '00000000-0000-0000-0000-00000000000b', false);
select pg_temp.erro('select public.admin_social_stats(30)', 'sem acesso', 'conta comum não lê os números das redes');
select set_config('teste.uid', '00000000-0000-0000-0000-00000000000a', false);
select set_config('teste.r', public.admin_social_stats(30)::text, false);
reset role;
select pg_temp.ok(json_array_length(current_setting('teste.r')::json -> 'redes') = 5, 'painel recebe as 5 redes, sempre na mesma ordem');
select pg_temp.ok((select string_agg(x ->> 'rede', ',') from json_array_elements(current_setting('teste.r')::json -> 'redes') x) = 'instagram,facebook,threads,kwai,tiktok', 'ordem: Instagram, Facebook, Threads, Kwai, TikTok');
select pg_temp.ok((select (x -> 'ultimo' ->> 'total_likes')::int from json_array_elements(current_setting('teste.r')::json -> 'redes') x where x ->> 'rede' = 'tiktok') = 56, 'TikTok: curtidas do perfil chegam ao painel');
select pg_temp.ok((select p -> 'exibido' ->> 'views' = '13.3K' and (p ->> 'pago')::boolean and (p ->> 'views')::int = 13300 and p ->> 'likes' is null and p ->> 'titulo' = 'NÃO SAI DA SALA' from json_array_elements(current_setting('teste.r')::json -> 'posts') p where p ->> 'rede' = 'tiktok'), 'TikTok: vídeo com nome, número como a rede mostra (13.3K), pago e curtida vazia (não zero)');
select pg_temp.ok((select not (p ->> 'pago')::boolean and p ->> 'exibido' is null from json_array_elements(current_setting('teste.r')::json -> 'posts') p where p ->> 'id' = 'p1'), 'post comum: sem pago e sem número arredondado');
select pg_temp.ok((select (x ->> 'seguidores_ultimo')::int from json_array_elements(current_setting('teste.r')::json -> 'redes') x where x ->> 'rede' = 'instagram') = 412, 'seguidores de hoje');
select pg_temp.ok((select (x ->> 'seguidores_7d')::int from json_array_elements(current_setting('teste.r')::json -> 'redes') x where x ->> 'rede' = 'instagram') = 400, 'seguidores de 7 dias atrás');
select pg_temp.ok((select (x ->> 'seguidores_30d')::int from json_array_elements(current_setting('teste.r')::json -> 'redes') x where x ->> 'rede' = 'instagram') = 350, 'seguidores de 30 dias atrás');
select pg_temp.ok((select x -> 'ultima_coleta' ->> 'ok' from json_array_elements(current_setting('teste.r')::json -> 'redes') x where x ->> 'rede' = 'threads') = 'false', 'Threads: última coleta com falha aparece para o alerta');
select pg_temp.ok((select x -> 'ultimo' from json_array_elements(current_setting('teste.r')::json -> 'redes') x where x ->> 'rede' = 'facebook')::text = 'null', 'rede sem coleta vem vazia (não zero)');
select pg_temp.ok((select (p ->> 'ganho_24h')::int from json_array_elements(current_setting('teste.r')::json -> 'posts') p where p ->> 'id' = 'p1') = 120, 'post: ganho de views nas últimas 24 h');
select pg_temp.ok((select length(p ->> 'titulo') = 80 and p ->> 'tipo' = 'reel' from json_array_elements(current_setting('teste.r')::json -> 'posts') p where p ->> 'id' = 'p1'), 'post: legenda curta (80 letras) e tipo para o ranking');
select pg_temp.ok((select (d ->> 'views')::int from json_array_elements(current_setting('teste.r')::json -> 'dias') d where d ->> 'rede' = 'instagram' and d ->> 'views' is not null) = 900, 'views da conta no dia');
select pg_temp.ok((select sum((d ->> 'views_posts')::int) from json_array_elements(current_setting('teste.r')::json -> 'dias') d where d ->> 'rede' = 'instagram') = 500, 'views pelos posts: post novo conta inteiro e depois só o que ganhou entre coletas');
select pg_temp.ok((select bool_and(d ->> 'views_posts' is null) from json_array_elements(current_setting('teste.r')::json -> 'dias') d where d ->> 'rede' in ('kwai', 'tiktok')), 'Kwai e TikTok: vídeo antigo digitado pela 1ª vez fica vazio nas views do dia (não vira zero nem conta o total)');
select pg_temp.ok(position('@' in current_setting('teste.r')) = 0 and position('user_id' in current_setting('teste.r')) = 0, 'nada de pessoa nos números das redes');
