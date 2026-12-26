-- Horário dos avisos (26/12/2026, exceção ao congelamento, pedido do Gui). Cole no Supabase: SQL Editor > New query > Run. Pode rodar de novo sem problema.
-- ANTES de rodar: publique de novo as funções push (com o arquivo novo resumo.js) e series. Passo a passo no AJUSTES.md.
-- Cada conta escolhe no Perfil > Horário dos avisos: de manhã (7h, padrão), à tarde (12h), à noite (20h) ou não receber. A escolha fica em user_settings (chave "avisos"), que só a própria conta lê e muda.
-- Episódio novo, temporada nova, série cancelada/finalizada, estreia e campanha (os avisos do dia) chegam no celular juntos, num aviso só, na faixa escolhida. Continuam aparecendo na tela Avisos do app na hora.
-- Avisos de pessoas (Assistir junto, indicação, sugestões) chegam na hora, como hoje. Quem escolheu "não receber" não recebe nenhum aviso no celular.
-- Horários do pg_cron em UTC: 15h = 12h de Brasília, 23h = 20h de Brasília. A tarde e a noite também enviam o que ficou para trás de uma faixa anterior (ex.: envio da manhã que falhou). Nada é enviado duas vezes: o aviso enviado ganha a marca pushed_at.
alter table public.notifications add column if not exists pushed_at timestamptz;
update public.notifications set pushed_at = created_at where pushed_at is null and not exists (select 1 from public.app_secrets where name = 'avisos_por_faixa');
insert into public.app_secrets (name, value) values ('avisos_por_faixa', now()::text) on conflict (name) do nothing;
grant select, update on public.notifications to service_role;
grant select on public.user_settings to service_role;
create or replace function public.push_faixa(p_user uuid) returns text language sql stable security definer set search_path = public as $$ select case (select settings ->> 'avisos' from user_settings where user_id = p_user) when 'tarde' then 'tarde' when 'noite' then 'noite' when 'nenhum' then 'nenhum' else 'manha' end $$;
revoke execute on function public.push_faixa(uuid) from public, anon, authenticated;
create or replace function public.notify_push() returns trigger language plpgsql security definer set search_path = public as $$ begin if new.kind in ('new_episode', 'new_season', 'show_ended', 'show_canceled', 'movie_release', 'show_premiere', 'event') or public.push_faixa(new.user_id) = 'nenhum' then return new; end if; perform net.http_post(url := 'https://nkbhczojcednyzczbbkv.supabase.co/functions/v1/push', body := jsonb_build_object('id', new.id), headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-key', (select value from public.app_secrets where name = 'push_key'))); return new; exception when others then return new; end $$;
create or replace function public.send_push_faixa(p_faixa text) returns void language plpgsql security definer set search_path = public as $$ begin if p_faixa not in ('manha', 'tarde', 'noite') then raise exception 'faixa inválida'; end if; perform net.http_post(url := 'https://nkbhczojcednyzczbbkv.supabase.co/functions/v1/push', body := jsonb_build_object('faixa', p_faixa), headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-key', (select value from public.app_secrets where name = 'push_key'))); end $$;
revoke execute on function public.send_push_faixa(text) from public, anon, authenticated;
select cron.unschedule('avisos-tarde') where exists (select 1 from cron.job where jobname = 'avisos-tarde');
select cron.schedule('avisos-tarde', '0 15 * * *', $$ select public.send_push_faixa('tarde') $$);
select cron.unschedule('avisos-noite') where exists (select 1 from cron.job where jobname = 'avisos-noite');
select cron.schedule('avisos-noite', '0 23 * * *', $$ select public.send_push_faixa('noite') $$);
