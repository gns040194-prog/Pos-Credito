// Tema claro (27/12/2026, pedido do Gui): segue o claro/escuro do celular e dá para fixar no Perfil (só neste aparelho).
import { test, expect } from '@playwright/test'
import { mockApp, login } from './helpers'

const tema = (page) => page.evaluate(() => document.documentElement.dataset.tema)
const fundo = (page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor)
const barra = (page) => page.locator('meta[name="theme-color"]').getAttribute('content')

test('sem escolher nada, o app segue o celular: claro de dia, escuro quando o celular troca', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  const { errors } = await mockApp(page)
  await page.goto('/#/')
  await expect(page.getByPlaceholder(/Buscar filme/)).toBeVisible()
  expect(await tema(page)).toBe('claro')
  expect(await fundo(page)).toBe('rgb(246, 244, 242)')
  expect(await barra(page)).toBe('#f6f4f2')
  // o celular passou para o escuro com o app aberto
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect.poll(() => tema(page)).toBe('escuro')
  expect(await fundo(page)).toBe('rgb(11, 12, 16)')
  expect(await barra(page)).toBe('#0b0c10')
  expect(errors).toEqual([])
})

test('no Perfil dá para fixar Escuro ou Claro; a escolha fica no aparelho e volta a seguir o celular', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  const { errors } = await mockApp(page)
  await login(page, '/perfil')
  const linha = page.getByRole('button', { name: /^Tema/ })
  await expect(linha).toContainText('Igual ao celular (agora claro)')
  await linha.click()
  const folha = page.getByRole('dialog', { name: 'Tema' })
  await expect(folha.getByRole('button', { name: /Igual ao celular/ })).toHaveAttribute('aria-pressed', 'true')
  await folha.getByRole('button', { name: /^Escuro/ }).click()
  await expect(folha).toBeHidden()
  expect(await tema(page)).toBe('escuro')
  await expect(linha).toContainText('Escuro')
  // vale ao abrir de novo, mesmo com o celular no claro, e não vai para a conta (fica só no aparelho)
  await page.reload()
  expect(await tema(page)).toBe('escuro')
  expect(await page.evaluate(() => localStorage.getItem('poscredito:tema'))).toBe('escuro')
  // Claro fixo continua claro mesmo com o celular no escuro
  await page.getByRole('button', { name: /^Tema/ }).click()
  await page.getByRole('dialog', { name: 'Tema' }).getByRole('button', { name: /^Claro/ }).click()
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.waitForTimeout(200)
  expect(await tema(page)).toBe('claro')
  // de volta ao padrão: segue o celular de novo
  await page.getByRole('button', { name: /^Tema/ }).click()
  await page.getByRole('dialog', { name: 'Tema' }).getByRole('button', { name: /Igual ao celular/ }).click()
  expect(await tema(page)).toBe('escuro')
  expect(await page.evaluate(() => localStorage.getItem('poscredito:tema'))).toBeNull()
  expect(errors).toEqual([])
})

test('tema claro: textos com contraste de pelo menos 4,5:1; Retrospectiva e cartas do match continuam escuras', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await mockApp(page)
  await page.goto('/#/')
  await expect(page.getByPlaceholder(/Buscar filme/)).toBeVisible()
  const r = await page.evaluate(() => {
    const cor = (v, el = document.documentElement) => {
      const d = document.createElement('i'); d.style.color = `var(${v})`; el.appendChild(d)
      const m = getComputedStyle(d).color.match(/[\d.]+/g).map(Number); d.remove(); return m
    }
    const lum = ([r, g, b]) => [r, g, b].map((c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
      .reduce((a, c, i) => a + c * [0.2126, 0.7152, 0.0722][i], 0)
    // fundo com transparência (--accent-soft) misturado sobre a superfície
    const sobre = (f, b) => { const a = f[3] ?? 1; return [0, 1, 2].map((i) => f[i] * a + b[i] * (1 - a)) }
    const ct = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return +((x + 0.05) / (y + 0.05)).toFixed(2) }
    const fundos = { bg: cor('--bg'), surface: cor('--surface'), surface2: cor('--surface2') }
    const pares = {
      'texto/fundo': ct(cor('--text'), fundos.bg), 'texto/cartão': ct(cor('--text'), fundos.surface2),
      'apagado/fundo': ct(cor('--muted'), fundos.bg), 'apagado/cartão': ct(cor('--muted'), fundos.surface),
      'apagado/cinza': ct(cor('--muted'), fundos.surface2), 'detalhe/fundo': ct(cor('--meta'), fundos.bg),
      'vermelho/fundo': ct(cor('--accent'), fundos.bg), 'vermelho texto/rosa': ct(cor('--accent-text'), sobre(cor('--accent-soft'), fundos.surface)),
      'dourado texto/fundo': ct(cor('--gold-text'), fundos.bg), 'verde/fundo': ct(cor('--ok'), fundos.bg),
      'branco/verde': ct([255, 255, 255], cor('--ok')), 'branco/botão': ct([255, 255, 255], cor('--accent-strong')),
      'azul/fundo': ct(cor('--blue-text'), fundos.bg),
    }
    const escuro = {}
    for (const c of ['retro', 'mcard']) {
      const d = document.createElement('div'); d.className = c; d.style.display = 'none'; document.body.appendChild(d)
      escuro[c] = getComputedStyle(d).getPropertyValue('--bg').trim(); d.remove()
    }
    return { pares, escuro }
  })
  for (const [par, v] of Object.entries(r.pares)) expect(v, par).toBeGreaterThanOrEqual(4.5)
  expect(r.escuro).toEqual({ retro: '#0b0c10', mcard: '#0b0c10' })
})

test('tema claro: a assinatura "por Sublu" fica escura (o desenho original é claro)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' })
  await mockApp(page)
  await login(page, '/sobre')
  const img = page.getByRole('img', { name: 'por Sublu' })
  await expect(img).toBeVisible()
  expect(await img.evaluate((e) => getComputedStyle(e).filter)).toContain('invert(1)')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect.poll(() => img.evaluate((e) => getComputedStyle(e).filter)).toBe('none')
})
