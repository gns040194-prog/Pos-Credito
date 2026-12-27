// Plano B das fontes de fora (27/12/2026, exceção ao congelamento, pedido do Gui):
// 1) cópia da última resposta boa do Ingresso.com e da Dublagem Wiki, guardada no servidor;
// 2) quando o Ingresso cai sem cópia, o quadro "Nos cinemas" fica com um link para procurar as sessões (antes sumia);
// 3) aviso ao admin quando uma das fontes falha.
// As regras da cópia e da wiki são testadas direto (sem rede): as funções do servidor usam estes mesmos arquivos.
import { test, expect } from '@playwright/test'
import { mockApp } from './helpers'
import { criarCopia, bancoDaCopia } from '../../supabase/functions/_shared/copia.ts'
import { pedidoDaWiki, pareceDaWiki } from '../../supabase/functions/dublagem/pedido.ts'

// ---------- cópia guardada (servidor) ----------
function montar({ t0 = 0, copia = null } = {}) {
  let t = t0
  const banco = new Map(copia ? [[copia.chave, { dados: copia.dados, em: new Date(copia.em).toISOString() }]] : [])
  const feito = { gravou: [], avisos: [] }
  const comCopia = criarCopia({
    ler: async (k) => banco.get(k) ?? null,
    gravar: async (k, v) => { feito.gravou.push(k); banco.set(k, { dados: v, em: new Date(t).toISOString() }) },
    avisar: async (e) => feito.avisos.push(String(e.message)),
    validadeMs: 2 * 86400e3,
    depois: (p) => p,
    agora: () => t,
  })
  return { comCopia, feito, banco, passa: (ms) => (t += ms) }
}
const falha = () => Promise.reject(new Error('ingresso 503'))

test('resposta boa vai para o app e fica guardada (no máximo uma vez por hora por chave)', async () => {
  const { comCopia, feito, passa } = montar()
  expect(await comCopia('rd:1:10', async () => ({ redes: ['Cinemark'] }))).toEqual({ v: { redes: ['Cinemark'] }, copia: null })
  await comCopia('rd:1:10', async () => ({ redes: ['Cinemark'] }))
  expect(feito.gravou).toEqual(['rd:1:10'])
  passa(3600e3)
  await comCopia('rd:1:10', async () => ({ redes: ['UCI'] }))
  expect(feito.gravou).toEqual(['rd:1:10', 'rd:1:10'])
})

test('Ingresso fora do ar: usa a cópia com a hora dela e avisa o admin uma vez a cada 30 minutos', async () => {
  const em = Date.UTC(2026, 11, 26, 17, 30)
  const { comCopia, feito, passa } = montar({ t0: em + 3600e3, copia: { chave: 'rd:1:10', dados: { redes: ['Cinemark'] }, em } })
  const r = await comCopia('rd:1:10', falha)
  expect(r.v).toEqual({ redes: ['Cinemark'] })
  expect(r.copia).toBe(new Date(em).toISOString())
  expect(feito.avisos).toEqual(['ingresso 503'])
  passa(5 * 60e3)
  await comCopia('rd:1:10', falha)
  expect(feito.avisos).toHaveLength(1) // não manda aviso repetido
  passa(30 * 60e3)
  await comCopia('rd:1:10', falha)
  expect(feito.avisos).toHaveLength(2)
})

test('depois de uma falha, por 2 minutos usa a cópia direto, sem esperar o Ingresso de novo', async () => {
  const { comCopia, passa } = montar({ t0: 1000, copia: { chave: 'k', dados: 'velha', em: 0 } })
  await comCopia('k', falha)
  let tentou = 0
  expect((await comCopia('k', async () => { tentou++; return 'nova' })).v).toBe('velha')
  expect(tentou).toBe(0)
  passa(2 * 60e3)
  expect((await comCopia('k', async () => { tentou++; return 'nova' })).v).toBe('nova')
  expect(tentou).toBe(1)
})

