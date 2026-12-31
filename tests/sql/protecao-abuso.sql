-- Testes de supabase/protecao-abuso.sql (rode com tests/sql/rodar.sh).
\set ON_ERROR_STOP 1
create function pg_temp.ok(c boolean, msg text) returns void language plpgsql as $$ begin if c is not true then raise exception 'FALHA: %', msg; end if; raise notice 'ok    %', msg; end $$;
create function pg_temp.entra(n int) returns text language plpgsql as $$ begin perform set_config('teste.uid', '00000000-0000-0000-0000-' || lpad(n::text, 12, '0'), false); perform public.join_group('22222222-2222-2222-2222-222222222222'); return 'entrou'; exception when others then return sqlerrm; end $$;
insert into public.watch_groups (id, media_type, tmdb_id, title) values ('22222222-2222-2222-2222-222222222222', 'tv', 77, 'A Série');

select pg_temp.ok((select count(*) from generate_series(1, 8) n where pg_temp.entra(n) = 'entrou') = 8, 'oito pessoas entram no grupo');
select pg_temp.ok(pg_temp.entra(9) = 'grupo cheio', 'a nona pessoa não entra');
select pg_temp.ok(pg_temp.entra(1) = 'entrou', 'quem já está no grupo continua abrindo o convite');

-- sem conta: 5 por minuto
select set_config('teste.uid', '', false);
select public.report_error('erro sem conta ' || n, '', '', '', '') from generate_series(1, 20) n;
select pg_temp.ok((select count(*) from public.app_errors where not signed) = 5, 'sem conta grava no máximo 5 por minuto');
-- com conta continua passando mesmo com o limite sem conta cheio
select set_config('teste.uid', '00000000-0000-0000-0000-00000000000b', false);
select public.report_error('erro com conta', '', '', '', '');
select pg_temp.ok((select count(*) from public.app_errors where signed) = 1, 'com conta o erro é registrado');
select pg_temp.ok((select count(*) from public.notifications where kind = 'app_error') = 5, 'no máximo 5 avisos por hora para o admin');
-- 10 avisos por dia
update public.notifications set created_at = now() - interval '2 hours';
update public.app_errors set at = now() - interval '2 hours';
select public.report_error('mais um erro ' || n, '', '', '', '') from generate_series(1, 20) n;
update public.notifications set created_at = now() - interval '2 hours';
select public.report_error('outro erro ' || n, '', '', '', '') from generate_series(1, 5) n;
select pg_temp.ok((select count(*) from public.notifications where kind = 'app_error') = 10, 'no máximo 10 avisos por dia para o admin');
