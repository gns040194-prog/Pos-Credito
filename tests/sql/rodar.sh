#!/usr/bin/env bash
# Testes dos scripts do banco (supabase/*.sql) num Postgres comum, com uma imitação mínima do Supabase.
# Uso: PGHOST=... PGPORT=... PGUSER=postgres bash tests/sql/rodar.sh   (no GitHub roda sozinho em todo PR)
set -euo pipefail
cd "$(dirname "$0")/../.."
db="teste_banco_$$"
createdb "$db"
trap 'dropdb --if-exists "$db"' EXIT
q() { psql -X -q -v ON_ERROR_STOP=1 -d "$db" "$@"; }
q -f tests/sql/base.sql
# os scripts rodam duas vezes: precisam aceitar rodar de novo sem erro
for f in supabase/links-por-rede.sql supabase/redes-sociais.sql; do q -f "$f"; q -f "$f"; done
q -f tests/sql/redes.sql >/dev/null
for f in supabase/lancamentos/redes-2026-12-24.sql supabase/lancamentos/redes-2026-12-24.sql; do q -f "$f"; done
q -f tests/sql/lancamento.sql >/dev/null
# horário dos avisos: imitação do que já existe, o script duas vezes, os testes
q -f tests/sql/avisos-base.sql
q -f supabase/horario-avisos.sql >/dev/null; q -f supabase/horario-avisos.sql >/dev/null
q -f tests/sql/avisos.sql >/dev/null
# plano B das fontes (cópia do Ingresso.com e da Dublagem Wiki): o script duas vezes, os testes
q -f supabase/copia-fontes.sql; q -f supabase/copia-fontes.sql
q -f tests/sql/copia-fontes.sql >/dev/null
# listas compartilháveis: imitação do que já existe, o script duas vezes, os testes
q -f tests/sql/listas-base.sql
q -f supabase/listas.sql >/dev/null; q -f supabase/listas.sql >/dev/null
q -f tests/sql/listas.sql >/dev/null
node tests/coletor/amostra-sql.mjs > /tmp/coletor-amostra.sql
q -f tests/sql/coletor-meta.sql >/dev/null
# painel redes fase 1 (base limpa): por último, porque redefine _social_save e lê o estado que os testes acima criaram
q -f supabase/painel-redes-fase1.sql; q -f supabase/painel-redes-fase1.sql
q -f supabase/lancamentos/painel-fase1-kwai.sql >/dev/null
q -f tests/sql/painel-fase1.sql >/dev/null
# caminho de produção da fase 1: banco separado, semeado só com o estado real de produção (sem social_posts)
bash tests/sql/rodar-fase1-producao.sh
# proteção contra abuso (limite do grupo e do aviso de erros): banco separado, o script duas vezes, os testes
db2="teste_abuso_$$"
createdb "$db2"
trap 'dropdb --if-exists "$db"; dropdb --if-exists "$db2"' EXIT
p() { psql -X -q -v ON_ERROR_STOP=1 -d "$db2" "$@"; }
# base.sql cria os papéis e o auth; os scripts usam o mesmo do banco de teste
p -f tests/sql/base.sql
p -f tests/sql/protecao-abuso-base.sql
p -f supabase/erros.sql >/dev/null; p -f supabase/protecao-abuso.sql >/dev/null; p -f supabase/protecao-abuso.sql >/dev/null
p -f tests/sql/protecao-abuso.sql >/dev/null
echo "Tudo certo nos testes do banco."
