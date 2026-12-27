// Monta o aviso do celular de uma faixa (manhã, tarde, noite): os avisos do dia de uma conta viram um aviso só.
// Arquivo em JavaScript puro para o teste rodar no Node (tests/avisos/resumo.test.mjs) e a função push usar no Deno.

/** Avisos do dia (montados pela função series às 7h): seguem a faixa escolhida pela pessoa */
export const DIARIOS = ['new_episode', 'new_season', 'show_ended', 'show_canceled', 'movie_release', 'show_premiere', 'event']

/** Faixas que cada envio cobre. A tarde e a noite também pegam o que ficou para trás (ex.: envio da manhã que falhou) */
export const FAIXAS = { manha: ['manha'], tarde: ['manha', 'tarde'], noite: ['manha', 'tarde', 'noite'] }

/** Escolha guardada na conta (user_settings.settings.avisos). Sem escolha ou valor estranho: manhã */
export const faixaDe = (v) => (['manha', 'tarde', 'noite', 'nenhum'].includes(v) ? v : 'manha')

const linkDe = (n, app) => (n.link ? `${app}#${n.link}` : n.tmdb_id ? `${app}#/t/${n.media_type}/${n.tmdb_id}` : app)

/** notas: avisos de UMA conta, do mais antigo para o mais novo */
export function montarResumo(notas, app, faixa) {
  if (notas.length === 1) {
    const n = notas[0]
    return { title: n.title || 'Pós-Crédito', body: n.message || 'Novo aviso', tag: `pc-${n.tmdb_id || n.id}-${n.kind}`, url: linkDe(n, app) }
  }
  const itens = notas.map((n) => (n.title ? `${n.title}: ${n.message}` : n.message))
  const resto = itens.length - 2
  return {
    title: `${notas.length} novidades para você`,
    body: itens.slice(0, 2).join(' · ') + (resto > 0 ? ` · e mais ${resto}` : ''),
    tag: `pc-resumo-${faixa}`,
    url: `${app}#/avisos`,
  }
}
