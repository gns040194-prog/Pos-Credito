// Tela do título nova (15/12/2026): sem a capa no topo, imagem de fundo com o nome grande por cima,
// selos em pílula, botões de status com a marcação deslizando e animações de abrir. Só reorganização do que já existia.
import { test, expect } from '@playwright/test'
import { mockApp, login, title, day } from './helpers'

const movie = (id, name, extra = {}) => ({ id, title: name, media_type: 'movie', release_date: '2025-12-04', runtime: 118, poster_path: `/p${id}.svg`,
  backdrop_path: `/b${id}.svg`, genres: [{ id: 18 }, { id: 53 }], overview: 'Sinopse.', vote_average: 7.4, vote_count: 1284,
  credits: { cast: [], crew: [{ id: 50, job: 'Director', name: 'Marta Leal' }] }, videos: { results: [] }, keywords: { keywords: [] },
  release_dates: { results: [{ iso_3166_1: 'BR', release_dates: [{ type: 3, certification: '14', release_date: '2025-12-04T00:00:00.000Z' }] }] }, ...extra })
const FILME = movie(1, 'Farol de Inverno', { keywords: { keywords: [{ id: 179431, name: 'aftercreditsstinger' }] } })
const SEM_FUNDO = movie(2, 'Sem Fundo', { backdrop_path: null })
const SERIE = { id: 3, name: 'Corredor 9', media_type: 'tv', first_air_date: '2022-03-01', poster_path: '/p3.svg', backdrop_path: '/b3.svg', genres: [{ id: 9648 }],
  number_of_seasons: 2, number_of_episodes: 16, status: 'Canceled', vote_average: 8.1, vote_count: 3920, overview: 'Sinopse.', credits: { cast: [], crew: [] },
  seasons: [{ id: 31, season_number: 1, name: 'Temporada 1', episode_count: 8, poster_path: null }, { id: 32, season_number: 2, name: 'Temporada 2', episode_count: 8, poster_path: null }],
  keywords: { results: [] }, last_air_date: day(-200) }
const ALTA = Array.from({ length: 6 }, (_, i) => movie(10 + i, `Em Alta ${i + 1}`))

const tmdb = (p) => {
  if (p === '/movie/1') return FILME
  if (p === '/movie/2') return SEM_FUNDO
  if (p === '/tv/3') return SERIE
  if (p === '/trending/all/week') return { page: 1, total_pages: 1, results: ALTA }
  if (p === '/search/multi' || p === '/search/movie' || p === '/search/tv') return { page: 1, total_pages: 1, results: [FILME] }
  return undefined
}

test('filme: sem a capa, imagem de fundo no topo, nome grande, selos e linhas de informação', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb })
  await page.goto('/#/t/movie/1')
  await expect(page.locator('.dhead h1')).toHaveText('Farol de Inverno')
  // a capa saiu do topo; a imagem de fundo aparece inteira
  await expect(page.locator('.dhead img')).toHaveCount(0)
  await expect(page.locator('.hero .herobg:not(.blur)')).toHaveAttribute('style', /\/w780\/b1\.svg/)
  // selo da cena pós-créditos acima do nome; sem a pílula "Nos cinemas" (o quadro dos cinemas já existe mais abaixo)
  await expect(page.locator('.dpills .scene')).toHaveText(/Tem 1 cena pós-créditos/)
  await expect(page.locator('.dpills')).not.toContainText('Nos cinemas')
  const [pill, h1] = [await page.locator('.dpills').boundingBox(), await page.locator('.dhead h1').boundingBox()]
  expect(pill.y).toBeLessThan(h1.y)
  // uma linha com tipo, ano, duração, classificação e gêneros; outra com a nota do TMDB
  await expect(page.locator('.dmeta')).toHaveText(/Filme · 2025 · 1h58\s*14\s*Drama, Suspense/)
  await expect(page.locator('.dmeta .cert.c-14')).toBeVisible()
  await expect(page.locator('.drates')).toContainText('TMDB ★ 7,4 (1.284 votos)')
  // título grande (34 px no celular) e o texto todo usa a largura da tela
  expect(await page.locator('.dhead h1').evaluate((e) => getComputedStyle(e).fontSize)).toBe('34px')
  expect(h1.width).toBeGreaterThan(300)
  // direção e estreia logo abaixo dos botões de status
  const credits = page.locator('.certrow')
  await expect(credits).toContainText('Direção: Marta Leal')
  await expect(credits).toContainText('Estreou no Brasil em 04/12/2025')
  expect((await credits.boundingBox()).y).toBeGreaterThan((await page.locator('.statusgrid').boundingBox()).y)
  // botões de status maiores (44 px)
  expect(Math.round((await page.locator('.statusgrid .chip').first().boundingBox()).height)).toBeGreaterThanOrEqual(44)
  expect(errors).toEqual([])
})

