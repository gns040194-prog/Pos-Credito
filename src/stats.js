// Estatísticas: cálculo a partir da sua lista + detalhes do TMDB guardados no aparelho
import { useEffect, useState } from 'react'
import { tmdb, GENRES } from './tmdb'
import { displayName } from './store'

// ---------- Detalhes extras (país, emissora, elenco) ----------
const K_META = 'poscredito:meta:v2' // v2: + título original e ano (para achar a dublagem)
let meta = null
const loadMeta = () => {
  if (!meta) try { meta = JSON.parse(localStorage.getItem(K_META) || '{}') } catch { meta = {} }
  return meta
}
const saveMeta = () => { try { localStorage.setItem(K_META, JSON.stringify(meta)) } catch { /* cheio */ } }
const inflight = new Map()

async function fetchMeta(key) {
  const [type, id] = key.split(':')
  const d = await tmdb(`/${type}/${id}`, { append_to_response: 'credits' })
  const c = d.origin_country?.length ? d.origin_country : (d.production_countries || []).map((x) => x.iso_3166_1)
  return {
    c: c.slice(0, 2),
    n: (d.networks || []).slice(0, 2).map((x) => ({ id: x.id, name: x.name })),
    p: (d.credits?.cast || []).slice(0, 6).map((x) => ({ id: x.id, name: x.name, f: x.profile_path || null })),
    g: (d.genres || []).map((x) => x.id),
    o: d.original_title || d.original_name || null,
    y: (d.release_date || d.first_air_date || '').slice(0, 4) || null,
  }
}

/** Busca (aos poucos) os detalhes dos títulos que faltam; devolve { meta, pending } */
export function useTitleMeta(keys) {
  const [, tick] = useState(0)
  const m = loadMeta()
  const missing = keys.filter((k) => !m[k])
  const sig = missing.join(',')
  useEffect(() => {
    if (!missing.length) return
    let alive = true
    const queue = [...missing]
    let dirty = 0
    const worker = async () => {
      while (alive && queue.length) {
        const k = queue.shift()
        if (meta[k]) continue
        try {
          if (!inflight.has(k)) inflight.set(k, fetchMeta(k))
          meta[k] = await inflight.get(k)
        } catch { meta[k] = { c: [], n: [], p: [], g: [], err: 1 } }
        finally { inflight.delete(k) }
        if (++dirty % 8 === 0 || !queue.length) { saveMeta(); if (alive) tick((x) => x + 1) }
      }
    }
    Promise.all(Array.from({ length: 4 }, worker)).then(() => { saveMeta(); if (alive) tick((x) => x + 1) })
    return () => { alive = false; saveMeta() }
  }, [sig]) // eslint-disable-line react-hooks/exhaustive-deps
  return { meta: m, pending: missing.length }
}

// ---------- Nomes ----------
let regionNames = null
export function countryName(code) {
  try { regionNames ||= new Intl.DisplayNames(['pt-BR'], { type: 'region' }); return regionNames.of(code) } catch { return code }
}
export const flag = (code) => (/^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0))) : '🌐')
export const genreName = (id) => GENRES[id] || null
export const fmtHours = (min) => {
  const h = Math.floor(min / 60)
  const d = Math.floor(h / 24)
  return d >= 2 ? `${d} dias e ${h % 24} h` : `${h} h ${min % 60} min`
}
export const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

// ---------- Cálculo ----------
/** Data em que viu o filme (ou terminou a série). Títulos antigos usam a última alteração. */
export const seenAt = (t) => t.watched_at || t.updated_at || null
const kindOf = (t) => (t.anime ? 'animes' : t.media_type === 'movie' ? 'filmes' : 'series')

/** Títulos vistos, com tempo e episódios; filtra por categoria e (opcional) ano */
export function watchedItems(titles, episodes, { kind = 'tudo', year = null } = {}) {
  const out = []
  const inYear = (iso) => !year || (iso && iso.slice(0, 4) === String(year))
  for (const t of Object.values(titles)) {
    if (kind !== 'tudo' && kindOf(t) !== kind) continue
    if (t.media_type === 'movie') {
      if (t.status !== 'assistido' || !inYear(seenAt(t))) continue
      out.push({ t, min: (t.runtime || 0) * (1 + (t.rewatch_count || 0)), eps: [], at: seenAt(t) })
    } else {
      const all = Object.values(episodes[t.tmdb_id] || {})
      const eps = all.filter((e) => inYear(e.watched_at))
      const done = t.status === 'assistido' && !all.length && inYear(seenAt(t)) // marcada inteira sem episódios
      if (!eps.length && !done) continue
      const rt = t.runtime || 0
      out.push({ t, min: eps.reduce((a, e) => a + (e.runtime || rt), 0), eps, at: eps.map((e) => e.watched_at).sort().pop() || seenAt(t) })
    }
  }
  return out
}

