-- Plano B das fontes de fora (27/12/2026, exceção ao congelamento, pedido do Gui). Cole no Supabase: SQL Editor > New query > Run.
-- Guarda a última resposta boa do Ingresso.com (redes por cidade) e da Dublagem Wiki (elencos de dublagem), para o app continuar mostrando quando a fonte cair.
-- Só dados públicos das fontes, nada de conta ou pessoa. Só as funções do servidor (cinemas e dublagem) leem e gravam; o app não tem acesso direto. Apaga sozinho o que ficou 90 dias sem atualizar.
-- Pode rodar de novo sem problema.
create table if not exists public.copia_fontes (fonte text not null check (fonte in ('ingresso', 'dublagem')), chave text not null check (length(chave) between 1 and 200), dados jsonb not null, em timestamptz not null default now(), primary key (fonte, chave));
create index if not exists idx_copia_fontes_em on public.copia_fontes (em);
alter table public.copia_fontes enable row level security;
revoke all on public.copia_fontes from public, anon, authenticated;
grant select on public.copia_fontes to service_role;
create or replace function public.guardar_copia(p_fonte text, p_chave text, p_dados jsonb) returns void language plpgsql security definer set search_path = public as $$ begin if p_dados is null or pg_column_size(p_dados) > 400000 then return; end if; delete from copia_fontes where em < now() - interval '90 days'; insert into copia_fontes (fonte, chave, dados, em) values (p_fonte, p_chave, p_dados, now()) on conflict (fonte, chave) do update set dados = excluded.dados, em = excluded.em; end $$;
revoke execute on function public.guardar_copia(text, text, jsonb) from public, anon, authenticated;
grant execute on function public.guardar_copia(text, text, jsonb) to service_role;
