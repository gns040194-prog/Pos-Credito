// Que pedidos a função "dublagem" repassa para a Dublagem Wiki (27/12/2026). Função pura (sem rede) para poder testar.
// Só leitura (action=query) e só os campos que o app usa; o resto é recusado, para a função não virar um atalho para outra coisa.

export const WIKI = 'https://dublagem.fandom.com/api.php'
const CAMPOS = ['action', 'prop', 'rvprop', 'rvslots', 'redirects', 'titles', 'list', 'srsearch', 'srlimit', 'srnamespace', 'iiprop', 'iiurlwidth', 'piprop', 'pithumbsize']
const FIXOS = ['format', 'formatversion', 'origin'] // o app manda, a função decide

/** Pedido limpo e em ordem (o mesmo pedido gera sempre o mesmo texto, que vira a chave da cópia), ou null se não pode */
export function pedidoDaWiki(params: URLSearchParams): URLSearchParams | null {
  const out = new URLSearchParams()
  for (const [k, v] of params) {
    if (FIXOS.includes(k)) continue
    if (!CAMPOS.includes(k) || out.has(k)) return null
    out.set(k, v)
  }
  if (out.get('action') !== 'query') return null
  if (!out.has('titles') && out.get('list') !== 'search') return null
  if ([...out.values()].join('').length > 1500) return null
  out.sort()
  out.set('format', 'json')
  out.set('formatversion', '2')
  return out
}

/** Resposta que parece da wiki de verdade (e não uma página de erro) */
export const pareceDaWiki = (d: unknown) => !!d && typeof d === 'object' && ('query' in d || 'batchcomplete' in d) && !('error' in d)