test('sem cópia, ou com cópia velha demais, o erro chega no app (e o app mostra o plano B da tela)', async () => {
  const sem = montar()
  await expect(sem.comCopia('rd:1:10', falha)).rejects.toThrow('ingresso 503')
  const velha = montar({ t0: 3 * 86400e3, copia: { chave: 'k', dados: 'x', em: 0 } }) // 3 dias; vale até 2
  await expect(velha.comCopia('k', falha)).rejects.toThrow('ingresso 503')
})

test('banco fora do ar ou tabela ainda não criada: segue sem cópia, sem quebrar', async () => {
  const comCopia = criarCopia({ ler: falha, gravar: falha, avisar: falha, validadeMs: 1e9, depois: (p) => p.catch(() => {}) })
  expect((await comCopia('k', async () => 'ok')).v).toBe('ok')
  await expect(comCopia('j', () => Promise.reject(new Error('ingresso 500')))).rejects.toThrow('ingresso 500')
})

test('banco: lê e grava com a chave do servidor; o aviso usa a função de erros do app, com a mensagem fixa da fonte', async () => {
  const pedidos = []
  const rede = async (url, init = {}) => { pedidos.push({ url, init }); return new Response(JSON.stringify(url.includes('copia_fontes') ? [{ dados: { a: 1 }, em: '2026-12-26T17:30:00Z' }] : null), { status: 200 }) }
  const b = bancoDaCopia({ url: 'https://x.supabase.co', servidor: 'chave-servidor', anon: 'chave-app', fonte: 'ingresso', nome: 'Ingresso.com', rede })
  expect(await b.ler('rd:1:10')).toEqual({ dados: { a: 1 }, em: '2026-12-26T17:30:00Z' })
  await b.gravar('rd:1:10', { a: 2 })
  await b.avisar(new Error('ingresso 503'))
  expect(pedidos[0].url).toBe('https://x.supabase.co/rest/v1/copia_fontes?fonte=eq.ingresso&chave=eq.rd%3A1%3A10&select=dados,em')
  expect(pedidos[0].init.headers.apikey).toBe('chave-servidor')
  expect(pedidos[1].url).toBe('https://x.supabase.co/rest/v1/rpc/guardar_copia')
  expect(JSON.parse(pedidos[1].init.body)).toEqual({ p_fonte: 'ingresso', p_chave: 'rd:1:10', p_dados: { a: 2 } })
  expect(pedidos[2].url).toBe('https://x.supabase.co/rest/v1/rpc/report_error')
  expect(pedidos[2].init.headers.apikey).toBe('chave-app') // o aviso não precisa da chave do servidor
  expect(JSON.parse(pedidos[2].init.body)).toMatchObject({ p_message: 'Fonte fora do ar: Ingresso.com', p_stack: 'ingresso 503' })
  const vazio = bancoDaCopia({ url: 'https://x.supabase.co', servidor: 's', anon: 'a', fonte: 'dublagem', nome: 'Dublagem Wiki', rede: async () => new Response('{}', { status: 404 }) })
  expect(await vazio.ler('k')).toBeNull() // tabela ainda não criada
})

