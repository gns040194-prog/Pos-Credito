-- Imitação do que já existe no banco antes de supabase/horario-avisos.sql: tabelas dos avisos, gatilho do push, pg_net e pg_cron de mentira.
do $$ begin if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if; end $$;
create table public.app_secrets (name text primary key, value text not null);
insert into public.app_secrets values ('push_key', 'senha-teste');
create table public.user_settings (user_id uuid primary key default auth.uid(), settings jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());
alter table public.user_settings enable row level security;
create policy "dono" on public.user_settings for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create table public.notifications (id bigint generated always as identity primary key, user_id uuid not null, actor_id uuid, kind text not null, media_type text, tmdb_id integer, title text, message text, link text, count integer not null default 1, created_at timestamptz not null default now(), read_at timestamptz);
create schema net;
create table net.chamadas (id serial, url text, body jsonb, headers jsonb);
create function net.http_post(url text, body jsonb, headers jsonb) returns bigint language sql as $$ insert into net.chamadas (url, body, headers) values (url, body, headers) returning id $$;
create schema cron;
create table cron.job (jobid serial, jobname text unique, schedule text, command text);
create function cron.schedule(n text, s text, c text) returns bigint language sql as $$ insert into cron.job (jobname, schedule, command) values (n, s, c) returning jobid $$;
create function cron.unschedule(n text) returns boolean language sql as $$ delete from cron.job where jobname = n returning true $$;
create function public.notify_push() returns trigger language plpgsql as $$ begin perform net.http_post('antigo', '{}'::jsonb, '{}'::jsonb); return new; end $$;
create trigger push_on_notification after insert or update of count on public.notifications for each row when (new.read_at is null) execute function public.notify_push();
-- aviso antigo, de antes do script: não pode ser enviado de novo pelo envio por faixa
insert into public.notifications (user_id, kind, title, message, created_at) values ('00000000-0000-0000-0000-00000000000b', 'new_episode', 'Antiga', 'Episódio novo hoje', now() - interval '2 hours');
