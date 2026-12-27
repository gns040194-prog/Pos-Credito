// Prévia do link de indicação no WhatsApp (servidor/previa.js e functions/i/[id].js).
// O WhatsApp não roda o app: estes testes conferem a página que o servidor entrega, com o TMDB e o Supabase simulados.
import { test, expect } from '@playwright/test'
import { montarPrevia, ondeAssistir, resumo } from '../../servidor/previa.js'
import { onRequestGet } from '../../functions/i/[id].js'
import { mockApp, login } from './helpers'
import { readFileSync } from 'node:fs'
// src/config.js lê variáveis do Vite e não abre fora do app: a versão do link vem do texto do arquivo
const VERSAO_PREVIA = readFileSync(new URL('../../src/config.js', import.meta.url), 'utf8').match(/export const VERSAO_PREVIA = '([^']+)'/)?.[1]

const ID = 'b744c586-4c29-4fbf-9dfe-25f1f8b22534'
const ORIGIN = 'https://poscredito.sublu.com.br'
const CFG = { supabaseUrl: 'https://fake.supabase.co/rest/v1/', anonKey: 'anon', tmdbToken: 'tok' }
const SINOPSE = 'Depois de anos longe de casa, um homem volta para a cidade onde cresceu e descobre que alguém está vivendo a vida que deveria ser dele, com o nome dele e a família dele.'
const FILME = {
  id: 555, title: 'Em Nome de Outro', release_date: '2025-03-14', overview: SINOPSE, backdrop_path: '/fundo.jpg', poster_path: '/capa.jpg',
  'watch/providers': { results: { BR: { flatrate: [
    { provider_name: 'Amazon Prime Video', display_priority: 2 },
    { provider_name: 'Netflix', display_priority: 1 },
    { provider_name: 'Netflix Standard with Ads', display_priority: 3 },
  ] } } },
}
const SERIE = { id: 77, name: 'A Série', first_air_date: '2019-01-02', overview: 'Curta.', backdrop_path: '/s.jpg', 'watch/providers': { results: {} } }

/** fetch simulado: guarda as chamadas e responde invite_preview e TMDB */
function falso({ ind = { media_type: 'movie', tmdb_id: 555, title: 'Em Nome de Outro', poster_path: '/capa.jpg', from_name: 'João' }, tmdb = (p) => (p.includes('/movie/555') ? FILME : p.includes('/tv/77') ? SERIE : null) } = {}) {
  const chamadas = []
  const fetchFn = async (url, opt = {}) => {
    chamadas.push({ url, opt })
    if (url.includes('/rpc/invite_preview')) return new Response(JSON.stringify(ind), { status: 200 })
    if (url.startsWith('https://api.themoviedb.org/')) {
      const j = tmdb(url)
      return j ? new Response(JSON.stringify(j), { status: 200 }) : new Response('{}', { status: 404 })
    }
    throw new Error(`fora do roteiro: ${url}`)
  }
  return { chamadas, fetchFn }
}
const meta = (html, prop) => html.match(new RegExp(`<meta (?:property|name)="${prop}" content="([^"]*)"`))?.[1]

