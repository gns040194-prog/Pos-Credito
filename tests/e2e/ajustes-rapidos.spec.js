// Ajustes rápidos do relatório do site (R1–R16): reorganização e qualidade do que já existe, sem funcionalidade nova.
import { test, expect } from '@playwright/test'
import { mockApp, login, day, semAvisoTestadores } from './helpers'

const MES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ']
const ribbon = (iso) => { const [, m, d] = iso.split('-').map(Number); return `${d} ${MES[m - 1]}` }
const br = (iso) => iso.split('-').reverse().join('/')
const PITCH = 'Onde assistir, cena pós-créditos e dublagem. Tudo num lugar.'
const SEAL = '100% gratuito, estamos em fase de testes'

const movie = (id, title, extra = {}) => ({ id, title, media_type: 'movie', release_date: '2010-07-16', runtime: 120, poster_path: `/p${id}.svg`, genres: [], overview: 'Sinopse.',
  credits: { cast: [], crew: [] }, release_dates: { results: [] }, videos: { results: [] }, keywords: { keywords: [] }, ...extra })
const VELHO = movie(1, 'Filme Visto')
// estreia no Brasil em 20 dias (cinema, tipo 3); pré-estreia (tipo 1) antes e data de outro país no catálogo
const NOVO = movie(2, 'Filme Novo', { release_date: day(3), release_dates: { results: [
  { iso_3166_1: 'US', release_dates: [{ type: 3, release_date: day(3) + 'T00:00:00.000Z' }] },
  { iso_3166_1: 'BR', release_dates: [{ type: 1, release_date: day(10) + 'T00:00:00.000Z' }, { type: 3, release_date: day(20) + 'T00:00:00.000Z' }] }] } })
const ALTA = Array.from({ length: 6 }, (_, i) => movie(10 + i, `Em Alta ${i + 1}`))
const CINEMA = [movie(30, 'Estreia Nova', { release_date: day(-5) }), movie(31, 'Clássico de Volta', { release_date: '2001-05-18' }), movie(32, 'Outra Estreia', { release_date: day(-3) })]

const tmdb = (p) => {
  if (p === '/trending/all/week') return { page: 1, total_pages: 1, results: [NOVO, ...ALTA] }
  if (p === '/movie/now_playing') return { page: 1, total_pages: 1, results: CINEMA }
  if (p === '/movie/2') return NOVO
  if (p === '/movie/1') return VELHO
  if (p === '/movie/3') return movie(3, 'Animação', { keywords: { keywords: [{ id: 179431, name: 'aftercreditsstinger' }] },
    credits: { cast: [{ id: 9, credit_id: 'c9', name: 'Tom Hanks', character: 'Woody (voice)', profile_path: '/t.svg' }], crew: [] } })
  return undefined
}

test('R1: visitante vê a frase, o selo e "Criar conta grátis" acima da busca; o × esconde de vez', async ({ page }) => {
  await semAvisoTestadores(page) // com o aviso de testadores na tela, as boas-vindas ficam guardadas (testadores.spec.js)
  const { errors } = await mockApp(page, { tmdb })
  await page.goto('/')
  const intro = page.locator('.guestintro')
  await expect(intro).toContainText(PITCH)
  await expect(intro.locator('.seal')).toHaveText(SEAL)
  // fica acima da busca
  const [a, b] = [await intro.boundingBox(), await page.locator('.homesearch').boundingBox()]
  expect(a.y).toBeLessThan(b.y)
  await page.getByRole('button', { name: 'Fechar apresentação' }).click()
  await expect(intro).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.homesearch')).toBeVisible()
  await expect(intro).toHaveCount(0)
  expect(errors).toEqual([])
})

test('R1: "Criar conta grátis" da apresentação abre o cadastro; quem tem conta não vê a apresentação', async ({ page }) => {
  await semAvisoTestadores(page)
  await mockApp(page, { tmdb })
  await page.goto('/')
  await page.locator('.guestintro').getByRole('button', { name: 'Criar conta grátis' }).click()
  await expect(page.locator('.authform h2')).toHaveText('Criar conta')
  await login(page)
  await expect(page.locator('.bottomnav')).toBeVisible()
  await expect(page.locator('.guestintro')).toHaveCount(0)
})

