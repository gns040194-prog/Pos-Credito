-- O que o coletor da Meta grava (gerado por tests/coletor/amostra-sql.mjs) precisa entrar no banco.
-- Usa o dia de ontem de verdade, porque o banco só aceita até 3 dias atrás.
\set ON_ERROR_STOP 1
create temp table antes as select (select count(*) from social_snapshots where fonte = 'api_meta') as contas, (select count(*) from social_post_snapshots where fonte = 'api_meta') as posts;
select set_config('teste.chave', coletor_nova_chave('meta-teste', 'api_meta'), false);
\i /tmp/coletor-amostra.sql
do $$ begin
  if (select count(*) from social_snapshots where fonte = 'api_meta') - (select contas from antes) <> 3 then raise exception 'esperava 3 fotografias da conta'; end if;
  if (select count(*) from social_post_snapshots where fonte = 'api_meta') - (select posts from antes) <> 4 then raise exception 'esperava 4 posts'; end if;
  if (select seguidores from social_snapshots where fonte = 'api_meta' and rede = 'instagram' order by coletado_em desc limit 1) <> 1520 then raise exception 'seguidores do Instagram'; end if;
  if (select views from social_snapshots where fonte = 'api_meta' and rede = 'threads' order by coletado_em desc limit 1) is not null then raise exception 'views da conta do Threads deveria ficar vazio'; end if;
  if not exists (select 1 from social_coletas where fonte = 'api_meta' and rede = 'facebook' and not ok and mensagem = 'teste de falha') then raise exception 'aviso de falha não gravado'; end if;
  raise notice 'coletor da Meta: ok';
end $$;
