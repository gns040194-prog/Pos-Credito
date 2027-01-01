// Publicação só na Cloudflare Pages (27/12/2026): o GitHub Pages saiu para o repositório poder ficar privado.
// Lê o arquivo da publicação direto (sem navegador e sem rede).
import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

const deploy = readFileSync(new URL('../../.github/workflows/deploy.yml', import.meta.url), 'utf8')

test('publica só na Cloudflare, sem GitHub Pages', () => {
  expect(deploy).not.toContain('deploy-pages')
  expect(deploy).not.toContain('upload-pages-artifact')
  expect(deploy).not.toContain('pages: write')
  expect(deploy).toContain('wrangler@4 pages deploy dist')
})

test('sem os segredos da Cloudflare a publicação falha em vez de pular calada', () => {
  expect(deploy).toMatch(/::error title=Cloudflare::[^\n]*\n\s*exit 1/)
  expect(deploy).not.toContain('pular=1')
})

test('o assetlinks continua conferido antes de publicar', () => {
  expect(deploy).toContain('include-hidden-files: true')
  expect(deploy).toContain('node tests/conferir-assetlinks.mjs dist')
})

test('o site publicado sai com as proteções de cabeçalho', () => {
  const headers = readFileSync(new URL('../../public/_headers', import.meta.url), 'utf8')
  expect(headers).toContain("frame-ancestors 'none'")
  expect(headers).toContain('X-Frame-Options: DENY')
  expect(headers).toContain('Strict-Transport-Security: max-age=')
})

// 01/01/2027: a versão nova ficava esperando todas as abas fecharem, e quem já usava o app via as páginas /cena/ em branco.
test('a versão nova do app assume na hora, sem esperar fechar as abas', () => {
  const sw = readFileSync(new URL('../../dist-test/sw.js', import.meta.url), 'utf8')
  expect(sw).toContain('self.skipWaiting(),') // direto, fora do aviso SKIP_WAITING
  expect(sw).toContain('clientsClaim()')
})
