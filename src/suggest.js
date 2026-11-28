// "Sugeridos para você": recomendações do TMDB a partir do que você viu e avaliou bem,
// ajustadas pelos seus gêneros preferidos.
import { tmdb, recommendations, GENRES } from './tmdb'
import { getState, myId } from './store'

const TTL = 12 * 3600e3

function genrePrefs(titles) {
  const w = {}
  for (const t of titles) {
    if (t.status !== 'assistido' && t.status !== 'assistindo') continue
    for (const g of t.genre_ids || []) w[g] = (w[g] || 0) + ((t.rating ?? 3.5) - 2)
  }
  const max = Math.max(0, ...Object.values(w))
  if (max > 0) for (const g in w) w[g] = Math.max(0, w[g] / max)
  return w
}

export async function suggestions({ seeds: maxSeeds = 8, pages = 1 } = {}) {
  const st = getState()
  const titles = Object.values(st.titles)
  const inList = new Set(Object.keys(st.titles))
  const seeds = titles
    .filter((t) => (t.status === 'assistido' || t.status === 'assistindo') && (t.rating == null || t.rating >= 4))
    .sort((a, b) => (b.rating ?? 3.5) - (a.rating ?? 3.5) || b.updated_at.localeCompare(a.updated_at))
    .slice(0, maxSeeds)

  const cacheKey = `poscredito:sug:${myId()}:${maxSeeds}:${pages}`
  const sig = seeds.map((s) => s.key + (s.rating ?? '')).join('|') + '#' + inList.size
  try {
    const c = JSON.parse(localStorage.getItem(cacheKey) || 'null')
    if (c && c.sig === sig && Date.now() - c.at < TTL) return c.items
  } catch { /* ignora */ }

  const prefs = genrePrefs(titles)
  const pool = new Map()
  const add = (it, type, contrib, reason) => {
    if (type !== 'movie' && type !== 'tv') return
    const key = `${type}:${it.id}`
    if (inList.has(key)) return
    const c = pool.get(key) || { it: { ...it, media_type: type }, score: 0, best: -1, reason: null }
    c.score += contrib
    if (contrib > c.best) { c.best = contrib; c.reason = reason }
    pool.set(key, c)
  }

  const jobs = seeds.flatMap((s) => Array.from({ length: pages }, (_, p) => ({ s, p: p + 1 })))
  const res = await Promise.allSettled(jobs.map(({ s, p }) => (p === 1 ? recommendations(s.media_type, s.tmdb_id) : tmdb(`/${s.media_type}/${s.tmdb_id}/recommendations`, { page: p }))))
  res.forEach((r, i) => {
    if (r.status !== 'fulfilled') return
    const { s, p } = jobs[i]
    const sw = (s.rating ?? 3.5) - 2
    r.value.results.forEach((it, rank) => add(it, it.media_type || s.media_type, sw * (1 - (rank + (p - 1) * 20) / 60), `Porque você viu ${s.title}`))
  })

  // Sem histórico suficiente: usa os gêneros preferidos
  if (pool.size < 10) {
    const top = Object.entries(prefs).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([g]) => Number(g))
    const extra = await Promise.allSettled(top.flatMap((g) => [
      tmdb('/discover/movie', { with_genres: g, sort_by: 'vote_average.desc', 'vote_count.gte': '500' }).then((d) => ({ d, g, type: 'movie' })),
      tmdb('/discover/tv', { with_genres: g, sort_by: 'vote_average.desc', 'vote_count.gte': '300' }).then((d) => ({ d, g, type: 'tv' })),
    ]))
    extra.forEach((r) => r.status === 'fulfilled' && r.value.d.results.forEach((it, rank) => add(it, r.value.type, 0.8 * (1 - rank / 40), `Porque você curte ${GENRES[r.value.g] || 'esse gênero'}`)))
  }

  const items = [...pool.values()]
    .map((c) => {
      const gm = Math.max(0, ...(c.it.genre_ids || []).map((g) => prefs[g] || 0))
      return { ...c, score: c.score + gm * 1.5 + ((c.it.vote_average || 0) / 10) * 0.5 }
    })
    .sort((a, b) => b.score - a.score)
    .map((c) => ({ id: c.it.id, media_type: c.it.media_type, title: c.it.title, name: c.it.name, poster_path: c.it.poster_path, release_date: c.it.release_date, first_air_date: c.it.first_air_date, reason: c.reason }))

  try { localStorage.setItem(cacheKey, JSON.stringify({ sig, at: Date.now(), items })) } catch { /* ignora */ }
  return items
}
