// Ajustes médios do relatório do site (M1, M3 a M7): reorganização e qualidade do que já existe, sem funcionalidade nova.
// O M2 (marcar títulos antes de criar conta) é funcionalidade nova e ficou de fora.
import { test, expect } from '@playwright/test'
import { mockApp, login, semAvisoTestadores } from './helpers'

const movie = (id, title, extra = {}) => ({ id, title, original_title: title, original_language: 'en', media_type: 'movie', release_date: '2024-05-10', poster_path: `/p${id}.svg`, ...extra })
const show = (id, name, extra = {}) => ({ id, name, original_name: name, original_language: 'en', media_type: 'tv', first_air_date: '2024-05-10', poster_path: `/s${id}.svg`, genre_ids: [18], ...extra })
const many = (from, label, make) => Array.from({ length: 6 }, (_, i) => make(from + i, `${label} ${i + 1}`))
const page1 = (results) => ({ page: 1, total_pages: 1, results })

// Uma lista diferente para cada fileira (cada uma com capas, para ter altura e dar para rolar)
function lists(extra = {}) {
  return (p, u) => {
    const q = (k) => u.searchParams.get(k)
    if (p === '/trending/all/week') return page1(extra.alta || many(100, 'Alta', movie))
    if (p === '/movie/now_playing') return page1(extra.cinema || many(200, 'Cinema', movie))
    if (p === '/discover/movie' && q('with_release_type')) return page1(extra.lancFilmes || many(300, 'Lançamento', movie))
    if (p === '/discover/movie') return page1(extra.filmes || many(400, 'Popular', movie))
    if (p === '/discover/tv' && q('with_original_language') === 'ja') return page1(extra.animes || many(500, 'Anime', show))
    if (p === '/discover/tv' && q('air_date.gte')) return page1(extra.lancSeries || many(600, 'Episódio Novo', show))
    if (p === '/discover/tv') return page1(extra.series || many(700, 'Série Popular', show))
    return extra.other?.(p, u)
  }
}
const rowOf = (page, name) => page.locator('section.row', { has: page.getByRole('heading', { name, exact: true }) })
async function scrollToEnd(page) {
  for (let i = 0; i < 8; i++) {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await page.waitForTimeout(150)
  }
}

test('M1: "Séries com episódios novos" e "Filmes em lançamento" sem talk show, novela, reality ou título sem tradução', async ({ page }) => {
  const asked = []
  await mockApp(page, { tmdb: (p, u) => { if (p.startsWith('/discover')) asked.push(u.search); return lists({
    lancSeries: [show(601, 'Série Boa'), show(602, 'Talk Show da Noite', { genre_ids: [10767] }), show(603, 'Novela Inglesa', { genre_ids: [18, 10766] }),
      show(604, 'Reality de Competição', { genre_ids: [10764] }), show(605, 'Jornal das Oito', { genre_ids: [10763] })],
    lancFilmes: [movie(301, 'Filme Dublado'), movie(302, 'Kara Sevda', { original_language: 'tr' }), movie(303, 'Amor de Verão', { original_title: 'Yaz Aşkı', original_language: 'tr' })],
  })(p, u) } })
  await page.goto('/')
  await scrollToEnd(page)
  await expect(rowOf(page, 'Séries com episódios novos').locator('.cardtitle')).toHaveText(['Série Boa'])
  await expect(rowOf(page, 'Filmes em lançamento').locator('.cardtitle')).toHaveText(['Filme Dublado', 'Amor de Verão'])
  // os pedidos já saem filtrados para o Brasil
  expect(asked.some((s) => s.includes('with_release_type=2%7C3') && s.includes('region=BR'))).toBe(true)
  expect(asked.some((s) => s.includes('air_date.gte') && s.includes('watch_region=BR') && /without_genres=[^&]*10767/.test(s))).toBe(true)
})

test('M1: o mesmo título aparece numa fileira só (a primeira de cima para baixo)', async ({ page }) => {
  const dup = movie(999, 'Doutor Repetido')
  const { errors } = await mockApp(page, { tmdb: lists({
    alta: [dup, ...many(100, 'Alta', movie)], cinema: [...many(200, 'Cinema', movie), dup], filmes: [dup, ...many(400, 'Popular', movie)],
  }) })
  await page.goto('/')
  await scrollToEnd(page)
  await expect(rowOf(page, 'Filmes populares').locator('.cardtitle').first()).toHaveText('Popular 1')
  await expect(page.locator('.cardtitle', { hasText: 'Doutor Repetido' })).toHaveCount(1)
  await expect(rowOf(page, 'Em alta na semana').locator('.cardtitle', { hasText: 'Doutor Repetido' })).toHaveCount(1)
  expect(errors).toEqual([])
})

