create table if not exists public.favorite_people (user_id uuid not null default auth.uid() references auth.users on delete cascade, kind text not null, ref text not null, name text, photo text, created_at timestamptz not null default now(), primary key (user_id, kind, ref));
alter table public.favorite_people enable row level security;
drop policy if exists "dono" on public.favorite_people;
create policy "dono" on public.favorite_people for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update, delete on public.favorite_people to authenticated;
