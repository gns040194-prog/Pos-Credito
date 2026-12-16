// Minha conta: a linha do e-mail só informa (não é botão morto) e quem entrou com e-mail e senha consegue trocar a senha logado
import { test, expect } from '@playwright/test'
import { mockApp, login } from './helpers'

const session = (user) => ({ access_token: 'a2', refresh_token: 'r2', token_type: 'bearer', expires_in: 3600, expires_at: 4102444800, user })
const USER = { id: 'u1', email: 'teste@exemplo.com' }

/** Simula o servidor de login: senha atual certa = 'Atual123'. Guarda o que o app mandou. */
async function mockPassword(page, { current = 'Atual123', updateError = null } = {}) {
  const sent = { checks: [], updates: [] }
  await page.context().route('https://fake.supabase.co/auth/v1/token**', (r) => {
    const body = JSON.parse(r.request().postData() || '{}')
    sent.checks.push(body)
    if (body.password === current) return r.fulfill({ json: session(USER) })
    r.fulfill({ status: 400, json: { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' } })
  })
  await page.context().route('https://fake.supabase.co/auth/v1/user**', (r) => {
    if (r.request().method() === 'PUT') {
      sent.updates.push(JSON.parse(r.request().postData() || '{}'))
      if (updateError) return r.fulfill({ status: 422, json: updateError })
    }
    r.fulfill({ json: USER })
  })
  return sent
}

async function openSheet(page) {
  await page.getByRole('button', { name: /Trocar senha/ }).click()
  return page.getByRole('dialog', { name: 'Trocar senha' })
}

async function fill(sheet, cur, next, again = next) {
  await sheet.getByLabel('Senha atual').fill(cur)
  await sheet.getByLabel(/^Nova senha/).fill(next)
  await sheet.getByLabel('Confirme a nova senha').fill(again)
  await sheet.getByRole('button', { name: 'Trocar senha' }).click()
}

test('linha do e-mail em Minha conta só informa: não é botão', async ({ page }) => {
  const { errors } = await mockApp(page)
  await login(page, '/conta')
  await expect(page.getByText('teste@exemplo.com')).toBeVisible()
  await expect(page.getByText(/Entrada: E-mail e senha/)).toBeVisible()
  await expect(page.getByRole('button', { name: /teste@exemplo\.com/ })).toHaveCount(0)
  // as linhas com ação continuam botões
  await expect(page.getByRole('button', { name: /Sincronizar/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Sair/ })).toBeVisible()
  expect(errors).toEqual([])
})

test('trocar senha: confere a senha atual, grava a nova e avisa', async ({ page }) => {
  const { errors } = await mockApp(page)
  const sent = await mockPassword(page)
  await login(page, '/conta')
  const sheet = await openSheet(page)
  await fill(sheet, 'Atual123', 'NovaSenha9')
  await expect(sheet.getByRole('status')).toContainText('Senha trocada')
  expect(sent.checks).toEqual([expect.objectContaining({ email: 'teste@exemplo.com', password: 'Atual123' })])
  expect(sent.updates).toEqual([expect.objectContaining({ password: 'NovaSenha9' })])
  await sheet.getByRole('button', { name: 'Pronto' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  // continua logado em Minha conta
  await expect(page.getByRole('heading', { name: 'Minha conta' })).toBeVisible()
  expect(errors).toEqual([])
})

test('trocar senha: senha atual errada não troca nada', async ({ page }) => {
  await mockApp(page)
  const sent = await mockPassword(page)
  await login(page, '/conta')
  const sheet = await openSheet(page)
  await fill(sheet, 'Errada123', 'NovaSenha9')
  await expect(sheet.getByRole('alert')).toHaveText('Senha atual incorreta.')
  expect(sent.checks).toHaveLength(1)
  expect(sent.updates).toHaveLength(0)
})

test('trocar senha: confirmação diferente e senha fraca são barradas antes do servidor', async ({ page }) => {
  await mockApp(page)
  const sent = await mockPassword(page)
  await login(page, '/conta')
  const sheet = await openSheet(page)
  await fill(sheet, 'Atual123', 'NovaSenha9', 'NovaSenha8')
  await expect(sheet.getByRole('alert')).toHaveText('A confirmação não bate com a nova senha.')
  await fill(sheet, 'Atual123', 'abcdefgh')
  await expect(sheet.getByRole('alert')).toContainText('8 caracteres, com letras e números')
  await fill(sheet, 'Atual123', 'Atual123')
  await expect(sheet.getByRole('alert')).toHaveText('A nova senha precisa ser diferente da atual.')
  expect(sent.checks).toHaveLength(0)
  expect(sent.updates).toHaveLength(0)
  await sheet.getByRole('button', { name: 'Cancelar' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('trocar senha: erro do servidor ao gravar aparece claro', async ({ page }) => {
  await mockApp(page)
  await mockPassword(page, { updateError: { code: 422, error_code: 'same_password', msg: 'New password should be different from the old password.' } })
  await login(page, '/conta')
  const sheet = await openSheet(page)
  await fill(sheet, 'Atual123', 'NovaSenha9')
  await expect(sheet.getByRole('alert')).toHaveText('A nova senha precisa ser diferente da atual.')
})

test('quem entrou só com Google não vê trocar senha', async ({ page }) => {
  const google = { ...USER, app_metadata: { provider: 'google', providers: ['google'] } }
  await mockApp(page)
  await page.context().route('https://fake.supabase.co/auth/v1/user**', (r) => r.fulfill({ json: google }))
  await page.goto('/#/entrar')
  await page.evaluate((a) => { localStorage.setItem('sb-fake-auth-token', JSON.stringify(a)); localStorage.setItem('poscredito:tutorial:u1', '1') }, session(google))
  await page.goto('/#/conta')
  await page.reload()
  await expect(page.getByText(/Entrada: Conta Google/)).toBeVisible()
  await expect(page.getByRole('button', { name: /Trocar senha/ })).toHaveCount(0)
})

test('quem entrou com Google e também tem senha vê trocar senha', async ({ page }) => {
  const both = { ...USER, app_metadata: { provider: 'email', providers: ['email', 'google'] } }
  await mockApp(page)
  await page.context().route('https://fake.supabase.co/auth/v1/user**', (r) => r.fulfill({ json: both }))
  await page.goto('/#/entrar')
  await page.evaluate((a) => { localStorage.setItem('sb-fake-auth-token', JSON.stringify(a)); localStorage.setItem('poscredito:tutorial:u1', '1') }, session(both))
  await page.goto('/#/conta')
  await page.reload()
  await expect(page.getByText(/Entrada: Google e e-mail com senha/)).toBeVisible()
  await expect(page.getByRole('button', { name: /Trocar senha/ })).toBeVisible()
})
