// Importar de outros apps (IMDb, Letterboxd, Netflix, TV Time). Leitura dos arquivos sem rede; reconhecimento via TMDB.
import { unzipSync, strFromU8 } from 'fflate'
import { tmdb, titleOf } from './tmdb'

/** CSV com aspas, vírgulas e quebras de linha dentro de campos */
export function parseCSV(text) {
  const rows = []
  let row = [], field = '', q = false
  const t = text.replace(/^﻿/, '')
  for (let i = 0; i < t.length; i++) {
    const c = t[i]
    if (q) {
      if (c === '"' && t[i + 1] === '"') { field += '"'; i++ } else if (c === '"') q = false
      else field += c
    } else if (c === '"') q = true
    else if (c === ',') { row.push(field); field = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++
      row.push(field); field = ''
      if (row.some((x) => x !== '')) rows.push(row)
      row = []
    } else field += c
  }
  row.push(field)
  if (row.some((x) => x !== '')) rows.push(row)
  if (!rows.length) return []
  const head = rows[0].map((h) => h.trim())
  return rows.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, (r[i] ?? '').trim()])))
}

/** Lê um ou vários arquivos (.csv ou .zip) e devolve { nome: linhas } */
export async function readFiles(files) {
  const out = {}
  for (const f of files) {
    const buf = new Uint8Array(await f.arrayBuffer())
    if (/\.zip$/i.test(f.name) || (buf[0] === 0x50 && buf[1] === 0x4b)) {
      const z = unzipSync(buf, { filter: (e) => /\.csv$/i.test(e.name) })
      for (const [name, data] of Object.entries(z)) out[name] = parseCSV(strFromU8(data))
    } else out[f.name] = parseCSV(new TextDecoder().decode(buf))
  }
  return out
}