test('M5: as fileiras de baixo só buscam capas quando a pessoa rola até perto delas', async ({ page }) => {
  let animes = 0
  await mockApp(page, { tmdb: (p, u) => { if (p === '/discover/tv' && u.searchParams.get('with_original_language') === 'ja') animes++; return lists()(p, u) } })
  await page.goto('/')
  await expect(rowOf(page, 'Em alta na semana').locator('.cardtitle').first()).toBeVisible()
  await page.waitForTimeout(500)
  expect(animes).toBe(0)
  await scrollToEnd(page)
  await expect(rowOf(page, 'Animes populares').locator('.cardtitle').first()).toHaveText('Anime 1')
  expect(animes).toBe(1)
})

const wikiPage = (dub) => `{{Infobox Filme\n| ano = 2024\n}}\n{| class="wikitable"\n! Personagem !! Original !! Dublador\n|-\n| Herói || X || [[${dub}]]\n|}`
const wiki = (name) => (u) => {
  if (u.searchParams.get('prop') === 'pageimages') return { query: { pages: [] } }
  const titles = (u.searchParams.get('titles') || '').split('|')
  return { query: { pages: titles.map((t) => (t === name ? { title: t, revisions: [{ slots: { main: { content: wikiPage('Wendel Bezerra') } } }] } : { title: t, missing: true })) } }
}
const providers = { results: { BR: { flatrate: [{ provider_id: 8, provider_name: 'Netflix', logo_path: '/n.svg' }] } } }
const cast = { cast: [{ id: 5, credit_id: 'c5', name: 'Ator Original', character: 'Herói', profile_path: null }], crew: [] }

test('M3: na página do filme e da série, Onde assistir vem antes da Dublagem, e a Dublagem antes do Elenco', async ({ page }) => {
  await mockApp(page, {
    tmdb: (p) => {
      if (p === '/movie/7') return { ...movie(7, 'Filme Sete'), overview: 'Sinopse.', runtime: 100, genres: [], credits: cast, 'watch/providers': providers, release_dates: { results: [] }, videos: { results: [] }, keywords: { keywords: [] } }
      if (p === '/tv/8') return { ...show(8, 'Série Oito'), overview: 'Sinopse.', genres: [], seasons: [], number_of_episodes: 10, credits: cast, 'watch/providers': providers, keywords: { results: [] } }
    },
    wiki: (u) => wiki(u.searchParams.get('titles')?.includes('Série Oito') ? 'Série Oito' : 'Filme Sete')(u),
  })
  const order = () => page.locator('.dbody h2').allTextContents()
  await page.goto('/#/t/movie/7')
  await expect(page.locator('.dhead h1')).toHaveText('Filme Sete')
  await expect(page.getByRole('heading', { name: 'Dublagem brasileira' })).toBeVisible({ timeout: 15_000 })
  let h = await order()
  expect(h.indexOf('Onde assistir no Brasil')).toBeGreaterThanOrEqual(0)
  expect(h.indexOf('Onde assistir no Brasil')).toBeLessThan(h.indexOf('Dublagem brasileira'))
  expect(h.indexOf('Dublagem brasileira')).toBeLessThan(h.indexOf('Elenco'))
  await page.goto('/#/t/tv/8')
  await expect(page.locator('.dhead h1')).toHaveText('Série Oito')
  await expect(page.getByRole('heading', { name: 'Episódios' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Onde assistir no Brasil' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Dublagem brasileira' })).toBeVisible({ timeout: 15_000 })
  h = await order()
  expect(h.indexOf('Onde assistir no Brasil')).toBeLessThan(h.indexOf('Episódios'))
  expect(h.indexOf('Dublagem brasileira')).toBeLessThan(h.indexOf('Elenco'))
})

test('M4: a Busca mostra só Todos, Filmes, Séries e Animes; o resto fica em "Filtros"', async ({ page }) => {
  await mockApp(page, { tmdb: (p) => (p === '/search/multi' ? page1([movie(1, 'Achado')]) : undefined) })
  await page.goto('/#/buscar?q=teste')
  await expect(page.getByText('Achado')).toBeVisible()
  for (const name of ['Todos', 'Filmes', 'Séries', 'Animes']) await expect(page.getByRole('button', { name, exact: true })).toBeVisible()
  const btn = page.getByRole('button', { name: /^Filtros/ })
  await expect(btn).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByRole('button', { name: 'Todas as categorias' })).toHaveCount(0)
  await expect(page.getByLabel('Streaming')).toHaveCount(0)
  await btn.click()
  await expect(page.getByRole('button', { name: 'Todas as categorias' })).toBeVisible()
  await page.getByLabel('Época').selectOption({ index: 1 })
  await expect(page).toHaveURL(/decada=/)
  await expect(btn).toHaveText(/Filtros \(1\)/)
  // voltando à busca com filtro escolhido, os filtros já aparecem abertos
  await page.reload()
  await expect(page.getByLabel('Época')).toBeVisible()
  await page.getByRole('button', { name: 'Limpar filtros' }).click()
  await expect(page).not.toHaveURL(/decada=/)
  await expect(page.getByRole('button', { name: /^Filtros/ })).toHaveText(/^Filtros ▴$/)
})

