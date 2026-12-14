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

test('segurar a capa = Não curto (some, mostra Desfazer e não abre o título)', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb, rows: rows() })
  await login(page)
  // capa de verdade (não o esqueleto que aparece enquanto carrega e some em seguida)
  const first = row(page).locator('.card:not(.skel)').first()
  await expect(first).toBeVisible()
  const name = await first.locator('.cardtitle').textContent()
  await longPress(page, first)
  await expect(page.locator('.toast')).toContainText('Não curto')
  await expect(row(page).locator('.cardtitle', { hasText: name })).toHaveCount(0)
  expect(await page.evaluate(() => location.hash || '#/')).toBe('#/')
  // aparece no Perfil para desfazer (espera como uma pessoa: o app ignora toques logo depois do gesto)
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
  test('botão 🙅 aparece com o mouse e o botão direito também funciona', async ({ page }) => {
    await mockApp(page, { tmdb, rows: rows() })
    await login(page)
    const cards = row(page).locator('.card:has(.cardtitle)')
    await expect(cards.first()).toBeVisible()
    await page.waitForTimeout(500)
    const before = await cards.count()
    await cards.first().hover()
    await row(page).locator('.nopebtn').first().click()
    await expect(cards).toHaveCount(before - 1)
    await page.waitForTimeout(800)
    await cards.first().click({ button: 'right' })
    await expect(cards).toHaveCount(before - 2)
    expect(await page.evaluate(() => location.hash || '#/')).toBe('#/')
  })
})
