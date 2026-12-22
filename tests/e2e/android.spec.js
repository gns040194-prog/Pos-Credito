// App Android (TWA) na Google Play: o arquivo de verificação do domínio precisa estar no ar, sem redirecionar,
// com o nome do pacote e as impressões digitais das chaves (sem ele, o app abre com a barra do navegador).
import { test, expect } from '@playwright/test'

test('assetlinks.json libera o app Android br.com.sublu.poscredito a abrir o site em tela cheia', async ({ request }) => {
  const r = await request.get('/.well-known/assetlinks.json', { maxRedirects: 0 })
  expect(r.status()).toBe(200)
  expect(r.headers()['content-type']).toContain('application/json')
  const lista = JSON.parse(await r.text())
  expect(Array.isArray(lista)).toBe(true)
  const app = lista.find((s) => s.target?.namespace === 'android_app')
  expect(app.target.package_name).toBe('br.com.sublu.poscredito')
  expect(app.relation).toContain('delegate_permission/common.handle_all_urls')
  const digitais = app.target.sha256_cert_fingerprints
  expect(digitais.length).toBeGreaterThanOrEqual(1)
  for (const d of digitais) expect(d).toMatch(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/)
  expect(new Set(digitais).size).toBe(digitais.length)
  // Chave de assinatura do app (Play App Signing, a que vale no celular) e chave de envio (android/chave-de-envio.sha256).
  expect(digitais).toContain('40:B7:71:DA:A5:76:12:73:0D:68:3F:1F:87:50:95:73:5D:C1:17:36:C4:7D:4A:E8:04:F8:6E:37:75:D1:48:65')
  expect(digitais).toContain('3D:30:A2:AA:4A:65:38:59:F1:92:8E:EA:CC:18:83:61:9B:9D:8C:36:18:28:D9:10:E5:06:C2:73:9F:8B:AD:9A')
})
