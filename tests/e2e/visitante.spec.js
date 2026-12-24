// Modo visitante: sem conta dá para olhar (busca, título, onde assistir, cenas pós-créditos);
// tudo que guarda dados pede a conta. Os contadores mandam só o motivo, nunca quem é.
import { test, expect } from '@playwright/test'
import { mockApp } from './helpers'

const FILME = { id: 27205, title: 'A Origem', release_date: '2010-07-16', runtime: 148, poster_path: '/p.svg', genres: [], overview: 'Um ladrão de sonhos.', credits: { cast: [], crew: [] }, release_dates: { results: [] }, videos: { results: [] }, keywords: { keywords: [] } }
const SERIE = { id: 1399, name: 'A Série', first_air_date: '2011-04-17', number_of_seasons: 1, number_of_episodes: 2, poster_path: '/p.svg', genres: [], overview: 'Uma série.', credits: { cast: [], crew: [] }, keywords: { results: [] },
  seasons: [{ id: 1, season_number: 1, name: 'Temporada 1', episode_count: 2, poster_path: '/p.svg' }] }
const tmdb = (p) => (p === '/movie/27205' ? FILME : p === '/tv/1399' ? SERIE : p === '/tv/1399/season/1'
  ? { episodes: [1, 2].map((n) => ({ season_number: 1, episode_number: n, name: `Ep ${n}`, air_date: '2011-04-17', runtime: 50 })) } : undefined)
const AUTH = { access_token: 'a', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, user: { id: 'u1', email: 'teste@exemplo.com' } }
const rpc = (calls, name) => calls.rpc.filter((c) => c.name === name)
const enterAs = (page) => page.evaluate((a) => { localStorage.setItem('sb-fake-auth-token', JSON.stringify(a)); localStorage.setItem('poscredito:tutorial:u1', '1') }, AUTH)

