// Símbolo novo (estudo 2 aprovado em 13/12): versão pequena no favicon e no topo, desenho grande nas telas
// de 52 px para cima, ícone adaptável próprio do Android e assinatura "por Sublu" no Sobre.
import { test, expect } from '@playwright/test'
import { mockApp, login } from './helpers'

const carregou = (img) => img.evaluate((el) => el.complete && el.naturalWidth > 0)

test('Sobre mostra a assinatura "por Sublu" (e não o nome antigo) e o símbolo grande', async ({ page }) => {
  const { errors } = await mockApp(page)
  await login(page, '/sobre')
  const assinatura = page.getByRole('img', { name: 'por Sublu' })
  await expect(assinatura).toBeVisible()
  expect(await carregou(assinatura)).toBe(true)
  expect((await assinatura.boundingBox()).height).toBeGreaterThanOrEqual(46) // tamanho mínimo da assinatura completa
  await expect(page.locator('img[src*="sublu-wordmark"]')).toHaveCount(0)
  const simbolo = page.locator('.phero img')
  await expect(simbolo).toHaveAttribute('src', './simbolo.svg')
  expect(await carregou(simbolo)).toBe(true)
  expect(errors).toEqual([])
})

test('favicon, ícone do iPhone e manifesto apontam para os arquivos novos, e todos existem', async ({ page, request }) => {
  await mockApp(page)
  await page.goto('/#/entrar')
  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute('href', './icon.svg')
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', './apple-touch-icon.png')
  const manifesto = await (await request.get('/manifest.webmanifest')).json()
  const adaptavel = manifesto.icons.find((i) => i.purpose === 'maskable')
  expect(adaptavel.src).toBe('icon-maskable-512-v2.png')
  for (const f of ['icon.svg', 'simbolo.svg', 'por-sublu.svg', 'favicon-32.png', 'apple-touch-icon.png', 'icon-192-v2.png', 'icon-512-v2.png', 'icon-maskable-512-v2.png', 'badge-96.png']) {
    expect((await request.get('/' + f)).status(), f).toBe(200)
  }
})

// 15/12: quem instalou antes de 13/12 seguia com o logo antigo na abertura. O Chrome do Android só oferece o ícone
// novo a quem já instalou quando o endereço do ícone muda, então todo ícone do manifesto leva a versão no nome.
test('ícones do app instalado têm a versão no nome, existem e os nomes antigos saíram', async ({ request }) => {
  const manifesto = await (await request.get('/manifest.webmanifest')).json()
  expect(manifesto.icons.map((i) => i.src)).toEqual(['icon-192-v2.png', 'icon-512-v2.png', 'icon-maskable-512-v2.png'])
  expect(manifesto.background_color).toBe('#0b0c10') // fundo da tela de abertura do Android
  for (const i of manifesto.icons) {
    const r = await request.get('/' + i.src)
    expect(r.status(), i.src).toBe(200)
    expect(r.headers()['content-type'], i.src).toContain('image/png')
  }
  const aviso = await (await request.get('/push-sw.js')).text()
  expect(aviso).toContain("icon: 'icon-192-v2.png'")
})
