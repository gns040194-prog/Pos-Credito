// Assistir junto: o grupo aceita no máximo 8 pessoas (supabase/protecao-abuso.sql).
import { test, expect } from '@playwright/test'
import { mockApp, login } from './helpers'

test('convite de um grupo cheio explica o motivo', async ({ page }) => {
  await mockApp(page)
  await page.context().route('https://fake.supabase.co/rest/v1/rpc/join_group', (r) => r.fulfill({ status: 400, json: { code: 'P0001', message: 'grupo cheio' } }))
  await login(page, '/convite/22222222-2222-2222-2222-222222222222')
  await expect(page.getByText('Este grupo já está cheio (máximo de 8 pessoas).')).toBeVisible()
})
