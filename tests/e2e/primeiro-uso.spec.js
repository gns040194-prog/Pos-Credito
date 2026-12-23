// Primeiro uso: o tutorial abre direto nas capas ("Já viu algum destes?"), o Início quase vazio
// mostra um empurrão discreto para marcar 3 títulos, e um contador soma quantas pessoas chegam em cada tela
// (só o total do dia, sem nada de quem é).
import { test, expect } from '@playwright/test'
import { mockApp, login, title } from './helpers'

const fakeAuth = { access_token: 'a', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, user: { id: 'u1', email: 'teste@exemplo.com' } }
const movie = (id, name) => ({ id, title: name, poster_path: `/m${id}.svg`, release_date: '2020-01-01', genre_ids: [18] })
const show = (id, name) => ({ id, name, poster_path: `/s${id}.svg`, first_air_date: '2019-01-01', genre_ids: [18] })
const tmdb = (path) => {
  if (path === '/trending/all/week') return { page: 1, total_pages: 1, results: [{ ...movie(1, 'Filme Um'), media_type: 'movie' }, { ...show(2, 'Série Dois'), media_type: 'tv' }] }
  if (path === '/discover/movie') return { page: 1, total_pages: 1, results: [movie(3, 'Filme Três'), movie(4, 'Filme Quatro')] }
  if (path === '/discover/tv') return { page: 1, total_pages: 1, results: [show(5, 'Série Cinco')] }
}
const steps = (calls) => calls.rpc.filter((c) => c.name === 'count_onboarding_step').map((c) => c.args)

// Conta nova: entra logada, sem o tutorial visto
async function newAccount(page) {
  await page.goto('/#/entrar')
  await page.evaluate((a) => localStorage.setItem('sb-fake-auth-token', JSON.stringify(a)), fakeAuth)
  await page.reload()
}

test('conta nova: o tutorial abre direto nas capas e o primeiro título fica a um toque', async ({ page }) => {
  const { calls, errors } = await mockApp(page, { tmdb })
  await newAccount(page)
  const ob = page.getByRole('dialog', { name: 'Tutorial' })
  await expect(ob.getByRole('heading', { name: 'Bem-vindo! Já viu algum destes?' })).toBeVisible()
  await ob.getByRole('button', { name: 'Filme Um' }).click()
  await ob.getByRole('button', { name: 'Série Dois' }).click()
  await ob.getByRole('button', { name: 'Pronto (2 vistos)' }).click()
  await expect.poll(() => calls.upserts.map((x) => `${x.key}=${x.status}`).sort()).toEqual(['movie:1=assistido', 'tv:2=assistindo'])
  // apelido e categorias continuam opcionais, depois das capas
  await expect(ob.getByRole('heading', { name: 'Como quer ser chamado?' })).toBeVisible()
  await ob.getByRole('button', { name: 'Pular' }).click()
  await expect(ob.getByRole('heading', { name: 'O que você curte?' })).toBeVisible()
  await ob.getByRole('button', { name: 'Pular' }).click()
  await ob.getByRole('button', { name: 'Ir para o início' }).click()
  await expect(ob).toBeHidden()
  // contador: uma chamada por tela, só com o nome da tela (nada de quem é)
  await expect.poll(() => steps(calls).map((a) => a.p_step)).toEqual(['capas', 'marcou', 'apelido', 'categorias', 'pronto'])
  for (const a of steps(calls)) expect(Object.keys(a)).toEqual(['p_step'])
  expect(errors).toEqual([])
})

test('quem pula as capas cai no Início com o aviso "Marque 3"; o × some com ele de vez', async ({ page }) => {
  const { calls, errors } = await mockApp(page, { tmdb })
  await newAccount(page)
  const ob = page.getByRole('dialog', { name: 'Tutorial' })
  await expect(ob.getByRole('heading', { name: 'Bem-vindo! Já viu algum destes?' })).toBeVisible()
  await ob.getByRole('button', { name: 'Pular' }).click()
  await expect(ob).toBeHidden()
  const card = page.locator('.startcard')
  await expect(card).toContainText('Marque 3 que você já viu')
  await expect.poll(() => steps(calls).map((a) => a.p_step)).toEqual(['capas', 'pulou'])
  await card.getByRole('button', { name: 'Dispensar' }).click()
  await expect(card).toBeHidden()
  await page.reload()
  await expect(page.locator('.bottomnav')).toBeVisible()
  await page.waitForTimeout(800)
  await expect(page.locator('.startcard')).toBeHidden()
  expect(errors).toEqual([])
})

