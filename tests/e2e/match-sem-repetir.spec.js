// Escolher juntos: carta já respondida não volta para o baralho
// (a atualização de 4 em 4 s às vezes chega com os votos de antes do último voto e trazia a capa de volta)
import { test, expect } from '@playwright/test'
import { mockApp, login, title } from './helpers'

const SID = '11111111-2222-4333-8444-555555555555'
const card = (id, name, position) => ({ session_id: SID, media_type: 'movie', tmdb_id: id, title: name, poster_path: '/p.svg', overview: '', year: '2020', added_by: 'u1', position, matched_at: null })

async function abrir(page, rows = []) {
  const session = { id: SID, created_by: 'u1', kind: 'tudo', genre: null, genre_name: null, provider: null, provider_name: null, status: 'aberta', created_at: '2026-12-24T10:00:00Z', updated_at: '2026-12-24T10:00:00Z' }
  const cartas = [card(1, 'Carta Um', 0.1), card(2, 'Carta Dois', 0.2), card(3, 'Carta Três', 0.3), card(4, 'Carta Quatro', 0.4)]
  const { calls, errors } = await mockApp(page, {
    rows,
    db: {
      match_sessions: (req) => (/pgrst\.object/.test(req.headers().accept || '') ? session : [session]),
      match_members: [{ session_id: SID, user_id: 'u1', joined_at: '2026-12-24T10:00:00Z' }, { session_id: SID, user_id: 'u2', joined_at: '2026-12-24T10:01:00Z' }],
      match_cards: cartas,
      // servidor "atrasado": sempre responde sem os meus votos
      match_votes: [],
      profiles: [{ user_id: 'u2', nickname: 'Ana' }],
      vote_match: { matched: false },
    },
  })
  await login(page, `/juntos/${SID}`)
  return { calls, errors }
}

test('capa respondida não volta depois da atualização automática', async ({ page }) => {
  const { calls, errors } = await abrir(page)
  const topo = page.locator('.mcard:not(.behind) strong')
  await expect(topo).toHaveText('Carta Um')
  await page.getByRole('button', { name: 'Não', exact: true }).click()
  await expect(topo).toHaveText('Carta Dois')
  await page.getByRole('button', { name: 'Curti' }).click()
  await expect(topo).toHaveText('Carta Três')
  // passa por duas atualizações automáticas (a cada 4 s)
  await page.waitForTimeout(9000)
  await expect(topo).toHaveText('Carta Três')
  const votos = calls.rpc.filter((c) => c.name === 'vote_match').map((c) => c.args.p_tmdb)
  expect(votos).toEqual([1, 2])
  expect(errors).toEqual([])
})

test('capa marcada como "Já vi" na lista não aparece no baralho', async ({ page }) => {
  const { errors } = await abrir(page, [title('movie', 1, 'Carta Um', 'assistido')])
  const topo = page.locator('.mcard:not(.behind) strong')
  await expect(topo).toHaveText('Carta Dois')
  await page.getByRole('button', { name: 'Já vi' }).click()
  await expect(topo).toHaveText('Carta Três')
  await page.waitForTimeout(5000)
  await expect(topo).toHaveText('Carta Três')
  expect(errors).toEqual([])
})

// "Já vi" no Escolher juntos põe o título na lista. Um deslize para cima por engano colocava um título
// desconhecido na lista sem aviso (caso real: série alemã de 1970). Agora avisa e deixa desfazer.
test('"Já vi" no baralho avisa e o Desfazer tira o título da lista', async ({ page }) => {
  const apagados = []
  page.on('request', (r) => { if (r.method() === 'DELETE' && r.url().includes('user_titles')) apagados.push(decodeURIComponent(r.url())) })
  const { calls, errors } = await abrir(page)
  const topo = page.locator('.mcard:not(.behind) strong')
  await expect(topo).toHaveText('Carta Um')
  await page.getByRole('button', { name: 'Já vi' }).click()
  await expect(page.locator('.toast')).toContainText('“Carta Um” marcado como Já vi')
  await expect.poll(() => calls.upserts.some((x) => x.key === 'movie:1' && x.status === 'assistido')).toBe(true)
  await page.locator('.toast').getByRole('button', { name: 'Desfazer' }).click()
  await expect.poll(() => apagados.some((u) => u.includes('movie:1'))).toBe(true)
  // a carta respondida não volta para o baralho
  await expect(topo).toHaveText('Carta Dois')
  expect(errors).toEqual([])
})

test('Desfazer o "Já vi" devolve o título para o que ele era antes', async ({ page }) => {
  const { calls, errors } = await abrir(page, [title('movie', 1, 'Carta Um', 'quero')])
  const topo = page.locator('.mcard:not(.behind) strong')
  await expect(topo).toHaveText('Carta Um')
  await page.getByRole('button', { name: 'Já vi' }).click()
  await expect.poll(() => calls.upserts.some((x) => x.key === 'movie:1' && x.status === 'assistido')).toBe(true)
  await page.locator('.toast').getByRole('button', { name: 'Desfazer' }).click()
  await expect.poll(() => calls.upserts.filter((x) => x.key === 'movie:1').at(-1)?.status).toBe('quero')
  expect(errors).toEqual([])
})
