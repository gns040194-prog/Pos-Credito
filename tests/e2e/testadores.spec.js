// Chamada de testadores do teste fechado na Google Play (temporária, src/config.js → TESTER_CALL):
// aparece no Início para quem usa pelo navegador, com e sem conta; some no app da Play, no iPhone e depois do ×.
// Um convite por vez: enquanto ele aparece, quem está sem conta não vê as boas-vindas com "Criar conta grátis".
import { test, expect, devices } from '@playwright/test'
import { mockApp, login } from './helpers'

const GRUPO = 'https://groups.google.com/g/testadores-poscredito'
const TESTE = 'https://play.google.com/apps/testing/br.com.sublu.poscredito'
const aviso = (page) => page.locator('.testercall')
// Como o Android abre o app instalado pela Play: a página recebe android-app:// como origem
const comoAppDaPlay = (ctx) => ctx.addInitScript(() => {
  Object.defineProperty(Document.prototype, 'referrer', { get: () => 'android-app://br.com.sublu.poscredito/', configurable: true })
})

test('no navegador, sem conta: aviso discreto com o selo, os dois passos na ordem e a assinatura por Sublu', async ({ page }) => {
  const { errors } = await mockApp(page)
  await page.goto('/')
  const a = aviso(page)
  await expect(a).toBeVisible()
  await expect(a.locator('.seal')).toHaveText('100% gratuito, estamos em fase de testes')
  await expect(a).toContainText('Seja testador na Google Play')
  await expect(a).toContainText('mesma conta Google')
  await expect(a).toContainText('14 dias')
  const links = a.getByRole('link')
  await expect(links).toHaveCount(2)
  await expect(links.nth(0)).toHaveText('1. Entrar no grupo')
  await expect(links.nth(0)).toHaveAttribute('href', GRUPO)
  await expect(links.nth(1)).toHaveText('2. Aceitar o teste')
  await expect(links.nth(1)).toHaveAttribute('href', TESTE)
  for (const i of [0, 1]) await expect(links.nth(i)).toHaveAttribute('target', '_blank')
  await expect(a.getByRole('img', { name: 'por Sublu' })).toHaveAttribute('src', './por-sublu.svg')
  await expect(page.getByText(/teste grátis|assista grátis/i)).toHaveCount(0)
  // um convite por vez: as boas-vindas com "Criar conta grátis" ficam guardadas; a busca e o Entrar do topo continuam
  await expect(page.locator('.guestintro')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Criar conta grátis' })).toHaveCount(0)
  await expect(page.locator('.homesearch')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible()
  // fica no topo do Início, acima da busca, como antes
  const [t, b] = [await a.boundingBox(), await page.locator('.homesearch').boundingBox()]
  expect(t.y).toBeLessThan(b.y)
  expect(errors).toEqual([])
})

test('no navegador, com conta: o aviso aparece também', async ({ page }) => {
  const { errors } = await mockApp(page)
  await login(page)
  await expect(page.locator('.bottomnav')).toBeVisible()
  await expect(aviso(page)).toBeVisible()
  expect(errors).toEqual([])
})

test('o × esconde o aviso de vez neste aparelho, mesmo recarregando', async ({ page }) => {
  const { errors } = await mockApp(page)
  await page.goto('/')
  await aviso(page).getByRole('button', { name: 'Fechar aviso' }).click()
  await expect(aviso(page)).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.homesearch')).toBeVisible()
  await expect(aviso(page)).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('poscredito:testadores-fechado'))).toBe('1')
  // sem o aviso, as boas-vindas de quem está sem conta voltam (nunca os dois juntos)
  await expect(page.locator('.guestintro')).toBeVisible()
  expect(errors).toEqual([])
})

test('no app instalado pela Play o aviso não aparece, e depois some também no navegador do mesmo celular', async ({ page, context, browser }) => {
  await comoAppDaPlay(context)
  const { errors } = await mockApp(page)
  await page.goto('/')
  await expect(page.locator('.homesearch')).toBeVisible()
  await expect(aviso(page)).toHaveCount(0)
  // no app da Play, sem conta, as boas-vindas com "Criar conta grátis" continuam
  await expect(page.locator('.guestintro')).toBeVisible()
  // no app da Play, com conta, também não
  await login(page)
  await expect(page.locator('.bottomnav')).toBeVisible()
  await expect(aviso(page)).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('poscredito:app-da-play'))).toBe('1')
  // mesma memória do Chrome, aberto depois sem vir do app: continua escondido
  const chrome = await context.newPage()
  await chrome.addInitScript(() => Object.defineProperty(Document.prototype, 'referrer', { get: () => '', configurable: true }))
  await chrome.goto('/#/')
  await expect(chrome.locator('.bottomnav')).toBeVisible()
  await expect(aviso(chrome)).toHaveCount(0)
  // outro aparelho (memória vazia) no navegador: aparece
  const outro = await browser.newContext({ ...devices['Pixel 7'], baseURL: test.info().project.use.baseURL, serviceWorkers: 'block' })
  const p2 = await outro.newPage()
  await mockApp(p2)
  await p2.goto('/')
  await expect(aviso(p2)).toBeVisible()
  await outro.close()
  expect(errors).toEqual([])
})

test.describe('iPhone e iPad', () => {
  test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' })
  test('no iPhone o aviso não aparece (lá não dá para entrar no teste da Play)', async ({ page }) => {
    const { errors } = await mockApp(page)
    await page.goto('/')
    await expect(page.locator('.homesearch')).toBeVisible()
    await expect(aviso(page)).toHaveCount(0)
    // lá o convite para criar conta continua
    await expect(page.locator('.guestintro')).toBeVisible()
    expect(errors).toEqual([])
  })
})

test('com conta, nada muda: sem boas-vindas e com o aviso de testadores', async ({ page }) => {
  await mockApp(page)
  await login(page)
  await expect(page.locator('.bottomnav')).toBeVisible()
  await expect(aviso(page)).toBeVisible()
  await expect(page.locator('.guestintro')).toHaveCount(0)
})
