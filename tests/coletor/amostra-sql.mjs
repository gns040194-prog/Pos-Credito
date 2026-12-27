// Gera SQL que manda ao banco de teste o que o coletor gravaria com as respostas simuladas,
// para conferir que a função coletor_social_save aceita o formato. Usado por tests/sql/rodar.sh.
import { rodar } from '../../coletor/meta.mjs';
import { ENV, IG, FB, TH, fetchFalso } from './respostas.mjs';

const gravados = [];
await rodar({ env: ENV, fetchFn: fetchFalso({ ...IG, ...FB, ...TH }, gravados), agora: new Date(), log: () => {} });
const lit = (s) => "'" + String(s).replace(/'/g, "''") + "'";
const linhas = [];
for (const g of gravados) {
  linhas.push(`select coletor_social_save(current_setting('teste.chave'), ${lit(g.p_rede)}, ${lit(JSON.stringify(g.p_dados))}::jsonb);`);
}
// também o aviso de falha
linhas.push(`select coletor_social_save(current_setting('teste.chave'), 'facebook', '{"erro":"teste de falha"}'::jsonb);`);
console.log(linhas.join('\n'));
