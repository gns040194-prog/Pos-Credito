// M5: caminhos principais no motor do Safari (WebKit) com a tela do iPhone 13 (roda em npm run test:iphone).
// Não substitui um iPhone de verdade (não testa instalar na Tela de Início, notificações nem o teclado do iOS).
import { test, expect } from '@playwright/test'
import { mockApp } from './helpers'

const movie = (id, title, extra = {}) => ({ id, title, original_title: title, original_language: 'en', media_type: 'movie', release_date: '2024-05-10', poster_path: `/p${id}.svg`, ...extra })
const many = (from, label) => Array.from({ length: 6 }, (_, i) => movie(from + i, `${label} ${i + 1}`))
const page1 = (results) => ({ page: 1, total_pages: 1, results })
const detail = { ...movie(101, 'Alta 2'), overview: 'Sinopse.', runtime: 100, genres: [], credits: { cast: [], crew: [] }, release_dates: { results: [] }, videos: { results: [] }, keywords: { keywords: [] },
  'watch/providers': { results: { BR: { flatrate: [{ provider_id: 8, provider_name: 'Netflix', logo_path: '/n.svg' }] } } } }
const tmdb = (p, u) => {
  if (p === '/trending/all/week') return page1(many(100, 'Alta'))
  if (p === '/movie/now_playing') return page1(many(200, 'Cinema'))
  if (p === '/discover/movie') return page1(many(u.searchParams.get('with_release_type') ? 300 : 400, 'Filme'))
  if (p === '/movie/101') return detail
  if (p === '/search/multi') return page1([movie(1, 'Achado')])
}

test('iPhone: Início sem conta abre, rola e carrega as fileiras de baixo, sem erro', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb })
  await page.goto('/')
  await expect(page.locator('.guestintro')).toBeVisible()
  await expect(page.locator('section.row').first().locator('.cardtitle').first()).toBeVisible()
  for (let i = 0; i < 6; i++) { await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(200) }
  await expect(page.locator('section.row', { has: page.getByRole('heading', { name: 'Filmes populares' }) }).locator('.cardtitle').first()).toBeVisible()
  // a barra de baixo fica presa embaixo e visível
  const nav = await page.locator('.bottomnav').boundingBox()
  expect(Math.round(nav.y + nav.height)).toBe(page.viewportSize().height)
  expect(errors).toEqual([])
})

test('iPhone: página do título abre com Onde assistir; Quero assistir sem conta guarda no aparelho e o convite avisa do Safari', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb })
  await page.goto('/#/t/movie/101')
  await expect(page.locator('.dhead h1')).toHaveText('Alta 2')
  await expect(page.getByRole('heading', { name: 'Onde assistir no Brasil' })).toBeVisible()
  await page.locator('.statusgrid').getByRole('button', { name: 'Quero assistir' }).tap()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('region', { name: 'Convite para criar conta' })).toBeVisible() // faixa no topo
  await page.goto('/')
  const card = page.getByRole('region', { name: 'Convite para criar conta' })
  await expect(card).toContainText('Seu 1 título está só neste aparelho')
  await expect(card).toContainText('No iPhone, o navegador pode apagar o que você marcou depois de uns 7 dias sem abrir.')
  expect(errors).toEqual([])
})

test('iPhone: Busca com "Filtros" e campos com letra de 16 px (sem zoom ao tocar)', async ({ page }) => {
  await mockApp(page, { tmdb })
  await page.goto('/#/buscar?q=teste')
  await expect(page.getByText('Achado')).toBeVisible()
  expect(await page.locator('.searchbox').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(16)
  await page.getByRole('button', { name: /^Filtros/ }).tap()
  const sel = page.getByLabel('Época')
  await expect(sel).toBeVisible()
  expect(await sel.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(16)
})

test('iPhone: tela de entrar ocupa a tela toda, com o degradê e campos sem zoom', async ({ page }) => {
  await mockApp(page)
  await page.goto('/#/entrar')
  const auth = page.locator('.auth')
  await expect(auth).toBeVisible()
  expect((await auth.boundingBox()).height).toBeGreaterThanOrEqual(page.viewportSize().height - 1)
  expect(await auth.evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('gradient')
  for (const input of await page.locator('.authform input').all()) {
    expect(await input.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(16)
  }
})

test('iPhone: link de recuperação de senha abre a tela de nova senha (sem tela vazia)', async ({ page }) => {
  const { errors } = await mockApp(page)
  const user = { id: 'u1', email: 'teste@exemplo.com', app_metadata: { provider: 'email', providers: ['email'] } }
  await page.context().route('https://fake.supabase.co/auth/v1/user**', (r) => r.fulfill({ json: user }))
  const b64 = (o) => btoa(JSON.stringify(o)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')
  const jwt = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: 'u1', exp: 4102444800, aud: 'authenticated' })}.assinatura`
  await page.goto(`/#access_token=${jwt}&expires_at=4102444800&expires_in=3600&refresh_token=r-rec&token_type=bearer&type=recovery`)
  await expect(page.getByRole('heading', { name: 'Nova senha' })).toBeVisible()
  await expect(page.getByLabel('Confirme a nova senha')).toBeVisible()
  expect(page.url()).not.toContain('access_token')
  expect(errors).toEqual([])
})

test('iPhone: com o celular no modo claro, o app abre claro (fundo, barra e título legíveis)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  const { errors } = await mockApp(page, { tmdb })
  await page.goto('/#/t/movie/101')
  await expect(page.locator('.dhead h1')).toHaveText('Alta 2')
  expect(await page.evaluate(() => document.documentElement.dataset.tema)).toBe('claro')
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(246, 244, 242)')
  expect(await page.locator('.dhead h1').evaluate((e) => getComputedStyle(e).color)).toBe('rgb(22, 23, 28)')
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#f6f4f2')
  expect(errors).toEqual([])
})
