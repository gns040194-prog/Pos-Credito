#!/usr/bin/env bash
# Caminho de produção da Fase 1 do Painel Redes: um banco novo semeado SÓ com o estado real de produção
# (imitação do Supabase + redes-sociais.sql + lançamento de 24/12 + os lançamentos de 30/12 pelo formulário),
# para provar que o roteiro da Fase 1 sobe desse estado — social_posts não existe antes dela.
# Uso: PGHOST=... PGPORT=... PGUSER=postgres bash tests/sql/rodar-fase1-producao.sh   (o rodar.sh chama este no fim)
set -euo pipefail
cd "$(dirname "$0")/../.."
db="teste_fase1_producao_$$"
createdb "$db"
trap 'dropdb --if-exists "$db"' EXIT
q() { psql -X -q -v ON_ERROR_STOP=1 -d "$db" "$@"; }
q -f tests/sql/base.sql
# estado real de produção: só as tabelas de redes-sociais.sql e o que já foi lançado nelas
q -f supabase/redes-sociais.sql
q -f supabase/lancamentos/redes-2026-12-24.sql
q -f tests/sql/painel-fase1-seed-30-12.sql >/dev/null
# o roteiro da Fase 1, na ordem de produção, cada arquivo duas vezes (idempotência)
q -f supabase/painel-redes-fase1.sql; q -f supabase/painel-redes-fase1.sql
q -f supabase/lancamentos/painel-fase1-kwai.sql >/dev/null; q -f supabase/lancamentos/painel-fase1-kwai.sql >/dev/null
q -f tests/sql/painel-fase1-producao.sql >/dev/null
echo "Caminho de produção da Fase 1: tudo certo."
