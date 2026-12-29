-- Imitação do que já existe no banco (etapa2.sql e o perfil) para testar supabase/listas.sql num Postgres comum.
create table if not exists public.profiles (user_id uuid primary key references auth.users on delete cascade, nickname text);
create table if not exists public.user_lists (id uuid primary key default gen_random_uuid(), user_id uuid not null default auth.uid() references auth.users on delete cascade, name text not null, emoji text, position integer not null default 0, created_at timestamptz not null default now());
create table if not exists public.user_list_items (list_id uuid not null references public.user_lists on delete cascade, user_id uuid not null default auth.uid() references auth.users on delete cascade, media_type text not null, tmdb_id integer not null, title text, poster_path text, added_at timestamptz not null default now(), primary key (list_id, media_type, tmdb_id));
alter table public.user_lists enable row level security;
alter table public.user_list_items enable row level security;
drop policy if exists "dono" on public.user_lists;
create policy "dono" on public.user_lists for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "dono" on public.user_list_items;
create policy "dono" on public.user_list_items for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id and exists (select 1 from public.user_lists l where l.id = list_id and l.user_id = auth.uid()));
grant select, insert, update, delete on public.user_lists, public.user_list_items to authenticated;
