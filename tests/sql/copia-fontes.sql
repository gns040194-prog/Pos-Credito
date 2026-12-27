-- Testes de supabase/copia-fontes.sql (rode com tests/sql/rodar.sh).
\set ON_ERROR_STOP 1
create function pg_temp.ok(c boolean, msg text) returns void language plpgsql as $$ begin if c is not true then raise exception 'FALHA: %', msg; end if; raise notice 'ok    %', msg; end $$;
create function pg_temp.erro(cmd text, trecho text, msg text) returns void language plpgsql as $$ begin begin execute cmd; exception when others then if position(trecho in sqlerrm) > 0 then raise notice 'ok    %', msg; return; end if; raise exception 'FALHA: % (erro foi: %)', msg, sqlerrm; end; raise exception 'FALHA: % (não deu erro)', msg; end $$;
grant execute on all functions in schema pg_temp to anon, authenticated, service_role;

-- o servidor (service_role) grava a cópia; gravar de novo troca o conteúdo e a hora, sem repetir a linha
set role service_role;
select public.guardar_copia('ingresso', 'rd:1:10', '{"encontrado":true,"redes":[{"rede":"Cinemark"}]}');
select public.guardar_copia('ingresso', 'rd:1:10', '{"encontrado":true,"redes":[{"rede":"UCI"}]}');
select pg_temp.erro($$ select public.guardar_copia('outra', 'x', '{}') $$, 'copia_fontes_fonte_check', 'só aceita as duas fontes (ingresso e dublagem)');
reset role;
select pg_temp.ok((select count(*) from copia_fontes where fonte = 'ingresso') = 1, 'gravar de novo atualiza a mesma cópia');
select pg_temp.ok((select dados -> 'redes' -> 0 ->> 'rede' from copia_fontes where chave = 'rd:1:10') = 'UCI', 'fica a resposta mais nova');

-- o que ficou 90 dias sem atualizar é apagado na próxima gravação
insert into copia_fontes (fonte, chave, dados, em) values ('dublagem', 'velha', '{}', now() - interval '91 days');
set role service_role;
select public.guardar_copia('dublagem', 'nova', '{"query":{}}');
reset role;
select pg_temp.ok(not exists (select 1 from copia_fontes where chave = 'velha'), 'cópia com mais de 90 dias é apagada');
select pg_temp.ok(exists (select 1 from copia_fontes where chave = 'nova'), 'cópia nova fica');

-- o app (sem conta ou com conta) não lê nem grava
set role anon;
select pg_temp.erro($$ select * from public.copia_fontes $$, 'permission denied', 'sem conta não lê as cópias');
select pg_temp.erro($$ select public.guardar_copia('ingresso', 'x', '{}') $$, 'permission denied', 'sem conta não grava cópia');
reset role;
set role authenticated;
select pg_temp.erro($$ select * from public.copia_fontes $$, 'permission denied', 'com conta também não lê as cópias');
select pg_temp.erro($$ insert into public.copia_fontes (fonte, chave, dados) values ('ingresso', 'x', '{}') $$, 'permission denied', 'com conta não grava direto na tabela');
select pg_temp.erro($$ select public.guardar_copia('ingresso', 'x', '{}') $$, 'permission denied', 'com conta não grava cópia');
reset role;
