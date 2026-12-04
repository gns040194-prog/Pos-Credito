-- Contador do tutorial (04/12/2026). Cole no Supabase: SQL Editor > New query > Run.
-- Soma 1 por dia em cada tela do tutorial que aparece para uma conta nova. Não guarda nada de quem é: sem IP, sem e-mail, sem identificador. Só o total do dia por tela (LGPD).
-- Telas: capas (abriu o tutorial), marcou (marcou 1 ou mais capas), pulou (saiu nas capas), apelido, categorias, pronto (chegou ao fim).
create table if not exists public.onboarding_views (day date not null, step text not null, n integer not null default 0, primary key (day, step));
alter table public.onboarding_views enable row level security;
revoke all on public.onboarding_views from anon, authenticated;
create or replace function public.count_onboarding_step(p_step text) returns void language sql security definer set search_path = public as $$ insert into onboarding_views (day, step, n) select (now() at time zone 'America/Sao_Paulo')::date, p_step, 1 where auth.uid() is not null and p_step in ('capas', 'marcou', 'pulou', 'apelido', 'categorias', 'pronto') on conflict (day, step) do update set n = onboarding_views.n + 1 where onboarding_views.n < 50000 $$;
revoke all on function public.count_onboarding_step(text) from public, anon;
grant execute on function public.count_onboarding_step(text) to authenticated;
create or replace function public.admin_onboarding_steps() returns table (dia date, capas integer, marcou integer, pulou integer, apelido integer, categorias integer, pronto integer) language sql stable security definer set search_path = public as $$ select d::date, coalesce(sum(v.n) filter (where v.step = 'capas'), 0)::int, coalesce(sum(v.n) filter (where v.step = 'marcou'), 0)::int, coalesce(sum(v.n) filter (where v.step = 'pulou'), 0)::int, coalesce(sum(v.n) filter (where v.step = 'apelido'), 0)::int, coalesce(sum(v.n) filter (where v.step = 'categorias'), 0)::int, coalesce(sum(v.n) filter (where v.step = 'pronto'), 0)::int from generate_series((now() at time zone 'America/Sao_Paulo')::date - 29, (now() at time zone 'America/Sao_Paulo')::date, interval '1 day') d left join onboarding_views v on v.day = d::date where is_admin() group by d order by 1 desc $$;
revoke all on function public.admin_onboarding_steps() from public, anon;
grant execute on function public.admin_onboarding_steps() to authenticated;
