// Espaço no aparelho: lixo de versões antigas some; com o armazenamento cheio, a lista continua sendo salva
import { test, expect } from '@playwright/test'
import { mockApp, login, title } from './helpers'

test('limpa caches antigos ao abrir e nunca apaga a lista', async ({ page }) => {
  await mockApp(page, { rows: [title('movie', 1, 'Meu filme', 'assistido')] })
  await page.goto('/#/entrar')
  await page.evaluate(() => {
    localStorage.setItem('poscredito:sug:u1:8:1', '{"lixo":1}')
    localStorage.setItem('poscredito:meta:v1', '{"lixo":1}')
    localStorage.setItem('poscredito:porque:v7', '{"lixo":1}')
  })
  await login(page)
  // espera o app salvar a lista no aparelho
  await expect.poll(() => page.evaluate(() => !!localStorage.getItem('poscredito:u1')), { timeout: 10_000 }).toBe(true)
  const keys = await page.evaluate(() => Object.keys(localStorage))
  expect(keys).not.toContain('poscredito:sug:u1:8:1')
  expect(keys).not.toContain('poscredito:meta:v1')
  expect(keys).not.toContain('poscredito:porque:v7')
  expect(keys).toContain('poscredito:u1')
})

test('armazenamento cheio de cache: a lista ainda é salva (o cache é que sai)', async ({ page }) => {
  await mockApp(page, { rows: [title('movie', 1, 'Meu filme', 'assistido')] })
  await login(page)
  await expect.poll(() => page.evaluate(() => !!localStorage.getItem('poscredito:u1')), { timeout: 10_000 }).toBe(true)
  // enche o aparelho de cache até o navegador recusar
  // (por um iframe da mesma origem: grava "por fora", sem a proteção do app, até o navegador recusar)
  const filled = await page.evaluate(() => {
    const f = document.createElement('iframe'); document.body.appendChild(f)
    const raw = f.contentWindow.Storage.prototype.setItem, store = f.contentWindow.localStorage
    const big = 'x'.repeat(250_000)
    let i = 0
    try { for (; i < 200; i++) raw.call(store, `poscredito:dub:teste${i}`, JSON.stringify({ v: big, at: Date.now() + i })) } catch { /* cheio */ }
    f.remove()
    return i
  })
  expect(filled).toBeGreaterThan(5)
  // gravar a lista (grande) agora precisa funcionar
  const ok = await page.evaluate(() => {
    const k = 'poscredito:u1'
    const s = JSON.parse(localStorage.getItem(k))
    s.notas = 'y'.repeat(600_000)
    localStorage.setItem(k, JSON.stringify(s))
    return JSON.parse(localStorage.getItem(k)).notas.length
  })
  expect(ok).toBe(600_000)
})
