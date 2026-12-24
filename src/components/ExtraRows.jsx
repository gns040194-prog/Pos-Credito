// Fileiras opcionais do Início: categorias, atores favoritos e vozes favoritas
import { useStore } from '../store'
import { useAsync } from '../useAsync'
import { tmdb, person, filmography, catLink } from '../tmdb'
import { dubber, matchWork } from '../dub'
import { Row } from './ui'
import { useDislikedSet } from '../dislike'

// fora o que a pessoa já viu, abandonou ou marcou como Não curto
const seenFilter = (titles, nope) => (it) => {
  const k = `${it.media_type}:${it.id}`
  const st = titles[k]?.status
  return st !== 'assistido' && st !== 'abandonei' && !nope.has(k)
}

// alterna entre as fontes para nenhuma dominar a fileira
function roundRobin(lists, max = 24) {
  const out = []
  const seen = new Set()
  for (let i = 0; out.length < max && lists.some((l) => l[i]); i++) {
    for (const l of lists) {
      const it = l[i]
      if (!it) continue
      const k = it.media_type + it.id
      if (!seen.has(k)) { seen.add(k); out.push(it) }
      if (out.length >= max) break
    }
  }
  return out
}

export function CategoryRow({ c, hint = false }) {
  const titles = useStore((s) => s.titles)
  const nope = useDislikedSet()
  const q = useAsync(async () => {
    if (c.anime) {
      const d = await tmdb('/discover/tv', { with_genres: '16', with_original_language: 'ja', sort_by: 'popularity.desc', 'vote_count.gte': '50' })
      return d.results.map((r) => ({ ...r, media_type: 'tv' }))
    }
    const [m, t] = await Promise.all([
      c.movie ? tmdb('/discover/movie', { with_genres: c.movie, sort_by: 'popularity.desc', 'vote_count.gte': '100' }) : { results: [] },
      c.tv ? tmdb('/discover/tv', { with_genres: c.tv, sort_by: 'popularity.desc', 'vote_count.gte': '50' }) : { results: [] },
    ])
    return roundRobin([m.results.map((r) => ({ ...r, media_type: 'movie' })), t.results.map((r) => ({ ...r, media_type: 'tv' }))], 30)
  }, [c.key], 'home:cat')
  return <Row title={c.name} items={(q.data || []).filter(seenFilter(titles, nope)).slice(0, 20)} loading={q.loading && !q.data} more={catLink(c)} dislike hint={hint} />
}

export function FavActorsRow() {
  const titles = useStore((s) => s.titles)
  const nope = useDislikedSet()
  const favs = useStore((s) => s.favs)
  const people = Object.values(favs || {}).filter((f) => f.kind === 'person')
  const ids = people.map((p) => p.ref).sort().join(',')
  const q = useAsync(async () => {
    if (!ids) return []
    const all = await Promise.allSettled(ids.split(',').map((id) => person(id)))
    const lists = all.filter((r) => r.status === 'fulfilled').map((r) => {
      const p = r.value
      return filmography(p)
        .filter((c) => c.release_date || c.first_air_date)
        .sort((a, b) => (b.vote_count || 0) * 0.3 + (b.popularity || 0) - ((a.vote_count || 0) * 0.3 + (a.popularity || 0)))
        .map((c) => ({ ...c, _note: `Com ${p.name}` }))
    })
    return roundRobin(lists, 60)
  }, [ids], 'home:favatores')
  if (!people.length) return null
  return <Row title="Dos seus atores favoritos" items={(q.data || []).filter(seenFilter(titles, nope)).slice(0, 20)} loading={q.loading && !q.data} note={(it) => it._note} dislike hint={false} />
}

export function FavVoicesRow() {
  const titles = useStore((s) => s.titles)
  const nope = useDislikedSet()
  const favs = useStore((s) => s.favs)
  const voices = Object.values(favs || {}).filter((f) => f.kind === 'dubber')
  const pages = voices.map((v) => v.ref).sort().join('|')
  const q = useAsync(async () => {
    if (!pages) return []
    const lists = await Promise.all(pages.split('|').map(async (pg) => {
      try {
        const d = await dubber(pg)
        // trabalhos mais recentes primeiro, até 10 por voz
        const items = d.groups.flatMap((g) => g.items).filter((i) => i.year).sort((a, b) => b.year.localeCompare(a.year)).slice(0, 10)
        const matched = await Promise.all(items.map((i) => matchWork(i).then((m) => (m ? { ...m, _note: `Voz: ${d.name}${i.character ? ` (${i.character})` : ''}` } : null), () => null)))
        return matched.filter(Boolean)
      } catch { return [] }
    }))
    return roundRobin(lists, 40)
  }, [pages], 'home:favvozes')
  if (!voices.length) return null
  return <Row title="Das suas vozes favoritas" items={(q.data || []).filter(seenFilter(titles, nope)).slice(0, 20)} loading={q.loading && !q.data} note={(it) => it._note} dislike hint={false} />
}
