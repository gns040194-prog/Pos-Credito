// Links de divulgação por rede (16/12/2026): poscredito.sublu.com.br/?de=instagram (um link para cada rede).
// Quem abre guarda só o nome da rede no aparelho, por 7 dias. Se criar a conta nesse tempo, o servidor marca
// "rede: instagram" nos dados internos da conta (que a pessoa não consegue mudar). O painel mostra só totais.
// Visitas por rede (22/12/2026): cada abertura do link soma 1 no total do dia daquela rede (count_link_view),
// sem guardar nada de quem abriu. Abrir o mesmo link de novo na mesma aba não conta outra vez.
// A lista de redes fica no painel (sublu.com.br, painel/projetos.js): aqui vale qualquer nome simples.
import { supabase } from './supabase'

export const REDE_KEY = 'poscredito:veioDaRede'
const VALE_MS = 7 * 864e5
/** Nome de rede aceito (o mesmo vale no script supabase/links-por-rede.sql) */
export const REDE = /^[a-z0-9-]{2,20}$/

/** Ao abrir o app: lê o ?de= do endereço, guarda a rede e tira o ?de= do endereço (não passa adiante se alguém copiar) */
export function captureRede() {
  let rede = null
  try {
    const p = new URLSearchParams(location.search)
    if (!p.has('de')) return null
    rede = String(p.get('de') || '').toLowerCase().trim()
    p.delete('de')
    const q = p.toString()
    history.replaceState(history.state, '', location.pathname + (q ? `?${q}` : '') + location.hash)
    if (!REDE.test(rede)) return null
    localStorage.setItem(REDE_KEY, JSON.stringify({ rede, at: Date.now() }))
    countLinkView(rede)
  } catch { /* nunca atrapalha */ }
  return rede
}

const VISTA_KEY = 'poscredito:visitaDaRede'
/** Soma 1 visita no total do dia da rede (uma vez por aba e rede). Só o nome da rede vai para o servidor. */
export function countLinkView(rede) {
  try {
    if (!REDE.test(String(rede))) return false
    const ja = (sessionStorage.getItem(VISTA_KEY) || '').split(',')
    if (ja.includes(rede)) return false
    sessionStorage.setItem(VISTA_KEY, [...ja.filter(Boolean), rede].join(','))
    supabase?.rpc('count_link_view', { p_rede: rede }).then(() => {}, () => {})
    return true
  } catch { return false /* nunca atrapalha */ }
}

/**
 * Depois de entrar numa conta: se a pessoa veio de um link de rede nos últimos 7 dias, avisa o servidor
 * (que só marca contas criadas nas últimas 24 h e uma vez). Apaga a marca do aparelho de qualquer jeito.
 */
export function countLinkSignup() {
  let it = null
  try { it = JSON.parse(localStorage.getItem(REDE_KEY) || 'null'); localStorage.removeItem(REDE_KEY) } catch { /* ignora */ }
  if (!it || !REDE.test(String(it.rede)) || !(Date.now() - Number(it.at) < VALE_MS)) return null
  try { supabase?.rpc('count_link_signup', { p_rede: it.rede }).then(() => {}, () => {}) } catch { /* nunca atrapalha */ }
  return it.rede
}
