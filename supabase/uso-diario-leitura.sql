-- OPCIONAL (01/12/2026): ajuda aparelhos que ainda estão numa versão antiga do app a registrar o uso do dia. Cole no Supabase: SQL Editor > New query > Run.
-- A versão antiga usa "insere ou ignora", que o banco recusava por falta de leitura. Com isto cada pessoa lê só os próprios dias. Teste num aparelho antigo antes de contar com isso.
drop policy if exists "le o proprio dia" on public.user_days;
create policy "le o proprio dia" on public.user_days for select to authenticated using (user_id = (select auth.uid()));
grant select on public.user_days to authenticated;
