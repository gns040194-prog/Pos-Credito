// Bolha a partir de 3 notas (22/12/2026, pedido do Gui): a linha "Bem avaliados pela sua bolha" e a nota média
// da bolha na tela do título aparecem quando 3 pessoas da bolha deram nota (antes eram 4).
// O limite mora no banco (bubble_top e bubble_stats); aqui os dados são simulados, então o teste confere
// os scripts SQL, os textos do app e que a tela mostra o que o banco manda com 3 notas.
import { readFileSync } from 'node:fs'
import { test, expect } from '@playwright/test'
import { mockApp, login, title, day } from './helpers'

const sql = (f) => readFileSync(new URL(`../../supabase/${f}`, import.meta.url), 'utf8')
const line = (txt, fn) => txt.split('\n').find((l) => l.startsWith(`create or replace function public.${fn}(`))

test('scripts do banco: linha da bolha e nota média pedem 3 notas, não 4', () => {
  const novo = sql('bolha-3-notas.sql').trim().split('\n')
  expect(novo).toHaveLength(2) // um comando completo por linha
  for (const [arq, fn, trecho] of [
    ['bolha-3-notas.sql', 'bubble_stats', 'where rating is not null) >= 3 then'],
    ['bolha-3-notas.sql', 'bubble_top', 'having count(*) >= 3 and sum(w.w) > 0'],
    ['bolha.sql', 'bubble_stats', 'where rating is not null) >= 3 then'],
    ['bolha.sql', 'bubble_top', 'having count(*) >= 3 order'],
    ['bolha-gosto.sql', 'bubble_top', 'having count(*) >= 3 and sum(w.w) > 0'],
  ]) {
    const l = line(sql(arq), fn)
    expect(l, `${fn} em ${arq}`).toContain(trecho)
    expect(l, `${fn} em ${arq}`).not.toMatch(/(is not null\)|count\(\*\)) >= 4/)
  }
  // o script novo só troca o limite: o resto das funções é igual ao que está no ar
  const igual = (a, b) => expect(a.replace(/>= 3/g, '>= N')).toBe(b.replace(/>= 3/g, '>= N'))
  igual(line(sql('bolha-3-notas.sql'), 'bubble_stats'), line(sql('bolha.sql'), 'bubble_stats'))
  igual(line(sql('bolha-3-notas.sql'), 'bubble_top'), line(sql('bolha-gosto.sql'), 'bubble_top'))
})

test('Início: título com 3 notas da bolha entra em "Bem avaliados pela sua bolha"', async ({ page }) => {
  const top = [{ media_type: 'movie', tmdb_id: 10, title: 'Filme da Bolha', poster_path: '/p.svg', avg_rating: 4, n: 3, reason: 'bolha', genre_id: null, anime: false }]
  const { errors } = await mockApp(page, { rows: [title('movie', 1, 'Já vi', 'assistido', { rating: 4 })], db: { bubble_top: top } })
  await login(page)
  const row = page.locator('.row', { has: page.locator('h2', { hasText: 'Bem avaliados pela sua bolha' }) })
  await expect(row).toContainText('Filme da Bolha')
  await expect(row).toContainText('★ 4,0')
  expect(errors).toEqual([])
})

test('tela do título: nota média da bolha aparece com 3 avaliações', async ({ page }) => {
  const filme = { id: 10, title: 'Filme da Bolha', media_type: 'movie', release_date: day(-30), runtime: 100, poster_path: '/p.svg',
    backdrop_path: '/b.svg', genres: [{ id: 18 }], overview: 'Sinopse.', vote_average: 0, vote_count: 0,
    credits: { cast: [], crew: [] }, videos: { results: [] }, keywords: { keywords: [] }, release_dates: { results: [] } }
  const { errors } = await mockApp(page, {
    tmdb: (p) => (p === '/movie/10' ? filme : undefined),
    rows: [title('movie', 1, 'Já vi', 'assistido', { rating: 4 })],
    db: { bubble_stats: { size: 4, watched: 3, rated: 3, avg: 4 } },
  })
  await login(page, '/t/movie/10')
  await expect(page.locator('.dhead h1')).toHaveText('Filme da Bolha')
  await expect(page.locator('.bline')).toContainText('Bolha: 3')
  await expect(page.locator('.bline')).toContainText('★ 4,0')
  expect(errors).toEqual([])
})

test('textos do app dizem "3 ou mais avaliações"', async ({ page }) => {
  const { errors } = await mockApp(page, { db: { bubble_info: { size: 3, direct: [] } } })
  await login(page, '/juntos')
  await expect(page.getByText('a nota média quando houver 3 ou mais avaliações')).toBeVisible()
  await expect(page.getByText(/4 ou mais avaliações/)).toHaveCount(0)
  const rec = readFileSync(new URL('../../src/pages/Recommendation.jsx', import.meta.url), 'utf8')
  expect(rec).toContain('quando houver 3 ou mais avaliações')
  expect(rec).not.toContain('4 ou mais avaliações')
  expect(errors).toEqual([])
})
