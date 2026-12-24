// Apoiar o desenvolvedor (src/config.js → SUPPORT): um lugar só, a última linha do Perfil, para quem tem conta.
// Nada no Início. Some no app instalado pela Play Store e para o visitante. Pix com valor livre (sem valor no código).
// Interruptor 'pix' (tabela app_flags, ligado no painel): desligado ou sem resposta do banco = Pix escondido.
import { test, expect } from '@playwright/test'
import { mockApp, login } from './helpers'

const CHAVE = '254e7fa9-5196-43ce-a806-1da73e216378'
const TEXTO = 'O Pós-Crédito é gratuito, sem anúncios e sem assinatura. Se ele te ajuda a organizar seus filmes e séries, você pode apoiar voluntariamente os custos de operação. Doar é opcional e não libera nenhuma função: todo mundo usa tudo, do mesmo jeito.'
const PIX_LIGADO = { app_flags: [{ key: 'pix', ligado: true }] }
const linha = (page) => page.getByRole('button', { name: /Apoiar o desenvolvedor/ })
const comoAppDaPlay = (ctx) => ctx.addInitScript(() => {
  Object.defineProperty(Document.prototype, 'referrer', { get: () => 'android-app://br.com.sublu.poscredito/', configurable: true })
})
// Guarda o que foi copiado (sem depender da permissão da área de transferência)
const gravaCopia = (page) => page.addInitScript(() => {
  window.__copiado = []
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__copiado.push(t) } }, configurable: true })
})

