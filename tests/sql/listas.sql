-- Testes de supabase/listas.sql (rode com tests/sql/rodar.sh).
\set ON_ERROR_STOP 1
create function pg_temp.ok(c boolean, msg text) returns void language plpgsql as $$ begin if c is not true then raise exception 'FALHA: %', msg; end if; raise notice 'ok    %', msg; end $$;
create function pg_temp.erro(cmd text, trecho text, msg text) returns void language plpgsql as $$ begin begin execute cmd; exception when others then if position(trecho in sqlerrm) > 0 then raise notice 'ok    %', msg; return; end if; raise exception 'FALHA: % (erro foi: %)', msg, sqlerrm; end; raise exception 'FALHA: % (não deu erro)', msg; end $$;
grant execute on all functions in schema pg_temp to anon, authenticated, service_role;

-- cenário: a pessoa B (apelido Bia) tem uma lista com dois títulos
insert into public.profiles (user_id, nickname) values ('00000000-0000-0000-0000-00000000000b', 'Bia');
insert into public.user_lists (id, user_id, name, emoji) values ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-00000000000b', 'Filmes de sexta', '🍿');
insert into public.user_list_items (list_id, user_id, media_type, tmdb_id, title, poster_path, added_at) values ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-00000000000b', 'movie', 555, 'Em Nome de Outro', '/capa.jpg', now() - interval '1 hour');
insert into public.user_list_items (list_id, user_id, media_type, tmdb_id, title, poster_path, added_at) values ('11111111-1111-1111-1111-111111111111', '00000000-0000-0000-0000-00000000000b', 'tv', 77, 'A Série', '/serie.jpg', now());

-- a tabela continua fechada: sem conta não lê lista nenhuma direto (só pela prévia, com o código)
set role anon;
select pg_temp.ok((select count(*) from public.user_lists) = 0, 'sem conta não lê as listas direto da tabela');
select pg_temp.erro($$ select public.share_list('11111111-1111-1111-1111-111111111111') $$, 'permission denied', 'sem conta não gera link de lista');
select pg_temp.erro($$ select public.unshare_list('11111111-1111-1111-1111-111111111111') $$, 'permission denied', 'sem conta não desliga link de lista');
reset role;

-- outra pessoa com conta também não gera o link da lista alheia
set role authenticated;
select set_config('teste.uid', '00000000-0000-0000-0000-00000000000a', false);
select pg_temp.erro($$ select public.share_list('11111111-1111-1111-1111-111111111111') $$, 'lista não encontrada', 'só o dono gera o link da própria lista');
reset role;

-- a dona gera o link; gerar de novo devolve o mesmo código (o link já espalhado continua valendo)
set role authenticated;
select set_config('teste.uid', '00000000-0000-0000-0000-00000000000b', false);
select set_config('teste.token', public.share_list('11111111-1111-1111-1111-111111111111')::text, false);
select pg_temp.ok(public.share_list('11111111-1111-1111-1111-111111111111') = current_setting('teste.token')::uuid, 'gerar de novo devolve o mesmo código');
reset role;

-- com o código, qualquer pessoa (até sem conta) vê a prévia: nome, apelido e os títulos, do mais novo para o mais antigo
set role anon;
select pg_temp.ok((select public.list_preview(current_setting('teste.token')::uuid) ->> 'name') = 'Filmes de sexta', 'a prévia traz o nome da lista');
select pg_temp.ok((select public.list_preview(current_setting('teste.token')::uuid) ->> 'emoji') = '🍿', 'a prévia traz o emoji da lista');
select pg_temp.ok((select public.list_preview(current_setting('teste.token')::uuid) ->> 'from_name') = 'Bia', 'a prévia traz o apelido de quem fez a lista');
select pg_temp.ok((select json_array_length(public.list_preview(current_setting('teste.token')::uuid) -> 'items')) = 2, 'a prévia traz os títulos da lista');
select pg_temp.ok((select public.list_preview(current_setting('teste.token')::uuid) -> 'items' -> 0 ->> 'title') = 'A Série', 'os títulos vêm do mais novo para o mais antigo');
select pg_temp.ok(public.list_preview('99999999-9999-9999-9999-999999999999') is null, 'código que não existe não mostra lista nenhuma');
reset role;

-- a dona desliga o link: a prévia some, mas a lista e os títulos continuam dela
set role authenticated;
select set_config('teste.uid', '00000000-0000-0000-0000-00000000000b', false);
select public.unshare_list('11111111-1111-1111-1111-111111111111');
reset role;
set role anon;
select pg_temp.ok(public.list_preview(current_setting('teste.token')::uuid) is null, 'link desligado não mostra mais a lista');
reset role;
select pg_temp.ok((select count(*) from public.user_list_items where list_id = '11111111-1111-1111-1111-111111111111') = 2, 'desligar o link não apaga a lista nem os títulos');
