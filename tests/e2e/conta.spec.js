// Entrada no app: regra de senha e prévia de convite para quem ainda não tem conta
import { test, expect } from '@playwright/test'
import { mockApp } from './helpers'

test('criar conta exige 8 caracteres com letras e números (sem chamar o servidor antes)', async ({ page }) => {
  const signups = []
  await mockApp(page)
  page.on('request', (r) => r.url().includes('/auth/v1/signup') && signups.push(r.url()))
  await page.goto('/#/entrar')
  await page.getByRole('button', { name: 'Criar conta' }).first().click()
  await page.fill('input[type=email]', 'nova@exemplo.com')
  await page.fill('input[type=password]', 'abcdefgh')
  await page.locator('.authform .btn.primary').click()
  await expect(page.locator('.authform .err')).toContainText('8 caracteres, com letras e números')
  expect(signups).toHaveLength(0)
})

test('link de indicação mostra a prévia para quem não tem conta', async ({ page }) => {
  const SID = '33333333-0000-4000-8000-000000000001'
  const { errors } = await mockApp(page, {
    db: { invite_preview: { media_type: 'movie', tmdb_id: 27205, title: 'A Origem', poster_path: '/p.svg', from_name: 'Guilherme' } },
    tmdb: (p) => (p === '/movie/27205' ? { id: 27205, title: 'A Origem', release_date: '2010-07-16', runtime: 148, genres: [], overview: 'Um ladrão de sonhos.', credits: { cast: [], crew: [] }, release_dates: { results: [] }, videos: { results: [] } } : undefined),
  })
  await page.goto(`/#/indicacao/${SID}`)
  await expect(page.locator('.pi-from')).toContainText('Guilherme')
  await expect(page.locator('.pi-title')).toContainText('A Origem')
  await expect(page.getByRole('button', { name: 'Criar conta grátis' })).toBeVisible()
  expect(errors).toEqual([])
})
