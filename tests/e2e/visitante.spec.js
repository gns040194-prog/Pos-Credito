// Modo visitante: sem conta dá para olhar e marcar; o que a pessoa marca fica só no aparelho até criar a conta.
// Pedem conta só o que precisa do servidor (Juntos, avisos, Perfil e números, importar). Os contadores mandam só o motivo, nunca quem é.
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

test('link de um título abre direto sem conta, sem partes sociais; Quero assistir guarda só no aparelho, sem pedir conta', async ({ page }) => {
  const { calls, errors } = await mockApp(page, { tmdb })
  await page.goto('/#/t/movie/27205')
  await expect(page.locator('.dhead h1')).toHaveText('A Origem')
  await expect(page.locator('.authform')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Compartilhar' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Quero assistir' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('poscredito:visitante') || '{}').titles?.['movie:27205']?.status)).toBe('quero')
  expect(calls.upserts).toHaveLength(0) // nada vai para o servidor sem conta
  expect(rpc(calls, 'count_account_prompt')).toHaveLength(0)
  await expect.poll(() => rpc(calls, 'count_visitor_step').map((c) => c.args)).toEqual([{ p_step: 'marcou' }]) // só o "+1", sem saber quem é
  await expect(page.getByRole('region', { name: 'Convite para criar conta' })).toContainText('Seu 1 título está só neste aparelho')
  expect(errors).toEqual([])
})

test('quem marcou sem conta e cria a conta pelo convite leva tudo para a conta, é contado uma vez e a cópia do aparelho some', async ({ page }) => {
  const { calls, errors } = await mockApp(page, { tmdb })
  await page.goto('/#/t/movie/27205')
  await page.getByRole('button', { name: 'Quero assistir' }).click()
  await page.getByRole('region', { name: 'Convite para criar conta' }).getByRole('button', { name: 'Criar conta' }).click()
  const sheet = page.getByRole('dialog', { name: 'Guarde o que você marcou' })
  await expect(sheet).toBeVisible()
  await sheet.getByRole('button', { name: 'Usar e-mail' }).click()
  await expect(page.locator('.authform h2')).toHaveText('Criar conta')
  expect(await page.evaluate(() => localStorage.getItem('poscredito:veioDoVisitante'))).toBe('convite')
  await expect.poll(() => rpc(calls, 'count_visitor_step').map((c) => c.args.p_step)).toEqual(['marcou', 'convite', 'pedido-criar'])
  // "criou a conta"
  await enterAs(page)
  await page.goto('/?volta=1')
  await expect.poll(() => calls.upserts.some((x) => x.key === 'movie:27205' && x.status === 'quero'), { timeout: 10_000 }).toBe(true)
  await expect.poll(() => page.evaluate(() => localStorage.getItem('poscredito:visitante'))).toBeNull()
  await expect.poll(() => rpc(calls, 'count_visitor_signup').map((c) => c.args)).toEqual([{ p_reason: 'convite' }])
  await expect(page.getByRole('region', { name: 'Convite para criar conta' })).toHaveCount(0)
  await page.reload()
  await page.waitForTimeout(500)
  expect(rpc(calls, 'count_visitor_signup')).toHaveLength(1)
  expect(errors).toEqual([])
})

test('"Continuar sem conta" volta a olhar; Juntos mostra o convite para criar conta e Minha lista abre sem conta', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb })
  await page.goto('/')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect(page.locator('.authform h2')).toHaveText('Entrar')
  await page.getByRole('button', { name: '← Continuar sem conta' }).click()
  await page.locator('.bottomnav').getByText('Juntos').click()
  await expect(page.getByRole('heading', { name: 'Assista junto com amigos' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Criar conta grátis' })).toBeVisible()
  await page.locator('.bottomnav').getByText('Minha lista').click()
  await expect(page).toHaveURL(/#\/lista$/)
  await expect(page.getByRole('heading', { name: 'Sua lista fica aqui' })).toHaveCount(0)
  expect(errors).toEqual([])
})

test('sem conta, marcar a série toda guarda os episódios no aparelho, sem pedir conta', async ({ page }) => {
  const { calls, errors } = await mockApp(page, { tmdb })
  await page.goto('/#/t/tv/1399')
  await expect(page.locator('.dhead h1')).toHaveText('A Série')
  await page.getByRole('button', { name: 'Marcar série toda' }).click()
  await expect.poll(() => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('poscredito:visitante') || '{}').episodes?.['1399'] || {}).length)).toBe(2)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(rpc(calls, 'count_account_prompt')).toHaveLength(0)
  expect(calls.upserts).toHaveLength(0)
  expect(errors).toEqual([])
})