test('sem conta, o app abre direto no Início, sem as partes pessoais, e conta 1 visita', async ({ page }) => {
  const { calls, errors } = await mockApp(page, { tmdb })
  await page.goto('/')
  await expect(page.locator('.authform')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible()
  await expect(page.locator('.bottomnav')).toBeVisible()
  await expect(page.getByText('Personalizar início')).toHaveCount(0)
  await expect(page.locator('a.me')).toHaveCount(0)
  await expect.poll(() => rpc(calls, 'count_visitor_view').length).toBe(1)
  expect(rpc(calls, 'count_visitor_view')[0].args).toEqual({}) // só o "+1", nada de quem é
  // nada pessoal é buscado no servidor
  for (const fn of ['my_recommendations', 'bubble_top', 'scene_votes']) expect(rpc(calls, fn)).toHaveLength(0)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible() // continua olhando na mesma aba
  await page.waitForTimeout(500)
  expect(rpc(calls, 'count_visitor_view')).toHaveLength(1) // recarregar não conta de novo
  expect(errors).toEqual([])
})

test('link de um título abre direto sem conta, sem partes sociais; Quero assistir pede a conta e não salva nada', async ({ page }) => {
  const { calls, errors } = await mockApp(page, { tmdb })
  await page.goto('/#/t/movie/27205')
  await expect(page.locator('.dhead h1')).toHaveText('A Origem')
  await expect(page.locator('.authform')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Compartilhar' })).toHaveCount(0)
  await expect(page.getByText('Não curto')).toHaveCount(0)
  await page.getByRole('button', { name: 'Quero assistir' }).click()
  await expect(page.getByRole('dialog', { name: 'Guarde este título no seu Quero assistir' })).toBeVisible()
  await expect.poll(() => rpc(calls, 'count_account_prompt').length).toBe(1)
  expect(rpc(calls, 'count_account_prompt')[0].args).toEqual({ p_reason: 'quero' })
  await page.getByRole('button', { name: 'Agora não' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(calls.upserts).toHaveLength(0)
  expect(await page.evaluate(() => localStorage.getItem('poscredito:tituloPendente'))).toBeNull() // "Agora não" não guarda nada
  expect(errors).toEqual([])
})

test('quem cria a conta pelo pedido volta ao título, que já entra no Quero assistir, e é contado uma vez', async ({ page }) => {
  const { calls, errors } = await mockApp(page, { tmdb })
  await page.goto('/#/t/movie/27205')
  await page.getByRole('button', { name: 'Quero assistir' }).click()
  await page.getByRole('button', { name: 'Usar e-mail' }).click()
  await expect(page.locator('.authform h2')).toHaveText('Criar conta')
  await expect(page.getByRole('button', { name: '← Continuar sem conta' })).toBeVisible()
  // "criou a conta" (o login com Google perde o endereço: volta para o começo, numa página nova)
  await enterAs(page)
  await page.goto('/?volta=1')
  await expect(page).toHaveURL(/#\/t\/movie\/27205$/)
  await expect(page.locator('.indicado')).toContainText('Já está no seu Quero assistir')
  await expect.poll(() => calls.upserts.some((x) => x.key === 'movie:27205' && x.status === 'quero'), { timeout: 10_000 }).toBe(true)
  await expect.poll(() => rpc(calls, 'count_visitor_signup').length).toBe(1)
  expect(rpc(calls, 'count_visitor_signup')[0].args).toEqual({ p_reason: 'quero' })
  await page.reload()
  await page.waitForTimeout(500)
  expect(rpc(calls, 'count_visitor_signup')).toHaveLength(1)
  expect(errors).toEqual([])
})

test('"Continuar sem conta" volta a olhar; Juntos e Minha lista mostram o convite para criar conta', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb })
  await page.goto('/')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.locator('.authform h2')).toHaveText('Entrar')
  await page.getByRole('button', { name: '← Continuar sem conta' }).click()
  await page.locator('.bottomnav').getByText('Juntos').click()
  await expect(page.getByRole('heading', { name: 'Assista junto com amigos' })).toBeVisible()
  await page.locator('.bottomnav').getByText('Minha lista').click()
  await expect(page.getByRole('heading', { name: 'Sua lista fica aqui' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Criar conta grátis' })).toBeVisible()
  expect(errors).toEqual([])
})

test('sem conta, marcar episódio pede a conta e não marca nada', async ({ page }) => {
  const { calls, errors } = await mockApp(page, { tmdb })
  await page.goto('/#/t/tv/1399')
  await expect(page.locator('.dhead h1')).toHaveText('A Série')
  await page.getByRole('button', { name: 'Marcar série toda' }).click()
  await expect(page.getByRole('dialog', { name: 'Acompanhe seus episódios' })).toBeVisible()
  expect(rpc(calls, 'count_account_prompt').map((c) => c.args)).toEqual([{ p_reason: 'episodio' }])
  expect(calls.upserts).toHaveLength(0)
  expect(errors).toEqual([])
})

test('cena pós-créditos sem informação: sem conta o botão de avisar pede a conta; com conta o aviso vai para os votos', async ({ page }) => {
  const votes = []
  const { calls, errors } = await mockApp(page, { tmdb })
  await page.context().route(/fake\.supabase\.co\/rest\/v1\/scene_votes/, (r) => { votes.push(JSON.parse(r.request().postData() || '{}')); r.fulfill({ status: 201, body: '' }) })
  await page.goto('/#/t/movie/27205')
  await expect(page.locator('.scene')).toHaveText('Ainda não sabemos, viu o filme? Conte')
  await page.getByRole('button', { name: 'Ainda não sabemos, viu o filme? Conte' }).click()
  await expect(page.getByRole('dialog', { name: 'Avise da cena pós-créditos' })).toBeVisible()
  expect(rpc(calls, 'count_account_prompt').map((c) => c.args)).toEqual([{ p_reason: 'cena' }])
  // agora com conta
  await enterAs(page)
  await page.reload()
  await page.getByRole('button', { name: 'Ainda não sabemos, viu o filme? Conte' }).click()
  await page.locator('.sceneask').getByRole('button', { name: '1', exact: true }).click()
  await expect.poll(() => votes.length).toBe(1)
  expect(votes[0]).toMatchObject({ media_type: 'movie', tmdb_id: 27205, has_scene: true, scenes: 1 })
  await expect(page.locator('.scene')).toContainText('seu aviso já conta')
  expect(errors).toEqual([])
})

test('a barra de busca do Início leva para a Busca com o que a pessoa digitou', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb })
  await page.goto('/')
  const box = page.getByRole('searchbox', { name: 'Buscar filme, série ou anime' })
  await expect(box).toBeVisible()
  await box.fill('A Origem')
  await box.press('Enter')
  await expect(page).toHaveURL(/#\/buscar\?q=A(\+|%20)Origem$/)
  await expect(page.locator('.page .searchbox').first()).toHaveValue('A Origem')
  expect(errors).toEqual([])
})

test('#/entrar abre a tela de entrada, com o botão para olhar sem conta', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb })
  await page.goto('/#/entrar')
  await expect(page.locator('.authform h2')).toHaveText('Entrar')
  await page.getByRole('button', { name: 'Dar uma olhada sem conta' }).click()
  await expect(page.getByRole('searchbox', { name: 'Buscar filme, série ou anime' })).toBeVisible()
  await expect(page).not.toHaveURL(/entrar/)
  expect(errors).toEqual([])
})

