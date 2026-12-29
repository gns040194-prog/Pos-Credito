// Listas compartilháveis: a página pública da lista (link /l/<código> → #/lista-publica/<código>)
// e a regra do convidado — criar lista pode sem conta, compartilhar pede a conta, sem perder a lista.
import { test, expect } from '@playwright/test'
import { mockApp, login } from './helpers'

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
  await expect(page.locator(`a.plitem[href="#/t/movie/555"]`)).toHaveCount(1)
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