test('cena pós-créditos sem informação: sem conta o aviso fica no aparelho e vai para os votos quando a conta é criada', async ({ page }) => {
  const votes = []
  const { calls, errors } = await mockApp(page, { tmdb })
  await page.context().route(/fake\.supabase\.co\/rest\/v1\/scene_votes/, (r) => { votes.push(JSON.parse(r.request().postData() || '{}')); r.fulfill({ status: 201, body: '' }) })
  await page.goto('/#/t/movie/27205')
  await expect(page.locator('.scene')).toHaveText('Ainda não sabemos, viu o filme? Conte')
  await page.getByRole('button', { name: 'Ainda não sabemos, viu o filme? Conte' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.locator('.sceneask').getByRole('button', { name: '1', exact: true }).click()
  await expect(page.locator('.scene')).toContainText('seu aviso conta quando você criar a conta')
  expect(rpc(calls, 'count_account_prompt')).toHaveLength(0)
  expect(votes).toHaveLength(0) // sem conta nada vai para os votos
  await page.reload()
  await expect(page.locator('.scene')).toContainText('seu aviso conta quando você criar a conta') // ficou guardado
  // agora com conta: o aviso guardado vai para os votos
  await enterAs(page)
  await page.reload()
  await expect.poll(() => votes.length, { timeout: 10_000 }).toBe(1)
  expect(votes[0]).toMatchObject({ user_id: 'u1', media_type: 'movie', tmdb_id: 27205, has_scene: true, scenes: 1 })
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

test('convite do Início: "Continuar com Google" lembra que veio do convite e vai direto para o Google', async ({ page }) => {
  const { calls, errors } = await mockApp(page, { tmdb })
  let google = null
  await page.route('https://fake.supabase.co/auth/v1/authorize**', (r) => { google = new URL(r.request().url()); return r.fulfill({ status: 204 }) })
  await page.goto('/#/t/movie/27205')
  await page.locator('.statusgrid').getByRole('button', { name: 'Já vi' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.goto('/')
  const card = page.getByRole('region', { name: 'Convite para criar conta' })
  await expect(card).toContainText('Seu 1 título está só neste aparelho')
  for (const name of ['Continuar com Google', 'Usar e-mail', 'Já tenho conta']) await expect(card.getByRole('button', { name })).toBeVisible()
  await card.getByRole('button', { name: 'Continuar com Google' }).click()
  await expect.poll(() => google?.searchParams.get('provider')).toBe('google')
  expect(await page.evaluate(() => localStorage.getItem('poscredito:veioDoVisitante'))).toBe('convite')
  expect(rpc(calls, 'count_visitor_step').map((c) => c.args.p_step)).toEqual(['marcou', 'convite'])
  expect(errors).toEqual([])
})

test('o que precisa do servidor continua pedindo conta: Perfil e importar', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb })
  await page.goto('/#/perfil')
  await expect(page.getByRole('heading', { name: 'Seus números ficam aqui' })).toBeVisible()
  await page.goto('/#/importar')
  await expect(page.getByRole('button', { name: 'Criar conta grátis' })).toBeVisible()
  expect(errors).toEqual([])
})

test('privacidade conta os toques nos botões de conta, só por dia', async ({ page }) => {
  await mockApp(page)
  await page.goto('/#/privacidade')
  await expect(page.getByText(/toca nos botões de criar conta, de entrar e no convite para criar conta\. Esses toques também são só números por dia e não identificam ninguém/)).toBeVisible()
  await expect(page.getByText(/fica guardado só no seu aparelho e não é enviado para nós/)).toBeVisible()
})
