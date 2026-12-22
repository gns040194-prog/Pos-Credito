-- Imitação mínima do Supabase para testar os scripts do banco num Postgres comum (sem internet, sem o banco de verdade).
do $$ begin if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if; if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if; end $$;
create schema auth; grant usage on schema auth to anon, authenticated;
create table auth.users (id uuid primary key default gen_random_uuid(), email text, created_at timestamptz not null default now(), raw_app_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('teste.uid', true), '')::uuid $$;
grant usage on schema public to anon, authenticated;
create table public.app_admins (user_id uuid primary key);
create function public.is_admin() returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from app_admins where user_id = auth.uid()) $$;
grant execute on function public.is_admin() to authenticated;
create table public.user_days (user_id uuid, day date);
insert into auth.users (id, email) values ('00000000-0000-0000-0000-00000000000a', 'admin@teste'), ('00000000-0000-0000-0000-00000000000b', 'pessoa@teste');
insert into public.app_admins values ('00000000-0000-0000-0000-00000000000a');
-- Como no Supabase: tabelas e funções novas nascem abertas para anon e authenticated (por isso os scripts fecham cada uma)
alter default privileges in schema public grant all on tables to anon, authenticated;
alter default privileges in schema public grant all on sequences to anon, authenticated;
alter default privileges in schema public grant execute on functions to anon, authenticated;
