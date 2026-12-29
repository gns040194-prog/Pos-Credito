// Prévia do link de lista compartilhada (o que o WhatsApp mostra quando alguém cola poscredito.sublu.com.br/l/<código>).
// Como na indicação (servidor/previa.js), o WhatsApp não roda o app: o servidor procura a lista
// (list_preview, aberta para visitantes) e devolve uma página mínima com o nome da lista, quem fez
// e os primeiros títulos. Quem abre o link é levado na hora para o app (#/lista-publica/<código>).
// A lista é o assunto: o título é o nome dela; a imagem é a capa do primeiro título, ou o logo do app.
// Usado por functions/l/[token].js (Cloudflare Pages) e testado em tests/e2e/previa-lista.spec.js.
import { paginaHtml, resumo, UUID } from './previa.js'

const PADRAO = {
  titulo: 'Pós-Crédito: onde assistir, cena pós-créditos e dublagem',
  descricao: 'Tudo num lugar. 100% gratuito, estamos em fase de testes.',
  imagem: '/og.png',
  largura: 1200,
  altura: 630,
}

/**
 * Monta a resposta do endereço /l/<código>.
 * cfg: { supabaseUrl, anonKey } (a lista não precisa do TMDB: nome e capas já ficam guardados nela)
 * Nunca falha para quem abre o link: sem lista ou sem servidor, a prévia volta a ser a padrão do app e o desvio continua.
 */
export async function montarPreviaLista({ token, origin, cfg, fetchFn = fetch }) {
  const base = origin.replace(/\/+$/, '')
  const valido = UUID.test(token || '')
  const destino = valido ? `${base}/#/lista-publica/${token.toLowerCase()}` : `${base}/`
  const url = valido ? `${base}/l/${token.toLowerCase()}` : `${base}/`
  const padrao = { ...PADRAO, imagem: `${base}${PADRAO.imagem}`, url, destino, alt: 'Logo do Pós-Crédito' }
  const resposta = (dados, cache) => ({
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': cache, 'X-Robots-Tag': 'noindex' },
    html: paginaHtml(dados),
  })
  if (!valido) return resposta(padrao, 'public, max-age=300')

  try {
    const rpc = await fetchFn(`${cfg.supabaseUrl.replace(/\/(rest|auth)\/v1\/?.*$/, '').replace(/\/+$/, '')}/rest/v1/rpc/list_preview`, {
      method: 'POST',
      headers: { apikey: cfg.anonKey, Authorization: `Bearer ${cfg.anonKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_token: token.toLowerCase() }),
    })
    const lista = rpc.ok ? await rpc.json() : null
    if (!lista?.name) return resposta(padrao, 'public, max-age=300')

    const itens = Array.isArray(lista.items) ? lista.items : []
    const titulo = `${lista.emoji ? `${lista.emoji} ` : ''}${lista.name}`
    const nomes = itens.map((i) => i.title).filter(Boolean)
    const quem = lista.from_name && lista.from_name !== 'Alguém' ? ` de ${lista.from_name}` : ''
    const descricao = resumo(
      itens.length
        ? `Uma lista${quem} no Pós-Crédito com ${itens.length} título${itens.length === 1 ? '' : 's'}: ${nomes.slice(0, 6).join(', ')}${nomes.length > 6 ? '…' : ''}`
        : `Uma lista${quem} no Pós-Crédito. Abra para ver os títulos.`,
      190,
    )
    const capa = itens.find((i) => i.poster_path)?.poster_path
    const imagem = capa ? `https://image.tmdb.org/t/p/w500${capa}` : padrao.imagem
    return resposta(
      { titulo, descricao, imagem, largura: capa ? 500 : PADRAO.largura, altura: capa ? 750 : PADRAO.altura, url, destino, alt: `Capa de ${nomes[0] || lista.name}` },
      'public, max-age=3600',
    )
  } catch {
    return resposta(padrao, 'public, max-age=60')
  }
}