test('R2: cena pós-créditos do filme: "tem" no topo; "sem" e "conte" numa linha abaixo dos botões', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb, db: { scene_stats: (req) => (JSON.parse(req.postData()).p_tmdb === 1 ? { nao: 4, sim: 0 } : {}) } })
  await page.goto('/#/t/movie/3')
  await expect(page.locator('.dhead .dpills .scene')).toHaveText(/Tem 1 cena pós-créditos/)
  await expect(page.locator('.scenerow')).toHaveCount(0)
  await page.goto('/#/t/movie/1')
  await expect(page.locator('.scenerow .scene')).toHaveText('Sem cena pós-créditos · confirmado por 4 pessoas')
  await expect(page.locator('.dhead .scene')).toHaveCount(0)
  await page.goto('/#/t/movie/2')
  const ask = page.locator('.scenerow .scene')
  await expect(ask).toHaveText('Ainda não sabemos, viu o filme? Conte')
  await expect(page.locator('.dhead .scene')).toHaveCount(0)
  await ask.click() // sem conta também dá para avisar (fica no aparelho até criar a conta)
  await expect(page.locator('.sceneask')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('R3: o aviso de instalar não aparece na primeira olhada; aparece depois de abrir 2 títulos', async ({ page }) => {
  await mockApp(page, { tmdb })
  await page.goto('/')
  await offerInstall(page)
  await page.waitForTimeout(300)
  await expect(page.locator('.installbar')).toHaveCount(0)
  await page.goto('/#/t/movie/1')
  await expect(page.locator('.dhead h1')).toHaveText('Filme Visto')
  await expect(page.locator('.installbar')).toHaveCount(0)
  await page.goto('/#/t/movie/2')
  await expect(page.locator('.dhead h1')).toHaveText('Filme Novo')
  // na página do título ele não aparece (não cobre "Onde assistir"); aparece de volta no Início
  await expect(page.locator('.installbar')).toHaveCount(0)
  await page.goto('/#/')
  await expect(page.locator('.installbar')).toContainText('Instale o Pós-Crédito')
})

test('R3: o aviso aparece na 2ª visita, mas nunca na tela de entrada', async ({ page, context }) => {
  await mockApp(page, { tmdb })
  await page.goto('/')
  await expect(page.locator('.homesearch')).toBeVisible()
  const again = await context.newPage() // outra visita (nova aba)
  await again.goto('/#/entrar')
  await expect(again.locator('.authform')).toBeVisible()
  await offerInstall(again)
  await again.waitForTimeout(300)
  await expect(again.locator('.installbar')).toHaveCount(0)
  await again.getByRole('button', { name: 'Dar uma olhada sem conta' }).click()
  await expect(again.locator('.installbar')).toContainText('Instale o Pós-Crédito')
})

test('R4: prévia ao compartilhar o link e descrição do app com a mensagem oficial', async ({ request }) => {
  const html = await (await request.get('/')).text()
  expect(html).toContain('<meta property="og:image" content="https://poscredito.sublu.com.br/og.png"')
  expect(html).toMatch(/<meta name="description" content="[^"]*100% gratuito, estamos em fase de testes/)
  expect(html).toContain('og:title')
  const og = await request.get('/og.png')
  expect(og.ok()).toBe(true)
  expect(og.headers()['content-type']).toContain('image/png')
  const manifest = await (await request.get('/manifest.webmanifest')).json()
  expect(manifest.description).toContain('100% gratuito, estamos em fase de testes')
})

test('R5: a capa e a página mostram a mesma data de estreia no Brasil (a do cinema, não a pré-estreia nem a de outro país)', async ({ page }) => {
  const { errors } = await mockApp(page, { tmdb })
  await page.goto('/')
  const card = page.locator('.card', { hasText: 'Filme Novo' }).first()
  await expect(card.locator('.ribbon')).toHaveText(`EM BREVE · ${ribbon(day(20))}`)
  await card.click()
  await expect(page.locator('.certrow')).toContainText(`Estreia no Brasil em ${br(day(20))}`)
  expect(errors).toEqual([])
})

