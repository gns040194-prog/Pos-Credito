// Transições entre telas: abrir desliza para a esquerda, voltar desliza ao contrário, abas esmaecem,
// a capa tocada se expande até o topo do título, e quem pediu menos movimento vê só um esmaecer curto.
import { test, expect } from '@playwright/test'
import { mockApp, login, title } from './helpers'

const filme = { id: 1, title: 'Filme Teste', poster_path: '/p.svg', genres: [], release_date: '2020-01-01' }

// anota cada transição pedida ao navegador: tipo e se a capa tocada estava marcada para "voar"
const spy = () => {
  window.__vt = []
  const orig = document.startViewTransition?.bind(document)
  if (orig) document.startViewTransition = (cb) => {
    window.__vt.push({ kind: document.documentElement.dataset.vt, capa: !!document.querySelector('img.poster[style*="poster"]') })
    return orig(cb)
  }
}

async function prepara(page) {
  await mockApp(page, { rows: [title('movie', 1, 'Filme Teste', 'assistindo')], tmdb: (p) => (p === '/movie/1' ? filme : undefined) })
  await page.addInitScript(spy)
  await login(page, '/lista')
  await expect(page.locator('.card', { hasText: 'Filme Teste' })).toBeVisible()
}

test('abre o título deslizando com a capa se expandindo, volta ao contrário e as abas esmaecem', async ({ page }) => {
  await prepara(page)
  await page.locator('.card', { hasText: 'Filme Teste' }).click()
  await expect(page.locator('.dhead h1')).toHaveText('Filme Teste')
  await page.goBack()
  await expect(page.locator('.card', { hasText: 'Filme Teste' })).toBeVisible()
  await page.locator('.bottomnav a', { hasText: 'Buscar' }).click()
  await expect(page).toHaveURL(/#\/buscar/)
  await expect.poll(() => page.evaluate(() => window.__vt)).toEqual([
    { kind: 'forward', capa: true }, { kind: 'back', capa: false }, { kind: 'tab', capa: false },
  ])
  // terminou: nada fica marcado
  await expect.poll(() => page.evaluate(() => [document.documentElement.dataset.vt, document.querySelectorAll('[style*="view-transition"]').length]))
    .toEqual([undefined, 0])
})

test('com "reduzir movimento" no celular, só esmaece (sem deslizar e sem a capa se expandir)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await prepara(page)
  await page.locator('.card', { hasText: 'Filme Teste' }).click()
  await expect(page.locator('.dhead h1')).toHaveText('Filme Teste')
  await page.goBack()
  await expect(page.locator('.card', { hasText: 'Filme Teste' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.__vt)).toEqual([{ kind: 'fade', capa: false }, { kind: 'fade', capa: false }])
})