// ---------- função "dublagem": só repassa leitura da wiki ----------
test('função dublagem: repassa só os pedidos de leitura que o app faz, sempre na mesma ordem', () => {
  const q = (o) => pedidoDaWiki(new URLSearchParams(o))
  const a = q({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', titles: 'Duna|Duna (filme)', format: 'json', formatversion: '2', origin: '*' })
  const b = q({ titles: 'Duna|Duna (filme)', redirects: '1', rvslots: 'main', rvprop: 'content', prop: 'revisions', action: 'query' })
  expect(a.toString()).toBe(b.toString()) // mesma chave de cópia
  expect(a.get('format')).toBe('json')
  expect(a.has('origin')).toBe(false)
  expect(q({ action: 'query', list: 'search', srsearch: 'Duna', srlimit: '6', srnamespace: '0' })).not.toBeNull()
  expect(q({ action: 'edit', titles: 'Duna' })).toBeNull() // nada de editar a wiki
  expect(q({ action: 'parse', titles: 'Duna' })).toBeNull()
  expect(q({ action: 'query', titles: 'Duna', callback: 'x' })).toBeNull() // campo que o app não usa
  expect(q({ action: 'query', prop: 'revisions' })).toBeNull() // sem título nem busca
  expect(q({ action: 'query', titles: 'x'.repeat(2000) })).toBeNull()
  expect(pareceDaWiki({ batchcomplete: true, query: { pages: [] } })).toBe(true)
  expect(pareceDaWiki({ error: { code: 'x' } })).toBe(false)
  expect(pareceDaWiki('<html>')).toBe(false)
})

// ---------- tela do filme ----------
const hoje = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)
const filme = { id: 7, title: 'Filme Sete', original_title: 'Film Seven', original_language: 'en', release_date: hoje, poster_path: '/p7.svg', overview: 'Sinopse.', runtime: 100, genres: [], credits: { cast: [], crew: [] }, 'watch/providers': { results: {} }, release_dates: { results: [] }, videos: { results: [] }, keywords: { keywords: [] } }
const tmdb = (p) => (p === '/movie/7' ? filme : undefined)
const comCidade = (page) => page.addInitScript(() => localStorage.setItem('poscredito:config', JSON.stringify({ at: 0, cidade: { id: '1', name: 'São Paulo', uf: 'SP' } })))
const quadro = (page) => page.locator('section.theaters')

test('Ingresso fora do ar e sem cópia: "Nos cinemas" continua, com link para procurar as sessões na cidade', async ({ page }) => {
  await mockApp(page, { tmdb })
  await page.route('**/functions/v1/cinemas**', (r) => r.fulfill({ status: 502, json: { erro: 'ingresso 503' } }))
  await comCidade(page)
  await page.goto('/#/t/movie/7')
  await expect(page.locator('.dhead h1')).toHaveText('Filme Sete')
  await expect(quadro(page).getByRole('heading', { name: 'Nos cinemas' })).toBeVisible()
  await expect(quadro(page)).toContainText('Não deu para ver as redes de São Paulo agora.')
  const link = quadro(page).getByRole('link', { name: 'Ver sessões em São Paulo' })
  await expect(link).toHaveAttribute('href', 'https://www.google.com/search?q=' + encodeURIComponent('Filme Sete sessões São Paulo'))
  await expect(link).toHaveAttribute('target', '_blank')
  await expect(quadro(page).getByRole('button', { name: 'trocar' })).toBeVisible()
})

test('Ingresso fora do ar com cópia: mostra as redes e de quando é a informação', async ({ page }) => {
  await mockApp(page, { tmdb })
  const resp = { encontrado: true, evento: 'Filme Sete', data: hoje, redes: [{ rede: 'Cinemark', cinemas: [{ nome: 'Cinemark Paulista', bairro: 'Bela Vista', url: '' }] }], copia: '2026-12-26T17:30:00.000Z' }
  await page.route('**/functions/v1/cinemas**', (r) => r.fulfill({ json: resp }))
  await comCidade(page)
  await page.goto('/#/t/movie/7')
  await expect(quadro(page).getByRole('heading', { name: 'Nos cinemas de São Paulo' })).toBeVisible()
  await expect(quadro(page)).toContainText('Cinemark')
  await expect(quadro(page)).toContainText('Fonte: Ingresso.com · atualizado às 14:30 de 26/12') // 17:30 UTC = 14:30 em Brasília
})

test('Ingresso normal: nada muda (sem "atualizado" e sem link de procura)', async ({ page }) => {
  await mockApp(page, { tmdb })
  await page.route('**/functions/v1/cinemas**', (r) => r.fulfill({ json: { encontrado: true, evento: 'Filme Sete', data: hoje, redes: [{ rede: 'UCI', cinemas: [{ nome: 'UCI Anália Franco', bairro: '', url: '' }] }] } }))
  await comCidade(page)
  await page.goto('/#/t/movie/7')
  await expect(quadro(page)).toContainText('UCI')
  await expect(quadro(page).locator('p.xs').last()).toHaveText('Fonte: Ingresso.com')
  await expect(quadro(page).getByRole('link', { name: /Ver sessões/ })).toHaveCount(0)
})

// ---------- dublagem ----------
const paginaWiki = `{{Infobox Filme\n| ano = ${hoje.slice(0, 4)}\n}}\n{| class="wikitable"\n! Personagem !! Original !! Dublador\n|-\n| Herói || X || [[Wendel Bezerra]]\n|}`
const wiki = (u) => {
  if (u.searchParams.get('prop') === 'pageimages') return { query: { pages: [] } }
  const titles = (u.searchParams.get('titles') || '').split('|')
  return { query: { pages: titles.map((t) => (t === 'Filme Sete' ? { title: t, revisions: [{ slots: { main: { content: paginaWiki } } }] } : { title: t, missing: true })) } }
}
const semIngresso = (page) => page.route('**/functions/v1/cinemas**', (r) => r.fulfill({ json: { encontrado: false } }))

test('dublagem vem pela cópia do servidor: funciona mesmo com a Dublagem Wiki fora do ar, e mantém o crédito da wiki', async ({ page }) => {
  await mockApp(page, { tmdb, wiki })
  await semIngresso(page)
  const direto = []
  await page.route('https://dublagem.fandom.com/**', (r) => { direto.push(r.request().url()); r.fulfill({ status: 503, body: 'fora do ar' }) })
  await page.goto('/#/t/movie/7')
  await expect(page.getByRole('heading', { name: 'Dublagem brasileira' })).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('Wendel Bezerra').first()).toBeVisible()
  await expect(page.getByText('Fonte: Dublagem Wiki (CC BY-SA)')).toBeVisible()
  expect(direto.filter((u) => u.includes('api.php'))).toHaveLength(0) // não precisou ir na wiki
})

