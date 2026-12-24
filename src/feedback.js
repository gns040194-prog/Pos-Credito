// Sugestões, satisfação e o "sinal de uso" diário (sem detalhes) para o painel da Sublu.
import { supabase } from './supabase'
import { myId, getSetting, setSetting, accountDays } from './store'
import { installed } from './install'

const today = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)
const platform = () => { const u = navigator.userAgent; return /android/i.test(u) ? 'android' : /iphone|ipad|ipod/i.test(u) ? 'ios' : 'desktop' }
export const deviceText = () => `${{ android: 'Android', ios: 'iPhone/iPad', desktop: 'Computador' }[platform()]} · ${installed() ? 'app instalado' : 'navegador'}`

/** Um registro por dia de uso: só "usou hoje", se está instalado e o tipo de aparelho */
export async function pingToday() {
  const k = `poscredito:dia:${myId()}`
  try { if (localStorage.getItem(k) === today()) return } catch { /* segue */ }
  // Inserção simples: a tabela só aceita inserir (não dá para ler). "Já existe o de hoje" (23505) conta como sucesso.
  // (Antes usava "insere ou ignora", que exige permissão de leitura: falhava calado e o painel não contava ninguém.)
  const { error } = await supabase.from('user_days').insert({ user_id: myId(), day: today(), installed: installed(), platform: platform() })
  if (!error || error.code === '23505') { try { localStorage.setItem(k, today()) } catch { /* ignora */ } return }
  import('./errors').then(({ reportError }) => reportError(new Error(`registro diário: ${error.message || error.code}`)))
}

export async function sendFeedback(kind, body) {
  const { error } = await supabase.from('feedback').insert({ kind, body: body.trim(), app_version: new Date(__BUILD_DATE__).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }), device: deviceText() })
  if (error) throw error
}
export async function myFeedback() {
  const { data, error } = await supabase.from('feedback').select('id, kind, body, status, admin_note, created_at').order('created_at', { ascending: false })
  if (error) throw error
  return data
}

// Pesquisa de satisfação: depois de 30 dias de conta (antes a pessoa mal usou o app), no máximo a cada 3 meses (responder ou fechar conta como "perguntado")
export function shouldAskSatisfaction() {
  if (accountDays() < 30) return false
  const last = getSetting('pesquisaEm') || 0
  return Date.now() - last > 90 * 864e5
}
export const markAsked = () => setSetting('pesquisaEm', Date.now())
// Nota 9 ou 10: o que a pessoa mais curte (vai no mesmo campo de comentário, sem mudar o banco)
export const LIKES = ['Cenas pós-créditos', 'Dublagem', 'Onde assistir', 'Assistir junto', 'Estreias']

/** Junta o que a pessoa tocou e a linha escrita num comentário só (ex.: "Mais curte: Dublagem, Estreias · amo os avisos") */
export const likesComment = (likes, text) => [likes.length ? `Mais curte: ${likes.join(', ')}` : '', text.trim()].filter(Boolean).join(' · ')

export async function sendSatisfaction(score, comment) {
  markAsked()
  const { error } = await supabase.from('satisfaction').insert({ score, comment: comment?.trim() || null })
  if (error) throw error
}
