// Contador da tela de login: soma 1 por abertura (só o total do dia), sem mandar nada de quem é,
// uma vez por aba, e nunca atrapalha a entrada se o servidor falhar.
import { test, expect } from '@playwright/test'
import { mockApp } from './helpers'

const views = (calls) => calls.rpc.filter((c) => c.name === 'count_login_view')

test('abrir a tela de login conta 1 visita, sem dados de quem é, e recarregar não conta de novo', async ({ page }) => {
  const { calls, errors } = await mockApp(page)
  await page.goto('/#/entrar')
  await expect(page.locator('.authform')).toBeVisible()
  await expect.poll(() => views(calls).length).toBe(1)
  expect(views(calls)[0].args).toEqual({}) // nada além do "+1"
  await page.reload()
  await expect(page.locator('.authform')).toBeVisible()
  await page.waitForTimeout(800)
  expect(views(calls)).toHaveLength(1)
  expect(errors).toEqual([])
})

test('quem já está logado não conta como visita à tela de login', async ({ page }) => {
  const { calls } = await mockApp(page)
  // já entra logado desde o primeiro carregamento (a tela de login nunca aparece)
  await page.addInitScript(() => {
    localStorage.setItem('sb-fake-auth-token', JSON.stringify({ access_token: 'a', refresh_token: 'r', token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, user: { id: 'u1', email: 'teste@exemplo.com' } }))
    localStorage.setItem('poscredito:tutorial:u1', '1')
  })
  await page.goto('/#/entrar')
  await expect(page.locator('.bottomnav')).toBeVisible()
  await page.waitForTimeout(800)
  expect(views(calls)).toHaveLength(0)
})

test('se o contador falhar no servidor, a tela de login funciona normal e não vira aviso de erro', async ({ page }) => {
  const { calls, errors } = await mockApp(page)
  const tries = []
  await page.context().route('https://fake.supabase.co/rest/v1/rpc/count_login_view', (r) => { tries.push(1); r.fulfill({ status: 500, json: { message: 'erro interno' } }) })
  await page.goto('/#/entrar')
  await expect(page.locator('.authform')).toBeVisible()
  await expect.poll(() => tries.length).toBe(1)
  await page.fill('input[type=email]', 'alguem@exemplo.com')
  await expect(page.locator('input[type=email]')).toHaveValue('alguem@exemplo.com')
  await page.waitForTimeout(500)
  expect(calls.rpc.filter((c) => c.name === 'report_error')).toHaveLength(0)
  expect(errors).toEqual([])
})
