// Aviso de erros: tela amigável no lugar da tela branca, registro técnico (sem dados pessoais) e versão nova
import { test, expect } from '@playwright/test'
import { mockApp, login } from './helpers'

test('tela que quebra mostra aviso amigável e registra o erro (sem dados pessoais)', async ({ page }) => {
  // dados do TMDB "estragados" de propósito para a página do filme quebrar
  const { calls } = await mockApp(page, { tmdb: (p) => (p === '/movie/9' ? { id: 9, title: 'Quebrado', genres: 7, credits: 'x', release_dates: 1, videos: 2 } : undefined) })
  await login(page, '/t/movie/9')
  await expect(page.locator('.errscreen')).toContainText('Ops, esta tela deu um tropeço')
  await expect.poll(() => calls.rpc.filter((c) => c.name === 'report_error').length).toBe(1)
  const r = calls.rpc.find((c) => c.name === 'report_error').args
  expect(r.p_path).toBe('/t/movie/:n') // sem o número do título
  expect(JSON.stringify(r)).not.toContain('teste@exemplo.com')
  // o menu continua funcionando: dá para sair da tela quebrada
  await page.goto('/#/perfil')
  await expect(page.locator('.errscreen')).toHaveCount(0)
})

test('o mesmo erro é avisado uma vez só', async ({ page }) => {
  const { calls } = await mockApp(page)
  await login(page)
  for (let i = 0; i < 3; i++) await page.evaluate(() => setTimeout(() => { throw new Error('erro repetido de teste') }))
  await page.waitForTimeout(800)
  expect(calls.rpc.filter((c) => c.name === 'report_error' && c.args.p_message.includes('erro repetido'))).toHaveLength(1)
})

test('versão antiga abrindo tela que mudou: recarrega sozinho (uma vez) em vez de quebrar', async ({ page }) => {
  await mockApp(page)
  await login(page)
  await page.route(/assets\/Calendar-.*\.js/, (r) => r.fulfill({ status: 404, body: '' }))
  await page.goto('/#/calendario')
  // a página recarrega no meio da leitura: tenta de novo em vez de falhar
  await expect.poll(() => page.evaluate(() => sessionStorage.getItem('poscredito:recarregou')).catch(() => null), { timeout: 10_000 }).not.toBeNull()
  // depois de recarregar, se ainda falhar, mostra a tela amigável (não fica recarregando sem parar)
  await expect(page.locator('.errscreen')).toBeVisible({ timeout: 10_000 })
})

test('navegador que recusa o modo offline: o app segue e não vira aviso de erro', async ({ page }) => {
  // simula navegador dentro de outro app que recusa o registro do modo offline
  await page.addInitScript(() => {
    const sw = {
      controller: null,
      ready: new Promise(() => {}),
      register: () => { window.__swTentou = true; return Promise.reject(new Error('Rejected')) },
      getRegistration: () => Promise.resolve(undefined),
      getRegistrations: () => Promise.resolve([]),
      addEventListener() {},
      removeEventListener() {},
    }
    Object.defineProperty(Navigator.prototype, 'serviceWorker', { configurable: true, get: () => sw })
  })
  const { calls } = await mockApp(page)
  await login(page)
  await expect.poll(() => page.evaluate(() => window.__swTentou === true)).toBe(true)
  await page.waitForTimeout(800)
  expect(calls.rpc.filter((c) => c.name === 'report_error')).toHaveLength(0)
  await expect(page.locator('.errscreen')).toHaveCount(0)
})
