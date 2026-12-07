// Proteção da função "cinemas" (07/12/2026): só o app pode chamar e cada aparelho tem um limite de pedidos.
// Funções puras (sem rede) para poder testar. Nada é gravado: o endereço de rede fica só na memória da função, por 1 minuto.

/** Endereços que podem chamar a função: o app, o endereço antigo e o computador de quem desenvolve */
const ALLOWED = [
  /^https:\/\/poscredito\.sublu\.com\.br$/,
  /^https:\/\/gns040194-prog\.github\.io$/,
  /^http:\/\/localhost(:\d+)?$/,
  /^http:\/\/127\.0\.0\.1(:\d+)?$/,
]

/** De onde veio o pedido (o navegador manda "Origin"; se faltar, usa o "Referer") */
export function originOf(headers: Headers): string {
  const o = headers.get('origin')
  if (o) return o
  try { const r = headers.get('referer'); return r ? new URL(r).origin : '' } catch { return '' }
}

export const allowedOrigin = (origin: string) => !!origin && ALLOWED.some((r) => r.test(origin))

/** Pedidos por minuto, por endereço de rede */
export const LIMIT = 60
const WINDOW = 60_000
const MAX_KEYS = 5000

/** Contador em memória: devolve true quando o aparelho passou do limite no último minuto */
export function makeLimiter(limit = LIMIT, now = () => Date.now()) {
  const hits = new Map<string, { at: number; n: number }>()
  return function tooMany(ip: string): boolean {
    const t = now()
    const key = ip || 'sem-ip'
    const h = hits.get(key)
    if (!h || t - h.at >= WINDOW) {
      if (hits.size >= MAX_KEYS) hits.clear() // nunca cresce sem fim
      hits.set(key, { at: t, n: 1 })
      return false
    }
    h.n++
    return h.n > limit
  }
}

/** Primeiro endereço da lista "x-forwarded-for" (o do aparelho) */
export const ipOf = (headers: Headers) => (headers.get('x-forwarded-for') || '').split(',')[0].trim()
