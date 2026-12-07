// Proteção da função "cinemas": só o app pode chamar e cada aparelho tem um limite de pedidos por minuto.
// Testa as regras direto (sem rede): a função do servidor usa este mesmo arquivo.
import { test, expect } from '@playwright/test'
import { allowedOrigin, originOf, makeLimiter, ipOf, LIMIT } from '../../supabase/functions/cinemas/guard.ts'

const H = (o) => new Headers(o)

test('aceita o app e o computador de quem desenvolve; recusa outros sites e pedidos sem origem', () => {
  expect(allowedOrigin('https://poscredito.sublu.com.br')).toBe(true)
  expect(allowedOrigin('https://gns040194-prog.github.io')).toBe(true) // endereço antigo, enquanto existir
  expect(allowedOrigin('http://localhost:4174')).toBe(true)
  expect(allowedOrigin('https://outro-site.com')).toBe(false)
  expect(allowedOrigin('https://poscredito.sublu.com.br.golpe.com')).toBe(false)
  expect(allowedOrigin('http://poscredito.sublu.com.br')).toBe(false) // sem https não
  expect(allowedOrigin('')).toBe(false)
})

test('descobre a origem pelo "Origin" ou, se faltar, pelo "Referer"', () => {
  expect(originOf(H({ origin: 'https://poscredito.sublu.com.br' }))).toBe('https://poscredito.sublu.com.br')
  expect(originOf(H({ referer: 'https://poscredito.sublu.com.br/#/t/movie/1' }))).toBe('https://poscredito.sublu.com.br')
  expect(originOf(H({}))).toBe('')
  expect(originOf(H({ referer: 'isso não é endereço' }))).toBe('')
})

test(`limite de ${LIMIT} pedidos por minuto por aparelho, e libera de novo depois de 1 minuto`, () => {
  let t = 0
  const tooMany = makeLimiter(LIMIT, () => t)
  for (let i = 0; i < LIMIT; i++) expect(tooMany('1.1.1.1')).toBe(false)
  expect(tooMany('1.1.1.1')).toBe(true) // o 61º passa do limite
  expect(tooMany('2.2.2.2')).toBe(false) // outro aparelho não é afetado
  t += 60_000
  expect(tooMany('1.1.1.1')).toBe(false)
})

test('pega o endereço do aparelho (o primeiro da lista)', () => {
  expect(ipOf(H({ 'x-forwarded-for': '1.1.1.1, 10.0.0.1' }))).toBe('1.1.1.1')
  expect(ipOf(H({}))).toBe('')
})
