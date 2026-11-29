// Calendário: episódios das suas séries, estreias do "Quero assistir", temporadas novas e campanhas.
// Leve: guarda tudo no aparelho por 6 horas e só busca as temporadas que importam.
import { tmdb, details, isAnime } from './tmdb'
import { getState, myId } from './store'
import { releaseInfo, todayBR } from './releases'
import { allEvents } from './events'

export const PAST_DAYS = 7
export const NEXT_DAYS = 60
const TTL = 6 * 3600e3
const SHOW_TTL = 12 * 3600e3
const K = () => `poscredito:cal:v1:${myId()}`
const addDays = (iso, n) => new Date(new Date(iso + 'T12:00').getTime() + n * 864e5).toISOString().slice(0, 10)
const load = () => { try { return JSON.parse(localStorage.getItem(K()) || '{}') } catch { return {} } }
const save = (v) => { try { localStorage.setItem(K(), JSON.stringify(v)) } catch { /* cheio */ } }

async function pool(items, n, fn) {
  let i = 0
  await Promise.all(Array.from({ length: n }, async () => { while (i < items.length) { const it = items[i++]; await fn(it).catch(() => null) } }))
}

/** Itens do calendário já guardados (pode estar vazio na 1ª vez) */
export function cachedCalendar() { return load().items || null }

/** Monta (ou reaproveita) o calendário. force = ignora o cache */
export async function buildCalendar({ force = false } = {}) {
  const db = load()
  if (!force && db.items && Date.now() - db.at < TTL) return db.items
  db.shows ||= {}
  const today = todayBR(), from = addDays(today, -PAST_DAYS), to = addDays(today, NEXT_DAYS)
  const inRange = (d) => d && d >= from && d <= to
  const st = getState()
  const titles = Object.values(st.titles)
  const items = []
  const anime = (t, d) => !!(t.anime ?? (d && isAnime(d)))

  // 1) Séries que você assiste / já assistiu: episódios no período
  const shows = titles.filter((t) => t.media_type === 'tv' && (t.status === 'assistindo' || t.status === 'assistido'))
  await pool(shows, 4, async (t) => {
    let s = db.shows[t.tmdb_id]
    if (!s || Date.now() - s.at > SHOW_TTL) {
      const d = await details('tv', t.tmdb_id)
      const seasons = new Set()
      const ne = d.next_episode_to_air, le = d.last_episode_to_air
      if (ne?.air_date && ne.air_date <= to) seasons.add(ne.season_number)
      if (le?.air_date && le.air_date >= from) seasons.add(le.season_number)
      for (const x of d.seasons || []) if (x.season_number > 0 && inRange(x.air_date)) seasons.add(x.season_number)
      const eps = []
      for (const n of seasons) {
        const se = await tmdb(`/tv/${t.tmdb_id}/season/${n}`).catch(() => null)
        for (const e of se?.episodes || []) if (inRange(e.air_date)) eps.push({ s: e.season_number, e: e.episode_number, name: e.name, date: e.air_date })
      }
      s = { at: Date.now(), anime: anime(t, d), eps }
      db.shows[t.tmdb_id] = s
    }
    for (const e of s.eps) {
      const premiere = e.e === 1
      items.push({
        date: e.date, kind: premiere ? (e.s === 1 ? 'show' : 'season') : 'ep', media_type: 'tv', tmdb_id: t.tmdb_id, title: t.title, poster_path: t.poster_path, anime: s.anime,
        sub: premiere ? (e.s === 1 ? 'Estreia da série' : `Estreia da temporada ${e.s}`) : `T${e.s}E${e.e}${e.name && !/^Episódio \d+$/i.test(e.name) ? ` · ${e.name}` : ''}`,
        ep: `${e.s}-${e.e}`,
      })
    }
  })

  // 2) "Quero assistir": estreias de filmes (data do Brasil) e de séries novas
  const wants = titles.filter((t) => t.status === 'quero')
  await pool(wants, 3, async (t) => {
    const r = await releaseInfo(t.media_type, t.tmdb_id)
    if (!r?.d || !inRange(r.d)) return
    items.push({ date: r.d, kind: t.media_type === 'movie' ? 'movie' : 'show', media_type: t.media_type, tmdb_id: t.tmdb_id, title: t.title, poster_path: t.poster_path, anime: !!t.anime,
      sub: t.media_type === 'movie' ? (r.th ? 'Estreia nos cinemas' : 'Estreia') : 'Estreia da série' })
  })

  // 3) Campanhas (ex.: Semana do Cinema)
  for (const ev of allEvents()) if (inRange(ev.starts)) items.push({ date: ev.starts, kind: 'event', title: ev.title, sub: [ev.price && `Ingressos ${ev.price}`, `até ${ev.ends.split('-').reverse().slice(0, 2).join('/')}`].filter(Boolean).join(' · ') })

  // sem repetidos (mesmo título no mesmo dia), em ordem
  const seen = new Set()
  const out = items.filter((x) => { const k = `${x.date}|${x.media_type}|${x.tmdb_id}|${x.ep || x.kind}`; if (seen.has(k)) return false; seen.add(k); return true })
    .sort((a, b) => a.date.localeCompare(b.date) || (a.title || '').localeCompare(b.title || '', 'pt-BR'))
  db.items = out; db.at = Date.now()
  save(db)
  return out
}

/** Link "Adicionar ao Google Agenda" (dia inteiro) */
export function googleCalendarUrl(it) {
  const d = it.date.replaceAll('-', ''), next = addDays(it.date, 1).replaceAll('-', '')
  const text = `${it.title}${it.sub ? ` · ${it.sub}` : ''}`
  const link = it.tmdb_id ? `${location.origin}${location.pathname}#/t/${it.media_type}/${it.tmdb_id}` : `${location.origin}${location.pathname}`
  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(text)}&dates=${d}/${next}&details=${encodeURIComponent(`No Pós-Crédito: ${link}`)}`
}
