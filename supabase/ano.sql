-- Ano ("época") de cada título da lista, para as recomendações respeitarem a época de cada pessoa. Cole no Supabase: SQL Editor > New query > Run.
alter table public.user_titles add column if not exists year smallint;
