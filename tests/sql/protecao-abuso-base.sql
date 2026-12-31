-- Imitação do que já existe no banco (grupos, avisos e a bolha) para testar supabase/protecao-abuso.sql num banco separado.
create table public.profiles (user_id uuid primary key, nickname text);
create table public.watch_groups (id uuid primary key default gen_random_uuid(), media_type text, tmdb_id integer, title text);
create table public.watch_group_members (group_id uuid references public.watch_groups on delete cascade, user_id uuid, primary key (group_id, user_id));
create table public.notifications (id bigint generated always as identity primary key, user_id uuid, actor_id uuid, group_id uuid, kind text, media_type text, tmdb_id integer, title text, message text, created_at timestamptz not null default now());
create function public._link_bubble(a uuid, b uuid, origem text) returns void language sql as $$ select $$;