test('pedido de conta com o título: mostra capa e nome, "Continuar com Google" guarda o título e vai direto para o Google', async ({ page }) => {
  const { calls, errors } = await mockApp(page, { tmdb })
  let google = null
  await page.route('https://fake.supabase.co/auth/v1/authorize**', (r) => { google = new URL(r.request().url()); return r.fulfill({ status: 204 }) }) // 204: o navegador fica no app (dá para ler o que ficou guardado)
  await page.goto('/#/t/movie/27205')
  await page.locator('.statusgrid').getByRole('button', { name: 'Já vi' }).click()
  const sheet = page.getByRole('dialog', { name: 'Marque este título como visto' })
  await expect(sheet).toBeVisible()
  await expect(sheet.getByText('A Origem entra como visto assim que a conta for criada.')).toBeVisible()
  await expect(sheet.locator('.acccover')).toBeVisible()
  await expect(sheet.getByText('Conta grátis em 1 toque.', { exact: false })).toBeVisible()
  for (const name of ['Continuar com Google', 'Usar e-mail', 'Já tenho conta', 'Agora não']) await expect(sheet.getByRole('button', { name })).toBeVisible()
  await sheet.getByRole('button', { name: 'Continuar com Google' }).click()
  await expect.poll(() => google?.searchParams.get('provider')).toBe('google')
  const pending = JSON.parse(await page.evaluate(() => localStorage.getItem('poscredito:tituloPendente')))
  expect(pending).toMatchObject({ media_type: 'movie', tmdb_id: 27205, status: 'assistido' })
  expect(await page.evaluate(() => localStorage.getItem('poscredito:veioDoVisitante'))).toBe('javi')
  expect(rpc(calls, 'count_visitor_step').map((c) => c.args)).toEqual([{ p_step: 'pedido-criar' }])
  expect(errors).toEqual([])
})

test('pedido de conta sem título (ex.: episódios) mantém o texto de sempre, sem capa', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb })
  await page.goto('/#/t/tv/1399')
  await page.getByRole('button', { name: 'Marcar série toda' }).click()
  const sheet = page.getByRole('dialog', { name: 'Acompanhe seus episódios' })
  await expect(sheet).toBeVisible()
  await expect(sheet.locator('.acccover')).toHaveCount(0)
  await expect(sheet.getByRole('button', { name: 'Usar e-mail' })).toBeVisible()
  expect(errors).toEqual([])
})
