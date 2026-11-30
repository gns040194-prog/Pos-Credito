// Calendário: episódios das séries, estreias do "Quero assistir" e filtros
import { test, expect } from '@playwright/test'
import { mockApp, login, title, day } from './helpers'

test('calendário mostra episódios, estreias e filtra por tipo', async ({ page }) => {
  const { errors } = await mockApp(page, {
    rows: [title('tv', 10, 'Série Boa', 'assistindo'), title('movie', 20, 'Filme Esperado', 'quero')],
    tmdb: (p) => {
      if (p === '/tv/10') return { id: 10, name: 'Série Boa', next_episode_to_air: { air_date: day(2), season_number: 1 }, last_episode_to_air: null, seasons: [{ season_number: 1, air_date: day(-30) }], genres: [] }
      if (p === '/tv/10/season/1') return { episodes: [{ air_date: day(2), season_number: 1, episode_number: 4, name: 'O retorno' }] }
      if (p === '/movie/20') return { id: 20, title: 'Filme Esperado', release_date: day(10), release_dates: { results: [{ iso_3166_1: 'BR', release_dates: [{ type: 3, release_date: day(10) + 'T00:00:00.000Z' }] }] } }
    },
  })
  await login(page, '/calendario')
  await expect(page.locator('.calitem').first()).toBeVisible()
  await expect(page.locator('.cal')).toContainText('T1E4 · O retorno')
  await expect(page.locator('.cal')).toContainText('Estreia nos cinemas')
  await page.locator('.calf .chip', { hasText: 'Filmes' }).click()
  await expect(page.locator('.calitem')).toHaveCount(1)
  await expect(page.locator('.calitem')).toContainText('Filme Esperado')
  expect(errors).toEqual([])
})
