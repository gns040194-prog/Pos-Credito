// Site pronto para o Google e as IAs (01/01/2027): título, endereço oficial, ficha do app, páginas de texto, sitemap e robots.
import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

const SITE = 'https://poscredito.sublu.com.br/'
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
  expect([...mapa.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])).toEqual([SITE, ...PAGINAS.map((p) => SITE + p)])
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