/** Data do arquivo → ISO (aceita 2024-05-01, 01/05/2024, 5/1/24) */
export function toISODate(s) {
  s = String(s || '').trim()
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (m) return `${m[1]}-${m[2]}-${m[3]}T12:00:00.000Z`
  m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/)
  if (!m) return null
  let [a, b, y] = [Number(m[1]), Number(m[2]), Number(m[3])]
  if (y < 100) y += 2000
  let d = a, mo = b // padrão brasileiro: dia/mês
  if (b > 12) { d = b; mo = a } // formato americano: mês/dia
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null
  const iso = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}T12:00:00.000Z`
  return new Date(iso) > new Date() ? null : iso
}
const year = (s) => (String(s || '').match(/\d{4}/) || [''])[0]
const RANK = { quero: 1, abandonei: 2, assistindo: 2, assistido: 3 }

// ---------- Entradas: { kind: 'imdb'|'search', ... , status, rating, label } ----------

export function entriesIMDb(files) {
  const out = []
  for (const [name, rows] of Object.entries(files)) {
    if (!rows.length || !('Const' in rows[0])) continue
    const watchlist = 'Position' in rows[0] || /watchlist/i.test(name)
    for (const r of rows) {
      if (!/^tt\d+$/.test(r.Const)) continue
      const rating = Number(r['Your Rating'])
      out.push({ kind: 'imdb', id: r.Const, label: `${r.Title}${r.Year ? ` (${r.Year})` : ''}`, status: watchlist ? 'quero' : 'assistido', rating: rating ? Math.max(0.5, Math.round(rating) / 2) : null, date: watchlist ? null : toISODate(r['Date Rated']) })
    }
  }
  return out
}

export function entriesLetterboxd(files) {
  const out = []
  const pick = (re) => Object.entries(files).filter(([n]) => re.test(n.split('/').pop())).flatMap(([, r]) => r)
  const rated = new Map(pick(/^ratings\.csv$/i).map((r) => [`${r.Name}|${r.Year}`, Number(r.Rating)]))
  const watched = [...pick(/^diary\.csv$/i), ...pick(/^watched\.csv$/i), ...pick(/^ratings\.csv$/i)]
  const seen = new Set()
  for (const r of watched) {
    const k = `${r.Name}|${r.Year}`
    if (!r.Name || seen.has(k)) continue
    seen.add(k)
    const rt = rated.get(k)
    out.push({ kind: 'search', type: 'movie', query: r.Name, year: r.Year, label: `${r.Name}${r.Year ? ` (${r.Year})` : ''}`, status: 'assistido', rating: rt ? Math.max(0.5, Math.round(rt * 2) / 2) : null, date: toISODate(r['Watched Date'] || r.Date) })
  }
  for (const r of pick(/^watchlist\.csv$/i)) {
    const k = `${r.Name}|${r.Year}`
    if (!r.Name || seen.has(k)) continue
    seen.add(k)
    out.push({ kind: 'search', type: 'movie', query: r.Name, year: r.Year, label: `${r.Name}${r.Year ? ` (${r.Year})` : ''}`, status: 'quero', rating: null })
  }
  return out
}

const SEASON = /^(temporada|season|parte|part|volume|vol\.|livro|book|cap[ií]tulo|chapter|minissérie|minissérie limitada|limited series|série limitada|coleção|collection)\b/i
export function entriesNetflix(files) {
  const shows = new Map()
  const movies = new Map()
  for (const rows of Object.values(files)) {
    if (!rows.length || !('Title' in rows[0])) continue
    for (const r of rows) {
      const parts = r.Title.split(': ')
      const i = parts.findIndex((p, k) => k > 0 && SEASON.test(p.trim()))
      if (i > 0) {
        const name = parts.slice(0, i).join(': ')
        const sn = Number((parts[i].match(/\d+/) || [])[0]) || null
        const ep = parts.slice(i + 1).join(': ')
        const s = shows.get(name) || { name, eps: [] }
        s.eps.push({ season: /minis|limit|cole/i.test(parts[i]) ? 1 : sn, name: ep, date: toISODate(r.Date) })
        shows.set(name, s)
      } else if (!movies.has(r.Title)) movies.set(r.Title, { query: r.Title, date: toISODate(r.Date) })
    }
  }
  return [
    ...[...movies.values()].map((m) => ({ kind: 'search', type: 'multi', query: m.query, label: m.query, status: 'assistido', rating: null, date: m.date })),
    ...[...shows.values()].map((s) => ({ kind: 'search', type: 'tv', query: s.name, label: `${s.name} (${s.eps.length} episódio${s.eps.length > 1 ? 's' : ''})`, status: 'assistindo', rating: null, netflixEps: s.eps })),
  ]
}

// TV Time (encerrou em 15/07/2026): lê o gdpr-data.zip exportado antes do fim.
// Séries vêm com id TheTVDB (kind 'tvdb'); filmes sem id externo, casam por título+ano.
const intOrNull = (v) => {
  if (v === undefined || v === null || v === '') return null
  const n = Number.parseInt(String(v), 10)
  return Number.isFinite(n) ? n : null
}
const truthy = (v) => ['true', '1', 'yes'].includes(String(v ?? '').trim().toLowerCase())

export function entriesTVTime(files) {
  const base = (name) => String(name).split('/').pop().toLowerCase()
  const pick = (re) => Object.entries(files).filter(([n]) => re.test(base(n))).flatMap(([, r]) => r)
  const shows = new Map()
  const byName = new Map()
  const getShow = (id, name) => {
    const nk = String(name || '').trim().toLowerCase()
    let s = (id && shows.get(`tvdb:${id}`)) || (nk && byName.get(nk)) || null
    if (!s) {
      s = { tvdbId: id, name, status: 'quero', rating: null, favorite: false, episodes: new Map() }
      shows.set(id ? `tvdb:${id}` : `nome:${nk}`, s)
    }
    if (!s.tvdbId && id) s.tvdbId = id
    if (!s.name && name) s.name = name
    if (nk) byName.set(nk, s)
    return s
  }
  const addEp = (s, season, episode, date) => {
    if (season === null || episode === null) return
    const k = `${season}x${episode}`
    if (!s.episodes.has(k)) s.episodes.set(k, { season, episode, ...(date ? { watched_at: date } : {}) })
  }

  for (const r of pick(/^tracking-prod-records-v2\.csv$/)) {
    const key = r.key || ''
    if (key.startsWith('user-series-')) {
      if (!r.series_name) continue
      const s = getShow(intOrNull(r.s_id), r.series_name)
      if (truthy(r.is_archived)) s.status = 'abandonei'
      else if (truthy(r.is_for_later)) s.status = 'quero'
      else if ((intOrNull(r.ep_watch_count) ?? 0) > 0) s.status = 'assistindo'
      else s.status = 'quero'
    } else if (key.startsWith('watch-episode-') || key.startsWith('rewatch-episode-')) {
      if (!r.series_name) continue
      const s = getShow(intOrNull(r.s_id), r.series_name)
      addEp(s, intOrNull(r.season_number ?? r.s_no), intOrNull(r.episode_number ?? r.ep_no), toISODate(r.updated_at || r.created_at))
      if (s.status === 'quero') s.status = 'assistindo'
    }
  }
  for (const r of pick(/^seen_episode_latest\.csv$/)) {
    if (!r.tv_show_name) continue
    const s = getShow(null, r.tv_show_name)
    addEp(s, intOrNull(r.episode_season_number), intOrNull(r.episode_number), toISODate(r.updated_at || r.created_at))
    if (s.status === 'quero') s.status = 'assistindo'
  }
  for (const r of pick(/^tv_show_rate\.csv$/)) {
    const id = intOrNull(r.tv_show_id ?? r.s_id ?? r.show_id)
    const name = r.tv_show_name || r.series_name || r.name
    const rate = Number(r.rating ?? r.rate ?? r.value)
    if ((!id && !name) || !Number.isFinite(rate) || rate <= 0) continue
    getShow(id, name || '').rating = Math.min(5, Math.max(0.5, Math.round(rate * 2) / 2))
  }
  for (const r of pick(/^user_tv_show_data\.csv$/)) {
    if (!truthy(r.is_favorited ?? r.is_favorite ?? r.favorited)) continue
    const id = intOrNull(r.tv_show_id ?? r.s_id ?? r.show_id)
    const name = r.tv_show_name || r.series_name || r.name
    if (!id && !name) continue
    getShow(id, name || '').favorite = true
  }

  const out = []
  for (const s of shows.values()) {
    if (!s.name && !s.tvdbId) continue
    const eps = [...s.episodes.values()].sort((a, b) => a.season - b.season || a.episode - b.episode)
    out.push({
      kind: s.tvdbId ? 'tvdb' : 'search', id: s.tvdbId, type: 'tv', query: s.name,
      label: `${s.name}${eps.length ? ` (${eps.length} episódio${eps.length > 1 ? 's' : ''})` : ''}`,
      status: s.status, rating: s.rating, favorite: s.favorite || undefined,
      episodes: eps, date: eps.at(-1)?.watched_at || null,
    })
  }

  const movies = new Map()
  for (const r of pick(/^tracking-prod-records\.csv$/)) {
    if (r.entity_type !== 'movie' || !r.movie_name) continue
    const id = r.uuid || r.movie_name
    if (!movies.has(id)) {
      const y = /^(\d{4})-/.test(r.release_date || '') && !r.release_date.startsWith('0001') ? r.release_date.slice(0, 4) : ''
      movies.set(id, { query: r.movie_name, year: y, status: 'quero', date: null })
    }
    const m = movies.get(id)
    if (r.type === 'watch') { m.status = 'assistido'; m.date = toISODate(r.updated_at || r.created_at) || m.date }
    else if (r.type === 'towatch' && m.status !== 'assistido') m.status = 'quero'
  }
  for (const m of movies.values()) {
    out.push({ kind: 'search', type: 'movie', query: m.query, year: m.year, label: `${m.query}${m.year ? ` (${m.year})` : ''}`, status: m.status, rating: null, date: m.date })
  }
  return out
}

// ---------- Reconhecimento no TMDB ----------
const norm = (s = '') => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

async function matchOne(e) {
  if (e.kind === 'tvdb') {
    try {
      const d = await tmdb(`/find/${e.id}`, { external_source: 'tvdb_id' })
      if (d.tv_results?.[0]) return { it: { ...d.tv_results[0], media_type: 'tv' }, episodes: e.episodes || [] }
    } catch { /* id antigo não resolve: cai para busca por nome */ }
    if (!e.query) return null
    const m = await matchOne({ ...e, kind: 'search' })
    return m && { ...m, episodes: e.episodes || [] }
  }
  if (e.kind === 'imdb') {
    const d = await tmdb(`/find/${e.id}`, { external_source: 'imdb_id' })
    if (d.movie_results?.[0]) return { it: { ...d.movie_results[0], media_type: 'movie' } }
    if (d.tv_results?.[0]) return { it: { ...d.tv_results[0], media_type: 'tv' } }
    const ep = d.tv_episode_results?.[0]
    if (ep) {
      const show = await tmdb(`/tv/${ep.show_id}`)
      return { it: { ...show, media_type: 'tv' }, episodes: [{ season: ep.season_number, episode: ep.episode_number }], isEpisode: true }
    }
    return null
  }
  const path = e.type === 'movie' ? '/search/movie' : e.type === 'tv' ? '/search/tv' : '/search/multi'
  const params = { query: e.query, include_adult: 'false' }
  if (e.type === 'movie' && e.year) params.year = e.year
  let d = await tmdb(path, params)
  if (!d.results.length && params.year) d = await tmdb(path, { query: e.query, include_adult: 'false' })
  const res = d.results.filter((r) => e.type !== 'multi' || r.media_type === 'movie' || r.media_type === 'tv')
  const best = res.find((r) => norm(titleOf(r)) === norm(e.query)) || res[0]
  if (!best) return null
  const it = { ...best, media_type: e.type === 'multi' ? best.media_type : e.type }
  if (e.netflixEps) {
    // tenta achar os episódios pelo nome em cada temporada citada
    const episodes = []
    const seasons = [...new Set(e.netflixEps.map((x) => x.season).filter(Boolean))]
    for (const sn of seasons.slice(0, 15)) {
      try {
        const s = await tmdb(`/tv/${it.id}/season/${sn}`)
        const byName = new Map(s.episodes.map((x) => [norm(x.name), x.episode_number]))
        for (const x of e.netflixEps.filter((y) => y.season === sn)) {
          const n = byName.get(norm(x.name)) || Number((x.name.match(/(?:epis[oó]dio|episode|cap[ií]tulo|chapter)\s*(\d+)/i) || [])[1]) || null
          if (n) episodes.push({ season: sn, episode: n, ...(x.date ? { watched_at: x.date } : {}) })
        }
      } catch { /* temporada não encontrada */ }
    }
    return { it, episodes }
  }
  return { it }
}

/** Reconhece todas as entradas; onProgress(feitos, total) */
export async function matchAll(entries, onProgress) {
  const ok = new Map()
  const missing = []
  let done = 0
  let i = 0
  async function worker() {
    while (i < entries.length) {
      const e = entries[i++]
      try {
        const m = await matchOne(e)
        if (!m) missing.push(e.label)
        else {
          const key = `${m.it.media_type}:${m.it.id}`
          const prev = ok.get(key)
          const status = e.isEpisode || m.isEpisode ? 'assistindo' : e.status
          const eps = m.episodes?.length ? m.episodes : (e.episodes || [])
          if (!prev) ok.set(key, { key, it: m.it, status, rating: m.isEpisode ? null : e.rating, date: e.date || null, episodes: eps, favorite: !!e.favorite, label: e.label })
          else {
            if (e.date && (!prev.date || e.date > prev.date)) prev.date = e.date
            if (RANK[status] > RANK[prev.status]) prev.status = status
            if (!prev.rating && e.rating && !m.isEpisode) prev.rating = e.rating
            if (e.favorite) prev.favorite = true
            const seen = new Set(prev.episodes.map((x) => `${x.season}x${x.episode}`))
            prev.episodes.push(...eps.filter((x) => !seen.has(`${x.season}x${x.episode}`)))
          }
        }
      } catch { missing.push(e.label) }
      onProgress?.(++done, entries.length)
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
  return { found: [...ok.values()], missing }
}
