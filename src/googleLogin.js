// Entrar com Google (usado na tela de entrar e no pedido de conta do visitante)
import { supabase } from './supabase'
import { SUPABASE_ANON_KEY } from './config'

/** Leva para o Google. Devolve só se der errado: { error } com a mensagem já em português */
export async function startGoogle() {
  const redirectTo = window.location.origin + window.location.pathname
  const { data, error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo, skipBrowserRedirect: true } })
  if (!error && data?.url) {
    // Alguns projetos do Supabase exigem a chave pública também nesta etapa
    const u = new URL(data.url)
    u.searchParams.set('apikey', SUPABASE_ANON_KEY)
    window.location.assign(u.toString())
    return {}
  }
  return { error: error?.message?.includes('not enabled') ? 'Login com Google ainda não foi ativado.' : error?.message || 'Não deu para abrir o Google agora.' }
}
