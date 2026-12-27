// Confere se a pasta publicada tem o .well-known/assetlinks.json do app da Play, igual ao de public/.
// Sem esse arquivo o Android não confia no site e o app da Play abre com a barra de endereço.
// Uso: node tests/conferir-assetlinks.mjs dist
import { readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'

const pasta = process.argv[2] || 'dist'
const publicado = join(pasta, '.well-known', 'assetlinks.json')
const original = join('public', '.well-known', 'assetlinks.json')

function falhar(msg) {
  console.error(`::error title=assetlinks::${msg}`)
  process.exit(1)
}

if (!existsSync(publicado)) falhar(`${publicado} não existe: o app da Play perderia a verificação.`)
const texto = readFileSync(publicado)
if (!texto.equals(readFileSync(original))) falhar(`${publicado} está diferente de ${original}.`)

let dados
try {
  dados = JSON.parse(texto.toString('utf8'))
} catch {
  falhar(`${publicado} não é um JSON válido.`)
}
const app = Array.isArray(dados) && dados.find((d) => d?.target?.package_name === 'br.com.sublu.poscredito')
if (!app) falhar(`${publicado} não tem o pacote br.com.sublu.poscredito.`)
if (!app.relation?.includes('delegate_permission/common.handle_all_urls')) falhar(`${publicado} não tem a permissão handle_all_urls.`)
if (!app.target.sha256_cert_fingerprints?.length) falhar(`${publicado} não tem as digitais do certificado.`)

console.log(`OK: ${publicado} existe, é JSON válido e é igual ao de public/ (${app.target.sha256_cert_fingerprints.length} digitais).`)
