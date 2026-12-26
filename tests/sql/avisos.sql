-- Testes de supabase/horario-avisos.sql (rode com tests/sql/rodar.sh).
\set ON_ERROR_STOP 1
create function pg_temp.ok(c boolean, msg text) returns void language plpgsql as $$ begin if c is not true then raise exception 'FALHA: %', msg; end if; raise notice 'ok    %', msg; end $$;
create function pg_temp.erro(cmd text, trecho text, msg text) returns void language plpgsql as $$ begin begin execute cmd; exception when others then if position(trecho in sqlerrm) > 0 then raise notice 'ok    %', msg; return; end if; raise exception 'FALHA: % (erro foi: %)', msg, sqlerrm; end; raise exception 'FALHA: % (não deu erro)', msg; end $$;
grant execute on all functions in schema pg_temp to anon, authenticated;

select pg_temp.ok((select pushed_at from notifications where title = 'Antiga') is not null, 'aviso de antes do script fica marcado como já enviado');
select pg_temp.ok((select count(*) from cron.job where jobname in ('avisos-tarde', 'avisos-noite')) = 2, 'rodar duas vezes deixa só um agendamento de cada');
select pg_temp.ok((select schedule from cron.job where jobname = 'avisos-tarde') = '0 15 * * *', 'tarde às 12h de Brasília (15h UTC)');
select pg_temp.ok((select schedule from cron.job where jobname = 'avisos-noite') = '0 23 * * *', 'noite às 20h de Brasília (23h UTC)');

-- a pessoa b não escolheu (manhã); a pessoa c escolheu não receber; a pessoa d escolheu a noite
insert into auth.users (id) values ('00000000-0000-0000-0000-0000000000e1'), ('00000000-0000-0000-0000-0000000000d1');
insert into user_settings (user_id, settings) values ('00000000-0000-0000-0000-0000000000e1', '{"avisos":"nenhum"}'), ('00000000-0000-0000-0000-0000000000d1', '{"avisos":"noite","spoiler":true}');
truncate net.chamadas;
insert into notifications (user_id, kind, title, message) values ('00000000-0000-0000-0000-00000000000b', 'new_episode', 'Série', 'Episódio novo hoje'), ('00000000-0000-0000-0000-00000000000b', 'show_premiere', 'Estreia', 'Estreia hoje'), ('00000000-0000-0000-0000-00000000000b', 'event', 'Semana do Cinema', 'Começou hoje');
select pg_temp.ok((select count(*) from net.chamadas) = 0, 'episódio, estreia e campanha não vão na hora: esperam a faixa');
insert into notifications (user_id, kind, title) values ('00000000-0000-0000-0000-00000000000b', 'joined', 'Série');
select pg_temp.ok((select count(*) from net.chamadas where body ? 'id' and headers ->> 'x-push-key' = 'senha-teste') = 1, 'aviso de pessoa (Assistir junto) continua indo na hora, com a senha interna');
truncate net.chamadas;
insert into notifications (user_id, kind, title) values ('00000000-0000-0000-0000-0000000000e1', 'joined', 'Série'), ('00000000-0000-0000-0000-0000000000e1', 'new_episode', 'Série');
select pg_temp.ok((select count(*) from net.chamadas) = 0, 'quem escolheu não receber não recebe nem o aviso de pessoa');
select pg_temp.ok((select count(*) from notifications where user_id = '00000000-0000-0000-0000-0000000000e1') = 2, 'mesmo sem celular, os avisos ficam na tela Avisos');
select pg_temp.ok(public.push_faixa('00000000-0000-0000-0000-0000000000d1') = 'noite', 'lê a faixa escolhida nas configurações da conta');
select pg_temp.ok(public.push_faixa('00000000-0000-0000-0000-00000000000b') = 'manha', 'sem escolha, vale a manhã');
update user_settings set settings = '{"avisos":"<lixo>"}' where user_id = '00000000-0000-0000-0000-0000000000d1';
select pg_temp.ok(public.push_faixa('00000000-0000-0000-0000-0000000000d1') = 'manha', 'valor estranho vale como manhã');

truncate net.chamadas;
select public.send_push_faixa('tarde');
select pg_temp.ok((select body ->> 'faixa' from net.chamadas) = 'tarde' and (select headers ->> 'x-push-key' from net.chamadas) = 'senha-teste', 'envio da faixa chama a função push com a faixa e a senha interna');
select pg_temp.erro($q$select public.send_push_faixa('madrugada')$q$, 'faixa inválida', 'faixa fora da lista dá erro');

-- quem usa o app não chama as funções nem lê a escolha dos outros
set role authenticated;
select set_config('teste.uid', '00000000-0000-0000-0000-00000000000b', false);
select pg_temp.erro($q$select public.send_push_faixa('tarde')$q$, 'permission denied', 'conta comum não dispara envio');
select pg_temp.erro($q$select public.push_faixa('00000000-0000-0000-0000-0000000000e1')$q$, 'permission denied', 'conta comum não lê a faixa de outra conta');
select pg_temp.ok((select count(*) from user_settings) = 0, 'conta comum não vê as configurações de outra conta');
reset role;
set role anon;
select pg_temp.erro($q$select public.send_push_faixa('noite')$q$, 'permission denied', 'quem está sem conta não dispara envio');
reset role;