const top = (map, n) => [...map.values()].sort((a, b) => b.n - a.n || b.min - a.min).slice(0, n)
const bump = (map, id, base, min) => { const x = map.get(id) || { ...base, n: 0, min: 0 }; x.n++; x.min += min; map.set(id, x) }

/** Resumo completo; m = detalhes do TMDB */
export function summarize(items, m, groups = {}) {
  const genres = new Map(), countries = new Map(), networks = new Map(), people = new Map(), mates = new Map()
  let movies = 0, eps = 0, minutes = 0
  const shows = new Set()
  const byMonth = Array.from({ length: 12 }, () => ({ n: 0, min: 0 }))
  for (const it of items) {
    const { t } = it
    const x = m[t.key] || {}
    minutes += it.min
    if (t.media_type === 'movie') { movies++; const mo = Number(it.at?.slice(5, 7)) - 1; if (mo >= 0) { byMonth[mo].n++; byMonth[mo].min += it.min } }
    else {
      shows.add(t.key); eps += it.eps.length
      for (const e of it.eps) { const mo = Number(e.watched_at?.slice(5, 7)) - 1; if (mo >= 0) { byMonth[mo].n++; byMonth[mo].min += e.runtime || t.runtime || 0 } }
    }
    const g = t.genre_ids?.length ? t.genre_ids : x.g || []
    for (const id of new Set(g)) if (GENRES[id]) bump(genres, id, { id, name: GENRES[id] }, it.min)
    for (const c of x.c || []) bump(countries, c, { id: c, name: countryName(c), flag: flag(c) }, it.min)
    for (const nw of x.n || []) bump(networks, nw.id, { id: nw.id, name: nw.name }, it.min)
    for (const p of x.p || []) bump(people, p.id, { id: p.id, name: p.name, f: p.f }, it.min)
    for (const u of groups[t.key]?.members || []) bump(mates, u, { id: u, name: displayName(u) }, it.min)
  }
  const n = items.length || 1
  const nTv = items.filter((i) => i.t.media_type === 'tv').length || 1
  const pct = (list, d = n) => list.map((x) => ({ ...x, pct: Math.round((x.n / d) * 100) }))
  const topShow = items.filter((i) => i.t.media_type === 'tv').sort((a, b) => b.eps.length - a.eps.length || b.min - a.min)[0] || null
  const rated = items.filter((i) => i.t.rating).sort((a, b) => b.t.rating - a.t.rating || (b.at || '').localeCompare(a.at || ''))
  const bestMonth = byMonth.reduce((b, x, i) => (x.min > (byMonth[b]?.min || 0) ? i : b), -1)
  return {
    count: items.length, movies, eps, shows: shows.size, minutes,
    genres: pct(top(genres, 6)), countries: pct(top(countries, 6)), networks: pct(top(networks, 6), nTv),
    people: top(people, 10).filter((p) => p.n > 1), mates: top(mates, 3),
    topShow, best: rated.slice(0, 3), byMonth, bestMonth: byMonth[bestMonth]?.min ? bestMonth : -1,
  }
}

/** Anos que têm algo assistido (mais recente primeiro) */
export function yearsWithData(titles, episodes) {
  const ys = new Set()
  for (const it of watchedItems(titles, episodes)) {
    if (it.t.media_type === 'movie') { const y = it.at?.slice(0, 4); if (y) ys.add(Number(y)) }
    else for (const e of it.eps) ys.add(Number(e.watched_at?.slice(0, 4)))
    if (it.t.media_type === 'tv' && !it.eps.length && it.at) ys.add(Number(it.at.slice(0, 4)))
  }
  return [...ys].filter((y) => y > 1990).sort((a, b) => b - a)
}

/** Ano da retrospectiva em destaque: dezembro → ano atual; até 15/jan → ano anterior */
export function retroYear(now = new Date()) {
  if (now.getMonth() === 11) return now.getFullYear()
  if (now.getMonth() === 0 && now.getDate() <= 15) return now.getFullYear() - 1
  return null
}