test('série: a situação vira pílula sobre a imagem e os quatro botões continuam', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb })
  await page.goto('/#/t/tv/3')
  await expect(page.locator('.dhead h1')).toHaveText('Corredor 9')
  await expect(page.locator('.dpills .tvstatus.s-Canceled')).toHaveText('Cancelada')
  await expect(page.locator('.dmeta')).toHaveText(/Série · 2022 · 2 temporadas/)
  await expect(page.locator('.statusgrid .chip')).toHaveCount(4)
  await expect(page.locator('.certrow')).toHaveCount(0) // série não tem linha de direção/estreia (como antes)
  // série e anime não mostram cena pós-créditos (pedido do Gui, 15/12/2026)
  await expect(page.locator('.scene')).toHaveCount(0)
  await expect(page.locator('.scenerow, .sceneask')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('sem imagem de fundo, o topo usa a capa ampliada e desfocada', async ({ page }) => {
  await mockApp(page, { tmdb })
  await page.goto('/#/t/movie/2')
  await expect(page.locator('.dhead h1')).toHaveText('Sem Fundo')
  await expect(page.locator('.hero .herobg.blur')).toHaveAttribute('style', /\/w342\/p2\.svg/)
})

test('a marcação dos botões de status desliza até o escolhido e some ao desmarcar', async ({ page }) => {
  // o título já está na lista (o banco simulado só atualiza linhas que existem)
  const { errors } = await mockApp(page, { tmdb, rows: [title('movie', 1, 'Farol de Inverno', 'quero')] })
  await login(page, '/t/movie/1')
  const slide = page.locator('.statusgrid > .slide')
  const btn = (name) => page.locator('.statusgrid').getByRole('button', { name })
  const over = async (name) => {
    const [s, b] = [await slide.boundingBox(), await btn(name).boundingBox()]
    return Math.abs(s.x - b.x) < 2 && Math.abs(s.y - b.y) < 2 && Math.abs(s.width - b.width) < 2
  }
  await expect(btn('Quero assistir')).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => over('Quero assistir')).toBe(true)
  await expect(slide).toHaveCSS('opacity', '1')
  await btn('Já vi').click()
  await expect(btn('Já vi')).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => over('Já vi')).toBe(true)
  await expect(slide).toHaveCSS('opacity', '1')
  await btn('Já vi').click() // desmarca
  await expect(btn('Já vi')).toHaveAttribute('aria-pressed', 'false')
  await expect(slide).toHaveCSS('opacity', '0')
  expect(errors).toEqual([])
})

test('filme sem informação de cena: nada no topo, uma linha discreta abaixo dos botões', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb })
  await page.goto('/#/t/movie/2')
  await expect(page.locator('.dhead h1')).toHaveText('Sem Fundo')
  const row = page.locator('.scenerow .scene')
  await expect(row).toHaveText('Ainda não sabemos, viu o filme? Conte')
  await expect(page.locator('.dhead .scene')).toHaveCount(0)
  const [grid, linha] = [await page.locator('.statusgrid').boundingBox(), await row.boundingBox()]
  expect(linha.y).toBeGreaterThan(grid.y + grid.height - 1)
  expect(await row.evaluate((e) => [getComputedStyle(e).fontSize, getComputedStyle(e).fontWeight])).toEqual(['13px', '500'])
  expect(errors).toEqual([])
})

