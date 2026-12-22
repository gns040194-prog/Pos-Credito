// Registro diário de uso (painel): o banco só permite INSERIR nessa tabela (não ler).
// "Insere ou ignora" exige leitura e falhava calado; por isso o painel não contava ninguém.
import { test, expect } from '@playwright/test'
import { mockApp, login } from './helpers'

test('registra o uso do dia com inserção simples e trata "já existe" como sucesso', async ({ page }) => {
  const posts = []
  const { calls } = await mockApp(page, {
    db: {
      user_days: (req, u) => {
        posts.push({ method: req.method(), query: u.search, body: JSON.parse(req.postData() || '{}') })
        // simula o banco de verdade: "insere ou ignora" é recusado; o 2º registro do dia dá "já existe"
        if (u.searchParams.has('on_conflict')) return { code: '42501', message: 'permission denied for table user_days' }
        return posts.length > 1 ? { code: '23505', message: 'duplicate key' } : null
      },
    },
  })
  await login(page)
  await expect.poll(() => posts.length).toBeGreaterThan(0)
  expect(posts[0].method).toBe('POST')
  expect(posts[0].query).not.toContain('on_conflict')
  expect(posts[0].body).toMatchObject({ user_id: 'u1', platform: 'android' })
  // o app guarda "já registrei hoje" só quando o servidor responde: espera isso antes de recarregar
  // (sem esperar, o recarregar às vezes chegava antes da resposta e o teste mandava de novo)
  await expect.poll(() => page.evaluate(() => localStorage.getItem('poscredito:dia:u1'))).toBeTruthy()
  // abriu de novo no mesmo dia: não manda de novo
  await page.reload(); await page.waitForTimeout(1500)
  expect(posts).toHaveLength(1)
  expect(calls.rpc.filter((c) => c.name === 'report_error')).toHaveLength(0)
})
