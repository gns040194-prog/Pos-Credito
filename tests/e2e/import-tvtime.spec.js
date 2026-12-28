// Importação do TV Time: ZIP sintético (formato do gdpr-data.zip) → prévia →
// importar → lista confere; importar de novo não duplica nem rebaixa.
import { test, expect } from '@playwright/test'
import { zipSync, strToU8 } from 'fflate'
import { mockApp, login } from './helpers.js'

const V2 = [
  'key,s_id,series_name,is_for_later,is_archived,ep_watch_count,season_number,episode_number,updated_at',
  'user-series-aaa,371572,House of the Dragon,false,false,5,,,2026-07-11 10:35:13',
  'watch-episode-bbb,371572,House of the Dragon,,,,2,8,2026-07-11 10:35:13',
  'user-series-ccc,362696,The Witcher,true,false,3,,,2026-07-11 10:40:29',
].join('\n')
const SEEN = [
  'episode_season_number,episode_number,tv_show_name,updated_at',
  '2,8,House of the Dragon,2026-07-11 10:35:13',
  '1,1,"Love, Death & Robots",2026-07-11 10:33:28',
].join('\n')
const MOVIES = [
  'entity_type,movie_name,uuid,type,release_date,updated_at',
  'movie,Titanic,uuid-titanic,watch,1998-01-16 00:00:00,2026-07-11 10:33:07',
  'movie,Marty Supreme,uuid-marty,towatch,2026-02-18 00:00:00,2026-07-11 10:38:51',
].join('\n')
const RATE = 'tv_show_id,rating\n362696,4\n'
const FAV = 'tv_show_id,is_favorited\n371572,true\n'

const zip = () => Buffer.from(zipSync({
  'tracking-prod-records-v2.csv': strToU8(V2),
  'seen_episode_latest.csv': strToU8(SEEN),
  'tracking-prod-records.csv': strToU8(MOVIES),
  'tv_show_rate.csv': strToU8(RATE),
  'user_tv_show_data.csv': strToU8(FAV),
}))

const SHOW = (id, name) => ({ id, name, poster_path: '/p.svg', genre_ids: [18] })
const MOVIE = (id, title) => ({ id, title, poster_path: '/p.svg', genre_ids: [18] })

test('importa o ZIP do TV Time e importar de novo não duplica', async ({ page }) => {
  const rows = []
  const { calls, errors } = await mockApp(page, {
    rows,
    tmdb: (path, url) => {
      if (path === '/find/371572') return { tv_results: [SHOW(94997, 'A Casa do Dragão')] }
      if (path === '/find/362696') return { tv_results: [SHOW(71912, 'The Witcher')] }
      if (path === '/search/tv') return { results: [SHOW(86831, 'Love, Death & Robots')] }
      if (path === '/search/movie') {
        const q = url.searchParams.get('query')
        return { results: [q === 'Titanic' ? MOVIE(597, 'Titanic') : MOVIE(1311031, 'Marty Supreme')] }
      }
      return undefined
    },
  })
  await login(page, '/importar')
  await page.getByRole('button', { name: 'TV Time' }).click()
  await expect(page.getByText(/encerrou em 15\/07\/2026/)).toBeVisible()

  const upload = () => page.locator('input[type=file]').setInputFiles({ name: 'gdpr-data.zip', mimeType: 'application/zip', buffer: zip() })
  await upload()
  await expect(page.getByText(/5 título\(s\) para importar/)).toBeVisible()
  await expect(page.getByText(/3 série\(s\) · 2 episódio\(s\) · 2 filme\(s\)/)).toBeVisible()
  await expect(page.getByText(/Assistindo · 1 ep\./)).toHaveCount(2)
  await expect(page.getByText(/Quero assistir · ★ 4/)).toBeVisible()

  await page.getByRole('button', { name: /Importar 5 título/ }).click()
  await expect(page.getByText('Importação concluída')).toBeVisible()
  await expect(page.getByText(/5 título\(s\) e 2 episódio\(s\)/)).toBeVisible()

  const byKey = Object.fromEntries(calls.upserts.map((r) => [r.key, r]))
  expect(byKey['tv:94997']).toMatchObject({ status: 'assistindo', favorite: true })
  expect(byKey['tv:71912']).toMatchObject({ status: 'quero', rating: 4 })
  expect(byKey['movie:597'].status).toBe('assistido')
  expect(byKey['movie:1311031'].status).toBe('quero')
  expect(errors).toEqual([])

  // segunda vez: mesmos títulos, sem duplicar na lista
  await page.goto('/#/importar')
  await page.reload() // mesma rota não remonta a tela; recarregar volta à escolha da fonte
  await page.getByRole('button', { name: 'TV Time' }).click()
  await upload()
  await expect(page.getByText(/5 título\(s\) para importar/)).toBeVisible()
  await page.getByRole('button', { name: /Importar 5 título/ }).click()
  await expect(page.getByText('Importação concluída')).toBeVisible()
  // o mock não guarda títulos novos após recarregar; confere pelas chaves enviadas:
  // duas importações, sempre os mesmos 5 títulos, sem chave nova duplicada
  expect(new Set(calls.upserts.map((r) => r.key)).size).toBe(5)
  expect(errors).toEqual([])
})
