// "Porque você assistiu X": spin-offs primeiro, depois recomendações (sem o que você já viu).
import { useEffect, useState } from 'react'
import { tmdb, titleOf } from '../tmdb'
import { useStore } from '../store'
import QuickCard from './QuickCard'

const K = 'poscredito:porque:v1'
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
  const add = (it, from) => { if (it.id !== d.id && !pool.has(it.id)) pool.set(it.id, { it: { ...it, media_type: type }, from }) }
  const [recs, search, studio] = await Promise.allSettled([
    tmdb(`/${type}/${d.id}/recommendations`),
    tmdb(`/search/${type}`, { query: d.original_name || d.original_title || d.name || d.title }),
    d.production_companies?.[0] ? tmdb(`/discover/${type}`, { with_companies: String(d.production_companies[0].id), sort_by: type === 'tv' ? 'first_air_date.desc' : 'primary_release_date.desc' }) : Promise.reject(),
  ])
  const base = [norm(d.name || d.title), norm(d.original_name || d.original_title)].filter((x) => x.length > 2)
  const titleMatch = (it) => [norm(titleOf(it)), norm(it.original_name || it.original_title)].some((n) => base.some((b) => n !== b && (n.startsWith(b + ' ') || n.endsWith(' ' + b))))
  if (recs.status === 'fulfilled') recs.value.results.forEach((it) => add(it, 'rec'))
  if (search.status === 'fulfilled') search.value.results.filter(titleMatch).slice(0, 4).forEach((it) => add(it, 'nome'))
  if (studio.status === 'fulfilled') studio.value.results.slice(0, 6).forEach((it) => add(it, 'estudio'))

  // confere spin-off pelos detalhes (criadores e estúdio em comum) — só nos mais prováveis
  const creators = new Set((d.created_by || []).map((c) => c.id))
  const companies = new Set((d.production_companies || []).map((c) => c.id))
  const check = [...pool.values()].filter((c) => c.from !== 'rec' || [...pool.values()].indexOf(c) < 6).slice(0, 12)
  const det = await Promise.allSettled(check.map((c) => tmdb(`/${type}/${c.it.id}`)))
  det.forEach((r, i) => {
    if (r.status !== 'fulfilled') return
    const x = r.value
    const sharedCreator = (x.created_by || []).some((c) => creators.has(c.id))
    const sharedCompany = (x.production_companies || []).some((c) => companies.has(c.id))
    check[i].spin = sharedCreator || (titleMatch(x) && sharedCompany)
    check[i].it = { ...check[i].it, ...pick(x), media_type: type }
  })
  const list = [...pool.values()].filter((c) => c.spin || c.from === 'rec')
  list.sort((a, b) => (b.spin ? 1 : 0) - (a.spin ? 1 : 0))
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
  const shown = (items || []).filter((it) => !['assistido', 'abandonei'].includes(titles[`${type}:${it.id}`]?.status))
  if (items && !shown.length) return null
  return (
    <section className="box because">
      <h2>Porque você assistiu {d.name || d.title}</h2>
      <div className="hscroll">
        {!items ? Array.from({ length: 4 }, (_, i) => <div key={i} className="card skel" />) : shown.map((it) => <QuickCard key={it.id} it={it} type={type} note={it.spin ? 'Spin-off' : null} />)}
      </div>
    </section>
  )
}
