// Importar de outros apps (IMDb, Letterboxd, Netflix). Leitura dos arquivos sem rede; reconhecimento via TMDB.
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

// ---------- Reconhecimento no TMDB ----------
const norm = (s = '') => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

async function matchOne(e) {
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
          if (!prev) ok.set(key, { key, it: m.it, status, rating: m.isEpisode ? null : e.rating, date: e.date || null, episodes: m.episodes || [], label: e.label })
          else {
            if (e.date && (!prev.date || e.date > prev.date)) prev.date = e.date
            if (RANK[status] > RANK[prev.status]) prev.status = status
            if (!prev.rating && e.rating && !m.isEpisode) prev.rating = e.rating
            prev.episodes.push(...(m.episodes || []))
          }
        }
      } catch { missing.push(e.label) }
      onProgress?.(++done, entries.length)
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
  return { found: [...ok.values()], missing }
}
