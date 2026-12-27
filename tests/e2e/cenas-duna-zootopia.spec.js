// Cadastro conferido pelo dono do app (sem spoiler: só tem ou não tem e quantas):
// Duna: Parte Três não tem cena no meio nem depois dos créditos; Zootopia 2 tem 1 cena pós-créditos.
// Vale mais que as etiquetas do TMDB e os votos, e não pergunta "quantas cenas tinha?" para quem viu.
import { test, expect } from '@playwright/test'
import { mockApp, title, day } from './helpers'

const base = (id, name) => ({ id, title: name, media_type: 'movie', release_date: day(-1), runtime: 150, poster_path: '/p.svg',
  backdrop_path: '/b.svg', genres: [{ id: 878 }], overview: 'Sinopse.', vote_average: 0, vote_count: 0,
  credits: { cast: [], crew: [] }, videos: { results: [] }, keywords: { keywords: [] },
  release_dates: { results: [{ iso_3166_1: 'BR', release_dates: [{ type: 3, certification: '14', release_date: `${day(-1)}T00:00:00.000Z` }] }] } })
// etiqueta do TMDB dizendo "tem cena" de propósito: o cadastro confirmado ganha dela
const DUNA = { ...base(1170608, 'Duna: Parte Três'), keywords: { keywords: [{ id: 179430, name: 'aftercreditsstinger' }] } }
const ZOO = base(1084242, 'Zootopia 2')
const tmdb = (p) => (p === '/movie/1170608' ? DUNA : p === '/movie/1084242' ? ZOO : undefined)

test('Duna: Parte Três mostra "Sem cena pós-créditos", mesmo com etiqueta e votos dizendo o contrário', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb, rows: [title('movie', 1170608, 'Duna: Parte Três', 'assistido')], db: { scene_stats: { sim: 2, nao: 0, qtd: 1, meu: null } } })
  await page.goto('/#/t/movie/1170608')
  await expect(page.locator('.dhead h1')).toHaveText('Duna: Parte Três')
  await expect(page.locator('.scenerow .scene')).toHaveText(/^Sem cena pós-créditos/)
  await expect(page.locator('.dpills .scene')).toHaveCount(0)
  await expect(page.getByText(/viu o filme\? Conte/)).toHaveCount(0)
  await expect(page.locator('.sceneask')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('Zootopia 2 mostra "Tem 1 cena pós-créditos" no topo, sem etiqueta nem votos', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb, rows: [title('movie', 1084242, 'Zootopia 2', 'assistido')] })
  await page.goto('/#/t/movie/1084242')
  await expect(page.locator('.dhead h1')).toHaveText('Zootopia 2')
  await expect(page.locator('.dpills .scene')).toHaveText(/^\s*Tem 1 cena pós-créditos/)
  await expect(page.locator('.scenenote')).toHaveCount(0)
  await expect(page.locator('.scenerow')).toHaveCount(0)
  await expect(page.locator('.sceneask')).toHaveCount(0)
  expect(errors).toEqual([])
})
