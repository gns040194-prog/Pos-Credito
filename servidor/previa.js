// Prévia do link de indicação (o que o WhatsApp mostra quando alguém cola poscredito.sublu.com.br/i/<código>).
// O WhatsApp não roda o app nem lê o que vem depois do #, então quem monta a prévia é o servidor:
// procura a indicação (invite_preview, aberta para visitantes), busca o filme no TMDB em português
// e devolve uma página mínima com título, sinopse, onde assistir e o fundo do filme. Quem abre o link
// é levado na hora para o app (#/indicacao/<código>), que continua igual.
// O filme é o assunto: o título é só o nome e o ano; o Pós-Crédito assina pelo endereço e pelo logo na imagem.
// Usado por functions/i/[id].js (Cloudflare Pages) e testado em tests/e2e/previa-link.spec.js.

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const PADRAO = {
  titulo: 'Pós-Crédito: onde assistir, cena pós-créditos e dublagem',
  descricao: 'Tudo num lugar. 100% gratuito, estamos em fase de testes.',
  imagem: '/og.png',
  largura: 1200,
  altura: 630,
}

// "Na Netflix", "no Prime Video"... O TMDB manda o nome do serviço; o artigo certo deixa a frase natural.
const FEMININO = /^(netflix|max|hbo max|globoplay|crunchyroll|claro tv\+?|claro video|oldflix|univer video)$/i
const MASCULINO = /^(amazon prime video|prime video|disney plus|disney\+|apple tv\+?|apple tv plus|paramount\+?|paramount plus|mubi|telecine|looke|star\+|pluto tv|youtube|google play filmes)$/i
const NOMES = { 'Amazon Prime Video': 'Prime Video', 'Disney Plus': 'Disney+', 'Apple TV Plus': 'Apple TV+', 'Paramount Plus': 'Paramount+' }

const nomeServico = (n) => NOMES[n] || n
function comArtigo(nome, inicio) {
  const art = FEMININO.test(nome) ? 'na' : MASCULINO.test(nome) ? 'no' : 'em'
  const s = `${art} ${nome}`
  return inicio ? s[0].toUpperCase() + s.slice(1) : s
}

/** "Na Netflix e no Prime Video" (até dois serviços de assinatura); sem assinatura: "Para alugar ou comprar"; sem nada: '' */
export function ondeAssistir(provedores) {
  const br = provedores?.results?.BR
  if (!br) return ''
  const vistos = new Set()
  const assinatura = (br.flatrate || [])
    .slice()
    .sort((a, b) => (a.display_priority ?? 99) - (b.display_priority ?? 99))
    .map((p) => nomeServico(p.provider_name))
    .filter((n) => n && !/with ads|com anúncios|standard/i.test(n) && !vistos.has(n) && vistos.add(n))
    .slice(0, 2)
  if (assinatura.length) return assinatura.map((n, i) => comArtigo(n, i === 0)).join(' e ')
  if ((br.rent || []).length || (br.buy || []).length) return 'Para alugar ou comprar'
  return ''
}

