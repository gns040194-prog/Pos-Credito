-- Cole no Supabase: SQL Editor > New query > Run (um comando por linha evita problemas ao colar pelo celular)
create table if not exists public.user_titles (user_id uuid not null default auth.uid() references auth.users on delete cascade, key text not null, media_type text not null, tmdb_id integer not null, title text, poster_path text, status text, favorite boolean not null default false, rating smallint, notes text, runtime integer, total_episodes integer, updated_at timestamptz not null default now(), primary key (user_id, key));
create table if not exists public.watched_episodes (user_id uuid not null default auth.uid() references auth.users on delete cascade, show_id integer not null, season integer not null, episode integer not null, runtime integer, watched_at timestamptz not null default now(), primary key (user_id, show_id, season, episode));
alter table public.user_titles enable row level security;
alter table public.watched_episodes enable row level security;
drop policy if exists "dono" on public.user_titles;
create policy "dono" on public.user_titles for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "dono" on public.watched_episodes;
create policy "dono" on public.watched_episodes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.user_titles to authenticated;
grant select, insert, update, delete on public.watched_episodes to authenticated;
