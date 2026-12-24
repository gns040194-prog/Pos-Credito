// Pesquisa de satisfação no Início (contas com 30+ dias): nota 9 ou 10 mostra "O que você mais curte?" com toques e uma linha opcional.
import { test, expect } from '@playwright/test'
import { mockApp } from './helpers'

const USER = { id: 'u1', email: 'teste@exemplo.com', created_at: '2026-01-01T00:00:00Z' }

async function contaAntiga(page, user = USER) {
  const sent = []
  const AUTH = { access_token: 'a', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, user }
  await page.route('https://fake.supabase.co/auth/v1/user', (r) => r.fulfill({ json: user }))
  await page.route('https://fake.supabase.co/rest/v1/satisfaction**', (r) => { sent.push(JSON.parse(r.request().postData() || '{}')); return r.fulfill({ status: 201, body: '' }) })
  await page.goto('/#/entrar')
  await page.evaluate((a) => { localStorage.setItem('sb-fake-auth-token', JSON.stringify(a)); localStorage.setItem('poscredito:tutorial:u1', '1') }, AUTH)
  await page.goto('/')
  await page.reload()
  return sent
}

test('nota 10: aparecem os toques do que mais curte e uma linha; tudo vai junto no comentário', async ({ page }) => {
  const { errors } = await mockApp(page)
  const sent = await contaAntiga(page)
  const card = page.locator('.satcard')
  await expect(card).toContainText('De 0 a 10')
  await card.getByRole('button', { name: '10', exact: true }).click()
  await expect(card.getByText('Que bom! O que você mais curte?')).toBeVisible()
  await expect(card.locator('textarea')).toHaveCount(0)
  await card.getByRole('button', { name: 'Estreias' }).click()
  await card.getByRole('button', { name: 'Dublagem' }).click()
  await expect(card.getByRole('button', { name: 'Dublagem' })).toHaveAttribute('aria-pressed', 'true')
  await card.getByPlaceholder('Em uma linha').fill('  os avisos de estreia  ')
  await card.getByRole('button', { name: 'Enviar' }).click()
  await expect.poll(() => sent.length).toBe(1)
  expect([].concat(sent[0])[0]).toEqual({ score: 10, comment: 'Mais curte: Dublagem, Estreias · os avisos de estreia' })
  await expect(card).toHaveCount(0)
  expect(errors).toEqual([])
})

test('nota 10 sem tocar em nada: envia só a nota; nota baixa continua com a caixa de texto', async ({ page }) => {
  const { errors } = await mockApp(page)
  const sent = await contaAntiga(page)
  const card = page.locator('.satcard')
  await card.getByRole('button', { name: '6', exact: true }).click()
  await expect(card.getByPlaceholder('O que faria você dar uma nota maior? (opcional)')).toBeVisible()
  await expect(card.getByText('Que bom! O que você mais curte?')).toHaveCount(0)
  await card.getByRole('button', { name: '10', exact: true }).click()
  await card.getByRole('button', { name: 'Enviar' }).click()
  await expect.poll(() => sent.length).toBe(1)
  expect([].concat(sent[0])[0]).toEqual({ score: 10, comment: null })
  expect(errors).toEqual([])
})

test('conta com menos de 30 dias não vê a pesquisa (a pessoa ainda mal usou o app)', async ({ page }) => {
  const { errors } = await mockApp(page)
  const created_at = new Date(Date.now() - 20 * 864e5).toISOString()
  await contaAntiga(page, { ...USER, created_at })
  await expect(page.locator('.bottomnav')).toBeVisible()
  await page.waitForTimeout(500)
  await expect(page.locator('.satcard')).toHaveCount(0)
  expect(errors).toEqual([])
})
