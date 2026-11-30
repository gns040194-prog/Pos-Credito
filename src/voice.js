// "A voz do seu ano": a dubladora ou o dublador que mais apareceu nos títulos que você viu no ano
// (personagens principais, fonte: Dublagem Wiki). Busca só ao abrir a retrospectiva; tudo fica em cache no aparelho.
import { dubCast, dubPhotos } from './dub'

const MAIN = 8 // só os 8 primeiros personagens de cada título (sem pontas)
const MIN_TITLES = 2

/** items: watchedItems do ano; meta: detalhes (o = título original, y = ano). onProgress(feitos, total) */
export async function yearVoice(items, meta, onProgress) {
  const list = items.filter((i) => meta[i.t.key] && !meta[i.t.key].err)
  const votes = new Map() // página do dublador → { page, name, titles: Set, roles: [], min }
  let done = 0
  const queue = [...list]
  const worker = async () => {
    while (queue.length) {
      const it = queue.shift()
      const x = meta[it.t.key]
      const [type, id] = it.t.key.split(':')
      const r = await dubCast({ type, id: Number(id), title: it.t.title, original: x.o, year: x.y }).catch(() => null)
      const seen = new Set()
      for (const row of (r?.cast || []).slice(0, MAIN)) {
        const d = row.dubbers[0]
        if (!d?.page || seen.has(d.page)) continue
        seen.add(d.page)
        const v = votes.get(d.page) || { page: d.page, name: d.name, titles: new Set(), roles: [], min: 0 }
        if (!v.titles.has(it.t.key)) { v.titles.add(it.t.key); v.min += it.min || 0 }
        v.roles.push({ character: row.character.replace(/\s*\(.*?\)\s*$/, ''), title: it.t.title })
        votes.set(d.page, v)
      }
      onProgress?.(++done, list.length)
    }
  }
  await Promise.all(Array.from({ length: 3 }, worker))
  const best = [...votes.values()].sort((a, b) => b.titles.size - a.titles.size || b.min - a.min)[0]
  if (!best || best.titles.size < MIN_TITLES) return null
  let photo = null
  try { photo = (await dubPhotos([best.page]))[best.page] || null } catch { /* sem foto */ }
  return { page: best.page, name: best.name, n: best.titles.size, roles: best.roles, photo }
}
