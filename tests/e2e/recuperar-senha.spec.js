// Recuperar senha pelo e-mail: o link abre a tela de nova senha em qualquer navegador,
// link gasto ou vencido avisa (nada de tela vazia) e endereço desconhecido volta para o Início
import { test, expect } from '@playwright/test'
import { mockApp, login } from './helpers'

const USER = { id: 'u1', email: 'teste@exemplo.com', app_metadata: { provider: 'email', providers: ['email'] } }
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
// token de mentira no formato que o Supabase lê (só o servidor simulado confere)
const JWT = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: 'u1', email: USER.email, exp: 4102444800, aud: 'authenticated', role: 'authenticated' })}.assinatura`
const LINK = `/#access_token=${JWT}&expires_at=4102444800&expires_in=3600&refresh_token=r-rec&token_type=bearer&type=recovery`

async function mockUser(page) {
  const updates = []
  await page.context().route('https://fake.supabase.co/auth/v1/user**', (r) => {
    if (r.request().method() === 'PUT') updates.push(JSON.parse(r.request().postData() || '{}'))
    r.fulfill({ json: USER })
  })
  return updates
}

test('link de recuperação abre a tela de nova senha, salva, confirma e entra', async ({ page }) => {
  const { errors } = await mockApp(page)
  const updates = await mockUser(page)
  await page.addInitScript(() => localStorage.setItem('poscredito:tutorial:u1', '1'))
  await page.goto(LINK) // navegador "novo": sem nada guardado do pedido
  await expect(page.getByRole('heading', { name: 'Nova senha' })).toBeVisible()
  expect(page.url()).not.toContain('access_token') // a entrada sai do endereço na hora
  await page.getByLabel(/^Nova senha/).fill('NovaSenha9')
  await page.getByLabel('Confirme a nova senha').fill('NovaSenha9')
  await page.locator('.authform .btn.primary').click()
  await expect(page.locator('.authform .ok')).toContainText('Senha nova salva')
  expect(updates).toEqual([expect.objectContaining({ password: 'NovaSenha9' })])
  // entra no app já logado
  await expect(page.locator('.authform')).toHaveCount(0, { timeout: 10_000 })
  await page.goto('/#/conta')
  await expect(page.getByText('teste@exemplo.com')).toBeVisible()
  expect(errors).toEqual([])
})

test('tela de nova senha: confirmação diferente não salva', async ({ page }) => {
  await mockApp(page)
  const updates = await mockUser(page)
  await page.goto(LINK)
  await page.getByLabel(/^Nova senha/).fill('NovaSenha9')
  await page.getByLabel('Confirme a nova senha').fill('NovaSenha8')
  await page.locator('.authform .btn.primary').click()
  await expect(page.locator('.authform .err')).toHaveText('A confirmação não bate com a nova senha.')
  expect(updates).toHaveLength(0)
})

test('link já usado ou vencido avisa na tela de entrada (sem tela vazia)', async ({ page }) => {
  const { errors } = await mockApp(page)
  await page.goto('/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired')
  await expect(page.locator('.authform .err')).toContainText('já foi usado ou venceu')
  await expect(page.getByRole('button', { name: 'Esqueci minha senha' })).toBeVisible()
  expect(page.url()).not.toContain('error')
  expect(errors).toEqual([])
})

test('pedir recuperação manda um link que abre em qualquer navegador', async ({ page }) => {
  await mockApp(page)
  const sent = []
  await page.context().route('https://fake.supabase.co/auth/v1/recover**', (r) => {
    sent.push({ url: r.request().url(), body: JSON.parse(r.request().postData() || '{}') })
    r.fulfill({ json: {} })
  })
  await page.goto('/#/entrar')
  await page.getByRole('button', { name: 'Esqueci minha senha' }).click()
  await page.fill('input[type=email]', 'teste@exemplo.com')
  await page.locator('.authform .btn.primary').click()
  await expect(page.locator('.authform .ok')).toContainText('link para criar uma nova senha')
  expect(sent).toHaveLength(1)
  expect(sent[0].body.email).toBe('teste@exemplo.com')
  expect(sent[0].body.code_challenge ?? null).toBeNull() // sem a "chave" presa a um navegador só
  expect(new URL(sent[0].url).searchParams.get('redirect_to')).toMatch(/^http:\/\/localhost:4174\//)
})

test('endereço desconhecido volta para o Início em vez de tela vazia', async ({ page }) => {
  const { errors } = await mockApp(page)
  await login(page, '/rota-que-nao-existe')
  await expect(page).toHaveURL(/#\/$/)
  expect(errors).toEqual([])
})