test('Busca: a marcação do filtro de tipo desliza até Filmes', async ({ page }) => {
  await mockApp(page, { tmdb })
  await page.goto('/#/buscar?q=farol')
  const group = page.locator('.chips.slider').first()
  const slide = group.locator('> .slide')
  await expect(group.getByRole('button', { name: 'Todos' })).toHaveAttribute('aria-pressed', 'true')
  await group.getByRole('button', { name: 'Filmes' }).click()
  await expect(group.getByRole('button', { name: 'Filmes' })).toHaveAttribute('aria-pressed', 'true')
  // a marca vai para o offsetLeft do botão (inteiro, em src/slide.js), mas o x medido dos dois é fracionário:
  // alinhado de verdade sobra menos de 1px — exigir o zero exato quebrava por -0 (arredondar -0,3 dá -0, que não é 0 para o toBe)
  await expect.poll(async () => {
    const [s, b] = [await slide.boundingBox(), await group.getByRole('button', { name: 'Filmes' }).boundingBox()]
    return Math.abs(s.x - b.x)
  }).toBeLessThan(1)
})

test('Início: capas em cascata só na primeira abertura', async ({ page }) => {
  await mockApp(page, { tmdb })
  await page.goto('/')
  await expect(page.locator('.page.home')).toHaveClass(/cascade/)
  const card = page.locator('section.row').first().locator('.hscroll > *').nth(2)
  await expect(card).toBeVisible()
  await expect.poll(() => card.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDelay])).toEqual(['casc', '0.1s'])
  await page.locator('.bottomnav a', { hasText: 'Buscar' }).click()
  await expect(page).toHaveURL(/#\/buscar/)
  await page.locator('.bottomnav a', { hasText: 'Início' }).click()
  await expect(page.locator('.page.home')).toBeVisible()
  await expect(page.locator('.page.home')).not.toHaveClass(/cascade/)
})

test('com "reduzir movimento", a cascata vira um esmaecer curto', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await mockApp(page, { tmdb })
  await page.goto('/')
  const card = page.locator('section.row').first().locator('.hscroll > *').first()
  await expect(card).toBeVisible()
  // as capas chegam depois dos espaços de carregamento: confere no cartão que ficou na tela
  await expect.poll(() => card.evaluate((e) => getComputedStyle(e).animationName)).toBe('fade')
})

test('ao abrir o título, a capa tocada se expande até o topo novo', async ({ page }) => {
  await mockApp(page, { tmdb, rows: [title('movie', 1, 'Farol de Inverno', 'assistindo')] })
  await page.addInitScript(() => {
    window.__alvo = []
    const orig = document.startViewTransition?.bind(document)
    if (orig) document.startViewTransition = (cb) => orig(() => { const r = cb(); window.__alvo.push(document.querySelector('.details .hero')?.style.viewTransitionName || ''); return r })
  })
  await login(page, '/lista')
  await page.locator('.card', { hasText: 'Farol de Inverno' }).click()
  await expect(page.locator('.dhead h1')).toHaveText('Farol de Inverno')
  await expect.poll(() => page.evaluate(() => window.__alvo)).toEqual(['poster'])
  // terminou: nada fica marcado
  await expect.poll(() => page.evaluate(() => document.querySelectorAll('[style*="view-transition"]').length)).toBe(0)
})

test('computador: topo largo, título maior e as duas colunas de sempre', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await mockApp(page, { tmdb })
  await page.goto('/#/t/movie/1')
  await expect(page.locator('.dhead h1')).toHaveText('Farol de Inverno')
  expect(await page.locator('.dhead h1').evaluate((e) => getComputedStyle(e).fontSize)).toBe('52px')
  expect(Math.round((await page.locator('.hero').boundingBox()).width)).toBe(1280)
  await expect(page.locator('.hero .herobg:not(.blur)')).toHaveAttribute('style', /\/w1280\/b1\.svg/)
  const [a, b] = [await page.locator('.dmine').boundingBox(), await page.locator('.dinfo').boundingBox()]
  expect(b.x).toBeGreaterThan(a.x + a.width - 1)
  // a coluna da direita não fica escondida atrás da imagem do topo
  const topo = await page.locator('.dinfo > *').first().evaluate((e) => {
    const r = e.getBoundingClientRect()
    return e.contains(document.elementFromPoint(r.x + 20, r.y + 8))
  })
  expect(topo).toBe(true)
})
