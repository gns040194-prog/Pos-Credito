// Link de divulgação: prévia sem o nome de ninguém ("Indicação do Pós-Crédito"), ninguém entra na bolha de ninguém,
// conta nova vinda dele é contada uma vez (só o total, no painel) e só o admin vê a opção para gerar o link.
import { test, expect } from '@playwright/test'
import { mockApp, login, day } from './helpers'

const ORIGEM = { id: 27205, title: 'A Origem', release_date: '2010-07-16', runtime: 148, poster_path: '/p.svg', genres: [], overview: 'Um ladrão de sonhos.', credits: { cast: [], crew: [] }, release_dates: { results: [] }, videos: { results: [] } }
const SERIE = { id: 1399, name: 'A Série', first_air_date: '2011-04-17', number_of_seasons: 2, poster_path: '/p.svg', genres: [], overview: 'Uma série.', credits: { cast: [], crew: [] }, seasons: [] }
const tmdb = (p) => (p === '/movie/27205' ? ORIGEM : p === '/tv/1399' ? SERIE : undefined)
const AUTH = { access_token: 'a', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, user: { id: 'u1', email: 'teste@exemplo.com' } }
const rpc = (calls, name) => calls.rpc.filter((c) => c.name === name)

test('sem conta: o link mostra o título com "Indicação do Pós-Crédito", sem nome de ninguém', async ({ page }) => {
  const { calls, errors } = await mockApp(page, { tmdb })
  await page.goto('/#/divulga/filme/27205')
  await expect(page.locator('.pi-from')).toHaveText(/^\s*Indicação do Pós-Crédito$/)
  await expect(page.locator('.pi-title')).toContainText('A Origem')
  await expect(page.locator('.pi-syn')).toContainText('Um ladrão de sonhos.')
  await expect(page.getByRole('button', { name: 'Criar conta grátis' })).toBeVisible()
  expect(rpc(calls, 'invite_preview')).toHaveLength(0) // não procura indicação de ninguém
  expect(errors).toEqual([])
})

test('quem cria a conta pelo link cai no título, fica no Quero assistir, é contado uma vez e não entra em bolha nenhuma', async ({ page }) => {
  const { calls, errors } = await mockApp(page, { tmdb })
  await page.goto('/#/divulga/filme/27205')
  await expect(page.locator('.pi-from')).toContainText('Indicação do Pós-Crédito')
  // "criou a conta": agora está logado, com o mesmo endereço
  await page.evaluate((a) => { localStorage.setItem('sb-fake-auth-token', JSON.stringify(a)); localStorage.setItem('poscredito:tutorial:u1', '1') }, AUTH)
  await page.reload()
  await expect(page).toHaveURL(/#\/t\/movie\/27205$/)
  await expect(page.locator('.indicado')).toContainText('Indicação do Pós-Crédito')
  await expect(page.locator('.indicado')).toContainText('já está no seu Quero assistir')
  await expect.poll(() => rpc(calls, 'count_promo_signup').length).toBe(1)
  expect(rpc(calls, 'count_promo_signup')[0].args).toEqual({}) // nada de quem é: o servidor sabe pela conta
  await expect.poll(() => calls.upserts.some((x) => x.key === 'movie:27205' && x.status === 'quero'), { timeout: 10_000 }).toBe(true)
  // reabrir o link não conta de novo
  await page.goto('/#/divulga/filme/27205')
  await expect(page).toHaveURL(/#\/t\/movie\/27205$/)
  await page.waitForTimeout(500)
  expect(rpc(calls, 'count_promo_signup')).toHaveLength(1)
  expect(rpc(calls, 'accept_share')).toHaveLength(0) // a bolha nunca é chamada
  expect(errors).toEqual([])
})

test('quem já tem conta e abre o link vai direto ao título, sem contar e sem salvar nada', async ({ page }) => {
  const { calls, errors } = await mockApp(page, { tmdb })
  await login(page, '/divulga/serie/1399')
  await expect(page).toHaveURL(/#\/t\/tv\/1399$/)
  await expect(page.locator('.indicado')).toHaveText(/^\s*Indicação do Pós-Crédito$/)
  await page.waitForTimeout(500)
  expect(rpc(calls, 'count_promo_signup')).toHaveLength(0)
  expect(rpc(calls, 'accept_share')).toHaveLength(0)
  expect(calls.upserts.filter((x) => x.key === 'tv:1399')).toHaveLength(0)
  expect(errors).toEqual([])
})

test('só o admin vê "Link de divulgação" no Compartilhar, e o link sai sem id de ninguém', async ({ page }) => {
  await page.addInitScript(() => { window.__shared = []; navigator.share = async (d) => { window.__shared.push(d) } })
  const { calls, errors } = await mockApp(page, { tmdb, db: { is_admin: true } })
  await login(page, '/t/movie/27205')
  await page.getByRole('button', { name: 'Compartilhar' }).click()
  await page.getByRole('button', { name: /Link de divulgação/ }).click()
  await expect.poll(() => page.evaluate(() => window.__shared.length)).toBe(1)
  const shared = await page.evaluate(() => window.__shared[0])
  expect(shared.url).toMatch(/#\/divulga\/filme\/27205$/)
  expect(rpc(calls, 'create_share')).toHaveLength(0) // não cria indicação (que ligaria à bolha)
  expect(errors).toEqual([])
})

test('quem não é admin não vê a opção de divulgação', async ({ page }) => {
  await mockApp(page, { tmdb, db: { is_admin: false } })
  await login(page, '/t/movie/27205')
  await page.getByRole('button', { name: 'Compartilhar' }).click()
  await expect(page.getByRole('button', { name: /Indicar para alguém/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Link de divulgação/ })).toHaveCount(0)
})

test('prévia do link mostra onde assistir: só "Nos cinemas" (sem dizer qual cinema) e os streamings', async ({ page }) => {
  const NO_CINEMA = { ...ORIGEM, release_dates: { results: [{ iso_3166_1: 'BR', release_dates: [{ type: 3, release_date: `${day(-10)}T00:00:00.000Z` }] }] } }
  const NO_STREAMING = { ...SERIE, 'watch/providers': { results: { BR: { flatrate: [{ provider_id: 8, provider_name: 'Netflix', logo_path: '/n.svg' }, { provider_id: 8, provider_name: 'Netflix', logo_path: '/n.svg' }] } } } }
  const cinemaCalls = []
  page.on('request', (r) => /functions\/v1\/cinemas|ingresso/.test(r.url()) && cinemaCalls.push(r.url()))
  const { errors } = await mockApp(page, { tmdb: (p) => (p === '/movie/27205' ? NO_CINEMA : p === '/tv/1399' ? NO_STREAMING : undefined) })
  await page.goto('/#/divulga/filme/27205')
  await expect(page.locator('.pi-cine')).toHaveText(/^\s*Nos cinemas$/)
  await expect(page.locator('.pi-where img')).toHaveCount(0)
  expect(cinemaCalls).toEqual([]) // não procura sala nem horário
  await page.goto('/#/divulga/serie/1399')
  await expect(page.locator('.pi-where')).toContainText('No streaming')
  await expect(page.locator('.pi-where img[alt="Netflix"]')).toHaveCount(1) // repetido aparece uma vez
  await expect(page.locator('.pi-cine')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('sem onde assistir conhecido, a prévia não mostra o bloco', async ({ page }) => {
  await mockApp(page, { tmdb })
  await page.goto('/#/divulga/filme/27205')
  await expect(page.locator('.pi-title')).toContainText('A Origem')
  await expect(page.locator('.pi-where')).toHaveCount(0)
})
