-- M7: caminho do visitante até a conta (14/12/2026). AINDA NÃO RODADO: só rode depois do sim do Guilherme. Cole no Supabase: SQL Editor > New query > Run.
-- Só totais por dia (LGPD): sem IP, sem e-mail, sem identificador de quem está sem conta. Cada toque conta uma vez por aba aberta.
-- Toques contados: inicio = "Criar conta grátis" da apresentação do Início; topo = "Entrar" do topo; pedido-criar / pedido-entrar = botões do pedido de conta.
-- As contas criadas vindo do modo visitante já são contadas pelo visitante.sql (origem: visitante); aqui o motivo "inicio" passa a valer também.
create table if not exists public.visitor_steps (day date not null, step text not null, n integer not null default 0, primary key (day, step));
alter table public.visitor_steps enable row level security;
revoke all on public.visitor_steps from anon, authenticated;
create or replace function public.count_visitor_step(p_step text) returns void language sql security definer set search_path = public as $$ insert into visitor_steps (day, step, n) select (now() at time zone 'America/Sao_Paulo')::date, p_step, 1 where p_step in ('inicio', 'topo', 'pedido-criar', 'pedido-entrar') on conflict (day, step) do update set n = visitor_steps.n + 1 where visitor_steps.n < 50000 $$;
-- aberto para quem está sem conta de propósito (é assim que o visitante conta o toque), igual ao count_visitor_view
revoke all on function public.count_visitor_step(text) from public;
grant execute on function public.count_visitor_step(text) to anon, authenticated;
create or replace function public.count_visitor_signup(p_reason text) returns void language sql security definer set search_path = public as $$ update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('origem', 'visitante', 'motivo', case when p_reason in ('quero', 'javi', 'episodio', 'favorito', 'lista', 'naocurto', 'cena', 'juntos', 'minhalista', 'perfil', 'entrar', 'inicio') then p_reason else 'entrar' end) where id = auth.uid() and created_at > now() - interval '1 day' and not (coalesce(raw_app_meta_data, '{}'::jsonb) ? 'origem') $$;
revoke all on function public.count_visitor_signup(text) from public, anon;
grant execute on function public.count_visitor_signup(text) to authenticated;
create or replace function public.admin_visitor_path() returns json language plpgsql stable security definer set search_path = public as $$ declare today date := (now() at time zone 'America/Sao_Paulo')::date; r json; begin if not is_admin() then raise exception 'sem acesso'; end if; select json_build_object('passos_30d', (select coalesce(json_object_agg(step, n), '{}'::json) from (select step, sum(n) n from visitor_steps where day > today - 30 group by step) x), 'por_dia', (select coalesce(json_agg(json_build_object('dia', day, 'passo', step, 'n', n) order by day desc, step), '[]'::json) from visitor_steps where day > today - 30), 'contas_visitante_30d', (select count(*) from auth.users u where u.raw_app_meta_data ->> 'origem' = 'visitante' and u.created_at > now() - interval '30 days')) into r; return r; end $$;
revoke all on function public.admin_visitor_path() from public, anon;
grant execute on function public.admin_visitor_path() to authenticated;