test('M5: campos de formulário com letra de 16 px (o iPhone não dá zoom) e desfoque com prefixo do Safari', async ({ page }) => {
  await mockApp(page, { tmdb: (p) => (p === '/search/multi' ? page1([movie(1, 'Achado')]) : undefined) })
  await page.goto('/#/buscar?q=teste&decada=2010')
  expect(await page.getByLabel('Época').evaluate((e) => getComputedStyle(e).fontSize)).toBe('16px')
  expect(await page.locator('.searchbox').evaluate((e) => getComputedStyle(e).fontSize)).toBe('16px')
  // o arquivo de estilos publicado leva as duas formas do desfoque (a do Safari e a padrão)
  const href = await page.evaluate(() => [...document.styleSheets].map((s) => s.href).find(Boolean))
  const css = await (await page.request.get(href)).text()
  expect(css).toMatch(/\.bottomnav\{[^}]*-webkit-backdrop-filter/)
})

test('M6: degradê vinho discreto no topo do Início e da tela de entrar, sem mexer no logo', async ({ page }) => {
  await mockApp(page, { tmdb: lists() })
  await page.goto('/')
  const home = await page.locator('.page.home').evaluate((e) => getComputedStyle(e).backgroundImage)
  expect(home).toContain('linear-gradient')
  expect(home).toContain('rgb(39, 17, 27)')
  await expect(page.locator('.top.brand h1')).toHaveText('Pós-Crédito')
  await page.goto('/#/entrar')
  await page.reload() // sem conta, o endereço da tela de entrar vale ao abrir o app
  expect(await page.locator('.auth').evaluate((e) => getComputedStyle(e).backgroundImage)).toContain('rgb(39, 17, 27)')
})

test('M7: conta (só o total do dia) os toques do visitante até a conta: apresentação, Entrar do topo, 1ª marcação, convite e pedido de conta', async ({ page }) => {
  await semAvisoTestadores(page) // as boas-vindas só aparecem sem o aviso de testadores na tela
  const { calls } = await mockApp(page, { tmdb: lists({ other: (p) => (p === '/movie/101' ? { ...movie(101, 'Alta 2'), genres: [], credits: { cast: [], crew: [] }, release_dates: { results: [] }, videos: { results: [] }, keywords: { keywords: [] } } : undefined) }) })
  const steps = () => calls.rpc.filter((c) => c.name === 'count_visitor_step').map((c) => c.args.p_step)
  await page.goto('/')
  await page.locator('.guestintro').getByRole('button', { name: 'Criar conta grátis' }).click()
  await expect(page.locator('.authform h2')).toHaveText('Criar conta')
  await expect.poll(steps).toEqual(['inicio'])
  expect(await page.evaluate(() => localStorage.getItem('poscredito:veioDoVisitante'))).toBe('inicio')
  await page.getByRole('button', { name: '← Continuar sem conta' }).click()
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await expect.poll(steps).toEqual(['inicio', 'topo'])
  await page.goto('/#/t/movie/101')
  await page.reload() // a tela de entrar fica até recarregar
  await page.locator('.statusgrid').getByRole('button', { name: 'Quero assistir' }).click() // sem conta: guarda no aparelho e conta a 1ª marcação
  const bar = page.getByRole('region', { name: 'Convite para criar conta' })
  await bar.getByRole('button', { name: 'Criar conta' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Usar e-mail' }).click()
  await expect.poll(steps).toEqual(['inicio', 'topo', 'marcou', 'convite', 'pedido-criar'])
  // o mesmo toque na mesma aba não conta de novo, e quem tem conta não conta nada
  await page.getByRole('button', { name: '← Continuar sem conta' }).click()
  await bar.getByRole('button', { name: 'Criar conta' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Usar e-mail' }).click()
  await expect(page.locator('.authform h2')).toHaveText('Criar conta')
  await login(page)
  await page.waitForTimeout(300)
  expect(steps()).toEqual(['inicio', 'topo', 'marcou', 'convite', 'pedido-criar'])
})
