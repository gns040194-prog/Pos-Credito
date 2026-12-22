// Recomendações: época certa (sem clássicos para quem não tem clássicos) e "Não curto"
import { test, expect } from '@playwright/test'
import { mockApp, login, title, longPress } from './helpers'

const RECS = [
  { id: 101, title: 'O Poderoso Chefão', release_date: '1972-03-14' },
  { id: 104, title: 'Filme de 2023', release_date: '2023-07-21' },
  { id: 105, title: 'Filme de 2025', release_date: '2025-11-01' },
  { id: 106, title: 'Filme de 2024', release_date: '2024-02-01' },
].map((x) => ({ ...x, media_type: 'movie', poster_path: '/p.svg', genre_ids: [18], vote_average: 8 }))
const tmdb = (p) => {
  if (p.endsWith('/recommendations')) return { page: 1, total_pages: 1, results: RECS }
  const m = p.match(/^\/movie\/(\d+)$/)
  if (m) return { id: +m[1], title: 'Recente', release_date: '2024-02-01', genres: [{ id: 18 }], credits: { cast: [], crew: [] }, videos: { results: [] }, release_dates: { results: [] } }
}
const rows = () => [title('movie', 1, 'Recente que vi', 'assistido', { rating: 5, year: 2024 }), title('movie', 2, 'Outro recente', 'assistido', { rating: 4, year: 2023 })]
const row = (page) => page.locator('.row', { has: page.locator('h2', { hasText: 'Sugeridos para você' }) })

test('sugestões respeitam a época: sem clássico para quem só vê coisa recente', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb, rows: rows() })
  await login(page)
  // capas de verdade (o esqueleto que aparece enquanto carrega também tem nome vazio)
  await expect(row(page).locator('.card:not(.skel) .cardtitle').first()).toBeVisible()
  const names = await row(page).locator('.card:not(.skel) .cardtitle').allTextContents()
  expect(names).toContain('Filme de 2025')
  expect(names).not.toContain('O Poderoso Chefão')
  expect(errors).toEqual([])
})

// rola a fileira com o dedo e para em cima de uma capa por um tempo (o gesto que marcava sem querer)
async function swipeAndRest(page, locator) {
  const box = await locator.boundingBox()
  const cdp = await page.context().newCDPSession(page)
  const y = box.y + box.height / 3
  const x0 = box.x + box.width * 0.8
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] })
  for (let i = 1; i <= 6; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 - i * 12, y: y + i }] })
    await page.waitForTimeout(16)
  }
  await page.waitForTimeout(900) // dedo parado em cima da capa
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}

test('rolar ou segurar o dedo numa capa não marca Não curto', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb, rows: rows() })
  await login(page)
  const first = row(page).locator('.card:not(.skel)').first()
  await expect(first).toBeVisible()
  await longPress(page, first.locator('.cardimg'), 1200)
  await page.waitForTimeout(400)
  await expect(page.locator('.toast', { hasText: 'Não curto' })).toHaveCount(0)
  // (se o toque longo abriu o título, volta ao Início para o próximo gesto)
  await page.goto('/#/')
  const again = row(page).locator('.card:not(.skel)').first()
  await expect(again).toBeVisible()
  await swipeAndRest(page, again.locator('.cardimg'))
  await page.waitForTimeout(400)
  await expect(page.locator('.toast', { hasText: 'Não curto' })).toHaveCount(0)
  await page.goto('/#/nao-curto')
  await expect(page.getByText('Nada por aqui.')).toBeVisible()
  expect(errors).toEqual([])
})

test('✕ no canto de baixo da capa = Não curto (longe do ✓, some, Desfazer volta e não abre o título)', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb, rows: rows() })
  await login(page)
  const wrap = row(page).locator('.dislikeable').first()
  const card = wrap.locator('.card:not(.skel)')
  await expect(card).toBeVisible()
  const name = await card.locator('.cardtitle').textContent()
  const x = wrap.locator('.nopebtn')
  await expect(x).toBeVisible() // no celular fica sempre à vista
  // o ✕ fica no canto de baixo do pôster, à direita; o ✓ "Já vi" fica em cima, à esquerda
  const img = await wrap.locator('.cardimg').boundingBox()
  const xb = await x.boundingBox()
  const cb = await wrap.locator('.minicheck').boundingBox()
  expect(xb.y + xb.height).toBeLessThanOrEqual(img.y + img.height + 1)
  expect(xb.y).toBeGreaterThan(img.y + img.height / 2)
  expect(xb.x).toBeGreaterThan(img.x + img.width / 2)
  expect(Math.hypot(xb.x - cb.x, xb.y - cb.y)).toBeGreaterThan(img.height * 0.6)
  await x.tap()
  await expect(page.locator('.toast')).toContainText('Não curto')
  await expect(row(page).locator('.cardtitle', { hasText: name })).toHaveCount(0)
  expect(await page.evaluate(() => location.hash || '#/')).toBe('#/')
  await page.locator('.toast').getByRole('button', { name: 'Desfazer' }).click()
  await expect(row(page).locator('.cardtitle', { hasText: name })).toHaveCount(1)
  // marca de novo e aparece no Perfil para desfazer (espera como uma pessoa: o app ignora toques logo depois do ✕)
  await page.waitForTimeout(1000)
  await row(page).locator('.dislikeable', { hasText: name }).locator('.nopebtn').tap()
  await expect(row(page).locator('.cardtitle', { hasText: name })).toHaveCount(0)
  await page.waitForTimeout(1000)
  await page.goto('/#/nao-curto')
  await expect(page.locator('.nopelist li')).toHaveCount(1)
  await expect(page.locator('.nopelist')).toContainText(name)
  await page.getByRole('button', { name: 'Mostrar de novo' }).first().click()
  await expect(page.locator('.nopelist')).toHaveCount(0)
  expect(errors).toEqual([])
})

test.describe('no computador', () => {
  test.use({ viewport: { width: 1366, height: 860 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 })
  test('✕ aparece com o mouse e o botão direito também funciona', async ({ page }) => {
    await mockApp(page, { tmdb, rows: rows() })
    await login(page)
    const cards = row(page).locator('.card:has(.cardtitle)')
    await expect(cards.first()).toBeVisible()
    await page.waitForTimeout(500)
    const before = await cards.count()
    await cards.first().hover()
    await row(page).locator('.nopebtn').first().click()
    await expect(cards).toHaveCount(before - 1)
    await page.waitForTimeout(1100) // o app ignora um segundo "Não curto" logo depois do primeiro (toque duplo)
    await cards.first().click({ button: 'right' })
    await expect(cards).toHaveCount(before - 2)
    expect(await page.evaluate(() => location.hash || '#/')).toBe('#/')
  })
})