test('filme: o título é só o nome e o ano, a descrição traz onde assistir e a sinopse, e a imagem é o fundo do filme', async () => {
  const { chamadas, fetchFn } = falso()
  const r = await montarPrevia({ id: ID, origin: ORIGIN, cfg: CFG, fetchFn })
  expect(r.status).toBe(200)
  expect(r.headers['Content-Type']).toContain('text/html')
  expect(meta(r.html, 'og:title')).toBe('Em Nome de Outro (2025)')
  expect(meta(r.html, 'og:description')).toMatch(/^Na Netflix e no Prime Video\. Depois de anos longe de casa/)
  expect(meta(r.html, 'og:description').length).toBeLessThanOrEqual(190)
  expect(meta(r.html, 'og:image')).toBe('https://image.tmdb.org/t/p/w780/fundo.jpg')
  expect(meta(r.html, 'og:url')).toBe(`${ORIGIN}/i/${ID}`)
  expect(r.html).not.toContain('João') // quem indicou não aparece na prévia, o filme é o assunto
  expect(r.html).not.toContain('100% gratuito')
  // quem abre vai para o app, no endereço antigo, que continua igual
  expect(r.html).toContain(`content="0; url=${ORIGIN}/#/indicacao/${ID}"`)
  expect(r.html).toContain(`location.replace("${ORIGIN}/#/indicacao/${ID}")`)
  // a URL do Supabase é limpa e a indicação é procurada com a chave pública
  expect(chamadas[0].url).toBe('https://fake.supabase.co/rest/v1/rpc/invite_preview')
  expect(JSON.parse(chamadas[0].opt.body)).toEqual({ p_kind: 'indicacao', p_id: ID })
  expect(chamadas[1].url).toContain('/movie/555?language=pt-BR')
})

const IMG = 'https://fake.supabase.co/functions/v1/previa-imagem'
/** fetch simulado em que a função da imagem com logo responde do jeito pedido (ou nunca responde) */
function comFuncaoDeImagem(resposta) {
  const base = falso()
  const pedidos = []
  const fetchFn = async (url, opt = {}) => {
    if (!url.startsWith(IMG)) return base.fetchFn(url, opt)
    pedidos.push({ url, opt })
    if (resposta === 'nunca') {
      return new Promise((_, rej) => opt.signal?.addEventListener('abort', () => rej(new Error('abortado'))))
    }
    return resposta()
  }
  return { fetchFn, pedidos }
}

test('com a função de imagem ligada e respondendo, a prévia usa o fundo com o logo', async () => {
  const { fetchFn, pedidos } = comFuncaoDeImagem(() => new Response(new Uint8Array([0xff, 0xd8, 0xff]), { status: 200, headers: { 'Content-Type': 'image/jpeg' } }))
  const r = await montarPrevia({ id: ID, origin: ORIGIN, cfg: { ...CFG, imagemUrl: IMG }, fetchFn })
  expect(meta(r.html, 'og:image')).toBe(`${IMG}?id=${ID}`)
  expect(meta(r.html, 'og:image:width')).toBe('780')
  expect(pedidos[0].opt.redirect).toBe('manual') // desvio não conta como imagem
})