// Lê o código Pix (campos TLV do BR Code) e confere o CRC16 por conta própria, sem usar o código do app
function lerPix(s) {
  const campos = {}
  let i = 0
  while (i < s.length) { const id = s.slice(i, i + 2), n = Number(s.slice(i + 2, i + 4)); campos[id] = s.slice(i + 4, i + 4 + n); i += 4 + n }
  return campos
}
function crc16(s) {
  let c = 0xffff
  for (const b of Buffer.from(s, 'utf8')) { c ^= b << 8; for (let j = 0; j < 8; j++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff }
  return c.toString(16).toUpperCase().padStart(4, '0')
}

test('com conta: a linha fica só no Perfil, depois do Sobre, e não aparece no Início nem no Sobre', async ({ page }) => {
  const { errors } = await mockApp(page, { db: PIX_LIGADO })
  await login(page)
  await expect(page.locator('.bottomnav')).toBeVisible()
  await expect(page.getByText(/Apoiar o desenvolvedor|Pix/)).toHaveCount(0)
  await page.goto('/#/perfil')
  await expect(linha(page)).toBeVisible()
  await expect(linha(page)).toContainText('Opcional, por Pix. Não libera nada.')
  const [sobre, apoio] = [await page.getByRole('button', { name: /^Sobre/ }).boundingBox(), await linha(page).boundingBox()]
  expect(apoio.y).toBeGreaterThan(sobre.y)
  await page.goto('/#/sobre')
  await expect(page.getByRole('heading', { name: 'Pós-Crédito' })).toBeVisible()
  await expect(page.getByText(/Apoi|Pix/)).toHaveCount(0)
  expect(errors).toEqual([])
})

test('a telinha: texto, QR sem valor, copiar chave e código, recebedor e assinatura por Sublu', async ({ page }) => {
  const { errors } = await mockApp(page, { db: PIX_LIGADO })
  await gravaCopia(page)
  await login(page, '/perfil')
  await linha(page).click()
  await expect(page.getByRole('heading', { name: 'Apoiar o desenvolvedor' })).toBeVisible()
  await expect(page.locator('.support .phero p')).toHaveText(TEXTO)
  await expect(page.getByRole('img', { name: 'QR code do Pix, sem valor fixo' }).locator('svg')).toBeVisible()
  await expect(page.getByText(/R\$/)).toHaveCount(0) // valor livre: sem botões de valor
  await expect(page.getByText('Recebedor: Guilherme Nogueira de Souza')).toBeVisible()
  await expect(page.getByText('Chave aleatória · Banco Inter')).toBeVisible()
  await expect(page.locator('.pixcode')).toHaveText(CHAVE)
  await expect(page.getByRole('img', { name: 'por Sublu' })).toHaveAttribute('src', './por-sublu.svg')

  await page.getByRole('button', { name: 'Copiar chave Pix' }).click()
  await expect(page.getByText('Chave Pix copiada!')).toBeVisible()
  await page.getByRole('button', { name: 'Copiar código Pix copia e cola' }).click()
  const [chave, codigo] = await page.evaluate(() => window.__copiado)
  expect(chave).toBe(CHAVE)

  const c = lerPix(codigo)
  expect(c['00']).toBe('01')
  expect(lerPix(c['26'])).toEqual({ '00': 'br.gov.bcb.pix', '01': CHAVE })
  expect(c['53']).toBe('986')
  expect(c['54']).toBeUndefined() // sem valor fixo
  expect(c['58']).toBe('BR')
  expect(c['59']).toBe('Guilherme Nogueira Souza')
  expect(c['59'].length).toBeLessThanOrEqual(25)
  expect(c['60']).toBe('SAO PAULO')
  expect(codigo.slice(-8, -4)).toBe('6304')
  expect(codigo.slice(-4)).toBe(crc16(codigo.slice(0, -4)))
  expect(errors).toEqual([])
})

test('visitante: o Perfil continua só com o convite, sem linha de apoio, e /apoie pede conta', async ({ page }) => {
  const { errors } = await mockApp(page, { db: PIX_LIGADO })
  await page.goto('/#/perfil')
  await expect(page.getByRole('button', { name: 'Criar conta grátis' })).toBeVisible()
  await expect(page.getByText(/Apoiar o desenvolvedor|Pix/)).toHaveCount(0)
  await page.goto('/#/apoie')
  await expect(page.getByRole('button', { name: 'Criar conta grátis' })).toBeVisible()
  await expect(page.locator('.qr')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('no app instalado pela Play Store: nenhuma linha de apoio e /apoie volta ao Início', async ({ page }) => {
  const { errors } = await mockApp(page, { db: PIX_LIGADO })
  await comoAppDaPlay(page.context())
  await login(page, '/perfil')
  await expect(page.getByRole('button', { name: /Minha conta/ })).toBeVisible()
  await expect(linha(page)).toHaveCount(0)
  await page.goto('/#/apoie')
  await expect(page).toHaveURL(/#\/$/)
  await expect(page.locator('.qr')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('interruptor desligado no painel: sem linha no Perfil e /apoie volta ao Início', async ({ page }) => {
  const { errors } = await mockApp(page, { db: { app_flags: [{ key: 'pix', ligado: false }] } })
  await login(page, '/perfil')
  await expect(page.getByRole('button', { name: /Minha conta/ })).toBeVisible()
  await page.waitForTimeout(500) // dá tempo de o interruptor chegar do banco
  await expect(linha(page)).toHaveCount(0)
  await page.goto('/#/apoie')
  await expect(page).toHaveURL(/#\/$/)
  await expect(page.locator('.qr')).toHaveCount(0)
  expect(errors).toEqual([])
})

test('sem o interruptor no banco (tabela ainda não criada ou erro): o Pix fica escondido', async ({ page }) => {
  const { errors } = await mockApp(page)
  await page.context().route('https://fake.supabase.co/rest/v1/app_flags**', (r) => r.fulfill({ status: 404, json: { code: 'PGRST205', message: 'tabela não encontrada' } }))
  await login(page, '/perfil')
  await expect(page.getByRole('button', { name: /Minha conta/ })).toBeVisible()
  await page.waitForTimeout(500) // dá tempo de o interruptor chegar do banco
  await expect(linha(page)).toHaveCount(0)
  await page.goto('/#/apoie')
  await expect(page).toHaveURL(/#\/$/)
  expect(errors).toEqual([])
})

test('sem nenhuma linha no banco (padrão): o Pix fica escondido', async ({ page }) => {
  const { errors } = await mockApp(page)
  await login(page, '/perfil')
  await expect(page.getByRole('button', { name: /Minha conta/ })).toBeVisible()
  await page.waitForTimeout(500) // dá tempo de o interruptor chegar do banco
  await expect(linha(page)).toHaveCount(0)
  expect(errors).toEqual([])
})

test('privacidade e termos dizem que doar é opcional e não muda o uso dos dados', async ({ page }) => {
  const { errors } = await mockApp(page)
  await page.goto('/#/privacidade')
  await expect(page.getByText(/Doações\..*O Pós-Crédito não recebe, não vê e não guarda nenhum dado do pagamento/)).toBeVisible()
  await expect(page.getByText(/Doar não muda o uso dos seus dados: eles seguem sem venda e sem compartilhamento/)).toBeVisible()
  await page.goto('/#/termos')
  await expect(page.getByRole('heading', { name: '2. Apoio voluntário' })).toBeVisible()
  await expect(page.getByText(/não libera nenhuma função e não dá nenhuma vantagem/)).toBeVisible()
  await expect(page.getByRole('heading', { name: '8. Lei aplicável' })).toBeVisible()
  expect(errors).toEqual([])
})
