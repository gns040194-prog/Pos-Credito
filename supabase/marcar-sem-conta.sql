-- Marcar sem conta (27/12/2026). AINDA NÃO RODADO: só rode depois do sim do Guilherme, depois de juntar o PR. Cole no Supabase: SQL Editor > New query > Run.
-- Sem conta, o que a pessoa marca fica só no aparelho dela (nada vai para o banco até criar a conta). Aqui só os contadores mudam, com totais por dia (LGPD): sem IP, sem e-mail, sem identificador.
-- Passos novos: marcou = primeira marcação sem conta naquele aparelho (uma vez por aparelho: é quantas pessoas usam sem conta); convite = toque em "Criar conta" no convite do topo.
-- Motivo novo da conta criada: convite (veio do convite do topo).
create or replace function public.count_visitor_step(p_step text) returns void language sql security definer set search_path = public as $$ insert into visitor_steps (day, step, n) select (now() at time zone 'America/Sao_Paulo')::date, p_step, 1 where p_step in ('inicio', 'topo', 'pedido-criar', 'pedido-entrar', 'marcou', 'convite') on conflict (day, step) do update set n = visitor_steps.n + 1 where visitor_steps.n < 50000 $$;
-- aberto para quem está sem conta de propósito (é assim que o visitante conta o toque), igual ao count_visitor_view
revoke all on function public.count_visitor_step(text) from public;
grant execute on function public.count_visitor_step(text) to anon, authenticated;
create or replace function public.count_visitor_signup(p_reason text) returns void language sql security definer set search_path = public as $$ update auth.users set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('origem', 'visitante', 'motivo', case when p_reason in ('quero', 'javi', 'episodio', 'favorito', 'lista', 'naocurto', 'cena', 'juntos', 'minhalista', 'perfil', 'entrar', 'inicio', 'convite') then p_reason else 'entrar' end) where id = auth.uid() and created_at > now() - interval '1 day' and not (coalesce(raw_app_meta_data, '{}'::jsonb) ? 'origem') $$;
revoke all on function public.count_visitor_signup(text) from public, anon;
grant execute on function public.count_visitor_signup(text) to authenticated;
