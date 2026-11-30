// Espaço no aparelho: o navegador dá só uns 5 MB para o app.
// Aqui ficam as regras: o que é CACHE (pode apagar, o app busca de novo) e o que é DADO (nunca apagar:
// sua lista, configurações, login). Se o espaço encher, apagamos cache — nunca dado.

// Caches (podem ser apagados a qualquer momento)
const CACHE = [
  'poscredito:dub:', 'poscredito:dubfoto:', 'poscredito:dubmatch:', 'poscredito:dubber:',
  'poscredito:sug:', 'poscredito:sug2:', 'poscredito:cal:', 'poscredito:porque:', 'poscredito:meta:',
  'poscredito:lanc:', 'poscredito:tv:', 'poscredito:cenas:', 'poscredito:cidades', 'poscredito:eventos',
]
// Versões antigas que o app não usa mais (lixo deixado por atualizações)
const CURRENT = { 'poscredito:meta:': 'poscredito:meta:v2', 'poscredito:porque:': 'poscredito:porque:v8', 'poscredito:lanc:': 'poscredito:lanc:v1' }
const OBSOLETE = ['poscredito:sug:'] // trocado por sug2 (recomendações com época)

const LIMIT = 3_500_000 // caracteres: acima disso, limpa cache (o navegador costuma travar perto de 5 milhões)
const TARGET = 2_000_000

const isCache = (k) => CACHE.some((p) => k.startsWith(p))
const isObsolete = (k) => OBSOLETE.some((p) => k.startsWith(p)) || Object.entries(CURRENT).some(([p, cur]) => k.startsWith(p) && k !== cur)

let ls = null
try { ls = window.localStorage } catch { /* bloqueado (aba anônima de alguns navegadores) */ }
const rawSet = ls ? Storage.prototype.setItem : null

function entries() {
  const out = []
  if (!ls) return out
  for (let i = 0; i < ls.length; i++) {
    const k = ls.key(i)
    const v = ls.getItem(k) || ''
    out.push({ k, size: k.length + v.length, at: Number(v.match(/"at":(\d{10,})/)?.[1]) || 0 })
  }
  return out
}

/** Quanto o app está usando (em caracteres) */
export const usage = () => entries().reduce((a, e) => a + e.size, 0)

/** Apaga cache até sobrar `target` (mais antigos primeiro; os grandes de uma vez). Nunca apaga dados. */
export function freeSpace(target = TARGET, keep = null) {
  const all = entries()
  let total = all.reduce((a, e) => a + e.size, 0)
  const victims = all.filter((e) => isCache(e.k) && e.k !== keep).sort((a, b) => a.at - b.at || b.size - a.size)
  for (const e of victims) {
    if (total <= target) break
    try { ls.removeItem(e.k) } catch { /* ignora */ }
    total -= e.size
  }
  return total
}

/** Ao abrir o app: tira o lixo de versões antigas e, se estiver perto do limite, limpa cache */
export function tidy() {
  if (!ls) return
  for (const e of entries()) if (isObsolete(e.k)) try { ls.removeItem(e.k) } catch { /* ignora */ }
  if (usage() > LIMIT) freeSpace()
}

// Rede de segurança: se qualquer gravação falhar por falta de espaço, limpa cache e tenta de novo uma vez.
// Assim a sua lista (o mais importante) nunca deixa de ser salva por causa de cache.
if (ls && rawSet) {
  Storage.prototype.setItem = function (k, v) {
    try { return rawSet.call(this, k, v) } catch (e) {
      if (this !== ls || !/quota|exceed/i.test(`${e?.name} ${e?.message}`)) throw e
      freeSpace(TARGET, k)
      return rawSet.call(this, k, v)
    }
  }
}