test('sem a função dublagem no servidor (antes de publicar), o app vai direto na wiki como antes', async ({ page }) => {
  const { calls } = await mockApp(page, { tmdb, wiki })
  await semIngresso(page)
  let proxy = 0
  await page.route('**/functions/v1/dublagem**', (r) => { proxy++; r.fulfill({ status: 404, json: { code: 'NOT_FOUND' } }) })
  await page.goto('/#/t/movie/7')
  await expect(page.getByRole('heading', { name: 'Dublagem brasileira' })).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('Wendel Bezerra').first()).toBeVisible()
  expect(proxy).toBeGreaterThanOrEqual(1)
  expect(calls.rpc.filter((c) => c.name === 'report_error')).toHaveLength(0) // wiki no ar: nenhum aviso
})

test('Dublagem Wiki fora do ar e sem cópia: avisa o admin (uma mensagem fixa) e a tela segue sem o quadro', async ({ page }) => {
  const { calls } = await mockApp(page, { tmdb })
  await semIngresso(page)
  await page.route('**/functions/v1/dublagem**', (r) => r.fulfill({ status: 502, json: { erro: 'wiki 503' } }))
  await page.route('https://dublagem.fandom.com/**', (r) => r.fulfill({ status: 503, body: 'fora do ar' }))
  await page.goto('/#/t/movie/7')
  await expect(page.locator('.dhead h1')).toHaveText('Filme Sete')
  await expect.poll(() => calls.rpc.filter((c) => c.name === 'report_error').map((c) => c.args.p_message)).toContain('Fonte fora do ar: Dublagem Wiki')
  await expect(page.getByRole('heading', { name: 'Dublagem brasileira' })).toHaveCount(0)
})
