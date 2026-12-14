// Busca com filtro de streaming: só mostra o que está na assinatura escolhida, no Brasil (dados do TMDB/JustWatch).
import { test, expect } from '@playwright/test'
import { mockApp, login } from './helpers'

const results = [
  { id: 1, media_type: 'movie', title: 'Filme na Netflix', release_date: '2020-01-01', popularity: 30, poster_path: '/a.svg', genre_ids: [18] },
  { id: 2, media_type: 'tv', name: 'Série no Prime', first_air_date: '2021-01-01', popularity: 20, poster_path: '/b.svg', genre_ids: [18] },
  { id: 3, media_type: 'movie', title: 'Filme sem streaming', release_date: '2019-01-01', popularity: 10, poster_path: '/c.svg', genre_ids: [18] },
  { id: 9, media_type: 'person', name: 'Atriz Teste', profile_path: '/p.svg' },
]
const flat = { '/movie/1/watch/providers': [8], '/tv/2/watch/providers': [119, 8] }

test('filtra a busca por streaming e guarda o filtro no endereço', async ({ page }) => {
  const asked = []
  await mockApp(page, {
    tmdb: (path) => {
      if (path === '/search/multi') return { page: 1, total_pages: 1, results }
      if (path.endsWith('/watch/providers')) {
        asked.push(path)
        const ids = flat[path]
        return { id: 0, results: ids ? { BR: { flatrate: ids.map((provider_id) => ({ provider_id, provider_name: 'x', logo_path: '/l.svg' })) } } : {} }
      }
    },
  })
  await login(page, '/buscar?q=teste')
  await expect(page.getByText('Filme sem streaming')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Pessoas' })).toBeVisible()
  expect(asked).toHaveLength(0) // sem filtro, não consulta streaming

  await page.getByRole('button', { name: /^Filtros/ }).click()
  await page.getByLabel('Streaming').selectOption({ label: 'Prime Video' })
  await expect(page).toHaveURL(/stream=119/)
  await expect(page.getByText('Série no Prime')).toBeVisible()
  await expect(page.getByText('Filme na Netflix')).toHaveCount(0)
  await expect(page.getByText('Filme sem streaming')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Pessoas' })).toHaveCount(0)

  await page.getByLabel('Streaming').selectOption({ label: 'Netflix' })
  await expect(page.getByText('Filme na Netflix')).toBeVisible()
  await expect(page.getByText('Série no Prime')).toBeVisible()
  await expect(page.getByText('Filme sem streaming')).toHaveCount(0)

  await page.getByLabel('Streaming').selectOption({ label: 'Disney+' })
  await expect(page.getByText('com esses filtros')).toBeVisible()
})

test('ao abrir a busca, os streamings aparecem sem digitar e mostram os populares de cada um', async ({ page }) => {
  const asked = []
  await mockApp(page, {
    tmdb: (path, u) => {
      if (path === '/discover/movie' || path === '/discover/tv') {
        asked.push(`${path}?${u.searchParams}`)
        const mt = path.endsWith('movie') ? 'movie' : 'tv'
        const nome = mt === 'movie' ? 'Filme popular da Netflix' : 'Série popular da Netflix'
        return { page: 1, total_pages: 1, results: [{ id: mt === 'movie' ? 11 : 12, [mt === 'movie' ? 'title' : 'name']: nome, popularity: 50, poster_path: '/a.svg', genre_ids: [18] }] }
      }
    },
  })
  await login(page, '/buscar')
  await expect(page.getByRole('heading', { name: 'Por streaming' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Categorias' })).toBeVisible()
  expect(asked).toHaveLength(0) // nada é buscado até a pessoa escolher

  await page.getByRole('button', { name: 'Netflix' }).click()
  await expect(page).toHaveURL(/stream=8/)
  await expect(page.getByText('Filme popular da Netflix')).toBeVisible()
  await expect(page.getByText('Série popular da Netflix')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Categorias' })).toHaveCount(0)
  expect(asked.every((a) => /with_watch_providers=8/.test(a) && /watch_region=BR/.test(a) && /with_watch_monetization_types=flatrate/.test(a))).toBe(true)

  await page.getByRole('button', { name: 'Séries', exact: true }).click()
  await expect(page.getByText('Série popular da Netflix')).toBeVisible()
  await expect(page.getByText('Filme popular da Netflix')).toHaveCount(0)

  await page.getByRole('button', { name: 'Netflix' }).click() // tocar de novo desliga
  await expect(page).not.toHaveURL(/stream=/)
  await expect(page.getByRole('heading', { name: 'Categorias' })).toBeVisible()
})
