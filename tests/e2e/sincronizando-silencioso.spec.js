// Sincronização silenciosa (28/12/2026): normal não aparece; demora longa ganha
// indicador discreto; offline avisa uma vez e some; erro fica visível e tocável.
import { test, expect } from '@playwright/test'
import { mockApp, login } from './helpers'

test('sincronização normal é silenciosa e demora longa mostra "Salvando…" discreto', async ({ page }) => {
  await mockApp(page)
  // segura a resposta dos títulos por 7s: o ciclo de sincronização fica aberto
  await page.route('**/rest/v1/user_titles**', async (r) => {
    if (r.request().method() !== 'GET') return r.fallback()
    await new Promise((res) => setTimeout(res, 7000))
    return r.fulfill({ json: [] })
  })
  await login(page)
  // no começo do ciclo: nada na tela (nem a antiga caixinha "Sincronizando…")
  await page.waitForTimeout(1500)
  await expect(page.locator('.syncbadge')).toHaveCount(0)
  await expect(page.getByText('Sincronizando…')).toHaveCount(0)
  // passou de ~5s: indicador discreto aparece
  await expect(page.getByText('Salvando…')).toBeVisible({ timeout: 8000 })
  // terminou: some sozinho
  await expect(page.locator('.syncbadge')).toHaveCount(0, { timeout: 8000 })
})

test('offline avisa uma vez e some (detalhe fica na tela Conta)', async ({ page, context }) => {
  const { errors } = await mockApp(page)
  await login(page)
  await page.waitForTimeout(1000)
  await context.setOffline(true)
  await page.evaluate(() => window.dispatchEvent(new Event('offline')))
  await expect(page.getByText('Sem internet — salvo no aparelho')).toBeVisible()
  // aviso curto: some em ~4s mesmo continuando offline
  await expect(page.locator('.syncbadge')).toHaveCount(0, { timeout: 7000 })
  await context.setOffline(false)
  expect(errors).toEqual([])
})

test('erro real fica visível, persistente e tocável para tentar de novo', async ({ page }) => {
  const { errors } = await mockApp(page)
  let fail = true
  await page.route('**/rest/v1/user_titles**', (r) => {
    if (r.request().method() !== 'GET' || !fail) return r.fallback()
    return r.fulfill({ status: 500, json: { message: 'boom', code: '500' } })
  })
  await login(page)
  const retry = page.getByRole('button', { name: /Falha ao sincronizar — toque para tentar/ })
  await expect(retry).toBeVisible({ timeout: 8000 })
  // persistente: continua lá depois de alguns segundos
  await page.waitForTimeout(5000)
  await expect(retry).toBeVisible()
  // tocar tenta de novo; com o servidor de volta, o aviso some
  fail = false
  await retry.click()
  await expect(page.locator('.syncbadge')).toHaveCount(0, { timeout: 8000 })
  expect(errors).toEqual([])
})
