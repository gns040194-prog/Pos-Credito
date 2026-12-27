// Ícones próprios da Sublu (27/12/2026, pedido do Gui): no lugar dos emojis do sistema e dos desenhos genéricos.
// Confere que os ícones aparecem, seguem a cor do texto nos dois temas e que nenhum emoji voltou para os lugares de ícone.
// Também guarda prints de celular (Pixel 7) em test-results/prints/ para conferir o visual antes de publicar.
import { test, expect } from '@playwright/test'
import { mockApp, login } from './helpers'

// emojis e símbolos do sistema que não devem aparecer onde agora vai ícone
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{2139}\u{21A9}]|\u{FE0F}/u
const LUGARES = '.sicon, .catemoji, .sysav, .calic, .obicon, .mb, .chev, .bottomnav a, .menu [role=menuitem], .sheetopt .ico, .mstartic'
const print = (page, nome) => page.screenshot({ path: `test-results/prints/${nome}.png`, fullPage: true })

/** Nenhum emoji nos lugares de ícone, e todo ícone com tamanho de verdade na tela */
async function conferir(page) {
  const textos = await page.locator(LUGARES).evaluateAll((els) => els.map((e) => e.textContent))
  for (const t of textos) expect(t, `emoji num lugar de ícone: "${t}"`).not.toMatch(EMOJI)
  const tamanhos = await page.locator('svg.icone').evaluateAll((els) => els.filter((e) => e.checkVisibility()).map((e) => e.getBoundingClientRect().width))
  expect(tamanhos.length).toBeGreaterThan(0)
  for (const w of tamanhos) expect(w).toBeGreaterThan(8)
}

for (const tema of ['escuro', 'claro']) {
  test(`Perfil e Minha conta usam os ícones da Sublu no tema ${tema}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema === 'claro' ? 'light' : 'dark' })
    const { errors } = await mockApp(page)
    await login(page, '/perfil')
    await expect(page.getByRole('button', { name: /Minha conta/ })).toBeVisible()
    // cada linha tem o seu desenho (sem emoji), e o ícone tem a cor do texto do tema (contraste com o fundo da caixinha)
    const linhas = page.locator('.srow .sicon')
    expect(await linhas.count()).toBeGreaterThan(5)
    for (const nome of ['tutorial', 'ideia', 'olho-fechado', 'local', 'personalizar', 'bolha', 'perfil', 'sobre', 'tema']) {
      await expect(page.locator(`.sicon svg[data-icone="${nome}"]`), nome).toHaveCount(1)
    }
    const [cor, fundo] = await page.locator('.sicon').first().evaluate((e) => [getComputedStyle(e.querySelector('svg')).color, getComputedStyle(e).backgroundColor])
    expect(cor).not.toBe(fundo)
    expect(cor).toBe(tema === 'claro' ? 'rgb(22, 23, 28)' : 'rgb(242, 243, 245)')
    await conferir(page)
    await print(page, `perfil-${tema}`)

    await page.getByRole('button', { name: /Minha conta/ }).click()
    for (const nome of ['email', 'sincronizar', 'importar', 'baixar', 'limpar', 'sair', 'apagar']) {
      await expect(page.locator(`.sicon svg[data-icone="${nome}"]`), nome).toHaveCount(1)
    }
    await conferir(page)
    await print(page, `conta-${tema}`)
    expect(errors).toEqual([])
  })
}

test('barra de baixo, gêneros da Busca e menu do título com os ícones novos', async ({ page }) => {
  const filme = { id: 10, title: 'Filme Teste', original_title: 'Filme Teste', release_date: '2020-01-01', runtime: 100, genres: [{ id: 18, name: 'Drama' }], overview: 'Resumo.', poster_path: '/p.svg', credits: { cast: [], crew: [] }, release_dates: { results: [] }, videos: { results: [{ site: 'YouTube', type: 'Trailer', key: 'abc', iso_639_1: 'pt' }] } }
  const { errors } = await mockApp(page, { tmdb: (p) => (p === '/movie/10' ? filme : undefined) })
  await login(page, '/buscar')
  for (const nome of ['inicio', 'buscar', 'juntos', 'minha-lista']) await expect(page.locator(`.bottomnav svg[data-icone="${nome}"]`)).toHaveCount(1)
  const generos = page.locator('.cat .catemoji svg')
  expect(await generos.count()).toBeGreaterThanOrEqual(10)
  await conferir(page)
  await print(page, 'busca-escuro')

  await page.goto('/#/t/movie/10')
  await expect(page.locator('.dhead h1')).toHaveText('Filme Teste')
  await page.getByRole('button', { name: 'Mais opções' }).click()
  await expect(page.getByRole('menuitem', { name: 'Adicionar a uma lista' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Favorito' }).locator('svg[data-icone="coracao"]')).toHaveCount(1)
  await conferir(page)
  await print(page, 'titulo-escuro')
  expect(errors).toEqual([])
})

