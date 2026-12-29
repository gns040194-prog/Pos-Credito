-- Listas compartilháveis: quem tem conta pode gerar um link público de uma lista (poscredito.sublu.com.br/l/<código>).
-- O código é um token próprio da lista, separado do id dela: "Parar de compartilhar" troca o token por nada e o link antigo morre, sem apagar a lista.
-- Sem este script, o app funciona como hoje: as listas seguem privadas e o botão de compartilhar avisa que precisa de internet/conta.
-- As tabelas user_lists e user_list_items já existem (etapa2.sql); aqui só entra a coluna do token e as três funções.
alter table public.user_lists add column if not exists share_token uuid;
create unique index if not exists user_lists_share_token on public.user_lists (share_token) where share_token is not null;
create or replace function public.share_list(p_id uuid) returns uuid language plpgsql security definer set search_path = public as $$ declare v_token uuid; begin if auth.uid() is null then raise exception 'sem login'; end if; update public.user_lists set share_token = coalesce(share_token, gen_random_uuid()) where id = p_id and user_id = auth.uid() returning share_token into v_token; if v_token is null then raise exception 'lista não encontrada'; end if; return v_token; end $$;
revoke all on function public.share_list(uuid) from public, anon;
grant execute on function public.share_list(uuid) to authenticated;
create or replace function public.unshare_list(p_id uuid) returns void language plpgsql security definer set search_path = public as $$ begin if auth.uid() is null then raise exception 'sem login'; end if; update public.user_lists set share_token = null where id = p_id and user_id = auth.uid(); end $$;
revoke all on function public.unshare_list(uuid) from public, anon;
grant execute on function public.unshare_list(uuid) to authenticated;
create or replace function public.list_preview(p_token uuid) returns json language sql stable security definer set search_path = public as $$ select case when l.id is null then null else json_build_object('name', l.name, 'emoji', l.emoji, 'from_name', coalesce(p.nickname, 'Alguém'), 'items', coalesce((select json_agg(json_build_object('media_type', i.media_type, 'tmdb_id', i.tmdb_id, 'title', i.title, 'poster_path', i.poster_path) order by i.added_at desc) from public.user_list_items i where i.list_id = l.id), '[]'::json)) end from (select 1) x left join public.user_lists l on l.share_token = p_token left join public.profiles p on p.user_id = l.user_id $$;
revoke all on function public.list_preview(uuid) from public;
grant execute on function public.list_preview(uuid) to anon, authenticated;
