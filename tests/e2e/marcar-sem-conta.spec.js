// Marcar sem conta (27/12/2026): o que a pessoa marca fica só no aparelho; depois da 1ª marcação o convite para criar conta
// fica no topo de todas as páginas (cartão no Início, faixa fina nas outras); o × esconde até mais 2 marcações.
// Ao criar a conta ou entrar, junta com o que já está na conta sem rebaixar nada.
import { test, expect } from '@playwright/test'
import { mockApp } from './helpers'

const filme = (id, title) => ({ id, title, release_date: '2010-07-16', runtime: 120, poster_path: '/p.svg', genres: [], overview: 'Sinopse.', credits: { cast: [], crew: [] }, release_dates: { results: [] }, videos: { results: [] }, keywords: { keywords: [] } })
const FILMES = { 1: 'Filme Um', 2: 'Filme Dois', 3: 'Filme Três' }
const tmdb = (p) => { const m = p.match(/^\/movie\/(\d+)$/); return m && FILMES[m[1]] ? filme(Number(m[1]), FILMES[m[1]]) : undefined }
const AUTH = { access_token: 'a', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, user: { id: 'u1', email: 'teste@exemplo.com' } }
const enterAs = (page) => page.evaluate((a) => { localStorage.setItem('sb-fake-auth-token', JSON.stringify(a)); localStorage.setItem('poscredito:tutorial:u1', '1') }, AUTH)
const invite = (page) => page.getByRole('region', { name: 'Convite para criar conta' })
const quero = async (page, id) => {
  await page.goto(`/#/t/movie/${id}`)
  await expect(page.locator('.dhead h1')).toHaveText(FILMES[id])
  await page.locator('.statusgrid').getByRole('button', { name: 'Quero assistir' }).click()
}

test('antes de marcar nada não há convite; depois da 1ª marcação ele aparece no topo de todas as páginas e no Início no lugar das boas-vindas', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb })
  await page.goto('/#/t/movie/1')
  await expect(page.locator('.dhead h1')).toHaveText('Filme Um')
  await expect(invite(page)).toHaveCount(0)
  await page.locator('.statusgrid').getByRole('button', { name: 'Quero assistir' }).click()
  await expect(invite(page)).toContainText('Seu 1 título está só neste aparelho')
  for (const path of ['/#/buscar', '/#/lista', '/#/calendario']) {
    await page.goto(path)
    await expect(invite(page)).toBeVisible()
    const box = await invite(page).boundingBox()
    expect(box.y).toBeLessThan(80) // no topo
  }
  await page.goto('/')
  await expect(invite(page)).toContainText('Crie sua conta grátis para não perder nada')
  await expect(page.locator('.guestintro')).toHaveCount(0) // o convite toma o lugar das faixas do topo
  await expect(page.getByText(/Google Play|Play Store/i)).toHaveCount(0) // Play pausada em 02/01/2027: só plataforma online
  await expect(page.getByText('No iPhone, o navegador pode apagar')).toHaveCount(0) // aviso do Safari só no iPhone
  expect(errors).toEqual([])
})

test('o × esconde o convite até a pessoa marcar mais 2 títulos, e vale para o cartão e a faixa', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb })
  await quero(page, 1)
  await invite(page).getByRole('button', { name: 'Fechar convite' }).click()
  await expect(invite(page)).toHaveCount(0)
  await page.goto('/')
  await expect(invite(page)).toHaveCount(0) // fechado também no Início
  await quero(page, 2)
  await expect(invite(page)).toHaveCount(0) // só 1 a mais
  await page.reload()
  await expect(invite(page)).toHaveCount(0) // continua fechado depois de recarregar
  await quero(page, 3)
  await expect(invite(page)).toContainText('Seus 3 títulos estão só neste aparelho')
  expect(errors).toEqual([])
})

test('sem conta, Minha lista mostra o que foi marcado no aparelho', async ({ page }) => {
  const { calls, errors } = await mockApp(page, { tmdb })
  await quero(page, 1)
  await page.goto('/#/lista?aba=quero')
  await expect(page.getByText('Filme Um').first()).toBeVisible()
  expect(calls.upserts).toHaveLength(0)
  expect(errors).toEqual([])
})

test('ao entrar numa conta que já tem o título como visto, o "Quero assistir" do aparelho não rebaixa; o resto vai para a conta', async ({ page }) => {
  const rows = [{ key: 'movie:1', media_type: 'movie', tmdb_id: 1, title: 'Filme Um', poster_path: '/p.svg', status: 'assistido', favorite: false, rating: 4, notes: 'ótimo', updated_at: '2026-12-01T12:00:00Z' }]
  const { calls, errors } = await mockApp(page, { tmdb, rows })
  await quero(page, 1)
  await quero(page, 2)
  await enterAs(page)
  await page.goto('/?volta=1')
  await expect.poll(() => calls.upserts.some((x) => x.key === 'movie:2' && x.status === 'quero'), { timeout: 10_000 }).toBe(true)
  // já estava como visto: nunca volta para Quero assistir (o app pode só completar ano e gêneros, mantendo o visto)
  expect(calls.upserts.filter((x) => x.key === 'movie:1').every((x) => x.status === 'assistido')).toBe(true)
  await expect.poll(() => page.evaluate(() => localStorage.getItem('poscredito:visitante'))).toBeNull()
  await page.goto('/#/t/movie/1')
  await expect(page.locator('.statusgrid').getByRole('button', { name: 'Já vi' })).toHaveAttribute('aria-pressed', 'true')
  expect(errors).toEqual([])
})
