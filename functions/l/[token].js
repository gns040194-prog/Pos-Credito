// Cloudflare Pages Function: poscredito.sublu.com.br/l/<código da lista compartilhada>
// Entrega a prévia da lista para o WhatsApp e leva quem abre para o app (#/lista-publica/<código>).
// Variáveis (painel da Cloudflare ou publicação pelo GitHub): SUPABASE_URL, SUPABASE_ANON_KEY
import { montarPreviaLista } from '../../servidor/previa-lista.js'

export async function onRequestGet({ params, request, env }) {
  const origin = new URL(request.url).origin
  const r = await montarPreviaLista({
    token: String(params.token || ''),
    origin,
    cfg: {
      supabaseUrl: env.SUPABASE_URL || '',
      anonKey: env.SUPABASE_ANON_KEY || '',
    },
  })
  return new Response(r.html, { status: r.status, headers: r.headers })
}
