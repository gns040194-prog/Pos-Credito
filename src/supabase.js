import { createClient } from '@supabase/supabase-js'
import { SUPABASE_URL, SUPABASE_ANON_KEY, isConfigured } from './config'

/**
 * Link de recuperação de senha do e-mail: volta com a entrada (ou o erro) depois do "#".
 * Lemos e tiramos isso do endereço ANTES de tudo, para o login não guardar nada no histórico
 * e o app (que usa o "#" para as telas) não cair numa tela vazia.
 */
function readAuthLink() {
  try {
    const { hash, search, pathname } = window.location
    const inHash = /^#(access_token|error)=|[#&]error_code=/.test(hash)
    const inQuery = /[?&]error_code=/.test(search)
    if (!inHash && !inQuery) return null
    const p = new URLSearchParams(inHash ? hash.slice(1) : search.slice(1))
    window.history.replaceState(null, '', pathname + '#/')
    if (p.get('access_token') && p.get('refresh_token') && p.get('type') === 'recovery')
      return { recovery: { access_token: p.get('access_token'), refresh_token: p.get('refresh_token') } }
    if (p.get('error') || p.get('error_code')) return { error: p.get('error_code') || p.get('error') }
  } catch { /* ignora */ }
  return null
}
/** O que veio no link do e-mail ao abrir o app: { recovery } ou { error } (ou null) */
export const AUTH_LINK = typeof window !== 'undefined' ? readAuthLink() : null

export const supabase = isConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
    })
  : null

/**
 * Pede o e-mail de recuperação de senha num formato que abre em QUALQUER navegador
 * (o padrão só funcionava no mesmo navegador do pedido). Não guarda nada no aparelho.
 */
let recoverClient = null
export function sendRecoveryEmail(email, redirectTo) {
  recoverClient ||= createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { flowType: 'implicit', persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'sb-recuperar' },
  })
  return recoverClient.auth.resetPasswordForEmail(email, { redirectTo })
}
