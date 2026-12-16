// Links de divulgação por rede (16/12/2026): poscredito.sublu.com.br/?de=instagram (um link para cada rede).
// Quem abre guarda só o nome da rede no aparelho, por 7 dias. Se criar a conta nesse tempo, o servidor marca
// "rede: instagram" nos dados internos da conta (que a pessoa não consegue mudar). O painel mostra só totais.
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
  } catch { /* nunca atrapalha */ }
  return rede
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
