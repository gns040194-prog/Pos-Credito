-- A credencial do Threads (coletor_credencial_get/set, com a chave do coletor) precisa funcionar
-- no banco: guardar, ler de volta, trocar o valor e recusar chave errada.
-- Rodar depois de supabase/redes-sociais.sql e supabase/coletor-threads-token.sql.
\set ON_ERROR_STOP 1
select set_config('teste.chave', coletor_nova_chave('meta-teste', 'api_meta'), false);
do $$ begin if coletor_credencial_get(current_setting('teste.chave'), 'threads-token') is not null then raise exception 'o get deveria começar vazio'; end if; end $$;
select coletor_credencial_set(current_setting('teste.chave'), 'threads-token', 'token-de-teste-1234567890');
do $$ begin if coletor_credencial_get(current_setting('teste.chave'), 'threads-token') <> 'token-de-teste-1234567890' then raise exception 'o get não devolveu o valor gravado'; end if; end $$;
select coletor_credencial_set(current_setting('teste.chave'), 'threads-token', 'token-de-teste-trocado-0987654321');
do $$ begin if coletor_credencial_get(current_setting('teste.chave'), 'threads-token') <> 'token-de-teste-trocado-0987654321' then raise exception 'o set não trocou o valor'; end if; end $$;
do $$ declare v text; begin begin v := coletor_credencial_get('chave-errada-qualquer', 'threads-token'); raise exception 'o get aceitou chave errada'; exception when others then if sqlerrm = 'o get aceitou chave errada' then raise; end if; end; end $$;
do $$ declare v json; begin begin v := coletor_credencial_set(current_setting('teste.chave'), 'outra-coisa', 'token-de-teste-1234567890'); raise exception 'o set aceitou nome fora da lista'; exception when others then if sqlerrm = 'o set aceitou nome fora da lista' then raise; end if; end; end $$;
delete from public.social_coletor_credenciais where nome = 'threads-token';
do $$ begin raise notice 'coletor do Threads (token no banco): ok'; end $$;
