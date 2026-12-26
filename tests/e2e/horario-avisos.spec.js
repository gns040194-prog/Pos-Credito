// Horário dos avisos (26/12/2026): no Perfil, a conta escolhe manhã (7h, padrão), tarde (12h), noite (20h) ou não receber.
// A escolha vai para user_settings (chave "avisos"), que o banco lê para mandar os avisos do dia num aviso só, na faixa escolhida.
import { test, expect } from '@playwright/test'
import { mockApp, login } from './helpers'

/** user_settings simulado: guarda o que o app envia e devolve `remoto` na leitura */
const settingsDb = (remoto = null) => {
  const saved = []
  return { saved, handler: (req) => { if (req.method() !== 'GET') { saved.push(JSON.parse(req.postData() || '{}')); return null } return remoto } }
}
const linha = (page) => page.getByRole('button', { name: /^Horário dos avisos/ })
const folha = (page) => page.getByRole('dialog', { name: 'Horário dos avisos' })

test('Perfil: sem escolha, mostra a manhã às 7h; escolher a noite salva na conta e continua depois de recarregar', async ({ page }) => {
  const s = settingsDb()
  const { errors } = await mockApp(page, { db: { user_settings: s.handler } })
  await login(page, '/perfil')
  await expect(linha(page)).toContainText('De manhã, às 7h')
  await linha(page).click()
  await expect(folha(page)).toContainText('num aviso só')
  for (const nome of ['De manhã', 'À tarde', 'À noite', 'Não receber']) await expect(folha(page).getByRole('button', { name: new RegExp(nome) })).toBeVisible()
  await expect(folha(page).getByRole('button', { name: /De manhã/ })).toHaveAttribute('aria-pressed', 'true')
  await folha(page).getByRole('button', { name: /À noite/ }).click()
  await expect(folha(page)).toHaveCount(0)
  await expect(linha(page)).toContainText('À noite, às 20h')
  await expect.poll(() => s.saved.at(-1)?.settings?.avisos).toBe('noite')
  await page.reload()
  await expect(linha(page)).toContainText('À noite, às 20h')
  expect(errors).toEqual([])
})

test('Perfil: "Não receber" avisa que tudo fica na tela Avisos', async ({ page }) => {
  const s = settingsDb()
  const { errors } = await mockApp(page, { db: { user_settings: s.handler } })
  await login(page, '/perfil')
  await linha(page).click()
  await folha(page).getByRole('button', { name: /Não receber/ }).click()
  await expect(linha(page)).toContainText('Nada no celular')
  await expect.poll(() => s.saved.at(-1)?.settings?.avisos).toBe('nenhum')
  // tocar fora fecha sem mudar
  await linha(page).click()
  await expect(folha(page).getByRole('button', { name: /Não receber/ })).toHaveAttribute('aria-pressed', 'true')
  await page.mouse.click(10, 10)
  await expect(folha(page)).toHaveCount(0)
  await expect(linha(page)).toContainText('Nada no celular')
  expect(errors).toEqual([])
})

test('Perfil: a escolha feita em outro aparelho aparece aqui', async ({ page }) => {
  const s = settingsDb({ settings: { avisos: 'tarde' }, updated_at: '2099-01-01T00:00:00Z' })
  const { errors } = await mockApp(page, { db: { user_settings: s.handler } })
  await login(page, '/perfil')
  await expect(linha(page)).toContainText('À tarde, às 12h')
  expect(errors).toEqual([])
})
