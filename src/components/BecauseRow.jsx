// "Porque você assistiu X": recomendações do TMDB (sem o que você já viu).
import { useEffect, useState } from 'react'
import { tmdb } from '../tmdb'
import { useStore } from '../store'
import QuickCard from './QuickCard'
import { Dislikeable, DislikeHint, useDislikedSet } from '../dislike'
import { eraFloor, eraYear, itemYear, stillOn, nowYear, RECENT_YEARS } from '../era'

const K = 'poscredito:porque:v8'
const TTL = 7 * 864e5
const readCache = () => { try { return JSON.parse(localStorage.getItem(K) || '{}') } catch { return {} } }
function writeCache(key, items) {
  const c = readCache()
  c[key] = { at: Date.now(), items }
  const keys = Object.keys(c).sort((a, b) => c[b].at - c[a].at).slice(0, 40) // guarda só os 40 mais recentes
  try { localStorage.setItem(K, JSON.stringify(Object.fromEntries(keys.map((k) => [k, c[k]])))) } catch { /* cheio */ }
}

// Só as recomendações oficiais do TMDB (2 páginas). Sem "spin-off": o TMDB não tem esse dado e adivinhar errava.
// Séries antigas ganham a marca "live" se ainda estão no ar (aí contam como recentes).
async function build(type, d) {
  const pages = await Promise.allSettled([1, 2].map((page) => tmdb(`/${type}/${d.id}/recommendations`, { page })))
  const seen = new Set()
  const out = []
  for (const r of pages) {
    if (r.status !== 'fulfilled') continue
    for (const it of r.value.results || []) if (!seen.has(it.id) && it.id !== d.id) { seen.add(it.id); out.push({ ...pick(it), genre_ids: it.genre_ids || [], media_type: it.media_type || type }) }
  }
  const list = out.slice(0, 20)
  const old = list.filter((it) => it.media_type === 'tv' && (itemYear(it) || 9999) < nowYear() - RECENT_YEARS)
  await Promise.allSettled(old.map(async (it) => { it.live = await stillOn(it.id) }))
  return list
}
const pick = (x) => ({ id: x.id, title: x.title, name: x.name, poster_path: x.poster_path, release_date: x.release_date, first_air_date: x.first_air_date, genre_ids: (x.genres || []).map((g) => g.id), overview: x.overview })

export default function BecauseRow({ type, d }) {
  const titles = useStore((s) => s.titles)
  const nope = useDislikedSet()
  const key = `${type}:${d.id}`
  const [items, setItems] = useState(() => { const c = readCache()[key]; return c && Date.now() - c.at < TTL ? c.items : null })
  useEffect(() => {
    if (items) return
    let live = true
    build(type, d).then((r) => { writeCache(key, r); if (live) setItems(r) }, () => live && setItems([]))
    return () => (live = false)
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  // época: a sua (recente = últimos 6 anos) ou a do título aberto, se ele for antigo
  const seedYear = eraYear(type, d)
  const minYear = seedYear ? Math.min(eraFloor(titles), seedYear - 3) : eraFloor(titles)
  const fits = (it) => { const y = itemYear(it); return !y || y >= minYear || it.live }
  const shown = (items || []).filter((it) => fits(it) && !nope.has(`${it.media_type || type}:${it.id}`) && !['assistido', 'abandonei'].includes(titles[`${it.media_type || type}:${it.id}`]?.status))
  if (items && !shown.length) return null
  return (
    <section className="box because">
      <h2>Porque você assistiu {d.name || d.title}</h2>
      <DislikeHint />
      <div className="hscroll">
        {!items ? Array.from({ length: 4 }, (_, i) => <div key={i} className="card skel" />) : shown.map((it) => <Dislikeable key={`${it.media_type}:${it.id}`} it={it} type={it.media_type || type}><QuickCard it={it} type={it.media_type || type} /></Dislikeable>)}
      </div>
    </section>
  )
}