/** Corta a sinopse numa palavra inteira, com reticências. */
export function resumo(texto, max = 160) {
  const t = (texto || '').replace(/\s+/g, ' ').trim()
  if (t.length <= max) return t
  const corte = t.slice(0, max - 1)
  const fim = corte.lastIndexOf(' ')
  return `${(fim > max * 0.6 ? corte.slice(0, fim) : corte).replace(/[\s,;:.–-]+$/, '')}…`
}

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Página mínima com as etiquetas da prévia e o desvio imediato para o app. */
export function paginaHtml({ titulo, descricao, imagem, largura, altura, url, destino, alt }) {
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descricao)}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="Pós-Crédito" />
<meta property="og:locale" content="pt_BR" />
<meta property="og:url" content="${esc(url)}" />
<meta property="og:title" content="${esc(titulo)}" />
<meta property="og:description" content="${esc(descricao)}" />
<meta property="og:image" content="${esc(imagem)}" />
<meta property="og:image:secure_url" content="${esc(imagem)}" />
<meta property="og:image:type" content="${/\.png(\?|$)/i.test(imagem) ? 'image/png' : 'image/jpeg'}" />
<meta property="og:image:width" content="${largura}" />
<meta property="og:image:height" content="${altura}" />
<meta property="og:image:alt" content="${esc(alt || titulo)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(titulo)}" />
<meta name="twitter:description" content="${esc(descricao)}" />
<meta name="twitter:image" content="${esc(imagem)}" />
<meta name="theme-color" content="#0b0c10" />
<meta http-equiv="refresh" content="0; url=${esc(destino)}" />
<link rel="icon" href="/favicon-32.png" />
<style>body{margin:0;background:#0b0c10;color:#f3f3f5;font:16px system-ui,sans-serif;display:grid;place-items:center;min-height:100vh}a{color:#ff6b5b}</style>
</head>
<body>
<p>Abrindo no Pós-Crédito… <a href="${esc(destino)}">Toque aqui se não abrir</a></p>
<script>location.replace(${JSON.stringify(destino).replace(/</g, '\\u003c')})</script>
</body>
</html>
`
}

/**
 * A imagem com o logo (função previa-imagem do Supabase) só entra na prévia se responder uma imagem de verdade, rápido.
 * Se ela cair, demorar ou desviar para outro endereço, a prévia usa o fundo do TMDB direto: o WhatsApp não mostra imagem
 * quando o endereço do og:image dá erro (foi o que aconteceu em 26/12/2026, a função respondia 500 em todo pedido).
 */
export async function imagemResponde(url, fetchFn = fetch, ms = 2500) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), ms)
  try {
    const r = await fetchFn(url, { signal: ctl.signal, redirect: 'manual' })
    const ok = r.status === 200 && /^image\//i.test(r.headers?.get?.('content-type') || '')
    try { await r.body?.cancel?.() } catch { /* nada a fazer */ }
    return ok
  } catch {
    return false
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Monta a resposta do endereço /i/<código>.
 * cfg: { supabaseUrl, anonKey, tmdbToken, imagemUrl? } (imagemUrl = função que desenha o fundo com o logo; sem ela, usa o fundo do TMDB direto)
 * Nunca falha para quem abre o link: sem indicação ou sem TMDB, a prévia volta a ser a padrão do app e o desvio continua.
 */
export async function montarPrevia({ id, origin, cfg, fetchFn = fetch }) {
  const base = origin.replace(/\/+$/, '')
  const valido = UUID.test(id || '')
  const destino = valido ? `${base}/#/indicacao/${id.toLowerCase()}` : `${base}/`
  const url = valido ? `${base}/i/${id.toLowerCase()}` : `${base}/`
  const padrao = { ...PADRAO, imagem: `${base}${PADRAO.imagem}`, url, destino, alt: 'Logo do Pós-Crédito' }
  const resposta = (dados, cache) => ({
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': cache, 'X-Robots-Tag': 'noindex' },
    html: paginaHtml(dados),
  })
  if (!valido) return resposta(padrao, 'public, max-age=300')

  try {
    const rpc = await fetchFn(`${cfg.supabaseUrl.replace(/\/(rest|auth)\/v1\/?.*$/, '').replace(/\/+$/, '')}/rest/v1/rpc/invite_preview`, {
      method: 'POST',
      headers: { apikey: cfg.anonKey, Authorization: `Bearer ${cfg.anonKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_kind: 'indicacao', p_id: id.toLowerCase() }),
    })
    const ind = rpc.ok ? await rpc.json() : null
    if (!ind?.tmdb_id || !['movie', 'tv'].includes(ind.media_type)) return resposta(padrao, 'public, max-age=300')

    const tipo = ind.media_type
    let t = null
    try {
      const r = await fetchFn(`https://api.themoviedb.org/3/${tipo}/${Number(ind.tmdb_id)}?language=pt-BR&append_to_response=watch%2Fproviders`, {
        headers: { Authorization: `Bearer ${cfg.tmdbToken}`, accept: 'application/json' },
      })
      t = r.ok ? await r.json() : null
    } catch { t = null }

    const nome = (tipo === 'tv' ? t?.name : t?.title) || ind.title || 'Pós-Crédito'
    const ano = ((tipo === 'tv' ? t?.first_air_date : t?.release_date) || '').slice(0, 4)
    const titulo = ano ? `${nome} (${ano})` : nome
    const onde = ondeAssistir(t?.['watch/providers'])
    const sinopse = resumo(t?.overview, onde ? 150 : 170)
    const descricao = [onde && `${onde}.`, sinopse].filter(Boolean).join(' ') || (tipo === 'tv' ? 'Uma série indicada para você.' : 'Um filme indicado para você.')

    let imagem = padrao.imagem, largura = PADRAO.largura, altura = PADRAO.altura
    if (t?.backdrop_path) {
      largura = 780
      altura = 439
      imagem = `https://image.tmdb.org/t/p/w780${t.backdrop_path}`
      const comLogo = cfg.imagemUrl ? `${cfg.imagemUrl}?id=${id.toLowerCase()}` : ''
      if (comLogo && (await imagemResponde(comLogo, fetchFn))) imagem = comLogo
    } else if (t?.poster_path || ind.poster_path) {
      largura = 342
      altura = 513
      imagem = `https://image.tmdb.org/t/p/w342${t?.poster_path || ind.poster_path}`
    }
    return resposta({ titulo, descricao, imagem, largura, altura, url, destino, alt: `Cena de ${nome}` }, 'public, max-age=3600')
  } catch {
    return resposta(padrao, 'public, max-age=60')
  }
}
