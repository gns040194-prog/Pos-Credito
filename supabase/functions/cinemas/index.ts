// Função "cinemas" do Pós-Crédito (Supabase Edge Function)
// Consulta o Ingresso.com e devolve um resumo leve para o app:
//   GET ?acao=cidades                       -> [{ id, name, uf }]
//   GET ?acao=redes&cidade=ID&titulo=..&original=..&ano=..
//        -> { encontrado, evento, data, redes: [{ rede, cinemas: [{ nome, bairro, url }] }] }
// Protegida (07/12/2026): só aceita pedidos do app (poscredito.sublu.com.br) e no máximo 60 por minuto por aparelho.
// Plano B (27/12/2026): guarda no banco a última resposta boa do Ingresso.com; se ele cair, devolve essa cópia (até 2 dias)
// com "copia": hora da cópia, e avisa o admin. Sem a tabela (supabase/copia-fontes.sql), tudo continua como antes.
import { allowedOrigin, ipOf, makeLimiter, originOf } from './guard.ts'
import { bancoDaCopia, criarCopia } from '../_shared/copia.ts'

const API = 'https://api-content.ingresso.com/v0'
const tooMany = makeLimiter()
const corsFor = (origin: string) => ({
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  Vary: 'Origin',
})
const reply = (cors: Record<string, string>) => (body: unknown, maxAge = 3600, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': maxAge ? `public, max-age=${maxAge}` : 'no-store' } })

const comCopia = criarCopia({
  ...bancoDaCopia({ url: Deno.env.get('SUPABASE_URL') || '', servidor: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '', anon: Deno.env.get('SUPABASE_ANON_KEY') || '', fonte: 'ingresso', nome: 'Ingresso.com' }),
  validadeMs: 2 * 86400e3,
})
// Resposta na memória da função: a boa vale o tempo pedido; a que veio da cópia, só 10 min (para tentar o Ingresso de novo logo)
const cache = new Map<string, { at: number; ttl: number; r: { v: unknown; copia: string | null } }>()
async function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<{ v: T; copia: string | null }> {
  const c = cache.get(key)
  if (c && Date.now() - c.at < c.ttl) return c.r as { v: T; copia: string | null }
  const r = await comCopia(key, fn)
  if (cache.size >= 5000) cache.clear() // nunca cresce sem fim
  cache.set(key, { at: Date.now(), ttl: r.copia ? 10 * 60e3 : ttlMs, r })
  return r
}
async function get(path: string) {
  const r = await fetch(`${API}${path}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(8000) })
  if (r.status === 204) return null
  if (!r.ok) throw new Error(`ingresso ${r.status}`)
  return r.json()
}

const CHAINS = ['Cinemark', 'Cinépolis', 'Kinoplex', 'UCI', 'Cinesystem', 'Cineflix', 'Cine Araújo', 'Moviecom', 'Centerplex', 'Cinesercla',
  'Cineart', 'GNC', 'Espaço Itaú', 'Itaú', 'PlayArte', 'Reserva Cultural', 'Cine Show', 'Arcoplex', 'Cinemais', 'Cine Gracher', 'Lumiere',
  'Cinespaço', 'Petra Belas Artes', 'Belas Artes', 'Cinemaxx', 'Multicine', 'Topázio', 'Cine Marquise', 'Cine Roxy', 'Box Cinemas', 'Cinemagic']
const norm = (s = '') => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
function chainOf(name: string) {
  const n = norm(name)
  const hit = CHAINS.find((c) => n.startsWith(norm(c)) || n.includes(` ${norm(c)} `))
  if (hit) return hit === 'Itaú' ? 'Espaço Itaú' : hit === 'Belas Artes' ? 'Petra Belas Artes' : hit
  return name.split(/\s+/).slice(0, name.toLowerCase().startsWith('cine ') ? 2 : 1).join(' ')
}

Deno.serve(async (req) => {
  const origin = originOf(req.headers)
  if (!allowedOrigin(origin)) return reply({})({ erro: 'origem não permitida' }, 0, 403)
  const cors = corsFor(origin)
  const json = reply(cors)
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (tooMany(ipOf(req.headers))) {
    return new Response(JSON.stringify({ erro: 'muitos pedidos, tente em 1 minuto' }), { status: 429, headers: { ...cors, 'Content-Type': 'application/json', 'Retry-After': '60' } })
  }
  const u = new URL(req.url)
  try {
    // Pôster do TMDB com permissão (CORS) para a imagem da retrospectiva
    if (u.searchParams.get('acao') === 'img') {
      const p = u.searchParams.get('p') || ''
      if (!/^\/t\/p\/w\d+\/[A-Za-z0-9_-]+\.(jpg|png)$/.test(p)) return json({ erro: 'imagem inválida' }, 0, 400)
      const r = await fetch(`https://image.tmdb.org${p}`)
      if (!r.ok) return json({ erro: 'imagem não encontrada' }, 0, 404)
      return new Response(r.body, { headers: { ...cors, 'Content-Type': r.headers.get('content-type') || 'image/jpeg', 'Cache-Control': 'public, max-age=604800' } })
    }
    if (u.searchParams.get('acao') === 'cidades') {
      const { v: out, copia } = await cached('cidades', 24 * 3600e3, () =>
        get('/states').then((states) => (states || []).flatMap((s: any) => s.cities.map((c: any) => ({ id: c.id, name: c.name, uf: c.uf })))))
      return json(out, copia ? 600 : 86400)
    }
    if (u.searchParams.get('acao') === 'redes') {
      const city = u.searchParams.get('cidade') || ''
      const title = u.searchParams.get('titulo') || ''
      const original = u.searchParams.get('original') || ''
      if (!/^\d+$/.test(city)) return json({ erro: 'cidade inválida' }, 60, 400)
      const { v: events, copia: copiaEv } = await cached<any[]>(`ev:${city}`, 3 * 3600e3, () => get(`/events/city/${city}?partnership=home`).then((d) => d || []))
      const want = [norm(original), norm(title)].filter(Boolean)
      const ev = events.find((e) => want.includes(norm(e.originalTitle)) || want.includes(norm(e.title))) ||
        events.find((e) => want.some((w) => w.length > 3 && (norm(e.title).startsWith(w) || norm(e.originalTitle).startsWith(w))))
      if (!ev) return json({ encontrado: false }, copiaEv ? 600 : 3 * 3600)
      const { v: result, copia } = await cached(`rd:${city}:${ev.id}`, 3 * 3600e3, async () => {
        // procura o primeiro dia com sessões (hoje, pré-venda ou estreia)
        let days: any[] | null = null
        for (let i = 0; i < 4 && !days?.length; i++) {
          const d = new Date(Date.now() - 3 * 3600e3 + i * 86400e3).toISOString().slice(0, 10)
          days = await get(`/sessions/city/${city}/event/${ev.id}/partnership/home/groupBy/sessionType?date=${d}`)
        }
        if (!days?.length) days = await get(`/sessions/city/${city}/event/${ev.id}/partnership/home/groupBy/sessionType`)
        const day = days?.[0]
        const byChain = new Map<string, { nome: string; bairro: string; url: string }[]>()
        for (const t of day?.theaters || []) {
          const c = chainOf(t.name)
          const list = byChain.get(c) || []
          list.push({ nome: t.name, bairro: t.neighborhood || '', url: t.siteURL || '' })
          byChain.set(c, list)
        }
        const redes = [...byChain.entries()].map(([rede, cinemas]) => ({ rede, cinemas: cinemas.sort((a, b) => a.nome.localeCompare(b.nome)) }))
          .sort((a, b) => b.cinemas.length - a.cinemas.length)
        return { encontrado: true, evento: ev.title, data: day?.date?.slice(0, 10) || null, redes }
      })
      const de = copia || copiaEv
      return json(de ? { ...result, copia: de } : result, de ? 600 : 3 * 3600)
    }
    return json({ erro: 'ação desconhecida' }, 60, 400)
  } catch (e) {
    console.error(e)
    return json({ erro: (e as Error).message }, 60, 502)
  }
})