test('R6: o botão principal é "Quero assistir" antes da estreia e "Já vi" depois', async ({ page }) => {
  await mockApp(page, { tmdb })
  await page.goto('/#/t/movie/2')
  await expect(page.locator('.statusgrid .chip.main')).toHaveText('Quero assistir')
  await page.goto('/#/t/movie/1')
  await expect(page.locator('.statusgrid .chip.main')).toHaveText('Já vi')
  await expect(page.locator('.statusgrid .chip')).toHaveCount(2)
})

test('R7: a tela de entrar fala da proposta, mostra o selo e "Criar conta" tem o mesmo tamanho de "Entrar"', async ({ page }) => {
  await mockApp(page)
  await page.goto('/#/entrar')
  await expect(page.locator('.auth .pitch')).toHaveText(PITCH)
  await expect(page.locator('.auth .seal')).toHaveText(SEAL)
  const entrar = await page.locator('.authform .btn.primary').boundingBox()
  const criar = await page.locator('.authform').getByRole('button', { name: 'Criar conta', exact: true }).boundingBox()
  expect(Math.abs(entrar.height - criar.height)).toBeLessThan(1)
  expect(Math.abs(entrar.width - criar.width)).toBeLessThan(1)
  await page.locator('.authform').getByRole('button', { name: 'Criar conta', exact: true }).click()
  await expect(page.locator('.authform h2')).toHaveText('Criar conta')
  await expect(page.locator('.authform').getByRole('button', { name: 'Já tenho conta' })).toBeVisible()
})

test('R8: retorno ao apertar, contorno para o teclado, barras leves e menos movimento quando a pessoa pede', async ({ page }) => {
  await mockApp(page, { tmdb })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#/entrar')
  expect(await page.locator('.authform .btn.primary').evaluate((e) => getComputedStyle(e).transitionProperty)).toContain('scale')
  await page.keyboard.press('Tab')
  expect(await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle)).toBe('solid')
  const pbar = await page.evaluate(() => { const p = document.createElement('div'); p.className = 'pbar'; const c = document.createElement('div'); p.append(c); document.body.append(p); return getComputedStyle(c).transitionProperty })
  expect(pbar).toBe('transform')
  await page.goto('/#/t/movie/1')
  await page.reload() // a tela de entrar fica até recarregar
  await expect(page.locator('.dhead h1')).toBeVisible()
  await page.getByRole('button', { name: 'Quero assistir' }).click() // sem conta guarda no aparelho e mostra o convite
  await page.getByRole('region', { name: 'Convite para criar conta' }).getByRole('button', { name: 'Criar conta' }).click()
  const dur = await page.locator('.sheet').evaluate((e) => parseFloat(getComputedStyle(e).animationDuration))
  expect(dur).toBeLessThan(0.01)
})

test('R9: o ☆/✓ da capa tem área de toque de 44 px e uma dica na primeira vez', async ({ page }) => {
  await mockApp(page, { tmdb })
  await page.goto('/')
  const hint = page.locator('.checkhint')
  await expect(hint).toContainText(/quero ver · .*já vi/)
  await expect(hint.locator('svg[data-icone="estrela"]')).toHaveCount(1) // ícones da Sublu no lugar de ☆ e ✓
  await expect(hint.locator('svg[data-icone="confirmar"]')).toHaveCount(1)
  const check = page.locator('.minicheck').nth(1)
  await expect(check).toBeVisible()
  await expect(check.locator('svg.icone')).toHaveCount(1)
  // um toque um pouco fora do círculo (5 px à esquerda) ainda acerta o botão
  const hit = await check.evaluate((el) => { const r = el.getBoundingClientRect(); return !!document.elementFromPoint(r.left - 5, r.top + r.height / 2)?.closest('.minicheck') })
  expect(hit).toBe(true)
  await check.click()
  await expect(page.getByRole('dialog')).toHaveCount(0) // sem conta: marca no aparelho
  await expect(page.getByRole('region', { name: 'Convite para criar conta' })).toBeVisible() // e o convite toma o lugar das faixas do topo
  await expect(hint).toHaveCount(0)
})

