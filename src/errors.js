// Aviso de erros: quando algo quebra no aparelho de alguém, guardamos só o técnico (mensagem, tela, versão,
// tipo de aparelho) — sem nome, e-mail ou o que a pessoa via — e o dono do app recebe um aviso.
import { supabase } from './supabase'
import { deviceText } from './feedback'

// Sempre no horário de Brasília (antes mudava conforme o fuso do aparelho) e com o código da publicação
const VERSION = `${new Date(__BUILD_DATE__).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })} · ${__COMMIT__}`
// Barulho que não é erro do app (sem internet, extensões do navegador, avisos internos do navegador)
const NOISE = /ResizeObserver loop|^Script error\.?$|Failed to fetch$|NetworkError|Load failed|AbortError|The operation was aborted|cancel+ed|Network request failed|sem internet/i
// Versão nova publicada enquanto o app estava aberto: a tela pedida já não existe na versão antiga
const STALE = /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|ChunkLoadError/i

const sent = new Set()
let count = 0

/** Tela atual sem dados pessoais (troca códigos e números por marcadores) */
const where = () => (location.hash.replace(/^#/, '') || '/').replace(/[0-9a-f]{8}-[0-9a-f-]{27}/gi, ':id').replace(/\d+/g, ':n').slice(0, 120)

/** É a versão antiga tentando abrir uma tela da versão nova? Recarrega uma vez (no máximo a cada 30 s) */
export function reloadIfStale(err) {
  if (!STALE.test(`${err?.message || err}`)) return false
  let last = 0
  try { last = Number(sessionStorage.getItem('poscredito:recarregou') || 0) } catch { /* ignora */ }
  if (Date.now() - last < 30_000) return false
  try { sessionStorage.setItem('poscredito:recarregou', String(Date.now())) } catch { /* ignora */ }
  location.reload()
  return true
}

export function reportError(err, extra = '') {
  try {
    const message = `${err?.name && err.name !== 'Error' ? err.name + ': ' : ''}${err?.message || String(err)}`.trim()
    if (!supabase || !message || NOISE.test(message) || STALE.test(message)) return
    if (sent.has(message) || count >= 10) return // cada erro uma vez por sessão, no máximo 10
    sent.add(message); count++
    const stack = `${extra ? extra + '\n' : ''}${err?.stack || ''}`.slice(0, 2000)
    supabase.rpc('report_error', { p_message: message, p_stack: stack, p_path: where(), p_version: VERSION, p_device: deviceText() }).then(() => {}, () => {})
  } catch { /* o aviso de erro nunca pode quebrar o app */ }
}

export function installErrorHandlers() {
  window.addEventListener('error', (e) => { if (!reloadIfStale(e.error || e.message)) reportError(e.error || e.message) })
  window.addEventListener('unhandledrejection', (e) => { if (!reloadIfStale(e.reason)) reportError(e.reason) })
}
