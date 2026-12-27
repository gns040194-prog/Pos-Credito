// Não curto em toda fileira que o app monta no Início (o título sai do Início todo)
// e os atalhos de ajuda (tutorial, sugestões e contato) logo no topo do Perfil.
import { test, expect } from '@playwright/test'
import { mockApp, login } from './helpers'

const movie = (id, name) => ({ id, title: name, original_title: name, original_language: 'en', release_date: '2025-10-01', poster_path: '/p.svg', genre_ids: [28], vote_average: 7, media_type: 'movie' })
const ALTA = [movie(201, 'Alta Um'), movie(202, 'Alta Dois'), movie(203, 'Alta Três')]
const CINE = [movie(301, 'Cinema Um'), movie(302, 'Cinema Dois'), movie(303, 'Cinema Três')]
const tmdb = (p) => {
  if (p === '/trending/all/week') return { page: 1, total_pages: 1, results: ALTA }
  if (p === '/movie/now_playing') return { page: 1, total_pages: 1, results: CINE }
}
const row = (page, name) => page.locator('section.row', { has: page.locator('h2', { hasText: name }) })
const covers = (r) => r.locator('.card:not(.skel):not(.moretile)')

test('com conta: toda capa das fileiras do app tem o ✕, a dica aparece uma vez só e o ✕ tira o título do Início todo', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb })
  await login(page)
  const cine = row(page, 'Em cartaz nos cinemas')
  const alta = row(page, 'Em alta na semana')
  await expect(covers(cine)).toHaveCount(3)
  await expect(covers(alta)).toHaveCount(3)
  // uma ✕ por capa nas duas fileiras (antes só "Sugeridos para você" e a bolha tinham)
  await expect(cine.locator('.nopebtn')).toHaveCount(3)
  await expect(alta.locator('.nopebtn')).toHaveCount(3)
  // a dica do ✕ não se repete em cada fileira
  await expect(page.locator('.dishint')).toHaveCount(1)
  await cine.locator('.dislikeable', { hasText: 'Cinema Dois' }).locator('.nopebtn').tap()
  await expect(page.locator('.toast')).toContainText('Não curto')
  await expect(page.locator('.page.home .cardtitle', { hasText: 'Cinema Dois' })).toHaveCount(0)
  await expect(covers(cine)).toHaveCount(2)
  expect(await page.evaluate(() => location.hash || '#/')).toBe('#/') // não abriu o título
  // entra na lista de Não curto do Perfil, de onde dá para mostrar de novo
  await page.waitForTimeout(1000)
  await page.goto('/#/nao-curto')
  await expect(page.locator('.nopelist')).toContainText('Cinema Dois')
  expect(errors).toEqual([])
})

test('sem conta: o ✕ também aparece, guarda no aparelho e, ao entrar, junta com o Não curto que a conta já tinha', async ({ page }) => {
  const sent = []
  const old = { naoCurto: [{ k: 'movie:999', t: 'Antigo', p: null, g: [], at: 1 }], at: 1 }
  const { errors } = await mockApp(page, { tmdb, db: { user_settings: (req) => { if (req.method() !== 'GET') { sent.push(JSON.parse(req.postData() || '{}')); return null } return { settings: old, updated_at: '2026-12-01T12:00:00Z' } } } })
  await page.goto('/')
  const cine = row(page, 'Em cartaz nos cinemas')
  await expect(covers(cine)).toHaveCount(3)
  await expect(cine.locator('.nopebtn')).toHaveCount(3)
  await cine.locator('.dislikeable', { hasText: 'Cinema Dois' }).locator('.nopebtn').tap()
  await expect(page.locator('.page.home .cardtitle', { hasText: 'Cinema Dois' })).toHaveCount(0)
  await page.goto('/#/nao-curto')
  await expect(page.locator('.nopelist')).toContainText('Cinema Dois')
  await login(page)
  await expect.poll(() => sent.at(-1)?.settings?.naoCurto?.map((x) => x.k).sort(), { timeout: 10_000 }).toEqual(['movie:302', 'movie:999'])
  expect(errors).toEqual([])
})

test('Perfil: tutorial, sugestões e contato logo no topo, antes dos números; o Sobre não repete', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb })
  await login(page, '/perfil')
  const tut = page.getByRole('button', { name: /^Ver tutorial de novo/ })
  const sug = page.getByRole('button', { name: /^Sugestões e problemas/ })
  const fale = page.getByRole('button', { name: /^Fale conosco/ })
  for (const b of [tut, sug, fale]) await expect(b).toBeVisible()
  const nums = await page.getByRole('heading', { name: 'Seus números' }).boundingBox()
  const [a, b, c] = [await tut.boundingBox(), await sug.boundingBox(), await fale.boundingBox()]
  expect(a.y).toBeLessThan(b.y)
  expect(b.y).toBeLessThan(c.y)
  expect(c.y).toBeLessThan(nums.y)
  // na primeira tela do celular, sem rolar
  expect(c.y + c.height).toBeLessThanOrEqual(page.viewportSize().height)
  await sug.click()
  await expect(page).toHaveURL(/#\/sugestoes/)
  await page.goBack()
  // a linha do Sobre não fala mais do tutorial
  await expect(page.getByRole('button', { name: /^Sobre/ })).toContainText('Privacidade, termos e versão')
  await page.goto('/#/sobre')
  await expect(page.getByRole('button', { name: /^Política de privacidade/ })).toBeVisible()
  await expect(page.getByText('Ver tutorial de novo')).toHaveCount(0)
  await expect(page.getByText('Sugestões e problemas')).toHaveCount(0)
  expect(errors).toEqual([])
})
