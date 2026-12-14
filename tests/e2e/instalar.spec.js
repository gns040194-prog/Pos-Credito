// Aviso de instalar o app: botão que abre a janela de instalação do navegador (Android/Chrome),
// balão com o caminho no iPhone, nada para quem já instalou, e o × esconde sem insistir.
// Só aparece para quem já voltou (2ª visita) ou abriu 2 títulos, e nunca na tela de entrada (R3).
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
// pessoa que já usou o app antes (2ª visita, alguns títulos abertos)
const engaged = (page) => page.addInitScript(() => { if (!localStorage.getItem('poscredito:uso')) localStorage.setItem('poscredito:uso', JSON.stringify({ v: 1, t: 3 })) })

test('Android: quem volta ao app vê "Instalar", que abre a janela do navegador e some depois de instalar', async ({ page }) => {
  const { errors } = await mockApp(page)
  await engaged(page)
  await page.goto('/')
  await expect(page.locator('.homesearch')).toBeVisible()
  await expect(bar(page)).toHaveCount(0) // sem o aviso do navegador, não mostra nada
  await offerInstall(page)
  await expect(bar(page)).toContainText('Instale o Pós-Crédito')
  await page.getByRole('button', { name: 'Instalar' }).click()
  expect(await page.evaluate(() => window.__abriu)).toBe(1)
  await expect(bar(page)).toHaveCount(0)
  expect(errors).toEqual([])
})

test('nunca aparece na tela de entrada (nem no cadastro), mesmo para quem já voltou', async ({ page }) => {
  await mockApp(page)
  await engaged(page)
  await page.goto('/#/entrar')
  await expect(page.locator('.authform')).toBeVisible()
  await offerInstall(page)
  await page.waitForTimeout(300)
  await expect(bar(page)).toHaveCount(0)
  await page.locator('.authform').getByRole('button', { name: 'Criar conta', exact: true }).click()
  await expect(page.locator('.authform h2')).toHaveText('Criar conta')
  await expect(bar(page)).toHaveCount(0)
})

test('o × esconde o aviso e ele não volta ao abrir de novo', async ({ page }) => {
  await mockApp(page)
  await engaged(page)
  await page.goto('/')
  await offerInstall(page)
  await page.getByRole('button', { name: 'Agora não' }).click()
  await expect(bar(page)).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.homesearch')).toBeVisible()
  await offerInstall(page)
  await page.waitForTimeout(300)
  await expect(bar(page)).toHaveCount(0)
})

test('recusar na janela do navegador também esconde o aviso', async ({ page }) => {
  await mockApp(page)
  await engaged(page)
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
  await engaged(page)
  await page.addInitScript(() => {
    const mm = window.matchMedia.bind(window)
    window.matchMedia = (q) => (q.includes('display-mode: standalone') ? { matches: true, media: q, addEventListener() {}, removeEventListener() {} } : mm(q))
  })
  await page.goto('/')
  await expect(page.locator('.homesearch')).toBeVisible()
  await offerInstall(page)
  await page.waitForTimeout(300)
  await expect(bar(page)).toHaveCount(0)
})

test('quem já entrou e usa pelo navegador vê o aviso acima da barra de baixo', async ({ page }) => {
  const { errors } = await mockApp(page)
  await engaged(page)
  await login(page)
  await expect(page.locator('.bottomnav')).toBeVisible()
  await offerInstall(page)
  await expect(page.locator('.installbar.floating')).toBeVisible()
  await page.getByRole('button', { name: 'Agora não' }).click()
  await expect(bar(page)).toHaveCount(0)
  expect(errors).toEqual([])
})

test('reavaliação 14/12: não cobre a página do título e, onde aparece, o fim da tela fica acima dele', async ({ page }) => {
  const filme = { id: 7, title: 'Filme Sete', media_type: 'movie', release_date: '2010-07-16', runtime: 100, poster_path: '/p7.svg', genres: [], overview: 'Sinopse.',
    credits: { cast: [], crew: [] }, release_dates: { results: [] }, videos: { results: [] }, keywords: { keywords: [] } }
  const { errors } = await mockApp(page, { tmdb: (p) => (p === '/movie/7' ? filme : undefined) })
  await engaged(page)
  await page.goto('/')
  await expect(page.locator('.homesearch')).toBeVisible()
  await offerInstall(page)
  await expect(page.locator('.installbar.floating')).toBeVisible()
  // página do título: o aviso sai do caminho
  await page.goto('/#/t/movie/7')
  await expect(page.locator('.dhead h1')).toHaveText('Filme Sete')
  await expect(bar(page)).toHaveCount(0)
  // de volta ao Início: o aviso volta e a tela ganha espaço embaixo para ele
  await page.goto('/#/')
  const floating = page.locator('.installbar.floating')
  await expect(floating).toBeVisible()
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(200)
  const top = (await floating.boundingBox()).y
  const end = await page.evaluate(() => { const m = document.querySelector('main'); const r = m.getBoundingClientRect(); return r.bottom - parseFloat(getComputedStyle(m).paddingBottom) })
  expect(end).toBeLessThanOrEqual(top)
  // fechou o aviso: o espaço extra sai junto
  await page.getByRole('button', { name: 'Agora não' }).click()
  await expect(bar(page)).toHaveCount(0)
  await expect(page.locator('html')).not.toHaveClass(/installbar-on/)
  expect(errors).toEqual([])
})

test.describe('iPhone', () => {
  test.use({ userAgent: devices['iPhone 13'].userAgent })
  test('mostra o caminho Compartilhar → "Adicionar à Tela de Início", sem botão de instalar', async ({ page }) => {
    await mockApp(page)
    await engaged(page)
    await page.goto('/')
    await expect(bar(page)).toContainText('Adicionar à Tela de Início')
    await expect(page.getByRole('button', { name: 'Instalar' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Agora não' }).click()
    await expect(bar(page)).toHaveCount(0)
  })
})
