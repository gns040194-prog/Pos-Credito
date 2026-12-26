// Cloudflare Pages Function: poscredito.sublu.com.br/i/<código da indicação>
// Entrega a prévia do filme para o WhatsApp e leva quem abre para o app (#/indicacao/<código>).
// Variáveis (painel da Cloudflare ou publicação pelo GitHub): SUPABASE_URL, SUPABASE_ANON_KEY, TMDB_TOKEN
// e, quando a função previa-imagem do Supabase estiver no ar, PREVIA_IMAGEM_URL (fundo do filme com o logo).
import { montarPrevia } from '../../servidor/previa.js'

export async function onRequestGet({ params, request, env }) {
  const origin = new URL(request.url).origin
  const r = await montarPrevia({
    id: String(params.id || ''),
    origin,
    cfg: {
      supabaseUrl: env.SUPABASE_URL || '',
      anonKey: env.SUPABASE_ANON_KEY || '',
      tmdbToken: env.TMDB_TOKEN || '',
      imagemUrl: env.PREVIA_IMAGEM_URL || '',
    },
  })
  return new Response(r.html, { status: r.status, headers: r.headers })
}
