// Cena pós-créditos confirmada oficialmente (15/12/2026): Vingadores: Doutor Destino tem 2 cenas. A 2ª era só das salas Infinity Vision; em 21/12/2026 a Disney liberou para as outras.
// Vale mais que as etiquetas do TMDB e os votos. Sem spoiler: só quantas e a condição da sala.
import { test, expect } from '@playwright/test'
import { mockApp } from './helpers'

const DESTINO = { id: 1003596, title: 'Vingadores: Doutor Destino', media_type: 'movie', release_date: '2026-12-16', runtime: 150, poster_path: '/p.svg',
  backdrop_path: '/b.svg', genres: [{ id: 28 }], overview: 'Sinopse.', vote_average: 0, vote_count: 0,
  credits: { cast: [], crew: [] }, videos: { results: [] }, keywords: { keywords: [] },
  release_dates: { results: [{ iso_3166_1: 'BR', release_dates: [{ type: 3, certification: '12', release_date: '2026-12-16T00:00:00.000Z' }] }] } }
const OUTRO = { ...DESTINO, id: 77, title: 'Outro Filme' }
const tmdb = (p) => (p === '/movie/1003596' ? DESTINO : p === '/movie/77' ? OUTRO : undefined)

test('Doutor Destino: 2 cenas pós-créditos, com aviso de que a 2ª pode faltar em algumas salas, mesmo sem etiqueta e com votos de 1 cena', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb, db: { scene_stats: { sim: 2, nao: 0, qtd: 1, meu: null } } })
  await page.goto('/#/t/movie/1003596')
  await expect(page.locator('.dhead h1')).toHaveText('Vingadores: Doutor Destino')
  await expect(page.locator('.dpills .scene')).toHaveText(/^\s*Tem 2 cenas pós-créditos/)
  await expect(page.locator('.dpills .scenenote')).toHaveText('A 2ª pode faltar em algumas salas')
  await expect(page.locator('.scenerow')).toHaveCount(0)
  // as duas pílulas cabem na tela do celular sem passar da borda
  const w = page.viewportSize().width
  for (const el of await page.locator('.dpills > *').all()) expect((await el.boundingBox()).x + (await el.boundingBox()).width).toBeLessThanOrEqual(w)
  expect(errors).toEqual([])
})

test('outros filmes não ganham o aviso da sala Infinity Vision', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb })
  await page.goto('/#/t/movie/77')
  await expect(page.locator('.dhead h1')).toHaveText('Outro Filme')
  await expect(page.locator('.scenerow .scene')).toBeVisible()
  await expect(page.locator('.scenenote')).toHaveCount(0)
  expect(errors).toEqual([])
})
