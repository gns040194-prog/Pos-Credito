-- Contador da tela de login (03/12/2026). Cole no Supabase: SQL Editor > New query > Run.
-- Soma 1 por dia cada vez que alguém abre a tela de login. Não guarda nada de quem é: sem IP, sem e-mail, sem identificador. Só o total do dia (LGPD).
create table if not exists public.login_views (day date primary key, n integer not null default 0);
alter table public.login_views enable row level security;
revoke all on public.login_views from anon, authenticated;
create or replace function public.count_login_view() returns void language sql security definer set search_path = public as $$ insert into login_views (day, n) values ((now() at time zone 'America/Sao_Paulo')::date, 1) on conflict (day) do update set n = login_views.n + 1 where login_views.n < 50000 $$;
revoke all on function public.count_login_view() from public;
grant execute on function public.count_login_view() to anon, authenticated;
create or replace function public.admin_login_views() returns table (dia date, aberturas integer, contas_novas bigint) language sql stable security definer set search_path = public as $$ select d::date, coalesce((select v.n from login_views v where v.day = d::date), 0), (select count(*) from auth.users u where (u.created_at at time zone 'America/Sao_Paulo')::date = d::date) from generate_series((now() at time zone 'America/Sao_Paulo')::date - 29, (now() at time zone 'America/Sao_Paulo')::date, interval '1 day') d where is_admin() order by 1 desc $$;
revoke all on function public.admin_login_views() from public, anon;
grant execute on function public.admin_login_views() to authenticated;
