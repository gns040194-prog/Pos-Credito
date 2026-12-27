// Função "dublagem" do Pós-Crédito (Supabase Edge Function), 27/12/2026: plano B da Dublagem Wiki.
// Repassa para a wiki só os pedidos de leitura que o app faz (veja pedido.ts) e guarda no banco a última resposta boa de cada um.
// Se a wiki cair, devolve essa cópia (até 60 dias; o cabeçalho "x-copia" diz de quando) e avisa o admin.
// Sem a tabela (supabase/copia-fontes.sql), funciona como um repasse simples. Se esta função não existir, o app vai direto na wiki.
// Mesma proteção da função "cinemas": só o app pode chamar, no máximo 60 pedidos por minuto por aparelho.
import { allowedOrigin, ipOf, makeLimiter, originOf } from '../cinemas/guard.ts'
import { bancoDaCopia, criarCopia } from '../_shared/copia.ts'
import { WIKI, pareceDaWiki, pedidoDaWiki } from './pedido.ts'

const tooMany = makeLimiter()
const comCopia = criarCopia({
  ...bancoDaCopia({ url: Deno.env.get('SUPABASE_URL') || '', servidor: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '', anon: Deno.env.get('SUPABASE_ANON_KEY') || '', fonte: 'dublagem', nome: 'Dublagem Wiki' }),
  validadeMs: 60 * 86400e3,
})
const corsFor = (origin: string) => ({
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Expose-Headers': 'x-copia',
  Vary: 'Origin',
})
const resumo = async (texto: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto)))].map((b) => b.toString(16).padStart(2, '0')).join('')

async function daWiki(pedido: URLSearchParams) {
  const r = await fetch(`${WIKI}?${pedido}`, { headers: { accept: 'application/json', 'user-agent': 'PosCredito/1.0 (https://poscredito.sublu.com.br)' }, signal: AbortSignal.timeout(8000) })
  if (!r.ok) throw new Error(`wiki ${r.status}`)
  const d = await r.json()
  if (!pareceDaWiki(d)) throw new Error('wiki resposta estranha')
  return d
}

Deno.serve(async (req) => {
  const origin = originOf(req.headers)
  const base = { 'Content-Type': 'application/json' }
  if (!allowedOrigin(origin)) return new Response(JSON.stringify({ erro: 'origem não permitida' }), { status: 403, headers: base })
  const cors = corsFor(origin)
  const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, ...base, 'Cache-Control': status === 200 ? 'public, max-age=3600' : 'no-store', ...extra } })
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'GET') return json({ erro: 'só leitura' }, 405)
  if (tooMany(ipOf(req.headers))) return json({ erro: 'muitos pedidos, tente em 1 minuto' }, 429, { 'Retry-After': '60' })
  const pedido = pedidoDaWiki(new URL(req.url).searchParams)
  if (!pedido) return json({ erro: 'pedido não permitido' }, 400)
  try {
    const { v, copia } = await comCopia(await resumo(pedido.toString()), () => daWiki(pedido))
    return json(v, 200, copia ? { 'x-copia': copia, 'Cache-Control': 'public, max-age=600' } : {})
  } catch (e) {
    console.error(e)
    return json({ erro: (e as Error).message }, 502)
  }
})
