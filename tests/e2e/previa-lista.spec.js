// Prévia do link de lista compartilhada no WhatsApp (servidor/previa-lista.js e functions/l/[token].js).
// O WhatsApp não roda o app: estes testes conferem a página que o servidor entrega, com o Supabase simulado.
import { test, expect } from '@playwright/test'
import { montarPreviaLista } from '../../servidor/previa-lista.js'
import { onRequestGet } from '../../functions/l/[token].js'

const TOKEN = 'c744c586-4c29-4fbf-9dfe-25f1f8b22534'
const ORIGIN = 'https://poscredito.sublu.com.br'
const CFG = { supabaseUrl: 'https://fake.supabase.co/rest/v1/', anonKey: 'anon' }
const LISTA = {
  name: 'Filmes de sexta', emoji: '🍿', from_name: 'João',
  items: [
    { media_type: 'movie', tmdb_id: 555, title: 'Em Nome de Outro', poster_path: '/capa.jpg' },
    { media_type: 'tv', tmdb_id: 77, title: 'A Série', poster_path: '/serie.jpg' },
    { media_type: 'movie', tmdb_id: 99, title: 'O Terceiro', poster_path: null },
  ],
}

/** fetch simulado: guarda as chamadas e responde list_preview */
function falso({ lista = LISTA } = {}) {
  const chamadas = []
  const fetchFn = async (url, opt = {}) => {
    chamadas.push({ url, opt })
    if (url.includes('/rpc/list_preview')) return new Response(JSON.stringify(lista), { status: 200 })
    throw new Error(`fora do roteiro: ${url}`)
  }
  return { chamadas, fetchFn }
}
const meta = (html, prop) => html.match(new RegExp(`<meta (?:property|name)="${prop}" content="([^"]*)"`))?.[1]

test('lista com títulos: o título é o nome da lista, a descrição traz quem fez e os títulos, e a imagem é a capa do primeiro', async () => {
  const { chamadas, fetchFn } = falso()
  const r = await montarPreviaLista({ token: TOKEN, origin: ORIGIN, cfg: CFG, fetchFn })
  expect(r.status).toBe(200)
  expect(r.headers['Content-Type']).toContain('text/html')
  expect(meta(r.html, 'og:title')).toBe('🍿 Filmes de sexta')
  expect(meta(r.html, 'og:description')).toBe('Uma lista de João no Pós-Crédito com 3 títulos: Em Nome de Outro, A Série, O Terceiro')
  expect(meta(r.html, 'og:image')).toBe('https://image.tmdb.org/t/p/w500/capa.jpg')
  expect(meta(r.html, 'og:url')).toBe(`${ORIGIN}/l/${TOKEN}`)
  // quem abre vai para o app, na página pública da lista
  expect(r.html).toContain(`content="0; url=${ORIGIN}/#/lista-publica/${TOKEN}"`)
  expect(r.html).toContain(`location.replace("${ORIGIN}/#/lista-publica/${TOKEN}")`)
  // a lista é procurada com a chave pública, pelo código do link
  expect(chamadas[0].url).toBe('https://fake.supabase.co/rest/v1/rpc/list_preview')
  expect(JSON.parse(chamadas[0].opt.body)).toEqual({ p_token: TOKEN })
})

test('lista vazia: a prévia convida a abrir e a imagem é a do app', async () => {
  const { fetchFn } = falso({ lista: { name: 'Para ver junto', emoji: null, from_name: 'Alguém', items: [] } })
  const r = await montarPreviaLista({ token: TOKEN, origin: ORIGIN, cfg: CFG, fetchFn })
  expect(meta(r.html, 'og:title')).toBe('Para ver junto')
  expect(meta(r.html, 'og:description')).toBe('Uma lista no Pós-Crédito. Abra para ver os títulos.')
  expect(meta(r.html, 'og:image')).toBe(`${ORIGIN}/og.png`)
})

test('código que não existe mais (link desligado): a prévia volta a ser a padrão do app, e o desvio continua', async () => {
  const { fetchFn } = falso({ lista: null })
  const r = await montarPreviaLista({ token: TOKEN, origin: ORIGIN, cfg: CFG, fetchFn })
  expect(meta(r.html, 'og:title')).toBe('Pós-Crédito: onde assistir, cena pós-créditos e dublagem')
  expect(r.html).toContain(`content="0; url=${ORIGIN}/#/lista-publica/${TOKEN}"`)
})

test('código fora do formato: nem procura a lista, e quem abre cai no app', async () => {
  const { chamadas, fetchFn } = falso()
  const r = await montarPreviaLista({ token: 'nao-e-codigo', origin: ORIGIN, cfg: CFG, fetchFn })
  expect(chamadas.length).toBe(0)
  expect(meta(r.html, 'og:title')).toBe('Pós-Crédito: onde assistir, cena pós-créditos e dublagem')
  expect(r.html).toContain(`content="0; url=${ORIGIN}/"`)
})

test('a função da Cloudflare entrega a página da prévia', async () => {
  const { fetchFn } = falso()
  const original = globalThis.fetch
  globalThis.fetch = fetchFn
  try {
    const r = await onRequestGet({ params: { token: TOKEN }, request: new Request(`${ORIGIN}/l/${TOKEN}`), env: { SUPABASE_URL: CFG.supabaseUrl, SUPABASE_ANON_KEY: CFG.anonKey } })
    expect(r.status).toBe(200)
    expect(r.headers.get('Content-Type')).toContain('text/html')
    const html = await r.text()
    expect(html).toContain('<meta property="og:title" content="🍿 Filmes de sexta" />')
  } finally {
    globalThis.fetch = original
  }
})
