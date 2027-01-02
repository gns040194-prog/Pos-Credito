// Site pronto para o Google e as IAs (01/01/2027): título, endereço oficial, ficha do app, páginas de texto, sitemap e robots.
import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const SITE = 'https://poscredito.sublu.com.br/'
const FILMES = JSON.parse(readFileSync('ferramentas/cenas.json', 'utf8'))
const PAGINAS = ['organizar-series', 'alternativa-tv-time', 'cena-pos-creditos']

test('a página inicial chega com texto, endereço oficial e ficha do app', async ({ request }) => {
  const html = await (await request.get('/')).text()
  expect(html).toContain('<title>Pós-Crédito: app grátis para organizar séries e filmes</title>')
  expect(html).toContain(`<link rel="canonical" href="${SITE}" />`)
  expect(html).toContain('<h1>Pós-Crédito: organize séries, filmes e animes</h1>')
  const ficha = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])
  expect(ficha['@type']).toBe('WebApplication')
  expect(ficha.offers.price).toBe('0')
  for (const p of PAGINAS) expect(html).toContain(`href="/${p}"`)
})

test('quem abre o app não vê o texto de apresentação', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.bottomnav')).toBeVisible()
  await expect(page.locator('#apresentacao')).toHaveCount(0)
})

for (const p of PAGINAS) {
  test(`página ${p}: abre sem o app, com título próprio e cabendo na tela`, async ({ page }) => {
    const r = await page.goto(`/${p}.html`)
    expect(r.status()).toBe(200)
    await expect(page.locator('h1')).toHaveCount(1)
    await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', SITE + p)
    await expect(page.locator('meta[name=robots]')).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())
    await page.screenshot({ path: `test-results/prints/${p}.png`, fullPage: true })
    await page.getByRole('link', { name: 'Abrir o Pós-Crédito' }).click()
    await expect(page.locator('.bottomnav')).toBeVisible()
  })
}

test('sitemap e robots apontam para as páginas certas', async ({ request }) => {
  const mapa = await (await request.get('/sitemap.xml')).text()
  expect([...mapa.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])).toEqual([SITE, ...PAGINAS.map((p) => SITE + p), ...FILMES.map((f) => `${SITE}cena/${f.slug}`)])
  const robots = await (await request.get('/robots.txt')).text()
  expect(robots).toContain(`Sitemap: ${SITE}sitemap.xml`)
  expect(robots).not.toContain('Disallow')
})

test('o app instalado não troca as páginas de texto pela tela do app nem as baixa', () => {
  const sw = readFileSync('dist-test/sw.js', 'utf8')
  expect(sw).toContain('organizar-series|alternativa-tv-time|cena-pos-creditos')
  for (const p of PAGINAS) expect(sw).not.toContain(`${p}.html`)
})

test('a tela Sobre leva às páginas de texto', async ({ page }) => {
  await page.goto('/#/sobre')
  for (const p of PAGINAS) await expect(page.locator(`.settings a[href="/${p}"]`)).toBeVisible()
  await page.screenshot({ path: 'test-results/prints/sobre-guias.png' })
})

test('páginas dos filmes: em dia com o cenas.json e com a mesma resposta do app', () => {
  expect(execFileSync('node', ['ferramentas/paginas-cena.mjs', '--check'], { encoding: 'utf8' })).toContain('OK:')
  const app = readFileSync('src/scenes.js', 'utf8')
  for (const f of FILMES) expect(app, f.titulo).toContain(`'movie:${f.tmdb}': { count: ${f.cenas}`)
  expect(readFileSync('dist-test/sw.js', 'utf8')).not.toContain('"cena/')
})

test('todas as páginas de filme abrem com a resposta e cabem na tela', async ({ page }) => {
  for (const f of FILMES) {
    await page.goto(`/cena/${f.slug}.html`)
    await expect(page.locator('h1')).toHaveText(`${f.titulo} tem cena pós-créditos?`)
    await expect(page.locator('.resposta')).toHaveText(f.cenas ? new RegExp(`^Sim, tem ${f.cenas} cena`) : /^Não\./)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), f.slug).toBe(true)
  }
})

test('página de filme: o botão abre o filme no app', async ({ page }) => {
  for (const s of ['vingadores-doutor-destino', 'a-odisseia', 'angry-birds-3', 'minions-e-monstros', 'cara-de-um-focinho-de-outro']) {
    await page.goto(`/cena/${s}.html`)
    await page.screenshot({ path: `test-results/prints/cena-${s}.png`, fullPage: true })
  }
  await page.getByRole('link', { name: 'Ver o filme no Pós-Crédito' }).click()
  await expect(page).toHaveURL(/\/#\/t\/movie\/1327819$/)
})

test('Minions & Monstros: a página não manda sair antes das ceninhas dos créditos', async ({ page }) => {
  await page.goto('/cena/minions-e-monstros.html')
  await expect(page.locator('.resposta')).toHaveText('Não. Mas vale ficar: há ceninhas durante os créditos.')
  await expect(page.getByText('Pode sair quando os créditos começarem')).toHaveCount(0)
})
