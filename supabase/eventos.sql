create table if not exists public.app_events (id uuid primary key default gen_random_uuid(), title text not null, starts date not null, ends date not null, price text, note text, url text, cinema boolean not null default true, active boolean not null default true, created_at timestamptz not null default now());
alter table public.app_events enable row level security;
drop policy if exists "leitura" on public.app_events;
create policy "leitura" on public.app_events for select to anon, authenticated using (active);
grant select on public.app_events to anon, authenticated;