test('o aviso mostra quantos faltam e some ao chegar em 3 títulos', async ({ page }) => {
  const rows = [title('movie', 10, 'Um', 'assistido')]
  await mockApp(page, { tmdb, rows })
  await login(page)
  await expect(page.locator('.startcard')).toContainText('1 de 3')
  rows.push(title('movie', 11, 'Dois', 'assistido'), title('tv', 12, 'Três', 'assistindo'))
  await page.reload()
  await expect(page.locator('.bottomnav')).toBeVisible()
  await page.waitForTimeout(800)
  await expect(page.locator('.startcard')).toBeHidden()
})

test('rever o tutorial pelo "Sobre" não entra no contador', async ({ page }) => {
  const { calls } = await mockApp(page, { tmdb, rows: [title('movie', 10, 'Um', 'assistido')] })
  await login(page, '/sobre')
  await page.getByText('Ver tutorial de novo').click()
  const ob = page.getByRole('dialog', { name: 'Tutorial' })
  await expect(ob.getByRole('heading', { name: 'Bem-vindo! Já viu algum destes?' })).toBeVisible()
  await ob.getByRole('button', { name: 'Pular' }).click()
  await expect(ob).toBeHidden()
  await page.waitForTimeout(800)
  expect(steps(calls)).toHaveLength(0)
})

test('se o contador falhar no servidor, o tutorial segue normal e não vira aviso de erro', async ({ page }) => {
  const { calls, errors } = await mockApp(page, { tmdb })
  const tries = []
  await page.context().route('https://fake.supabase.co/rest/v1/rpc/count_onboarding_step', (r) => { tries.push(1); r.fulfill({ status: 500, json: { message: 'erro interno' } }) })
  await newAccount(page)
  const ob = page.getByRole('dialog', { name: 'Tutorial' })
  await ob.getByRole('button', { name: 'Filme Três' }).click()
  await ob.getByRole('button', { name: 'Pronto (1 visto)' }).click()
  await expect(ob.getByRole('heading', { name: 'Como quer ser chamado?' })).toBeVisible()
  await expect.poll(() => tries.length).toBeGreaterThan(0)
  await expect.poll(() => calls.upserts.map((x) => x.key)).toEqual(['movie:3'])
  expect(calls.rpc.filter((c) => c.name === 'report_error')).toHaveLength(0)
  expect(errors).toEqual([])
})

test('sem marcar nada, o botão das capas diz "Marcar depois" e segue o tutorial sem guardar título', async ({ page }) => {
  const { calls, errors } = await mockApp(page, { tmdb })
  await newAccount(page)
  const ob = page.getByRole('dialog', { name: 'Tutorial' })
  await expect(ob.getByRole('heading', { name: 'Bem-vindo! Já viu algum destes?' })).toBeVisible()
  await expect(ob.getByRole('button', { name: 'Continuar' })).toHaveCount(0)
  await expect(ob.getByText('Dá para marcar pelo ✓ das capas no Início.')).toBeVisible()
  // ao marcar um, o botão vira "Pronto"; ao desmarcar, volta o "Marcar depois"
  await ob.getByRole('button', { name: 'Filme Um' }).click()
  await expect(ob.getByRole('button', { name: 'Pronto (1 visto)' })).toBeVisible()
  await expect(ob.getByRole('button', { name: 'Marcar depois' })).toHaveCount(0)
  await ob.getByRole('button', { name: 'Filme Um' }).click()
  await ob.getByRole('button', { name: 'Marcar depois' }).click()
  await expect(ob.getByRole('heading', { name: 'Como quer ser chamado?' })).toBeVisible()
  // nada foi guardado e o contador segue igual (quem tocou aqui = apelido menos marcou)
  await expect.poll(() => steps(calls).map((a) => a.p_step)).toEqual(['capas', 'apelido'])
  expect(calls.upserts).toEqual([])
  expect(errors).toEqual([])
})
