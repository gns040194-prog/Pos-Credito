create table if not exists public.scene_votes (user_id uuid not null default auth.uid() references auth.users on delete cascade, media_type text not null, tmdb_id integer not null, has_scene boolean not null, created_at timestamptz not null default now(), primary key (user_id, media_type, tmdb_id));
alter table public.scene_votes add column if not exists scenes smallint;
alter table public.scene_votes enable row level security;
drop policy if exists "meu voto" on public.scene_votes;
create policy "meu voto" on public.scene_votes for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.scene_votes to authenticated;
create or replace function public.scene_stats(p_media text, p_tmdb integer) returns json language sql stable security definer set search_path = public as $$ select json_build_object('sim', count(*) filter (where has_scene), 'nao', count(*) filter (where not has_scene), 'qtd', (select v.scenes from scene_votes v where v.media_type = p_media and v.tmdb_id = p_tmdb and v.has_scene and v.scenes is not null group by v.scenes order by count(*) desc, v.scenes desc limit 1), 'meu', (select v.has_scene from scene_votes v where v.user_id = auth.uid() and v.media_type = p_media and v.tmdb_id = p_tmdb)) from scene_votes where media_type = p_media and tmdb_id = p_tmdb $$;
grant execute on function public.scene_stats(text, integer) to authenticated;