// 26/12/2026: a função previa-imagem respondia 500 em todo pedido e o WhatsApp mostrava a prévia sem imagem.
for (const [caso, resposta] of [
  ['quebrada (500)', () => new Response('{"code":"WORKER_ERROR"}', { status: 500, headers: { 'Content-Type': 'application/json' } })],
  ['desviando para outro endereço (302)', () => new Response(null, { status: 302, headers: { Location: 'https://poscredito.sublu.com.br/og.png' } })],
  ['respondendo algo que não é imagem', () => new Response('<html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } })],
  ['fora do ar', () => { throw new Error('caiu') }],
  ['sem responder', 'nunca'],
]) {
  test(`com a função de imagem ${caso}, a prévia usa o fundo do TMDB direto`, async () => {
    const { fetchFn } = comFuncaoDeImagem(resposta)
    const inicio = Date.now()
    const r = await montarPrevia({ id: ID, origin: ORIGIN, cfg: { ...CFG, imagemUrl: IMG }, fetchFn })
    expect(meta(r.html, 'og:image')).toBe('https://image.tmdb.org/t/p/w780/fundo.jpg')
    expect(meta(r.html, 'og:title')).toBe('Em Nome de Outro (2025)')
    expect(Date.now() - inicio).toBeLessThan(4000) // o WhatsApp não espera muito pela página
  })
}

test('a imagem da prévia é um endereço https completo, com tipo e tamanho (o que o WhatsApp pede)', async () => {
  for (const cfg of [CFG, { ...CFG, imagemUrl: IMG }]) {
    const { fetchFn } = comFuncaoDeImagem(() => new Response('x', { status: 500 }))
    const r = await montarPrevia({ id: ID, origin: ORIGIN, cfg, fetchFn })
    const img = meta(r.html, 'og:image')
    expect(img).toMatch(/^https:\/\/[^/]+\/.+\.jpg$/)
    expect(meta(r.html, 'og:image:secure_url')).toBe(img)
    expect(meta(r.html, 'og:image:type')).toBe('image/jpeg')
    expect(Number(meta(r.html, 'og:image:width'))).toBeGreaterThan(0)
    expect(Number(meta(r.html, 'og:image:height'))).toBeGreaterThan(0)
  }
  const padrao = await montarPrevia({ id: 'x', origin: ORIGIN, cfg: CFG, fetchFn: falso().fetchFn })
  expect(meta(padrao.html, 'og:image')).toBe(`${ORIGIN}/og.png`)
  expect(meta(padrao.html, 'og:image:type')).toBe('image/png')
})

test('a função previa-imagem usa o imagescript para Deno (o do npm quebra no Supabase)', async () => {
  const fonte = (await import('node:fs')).readFileSync(new URL('../../supabase/functions/previa-imagem/index.ts', import.meta.url), 'utf8')
  expect(fonte).not.toMatch(/from ['"]npm:imagescript/)
  expect(fonte).toMatch(/from ['"]https:\/\/deno\.land\/x\/imagescript@[\d.]+\/mod\.ts['"]/)
})

test('a publicação da Cloudflare leva a função da prévia junto', async () => {
  const fs = await import('node:fs')
  expect(fs.existsSync(new URL('../../functions/i/[id].js', import.meta.url))).toBe(true)
  const wf = fs.readFileSync(new URL('../../.github/workflows/deploy.yml', import.meta.url), 'utf8')
  const job = wf.slice(wf.indexOf('\n  cloudflare:'))
  // o wrangler procura a pasta functions/ onde ele roda: precisa do código do repositório e rodar na raiz
  expect(job).toContain('uses: actions/checkout@')
  expect(job.indexOf('uses: actions/checkout@')).toBeLessThan(job.indexOf('pages deploy dist'))
  expect(job).not.toMatch(/working-directory:\s*dist/)
  expect(job).toContain('pages secret put PREVIA_IMAGEM_URL')
})

test('série sem streaming: nome e ano da estreia, só a sinopse', async () => {
  const { fetchFn } = falso({ ind: { media_type: 'tv', tmdb_id: 77, title: 'A Série' } })
  const r = await montarPrevia({ id: ID, origin: ORIGIN, cfg: CFG, fetchFn })
  expect(meta(r.html, 'og:title')).toBe('A Série (2019)')
  expect(meta(r.html, 'og:description')).toBe('Curta.')
})

test('indicação que não existe ou código inválido: prévia padrão do app, sem quebrar o link', async () => {
  const sem = falso({ ind: null })
  const r = await montarPrevia({ id: ID, origin: ORIGIN, cfg: CFG, fetchFn: sem.fetchFn })
  expect(meta(r.html, 'og:title')).toBe('Pós-Crédito: onde assistir, cena pós-créditos e dublagem')
  expect(meta(r.html, 'og:image')).toBe(`${ORIGIN}/og.png`)
  expect(r.html).toContain(`url=${ORIGIN}/#/indicacao/${ID}`)

  const inv = falso()
  const r2 = await montarPrevia({ id: '../../etc', origin: ORIGIN, cfg: CFG, fetchFn: inv.fetchFn })
  expect(inv.chamadas).toHaveLength(0)
  expect(r2.html).toContain(`url=${ORIGIN}/"`)
})

test('TMDB fora do ar: usa o nome guardado na indicação e a capa', async () => {
  const { fetchFn } = falso({ tmdb: () => null })
  const r = await montarPrevia({ id: ID, origin: ORIGIN, cfg: CFG, fetchFn })
  expect(meta(r.html, 'og:title')).toBe('Em Nome de Outro')
  expect(meta(r.html, 'og:image')).toBe('https://image.tmdb.org/t/p/w342/capa.jpg')
  expect(meta(r.html, 'og:description')).toBe('Um filme indicado para você.')
})

test('Supabase fora do ar: prévia padrão e o link ainda abre o app', async () => {
  const r = await montarPrevia({ id: ID, origin: ORIGIN, cfg: CFG, fetchFn: async () => { throw new Error('caiu') } })
  expect(meta(r.html, 'og:image')).toBe(`${ORIGIN}/og.png`)
  expect(r.html).toContain(`#/indicacao/${ID}`)
})

test('nome com aspas e tags não quebra a página', async () => {
  const { fetchFn } = falso({ tmdb: () => ({ ...FILME, title: 'O "Filme" <script>alert(1)</script>', overview: 'a & b' }) })
  const r = await montarPrevia({ id: ID, origin: ORIGIN, cfg: CFG, fetchFn })
  expect(r.html).not.toContain('<script>alert')
  expect(meta(r.html, 'og:title')).toBe('O &quot;Filme&quot; &lt;script&gt;alert(1)&lt;/script&gt; (2025)')
  expect(r.html).toContain('a &amp; b')
})

test('onde assistir e resumo da sinopse', () => {
  expect(ondeAssistir({ results: { BR: { flatrate: [{ provider_name: 'Max', display_priority: 1 }] } } })).toBe('Na Max')
  expect(ondeAssistir({ results: { BR: { flatrate: [{ provider_name: 'Disney Plus', display_priority: 1 }, { provider_name: 'Serviço X', display_priority: 2 }] } } })).toBe('No Disney+ e em Serviço X')
  expect(ondeAssistir({ results: { BR: { rent: [{ provider_name: 'Apple TV' }] } } })).toBe('Para alugar ou comprar')
  expect(ondeAssistir({ results: { US: { flatrate: [{ provider_name: 'Netflix' }] } } })).toBe('')
  expect(resumo('curta')).toBe('curta')
  const r = resumo(SINOPSE, 60)
  expect(r.length).toBeLessThanOrEqual(60)
  expect(r.endsWith('…')).toBe(true)
  expect(r).not.toMatch(/\s…$/)
})

test('a função da Cloudflare responde HTML para /i/<código>', async () => {
  const antes = globalThis.fetch
  globalThis.fetch = falso().fetchFn
  try {
    const res = await onRequestGet({
      params: { id: ID },
      request: new Request(`${ORIGIN}/i/${ID}`),
      env: { SUPABASE_URL: 'https://fake.supabase.co', SUPABASE_ANON_KEY: 'anon', TMDB_TOKEN: 'tok' },
    })
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/html')
    expect(meta(await res.text(), 'og:title')).toBe('Em Nome de Outro (2025)')
  } finally { globalThis.fetch = antes }
})

test('a função da Cloudflare com PREVIA_IMAGEM_URL quebrada ainda entrega a imagem do filme', async () => {
  const antes = globalThis.fetch
  globalThis.fetch = comFuncaoDeImagem(() => new Response('{}', { status: 500 })).fetchFn
  try {
    const res = await onRequestGet({
      params: { id: ID },
      request: new Request(`${ORIGIN}/i/${ID}`),
      env: { SUPABASE_URL: 'https://fake.supabase.co', SUPABASE_ANON_KEY: 'anon', TMDB_TOKEN: 'tok', PREVIA_IMAGEM_URL: IMG },
    })
    expect(meta(await res.text(), 'og:image')).toBe('https://image.tmdb.org/t/p/w780/fundo.jpg')
  } finally { globalThis.fetch = antes }
})

test('enquanto o app não está na Cloudflare, "Indicar para alguém" continua mandando o link antigo', async ({ page }) => {
  await page.addInitScript(() => { window.__shared = []; navigator.share = async (d) => { window.__shared.push(d) } })
  const ORIGEM = { id: 27205, title: 'A Origem', release_date: '2010-07-16', runtime: 148, poster_path: '/p.svg', genres: [], overview: 'x', credits: { cast: [], crew: [] }, release_dates: { results: [] }, videos: { results: [] } }
  const { errors } = await mockApp(page, { tmdb: (p) => (p === '/movie/27205' ? ORIGEM : undefined), db: { create_share: ID } })
  await login(page, '/t/movie/27205')
  await page.getByRole('button', { name: 'Compartilhar' }).click()
  await page.getByRole('button', { name: /Indicar para alguém/ }).click()
  await expect.poll(() => page.evaluate(() => window.__shared.length)).toBe(1)
  const shared = await page.evaluate(() => window.__shared[0])
  expect(shared.url).toMatch(new RegExp(`/#/indicacao/${ID}$`))
  expect(errors).toEqual([])
})

test('com o app na Cloudflare, "Indicar para alguém" manda o link novo /i/<código>', async ({ page }) => {
  await page.addInitScript(() => { window.__shared = []; navigator.share = async (d) => { window.__shared.push(d) } })
  await page.route('**/previa-ligada.txt', (r) => r.fulfill({ status: 200, contentType: 'text/plain', body: 'sim\n' }))
  const ORIGEM = { id: 27205, title: 'A Origem', release_date: '2010-07-16', runtime: 148, poster_path: '/p.svg', genres: [], overview: 'x', credits: { cast: [], crew: [] }, release_dates: { results: [] }, videos: { results: [] } }
  const { errors } = await mockApp(page, { tmdb: (p) => (p === '/movie/27205' ? ORIGEM : undefined), db: { create_share: ID } })
  await login(page, '/t/movie/27205')
  await page.getByRole('button', { name: 'Compartilhar' }).click()
  await page.getByRole('button', { name: /Indicar para alguém/ }).click()
  await expect.poll(() => page.evaluate(() => window.__shared.length)).toBe(1)
  const shared = await page.evaluate(() => window.__shared[0])
  // com a versão no fim (?v=), para o WhatsApp não reaproveitar a prévia antiga guardada sem imagem
  expect(shared.url).toBe(`${new URL(page.url()).origin}/i/${ID}?v=${VERSAO_PREVIA}`)
  expect(errors).toEqual([])
})

test('a página 404 leva /i/<código> para a indicação dentro do app', async ({ page }) => {
  const html = (await import('node:fs')).readFileSync(new URL('../../public/404.html', import.meta.url), 'utf8')
  await page.route('https://exemplo.test/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: r.request().url().includes('/i/') ? html : '<p>app</p>' }))
  await page.goto(`https://exemplo.test/i/${ID}`)
  await page.waitForURL(`https://exemplo.test/#/indicacao/${ID}`)
  await page.goto(`https://exemplo.test/i/${ID}?v=${VERSAO_PREVIA}`)
  await page.waitForURL(`https://exemplo.test/#/indicacao/${ID}`)
  await page.goto('https://exemplo.test/i/nao-e-codigo')
  await page.waitForURL('https://exemplo.test/')
})

test('o link com a versão (?v=) abre a mesma indicação e a prévia sai igual', async () => {
  expect(VERSAO_PREVIA).toMatch(/^[\w.-]+$/)
  const antes = globalThis.fetch
  globalThis.fetch = falso().fetchFn
  try {
    const res = await onRequestGet({
      params: { id: ID },
      request: new Request(`${ORIGIN}/i/${ID}?v=${VERSAO_PREVIA}`),
      env: { SUPABASE_URL: 'https://fake.supabase.co', SUPABASE_ANON_KEY: 'anon', TMDB_TOKEN: 'tok' },
    })
    const html = await res.text()
    expect(meta(html, 'og:title')).toBe('Em Nome de Outro (2025)')
    expect(meta(html, 'og:image')).toBe('https://image.tmdb.org/t/p/w780/fundo.jpg')
    expect(html).toContain(`location.replace("${ORIGIN}/#/indicacao/${ID}")`)
  } finally { globalThis.fetch = antes }
})
