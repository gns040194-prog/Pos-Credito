// "Porque você assistiu X": spin-offs primeiro, depois recomendações (sem o que você já viu).
import { useEffect, useState } from 'react'
import { tmdb, titleOf } from '../tmdb'
import { useStore } from '../store'
import QuickCard from './QuickCard'

const K = 'poscredito:porque:v6'
const TTL = 7 * 864e5
const norm = (s = '') => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
const readCache = () => { try { return JSON.parse(localStorage.getItem(K) || '{}') } catch { return {} } }
function writeCache(key, items) {
  const c = readCache()
  c[key] = { at: Date.now(), items }
  const keys = Object.keys(c).sort((a, b) => c[b].at - c[a].at).slice(0, 40) // guarda só os 40 mais recentes
  try { localStorage.setItem(K, JSON.stringify(Object.fromEntries(keys.map((k) => [k, c[k]])))) } catch { /* cheio */ }
}

async function build(type, d) {
  const pool = new Map()
  const k = (t, id) => `${t}:${id}`
  const add = (t, it, from) => { if (t !== 'movie' && t !== 'tv') return; const key = k(t, it.id); if (key !== k(type, d.id) && !pool.has(key)) pool.set(key, { it: { ...it, media_type: t }, from }) }
  const parentDate = d.first_air_date || d.release_date || ''
  // quem fez: criadores (série) ou diretores (filme)
  const makers = type === 'tv' ? (d.created_by || []).slice(0, 3).map((c) => c.id)
    : (d.credits?.crew || []).filter((c) => c.job === 'Director').slice(0, 2).map((c) => c.id)
  const q = d.original_name || d.original_title || d.name || d.title
  const qPt = d.name || d.title
  // elenco principal da obra original: série = 20 com mais episódios (mín. 3); filme = 10 de maior destaque
  const mainCast = (x) => type === 'tv'
    ? [...(x?.cast || [])].filter((c) => (c.total_episode_count ?? 99) >= 3).sort((a, b) => (b.total_episode_count || 0) - (a.total_episode_count || 0)).slice(0, 20).map((c) => c.id)
    : [...(x?.cast || [])].sort((a, b) => (a.order ?? 99) - (b.order ?? 99)).slice(0, 10).map((c) => c.id)
  const castOf = (x) => (x?.cast || []).slice(0, 80).map((c) => c.id)
  // os 10 principais do título candidato (mais episódios / mais destaque)
  const topOf = (x, t) => [...(x?.cast || [])].sort((a, b) => t === 'tv' ? (b.total_episode_count || 0) - (a.total_episode_count || 0) : (a.order ?? 99) - (b.order ?? 99)).slice(0, 10).map((c) => c.id)
  const [pc, recs, sTv, sMovie, sTv2, sMovie2, ...byMaker] = await Promise.allSettled([
    tmdb(`/${type}/${d.id}/${type === 'tv' ? 'aggregate_credits' : 'credits'}`),
    tmdb(`/${type}/${d.id}/recommendations`),
    tmdb('/search/tv', { query: q }), tmdb('/search/movie', { query: q }),
    qPt && qPt !== q ? tmdb('/search/tv', { query: qPt }) : Promise.reject(), qPt && qPt !== q ? tmdb('/search/movie', { query: qPt }) : Promise.reject(),
    ...makers.map((pid) => tmdb(`/person/${pid}/combined_credits`)),
  ])
  const base = [norm(d.name || d.title), norm(d.original_name || d.original_title)].filter((x) => x.length > 2)
  // nome derivado: o nome da obra aparece no começo, no fim ou no meio (ex.: "Boruto: Naruto Next Generations")
  const titleMatch = (it) => [norm(titleOf(it)), norm(it.original_name || it.original_title)].some((n) => base.some((b) => n !== b && (` ${n} `).includes(` ${b} `)))
  if (recs.status === 'fulfilled') recs.value.results.forEach((it) => add(type, it, 'rec'))
  ;[[sTv, 'tv'], [sMovie, 'movie'], [sTv2, 'tv'], [sMovie2, 'movie']].forEach(([r, t]) => { if (r.status === 'fulfilled') r.value.results.filter(titleMatch).slice(0, 5).forEach((it) => add(t, it, 'nome')) })
  for (const r of byMaker) {
    if (r.status !== 'fulfilled') continue
    for (const it of [...(r.value.crew || []), ...(r.value.cast || [])]) {
      const t = it.media_type
      if (type === 'movie' && t !== 'tv') continue // de filme: só séries do diretor (filme→filme só pelo nome)
      const date = it.first_air_date || it.release_date || ''
      if (date && parentDate && date < parentDate) continue // só o que veio depois
      add(t, it, 'criador')
    }
  }

  // confere pelos detalhes: estúdio em comum (e criador, em séries) — só nos mais prováveis
  const creators = new Set((d.created_by || []).map((p) => p.id))
  const parentCast = new Set(pc.status === 'fulfilled' ? mainCast(pc.value) : mainCast(d.credits))
  const companies = new Set((d.production_companies || []).map((c) => c.id))
  const all = [...pool.values()]
  const check = [...all.filter((c) => c.from === 'nome').slice(0, 10), ...all.filter((c) => c.from === 'criador').slice(0, 10), ...all.filter((c) => c.from === 'rec').slice(0, 4)]
  const det = await Promise.allSettled(check.map((c) => tmdb(`/${c.it.media_type}/${c.it.id}`, { append_to_response: c.it.media_type === 'tv' ? 'aggregate_credits' : 'credits' })))
  det.forEach((r, i) => {
    if (r.status !== 'fulfilled') return
    const x = r.value, c = check[i]
    const sharedCompany = (x.production_companies || []).some((p) => companies.has(p.id))
    const cred = x.aggregate_credits || x.credits
    const strongCast = topOf(cred, c.it.media_type).some((id) => parentCast.has(id)) // principal nas DUAS obras
    const weakCast = castOf(cred).some((id) => parentCast.has(id)) // participação (ex.: Homelander em Gen V)
    const sharedCreator = (x.created_by || []).some((p) => creators.has(p.id)) || c.from === 'criador'
    // spin-off = mesmo estúdio + (nome derivado OU alguém do ELENCO PRINCIPAL da original aparece). Figurante em comum não conta.
    // spin-off = mesmo estúdio + (nome derivado OU elenco principal nas duas OU participação + mesmos criadores)
    c.spin = sharedCompany && (titleMatch(x) || strongCast || (weakCast && sharedCreator))
    c.it = { ...c.it, ...pick(x), media_type: c.it.media_type }
  })
  const list = [...pool.values()].filter((c) => c.spin || c.from === 'rec')
  const when = (c) => c.it.first_air_date || c.it.release_date || '9999'
  list.sort((a, b) => (b.spin ? 1 : 0) - (a.spin ? 1 : 0) || (a.spin && b.spin ? when(a).localeCompare(when(b)) : 0))
  return list.slice(0, 16).map((c) => ({ ...c.it, spin: !!c.spin }))
}
const pick = (x) => ({ id: x.id, title: x.title, name: x.name, poster_path: x.poster_path, release_date: x.release_date, first_air_date: x.first_air_date, genre_ids: (x.genres || []).map((g) => g.id), overview: x.overview })

export default function BecauseRow({ type, d }) {
  const titles = useStore((s) => s.titles)
  const key = `${type}:${d.id}`
  const [items, setItems] = useState(() => { const c = readCache()[key]; return c && Date.now() - c.at < TTL ? c.items : null })
  useEffect(() => {
    if (items) return
    let live = true
    build(type, d).then((r) => { writeCache(key, r); if (live) setItems(r) }, () => live && setItems([]))
    return () => (live = false)
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  const shown = (items || []).filter((it) => !['assistido', 'abandonei'].includes(titles[`${it.media_type || type}:${it.id}`]?.status))
  if (items && !shown.length) return null
  return (
    <section className="box because">
      <h2>Porque você assistiu {d.name || d.title}</h2>
      <div className="hscroll">
        {!items ? Array.from({ length: 4 }, (_, i) => <div key={i} className="card skel" />) : shown.map((it) => <QuickCard key={`${it.media_type}:${it.id}`} it={it} type={it.media_type || type} note={it.spin ? 'Spin-off' : null} />)}
      </div>
    </section>
  )
}