test('R10: filme antigo de volta aos cinemas ganha "Relançamento" e vai para o fim da fileira', async ({ page }) => {
  await mockApp(page, { tmdb })
  await page.goto('/')
  const row = page.locator('section.row', { has: page.getByRole('heading', { name: 'Em cartaz nos cinemas' }) })
  await expect(row.locator('.cardtitle')).toHaveText(['Estreia Nova', 'Outra Estreia', 'Clássico de Volta'])
  await expect(row.locator('.card', { hasText: 'Clássico de Volta' }).locator('.cardsub')).toHaveText('Relançamento')
  await expect(row.locator('.card', { hasText: 'Estreia Nova' }).locator('.cardsub')).not.toContainText('Relançamento')
})

test('R11: a barra de baixo usa letra de 12 px', async ({ page }) => {
  await mockApp(page, { tmdb })
  await page.goto('/')
  expect(await page.locator('.bottomnav a').first().evaluate((e) => getComputedStyle(e).fontSize)).toBe('12px')
})

test('R12: personagem de voz em português e capa sem nome repetido para o leitor de tela', async ({ page }) => {
  await mockApp(page, { tmdb })
  await page.goto('/#/t/movie/3')
  await expect(page.locator('.cast .person')).toContainText('Woody (voz)')
  // (a página do título não tem mais a capa no topo, só a imagem de fundo, que é decorativa)
  await expect(page.locator('.cast img.poster')).toHaveAttribute('alt', '')
})

test('R13 e R14: capas leves nas fileiras e as 4 primeiras carregam antes', async ({ page }) => {
  await mockApp(page, { tmdb })
  await page.goto('/')
  const imgs = page.locator('section.row').first().locator('img.poster')
  await expect(imgs.nth(4)).toBeAttached()
  expect(await imgs.first().getAttribute('srcset')).toMatch(/w185\/\S+ 185w, \S+w342\/\S+ 342w/)
  for (let i = 0; i < 4; i++) {
    await expect(imgs.nth(i)).toHaveAttribute('loading', 'eager')
    await expect(imgs.nth(i)).toHaveAttribute('fetchpriority', 'high')
  }
  await expect(imgs.nth(4)).toHaveAttribute('loading', 'lazy')
  // as fileiras de baixo não têm prioridade
  await expect(page.locator('section.row').nth(1).locator('img.poster').first()).toHaveAttribute('loading', 'lazy')
})

test('R15: enquanto "Em cartaz" carrega, o lugar das capas já tem a altura certa (a tela não pula)', async ({ page }) => {
  await mockApp(page, { tmdb })
  let release
  const wait = new Promise((r) => { release = r })
  await page.context().route('https://api.themoviedb.org/3/movie/now_playing**', async (r) => { await wait; r.fulfill({ json: { page: 1, total_pages: 1, results: CINEMA } }) })
  await page.goto('/')
  const row = page.locator('section.row', { has: page.getByRole('heading', { name: 'Em cartaz nos cinemas' }) })
  await expect(row.locator('.card.skel').first()).toBeVisible()
  const before = (await row.locator('.hscroll').boundingBox()).height
  release()
  await expect(row.locator('.cardtitle').first()).toBeVisible()
  const after = (await row.locator('.hscroll').boundingBox()).height
  expect(after - before).toBeLessThanOrEqual(2) // carregar não empurra o que vem embaixo
})

test('R16: botão principal com letra branca legível e "Ver tudo" com o nome da fileira', async ({ page }) => {
  await mockApp(page, { tmdb })
  await page.goto('/')
  expect(await page.getByRole('button', { name: 'Entrar', exact: true }).evaluate((e) => getComputedStyle(e).backgroundColor)).toBe('rgb(211, 58, 68)')
  await expect(page.getByRole('link', { name: 'Ver tudo de Em alta na semana' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ver tudo de Em cartaz nos cinemas' })).toBeAttached()
})

// Simula o aviso do navegador "este app pode ser instalado"
function offerInstall(page) {
  return page.evaluate(() => {
    const e = new Event('beforeinstallprompt', { cancelable: true })
    e.prompt = () => Promise.resolve()
    e.userChoice = Promise.resolve({ outcome: 'accepted' })
    window.dispatchEvent(e)
  })
}
