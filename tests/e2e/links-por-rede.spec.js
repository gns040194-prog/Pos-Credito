// Links de divulgação por rede (?de=instagram): o app guarda só o nome da rede no aparelho, tira o ?de= do endereço
// e, se a pessoa criar a conta, avisa o servidor uma vez com o nome da rede (nada de quem é).
import { test, expect } from '@playwright/test'
import { mockApp } from './helpers'

const AUTH = { access_token: 'a', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, user: { id: 'u1', email: 'teste@exemplo.com' } }
const rpc = (calls, name) => calls.rpc.filter((c) => c.name === name)
const marca = (page) => page.evaluate(() => localStorage.getItem('poscredito:veioDaRede'))
const entrar = (page) => page.evaluate((a) => { localStorage.setItem('sb-fake-auth-token', JSON.stringify(a)); localStorage.setItem('poscredito:tutorial:u1', '1') }, AUTH)

test('abrir o link da rede sem conta: endereço limpo, rede guardada e, ao criar a conta, contada uma vez', async ({ page }) => {
  const { calls, errors } = await mockApp(page)
  await page.goto('/?de=instagram')
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible() // abre no Início, sem conta
  expect(new URL(page.url()).search).toBe('') // o ?de= sai do endereço
  expect(JSON.parse(await marca(page)).rede).toBe('instagram')
  expect(rpc(calls, 'count_link_signup')).toHaveLength(0) // sem conta não manda a conta
  await expect.poll(() => rpc(calls, 'count_link_view').length).toBe(1) // mas a visita conta
  expect(rpc(calls, 'count_link_view')[0].args).toEqual({ p_rede: 'instagram' }) // só o nome da rede
  await entrar(page) // "criou a conta"
  await page.reload()
  await expect.poll(() => rpc(calls, 'count_link_signup').length).toBe(1)
  expect(rpc(calls, 'count_link_signup')[0].args).toEqual({ p_rede: 'instagram' }) // só o nome da rede
  expect(await marca(page)).toBeNull() // a marca sai do aparelho
  await page.reload()
  await page.waitForTimeout(500)
  expect(rpc(calls, 'count_link_signup')).toHaveLength(1) // não conta de novo
  expect(errors).toEqual([])
})

test('o link continua funcionando com um título no endereço (?de=kwai#/t/...)', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb: (p) => (p === '/movie/27205' ? { id: 27205, title: 'A Origem', release_date: '2010-07-16', poster_path: '/p.svg', genres: [], overview: '', credits: { cast: [], crew: [] }, release_dates: { results: [] }, videos: { results: [] } } : undefined) })
  await page.goto('/?de=kwai#/t/movie/27205')
  await expect(page.locator('.dhead h1')).toHaveText('A Origem')
  expect(page.url()).toMatch(/\/#\/t\/movie\/27205$/)
  expect(JSON.parse(await marca(page)).rede).toBe('kwai')
  expect(errors).toEqual([])
})

test('nome de rede estranho ou marca com mais de 7 dias não contam', async ({ page }) => {
  const { calls, errors } = await mockApp(page)
  await page.goto('/?de=%3Cscript%3E')
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible()
  expect(new URL(page.url()).search).toBe('')
  expect(await marca(page)).toBeNull()
  expect(rpc(calls, 'count_link_view')).toHaveLength(0) // nome estranho não conta visita
  await page.evaluate(() => localStorage.setItem('poscredito:veioDaRede', JSON.stringify({ rede: 'facebook', at: Date.now() - 8 * 864e5 })))
  await entrar(page)
  await page.reload()
  await expect(page.locator('.bottomnav')).toBeVisible()
  await page.waitForTimeout(500)
  expect(rpc(calls, 'count_link_signup')).toHaveLength(0)
  expect(await marca(page)).toBeNull() // a marca velha é apagada
  expect(errors).toEqual([])
})

test('visita do link conta uma vez por aba, mesmo abrindo o link de novo', async ({ page }) => {
  const { calls, errors } = await mockApp(page)
  await page.goto('/?de=threads')
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible()
  await page.goto('/?de=threads')
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible()
  await page.goto('/?de=facebook')
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible()
  await page.waitForTimeout(500)
  expect(rpc(calls, 'count_link_view').map((c) => c.args.p_rede)).toEqual(['threads', 'facebook'])
  expect(errors).toEqual([])
})
