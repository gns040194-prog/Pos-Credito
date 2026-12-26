// Verificação do app da Play (TWA): o site tem que entregar /.well-known/assetlinks.json como texto JSON.
// Sem ele o Android não confia no site e o app da Play abre com a barra de endereço.
// Em 26/12/2026 o arquivo ficou de fora da Cloudflare porque o upload-artifact ignora pastas com ponto: estes testes evitam que volte.
import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const ORIGINAL = readFileSync('public/.well-known/assetlinks.json', 'utf8')

test('o build tem o assetlinks.json igual ao de public/ e o site entrega como JSON', async ({ request }) => {
  // dist-test é o build que o servidor dos testes usa (npm run build:test)
  const saida = execFileSync('node', ['tests/conferir-assetlinks.mjs', 'dist-test'], { encoding: 'utf8' })
  expect(saida).toContain('OK:')

  const r = await request.get('/.well-known/assetlinks.json')
  expect(r.status()).toBe(200)
  expect(r.headers()['content-type']).toContain('application/json')
  const texto = await r.text()
  expect(texto).toBe(ORIGINAL)
  const dados = JSON.parse(texto)
  expect(dados[0].target.package_name).toBe('br.com.sublu.poscredito')
  expect(dados[0].relation).toContain('delegate_permission/common.handle_all_urls')
})

test('a publicação leva a pasta .well-known para a Cloudflare e confere o arquivo antes de publicar', async () => {
  const wf = readFileSync('.github/workflows/deploy.yml', 'utf8')
  // o artefato "dist" é o que a Cloudflare publica: precisa incluir pastas com ponto
  const upload = wf.slice(wf.indexOf('name: dist'), wf.indexOf('deploy:'))
  expect(upload).toMatch(/include-hidden-files:\s*true/)
  // a conferência roda no build e de novo logo antes do deploy da Cloudflare
  expect(wf.match(/node tests\/conferir-assetlinks\.mjs dist/g)?.length).toBe(2)
  expect(wf.indexOf('conferir-assetlinks.mjs dist', wf.indexOf('cloudflare:'))).toBeLessThan(wf.indexOf('wrangler@4 pages deploy'))
})

test('o app guardado no celular não troca o assetlinks pela tela do app', async () => {
  // o service worker manda toda navegação para o index.html, menos o que está na lista de exceções
  const sw = readFileSync('dist-test/sw.js', 'utf8')
  expect(sw).toContain('\\/\\.well-known\\/')
})

test('o conferidor recusa um build sem o assetlinks', async () => {
  let erro = ''
  try {
    execFileSync('node', ['tests/conferir-assetlinks.mjs', 'pasta-que-nao-existe'], { encoding: 'utf8', stdio: 'pipe' })
  } catch (e) {
    erro = String(e.stderr)
  }
  expect(erro).toContain('não existe')
})
