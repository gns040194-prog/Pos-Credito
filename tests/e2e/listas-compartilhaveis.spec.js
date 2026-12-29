// Listas compartilháveis: a página pública da lista (link /l/<código> → #/lista-publica/<código>)
// e a regra do convidado — criar lista pode sem conta, compartilhar pede a conta, sem perder a lista.
import { test, expect } from '@playwright/test'
import { mockApp, login, title } from './helpers'

const TOKEN = 'c744c586-4c29-4fbf-9dfe-25f1f8b22534'
const LISTA = {
  name: 'Filmes de sexta', emoji: '🍿', from_name: 'Bia',
  items: [
    { media_type: 'movie', tmdb_id: 555, title: 'Em Nome de Outro', poster_path: '/capa.jpg' },
    { media_type: 'tv', tmdb_id: 77, title: 'A Série', poster_path: '/serie.jpg' },
  ],
}

test('quem tem conta abre o link e vê a lista, com os títulos levando para a página deles', async ({ page }) => {
  await mockApp(page, { db: { list_preview: LISTA } })
  await login(page, `/lista-publica/${TOKEN}`)
  await expect(page.getByRole('heading', { name: /Filmes de sexta/ })).toBeVisible()
  await expect(page.getByText(/Lista de/)).toContainText('Bia')
  await expect(page.getByText('Em Nome de Outro')).toBeVisible()
  await expect(page.getByText('A Série')).toBeVisible()
  await expect(page.locator(`.plitem a[href="#/t/movie/555"]`)).toHaveCount(1)
})

test('quem não tem conta abre o link, vê a lista e o convite para criar a conta', async ({ page }) => {
  await mockApp(page, { db: { list_preview: LISTA } })
  await page.goto(`/#/lista-publica/${TOKEN}`)
  await expect(page.getByRole('heading', { name: /Filmes de sexta/ })).toBeVisible()
  await expect(page.getByText('Em Nome de Outro')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Criar conta grátis' })).toBeVisible()
})

test('link desligado ou que não existe: avisa que o link não vale mais', async ({ page }) => {
  await mockApp(page, { db: { list_preview: null } })
  await login(page, `/lista-publica/${TOKEN}`)
  await expect(page.getByText(/Este link de lista não vale mais/)).toBeVisible()
})

test('com conta: o botão do WhatsApp gera o link no servidor e abre a conversa com a mensagem pronta', async ({ page }) => {
  const lista = { id: '11111111-1111-1111-1111-111111111111', name: 'Filmes de sexta', emoji: '🍿', position: 0, created_at: '2026-12-01T10:00:00Z' }
  const item = { list_id: lista.id, media_type: 'movie', tmdb_id: 555, title: 'Em Nome de Outro', poster_path: '/capa.jpg', added_at: '2026-12-01T10:00:00Z' }
  const { calls } = await mockApp(page, { db: { user_lists: [lista], user_list_items: [item], share_list: TOKEN } })
  await page.context().route('https://wa.me/**', (r) => r.fulfill({ body: 'whats' })) // o WhatsApp de verdade fica fora do teste
  await login(page, `/lista/${lista.id}`)
  await page.getByRole('button', { name: 'Opções da lista' }).click()
  await page.getByRole('menuitem', { name: /Compartilhar lista/ }).click()
  const popup = page.waitForEvent('popup')
  await page.getByRole('button', { name: /Enviar pelo WhatsApp/ }).click()
  const wa = await popup
  const destino = decodeURIComponent(wa.url())
  expect(destino).toContain('wa.me/?text=')
  expect(destino).toContain('Filmes de sexta')
  expect(destino).toContain(TOKEN)
  expect(calls.rpc.filter((c) => c.name === 'share_list')).toHaveLength(1)
})

test('sem conta: criar lista pode; compartilhar pede a conta, sem gerar link nem perder a lista', async ({ page }) => {
  const { calls } = await mockApp(page)
  page.on('dialog', (d) => d.accept('Filmes de sexta'))
  await page.goto('/#/lista?aba=listas')
  await page.getByRole('button', { name: /Nova lista/ }).click()
  await page.getByRole('link', { name: /Filmes de sexta/ }).click()
  await page.getByRole('button', { name: 'Opções da lista' }).click()
  await page.getByRole('menuitem', { name: /Compartilhar lista/ }).click()
  await expect(page.getByText(/Para compartilhar, crie sua conta grátis/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Criar conta grátis' })).toBeVisible()
  expect(calls.rpc.filter((c) => c.name === 'share_list')).toHaveLength(0)
})

test('quem recebe: título já assistido ganha o anel verde e o Quero assistir marca na hora', async ({ page }) => {
  const { calls } = await mockApp(page, { rows: [title('movie', 555, 'Em Nome de Outro', 'assistido')], db: { list_preview: LISTA } })
  await login(page, `/lista-publica/${TOKEN}`)
  await expect(page.locator('.plitem.jav')).toHaveCount(1)
  await expect(page.locator('.plitem.jav')).toContainText('Em Nome de Outro')
  await expect(page.getByText('✓ Você já assistiu')).toBeVisible()
  await page.getByRole('button', { name: /Quero assistir/ }).click()
  await expect(page.getByText('✓ Na sua lista')).toBeVisible()
  await expect.poll(() => calls.upserts.some((x) => x.key === 'tv:77' && x.status === 'quero')).toBe(true)
})

test('quem recebe: Copiar esta lista cria a lista com todos os títulos e abre a cópia', async ({ page }) => {
  // o servidor simulado guarda as listas e os itens enviados (sem isso, a sincronização seguinte apaga a cópia do aparelho)
  const serverLists = []
  const serverItems = []
  const upsert = (arr, keyOf) => (req) => {
    if (req.method() === 'POST') {
      for (const x of [].concat(JSON.parse(req.postData() || '[]'))) {
        const i = arr.findIndex((y) => keyOf(y) === keyOf(x))
        if (i >= 0) arr[i] = { ...arr[i], ...x }; else arr.push(x)
      }
      return []
    }
    return arr
  }
  await mockApp(page, { db: { list_preview: LISTA, user_lists: upsert(serverLists, (l) => l.id), user_list_items: upsert(serverItems, (i) => `${i.list_id}:${i.media_type}:${i.tmdb_id}`) } })
  await login(page, `/lista-publica/${TOKEN}`)
  await page.getByRole('button', { name: /Copiar esta lista/ }).click()
  await expect(page).toHaveURL(/#\/lista\//)
  await expect(page.getByRole('heading', { name: /Filmes de sexta/ })).toBeVisible()
  await expect(page.getByText('Em Nome de Outro')).toBeVisible()
  await expect(page.getByText('A Série')).toBeVisible()
})

test('sem conta: tocar em Quero assistir na lista entra no fluxo de criar a conta, igual ao botão da página', async ({ page }) => {
  await mockApp(page, { db: { list_preview: LISTA } })
  await page.goto(`/#/lista-publica/${TOKEN}`)
  await page.getByRole('button', { name: /Quero assistir/ }).first().click()
  // sai da página solta do convite e entra no app (modo visitante, com o convite para criar a conta)
  await expect(page.getByRole('link', { name: 'Início' })).toBeVisible()
  await expect(page.getByRole('heading', { name: /Filmes de sexta/ })).toBeVisible()
})
