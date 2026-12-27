// Perfil novo (27/12/2026, pedido do Gui): foto ou avatar pronto, uma frase e o que está assistindo agora.
// Só a bolha e quem assiste junto veem. Nada de rede social: na Juntos, tocar em alguém da bolha abre só o básico.
import { test, expect } from '@playwright/test'
import { mockApp, login, title } from './helpers'

const PRINTS = 'test-results/prints'

/** Supabase simulado para o perfil: guarda o que foi salvo em profiles e o que foi para a pasta de fotos */
async function abrir(page, { path = '/perfil', semColunas = false, amigos = [], fotos = [], eu = {} } = {}) {
  const salvo = []
  const storage = []
  const perfis = { u1: { user_id: 'u1', nickname: 'Gui', ...eu }, ...Object.fromEntries(amigos.map((a) => [a.user_id, a])) }
  const { calls, errors } = await mockApp(page, {
    rows: [
      title('tv', 95396, 'Ruptura', 'assistindo', { poster_path: '/ruptura.jpg', updated_at: '2026-12-26T10:00:00Z' }),
      title('tv', 1399, 'A Casa do Dragão', 'assistindo', { updated_at: '2026-12-20T10:00:00Z' }),
      title('movie', 27205, 'A Origem', 'assistido'),
    ],
    db: {
      profiles: (req, u) => {
        if (req.method() !== 'GET') { const row = JSON.parse(req.postData() || '{}'); salvo.push(row); perfis[row.user_id] = { ...perfis[row.user_id], ...row }; return [] }
        const ids = (u.searchParams.get('user_id') || '').replace(/^in\.\(|\)$/g, '').split(',').map((x) => x.replace(/"/g, ''))
        return Object.values(perfis).filter((p) => ids.includes(p.user_id))
      },
      bubble_info: { size: amigos.length, direct: amigos.map((a) => ({ user_id: a.user_id, nickname: a.nickname })) },
    },
  })
  if (semColunas) {
    // sem as colunas novas o banco responde com erro 400
    await page.route(/fake\.supabase\.co\/rest\/v1\/profiles\?.*avatar/, (r) => r.fulfill({ status: 400, json: { code: '42703', message: 'column profiles.avatar does not exist' } }))
  }
  await page.route('https://fake.supabase.co/storage/**', (r) => {
    const req = r.request(), u = new URL(req.url())
    storage.push({ path: u.pathname, method: req.method(), body: req.postDataBuffer()?.toString('latin1') || '' })
    if (u.pathname.includes('/object/list/')) return r.fulfill({ json: fotos.map((name) => ({ name })) })
    if (u.pathname.includes('/object/sign/')) return r.fulfill({ json: JSON.parse(req.postData() || '{}').paths?.map((p) => ({ path: p, signedURL: '/object/sign/' + p + '?token=t', error: null })) || [] })
    if (req.method() === 'DELETE') return r.fulfill({ json: [] })
    return r.fulfill({ json: { Key: u.pathname, Id: 'x' } })
  })
  await login(page, path)
  return { calls, errors, salvo, storage }
}

const editar = async (page) => {
  await page.getByRole('button', { name: 'Trocar foto ou avatar' }).click()
  const folha = page.getByRole('dialog', { name: 'Editar perfil' })
  await expect(folha).toBeVisible()
  return folha
}

test('escolher avatar pronto, escrever a frase e mostrar o que está assistindo agora', async ({ page }) => {
  const { errors, salvo } = await abrir(page)
  await expect(page.getByRole('button', { name: /Editar perfil/ })).toContainText('Gui')
  await expect(page.getByText('Só a sua bolha e quem assiste junto com você veem isso')).toBeVisible()
  await page.screenshot({ path: `${PRINTS}/perfil-novo-inicio.png` })

  const folha = await editar(page)
  // 11 desenhos (10 avatares + coelho da Sublu), a letra e a foto própria
  await expect(folha.locator('.avgrid .avop')).toHaveCount(13)
  await folha.getByRole('button', { name: 'Coelho da Sublu' }).click()
  await expect(folha.getByRole('button', { name: 'Coelho da Sublu' })).toHaveAttribute('aria-pressed', 'true')
  const frase = folha.getByRole('textbox', { name: 'Uma frase sobre você' })
  await frase.fill('Maratono série no fim de semana e choro em todo final')
  await expect(folha.getByText('53/80')).toBeVisible()
  await frase.fill('x'.repeat(120)) // passa do limite: fica em 80
  await expect(frase).toHaveValue('x'.repeat(80))
  await frase.fill('Maratono série no fim de semana')
  // assistindo agora: só o que está marcado como Assistindo, o mais recente primeiro
  const opcoes = folha.locator('.epwatch .epw')
  await expect(opcoes).toHaveCount(3) // Ruptura, A Casa do Dragão e Nenhum
  await expect(opcoes.first()).toHaveAccessibleName('Ruptura')
  await opcoes.first().click()
  await page.screenshot({ path: `${PRINTS}/perfil-novo-editar.png` })
  await folha.getByRole('button', { name: 'Salvar' }).click()
  await expect(folha).toBeHidden()

  expect(salvo.at(-1)).toMatchObject({ user_id: 'u1', nickname: 'Gui', avatar: 'sublu', bio: 'Maratono série no fim de semana', watching_key: 'tv:95396', watching_title: 'Ruptura', watching_poster: '/ruptura.jpg' })
  await expect(page.locator('.phero .avatar.pic img')).toHaveAttribute('src', /^data:image\/svg\+xml/)
  // o personagem da Sublu é o coelho verde da marca (a forma vazada do monograma), não um bichinho genérico
  const coelho = decodeURIComponent((await page.locator('.phero .avatar.pic img').getAttribute('src')).split(',')[1])
  expect(coelho).toContain('fill-rule="evenodd"')
  expect(coelho).toContain('#34d399')
  expect(coelho).not.toContain('#fbbf24') // o dourado nunca entra no coelho
  await expect(page.locator('.phero .pbio')).toHaveText('Maratono série no fim de semana')
  await expect(page.locator('.phero .assistindo')).toContainText('Ruptura')
  await expect(page.locator('.phero .assistindo')).toHaveAttribute('href', '#/t/tv/95396')
  await page.screenshot({ path: `${PRINTS}/perfil-novo-escuro.png` })
  await page.emulateMedia({ colorScheme: 'light' })
  await page.screenshot({ path: `${PRINTS}/perfil-novo-claro.png` })
  // o avatar escolhido aparece no Início também (mesmo componente)
  expect(errors).toEqual([])
})

test('foto própria: reduz no aparelho, envia para a pasta da pessoa e apaga a antiga', async ({ page }) => {
  const { errors, salvo, storage } = await abrir(page)
  const folha = await editar(page)
  // uma foto grande e retangular, feita na hora no navegador
  const png = await page.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 1200; c.height = 800
    const g = c.getContext('2d'); g.fillStyle = '#ff6b5b'; g.fillRect(0, 0, 1200, 800); g.fillStyle = '#f5c451'; g.fillRect(400, 200, 400, 400)
    return c.toDataURL('image/png').split(',')[1]
  })
  await folha.locator('input[type=file]').setInputFiles({ name: 'eu.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
  await expect(folha.getByRole('button', { name: 'Usar uma foto sua' }).locator('img')).toBeVisible()
  await folha.getByRole('button', { name: 'Salvar' }).click()
  await expect(folha).toBeHidden()

  const envio = storage.find((s) => s.method === 'POST' && /\/object\/avatares\/u1\/\d{13}$/.test(s.path))
  expect(envio, 'a foto vai para a pasta da própria pessoa').toBeTruthy()
  expect(envio.body).toMatch(/Content-Type: image\/(webp|jpeg)/i)
  expect(envio.body.length, 'foto reduzida: bem menor que a original').toBeLessThan(60_000)
  expect(salvo.at(-1).avatar).toMatch(/^foto:\d{13}$/)
  expect(salvo.at(-1).avatar).toBe('foto:' + envio.path.split('/').pop())
  await expect(page.locator('.phero .avatar.pic img')).toHaveAttribute('src', /^blob:/)
  expect(errors).toEqual([])
})

test('trocar a foto por um avatar apaga a foto do servidor', async ({ page }) => {
  const { errors, salvo, storage } = await abrir(page, { eu: { avatar: 'foto:1766800000000' }, fotos: ['1766800000000'] })
  const folha = await editar(page)
  await expect(folha.getByRole('button', { name: 'Usar uma foto sua' })).toHaveAttribute('class', /on/)
  await folha.getByRole('button', { name: 'Vó de óculos' }).click()
  await folha.getByRole('button', { name: 'Salvar' }).click()
  await expect(folha).toBeHidden()
  expect(salvo.at(-1).avatar).toBe('a3')
  await expect.poll(() => storage.filter((s) => s.method === 'DELETE').length).toBe(1)
  expect(storage.find((s) => s.method === 'DELETE').body).toContain('u1/1766800000000')
  expect(errors).toEqual([])
})

test('na Juntos, tocar em alguém da bolha abre só o básico do perfil dela', async ({ page }) => {
  const ana = { user_id: 'u2', nickname: 'Ana', avatar: 'a7', bio: 'Fã de dorama e pipoca doce', watching_key: 'tv:95396', watching_title: 'Ruptura', watching_poster: '/ruptura.jpg' }
  const { errors } = await abrir(page, { path: '/juntos', amigos: [ana] })
  await expect(page.getByText(/Ninguém vê a sua lista/)).toBeVisible()
  const linha = page.getByRole('button', { name: 'Ver o perfil de Ana' })
  await expect(linha.locator('.avatar.pic img')).toHaveAttribute('src', /^data:image\/svg\+xml/)
  await linha.click()
  const folha = page.getByRole('dialog', { name: 'Perfil de Ana' })
  await expect(folha.getByRole('heading', { name: 'Ana' })).toBeVisible()
  await expect(folha).toContainText('Fã de dorama e pipoca doce')
  await expect(folha.locator('.assistindo')).toContainText('Ruptura')
  // só o básico: nada de lista, notas ou seguidores
  await expect(folha).not.toContainText(/lista|nota|seguidor/i)
  await page.screenshot({ path: `${PRINTS}/perfil-novo-amigo.png` })
  await folha.getByRole('button', { name: 'Fechar' }).click()
  await expect(folha).toBeHidden()
  expect(errors).toEqual([])
})

test('antes do banco ganhar as colunas novas, o Perfil segue só com o apelido, sem erro', async ({ page }) => {
  const { errors, salvo } = await abrir(page, { semColunas: true })
  await expect(page.getByRole('button', { name: /Editar perfil/ })).toContainText('Gui')
  await expect(page.getByText('Seu apelido aparece para quem assiste junto com você')).toBeVisible()
  const folha = await editar(page)
  await expect(folha.locator('.avgrid')).toHaveCount(0)
  await expect(folha.getByRole('textbox', { name: 'Uma frase sobre você' })).toHaveCount(0)
  await folha.getByRole('textbox', { name: 'Apelido' }).fill('Guilherme')
  await folha.getByRole('button', { name: 'Salvar' }).click()
  await expect(folha).toBeHidden()
  expect(Object.keys(salvo.at(-1)).sort()).toEqual(['nickname', 'updated_at', 'user_id'])
  await expect(page.getByRole('button', { name: /Editar perfil/ })).toContainText('Guilherme')
  expect(errors).toEqual([])
})

test('excluir a conta apaga a foto do perfil antes de apagar a conta', async ({ page }) => {
  const { calls, storage } = await abrir(page, { path: '/conta', fotos: ['1766800000000'] })
  await page.getByRole('button', { name: /Excluir conta/ }).click()
  const folha = page.getByRole('dialog', { name: 'Excluir conta' })
  await expect(folha).toContainText('seu perfil (foto ou avatar, frase e assistindo agora)')
  await folha.getByRole('textbox', { name: /EXCLUIR/ }).fill('EXCLUIR')
  await folha.getByRole('button', { name: 'Excluir conta' }).click()
  await expect.poll(() => calls.rpc.some((c) => c.name === 'delete_my_account')).toBe(true)
  expect(storage.some((s) => s.path.includes('/object/list/avatares'))).toBe(true)
  expect(storage.some((s) => s.method === 'DELETE')).toBe(true)
})
