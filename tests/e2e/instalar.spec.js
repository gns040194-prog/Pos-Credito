// Aviso de instalar o app: botão que abre a janela de instalação do navegador (Android/Chrome),
// balão com o caminho no iPhone, nada para quem já instalou, e o × esconde sem insistir.
import { test, expect, devices } from '@playwright/test'
import { mockApp, login } from './helpers'

// Simula o aviso do navegador "este app pode ser instalado" (no teste o Chrome não manda sozinho)
const offerInstall = (page, outcome = 'accepted') => page.evaluate((outcome) => {
  window.__abriu = 0
  const e = new Event('beforeinstallprompt', { cancelable: true })
  e.prompt = () => { window.__abriu++; return Promise.resolve() }
  e.userChoice = Promise.resolve({ outcome })
  window.dispatchEvent(e)
}, outcome)

const bar = (page) => page.locator('.installbar')

test('Android: na tela de entrada aparece "Instalar", que abre a janela do navegador e some depois de instalar', async ({ page }) => {
  const { errors } = await mockApp(page)
  await page.goto('/#/entrar')
  await expect(page.locator('.authform')).toBeVisible()
  await expect(bar(page)).toHaveCount(0) // sem o aviso do navegador, não mostra nada
  await offerInstall(page)
  await expect(bar(page)).toContainText('Instale o Pós-Crédito')
  await page.getByRole('button', { name: 'Instalar' }).click()
  expect(await page.evaluate(() => window.__abriu)).toBe(1)
  await expect(bar(page)).toHaveCount(0)
  expect(errors).toEqual([])
})

test('o × esconde o aviso e ele não volta ao abrir de novo', async ({ page }) => {
  await mockApp(page)
  await page.goto('/#/entrar')
  await offerInstall(page)
  await page.getByRole('button', { name: 'Agora não' }).click()
  await expect(bar(page)).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.authform')).toBeVisible()
  await offerInstall(page)
  await page.waitForTimeout(300)
  await expect(bar(page)).toHaveCount(0)
})

test('recusar na janela do navegador também esconde o aviso', async ({ page }) => {
  await mockApp(page)
  await page.goto('/')
  await offerInstall(page, 'dismissed')
  await page.getByRole('button', { name: 'Instalar' }).click()
  await expect(bar(page)).toHaveCount(0)
  await page.reload()
  await offerInstall(page)
  await page.waitForTimeout(300)
  await expect(bar(page)).toHaveCount(0)
})

test('quem já abre pelo app instalado não vê o aviso', async ({ page }) => {
  await mockApp(page)
  await page.addInitScript(() => {
    const mm = window.matchMedia.bind(window)
    window.matchMedia = (q) => (q.includes('display-mode: standalone') ? { matches: true, media: q, addEventListener() {}, removeEventListener() {} } : mm(q))
  })
  await page.goto('/#/entrar')
  await expect(page.locator('.authform')).toBeVisible()
  await offerInstall(page)
  await page.waitForTimeout(300)
  await expect(bar(page)).toHaveCount(0)
})

test('quem já entrou e usa pelo navegador vê o aviso acima da barra de baixo', async ({ page }) => {
  const { errors } = await mockApp(page)
  await login(page)
  await expect(page.locator('.bottomnav')).toBeVisible()
  await offerInstall(page)
  await expect(page.locator('.installbar.floating')).toBeVisible()
  await page.getByRole('button', { name: 'Agora não' }).click()
  await expect(bar(page)).toHaveCount(0)
  expect(errors).toEqual([])
})

test.describe('iPhone', () => {
  test.use({ userAgent: devices['iPhone 13'].userAgent })
  test('mostra o caminho Compartilhar → "Adicionar à Tela de Início", sem botão de instalar', async ({ page }) => {
    await mockApp(page)
    await page.goto('/')
    await expect(bar(page)).toContainText('Adicionar à Tela de Início')
    await expect(page.getByRole('button', { name: 'Instalar' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Agora não' }).click()
    await expect(bar(page)).toHaveCount(0)
  })
})
