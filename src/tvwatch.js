// Acompanha as suas séries: próximos episódios e novidades (cancelada, finalizada, temporada nova).
// Tudo no aparelho, sem notificações; consulta o TMDB no máximo a cada 12 horas por série.
import { details } from './tmdb'
import { getState, myId } from './store'

const TTL = 12 * 3600e3
const NEWS_DAYS = 14
const key = () => `poscredito:tv:${myId()}`
const today = () => new Date().toISOString().slice(0, 10)

export const STATUS_PT = {
  'Returning Series': 'Em exibição', Ended: 'Finalizada', Canceled: 'Cancelada', 'In Production': 'Em produção', Planned: 'Planejada', Pilot: 'Piloto',
}

/** Resumo do que interessa numa série */
export function summarize(d) {
  const t = today()
  const regular = (d.seasons || []).filter((s) => s.season_number > 0)
  const last = d.last_episode_to_air
  const ended = d.status === 'Ended' || d.status === 'Canceled'
  const lastAired = Math.max(0, last?.season_number || 0, ...regular.filter((s) => s.air_date && s.air_date <= t).map((s) => s.season_number))
  // temporada nova = depois da última já exibida, com estreia futura ou ainda sem data
  const upcoming = regular.find((s) => s.season_number > lastAired && (!s.air_date || s.air_date > t))
  const nextSeason = !ended && lastAired > 0 && upcoming ? { n: upcoming.season_number, date: upcoming.air_date || null } : null
  const ne = d.next_episode_to_air
  return {
    status: d.status,
    seasons: regular.length,
    next: ne ? { s: ne.season_number, e: ne.episode_number, name: ne.name, date: ne.air_date } : null,
    nextSeason,
  }
}

function load() {
  try { return JSON.parse(localStorage.getItem(key()) || '{}') } catch { return {} }
}
function save(db) {
  try { localStorage.setItem(key(), JSON.stringify(db)) } catch { /* ignora */ }
}

async function pool(items, n, fn) {
  const out = []
  let i = 0
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length) { const it = items[i++]; out.push(await fn(it).catch(() => null)) }
  }))
  return out
}

/** Atualiza (com cache) e devolve { upcoming, news } */
export async function followedShows() {
  const db = load()
  db.shows ||= {}
  db.news ||= []
  const shows = Object.values(getState().titles).filter((t) => t.media_type === 'tv' && (t.status === 'assistindo' || t.status === 'assistido'))
  const now = Date.now()
  await pool(shows.filter((t) => !db.shows[t.tmdb_id] || now - db.shows[t.tmdb_id].at > TTL), 4, async (t) => {
    const d = await details('tv', t.tmdb_id)
    const cur = summarize(d)
    const prev = db.shows[t.tmdb_id]
    if (prev) {
      const news = (kind, text) => db.news.push({ id: t.tmdb_id, title: t.title, poster_path: t.poster_path, kind, text, at: now })
      if (prev.status !== cur.status && cur.status === 'Canceled') news('cancelada', 'Série cancelada')
      else if (prev.status !== cur.status && cur.status === 'Ended') news('finalizada', 'Série finalizada')
      if (cur.nextSeason && (!prev.nextSeason || prev.nextSeason.n !== cur.nextSeason.n))
        news('temporada', cur.nextSeason.date ? `Temporada ${cur.nextSeason.n} estreia ${fmtDate(cur.nextSeason.date)}` : `Temporada ${cur.nextSeason.n} anunciada`)
    }
    db.shows[t.tmdb_id] = { ...cur, at: now }
  })
  db.news = db.news.filter((n) => now - n.at < NEWS_DAYS * 864e5 && shows.some((s) => s.tmdb_id === n.id))
  save(db)

  const limit = new Date(now + 30 * 864e5).toISOString().slice(0, 10)
  const upcoming = shows
    .map((t) => ({ t, s: db.shows[t.tmdb_id] }))
    .filter(({ s }) => s?.next?.date && s.next.date >= today() && s.next.date <= limit)
    .sort((a, b) => a.s.next.date.localeCompare(b.s.next.date))
    .map(({ t, s }) => ({ id: t.tmdb_id, media_type: 'tv', title: t.title, poster_path: t.poster_path, note: `T${s.next.s}E${s.next.e} · ${fmtDate(s.next.date)}` }))
  const news = [...db.news].reverse().map((n) => ({ id: n.id, media_type: 'tv', title: n.title, poster_path: n.poster_path, note: n.text, kind: n.kind }))
  return { upcoming, news }
}

export function fmtDate(iso) {
  if (!iso) return ''
  const d = new Date(iso + 'T12:00')
  const days = Math.round((new Date(iso + 'T00:00') - new Date(today() + 'T00:00')) / 864e5)
  if (days === 0) return 'hoje'
  if (days === 1) return 'amanhã'
  if (days > 1 && days < 7) return `${d.toLocaleDateString('pt-BR', { weekday: 'long' }).replace('-feira', '')}, ${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}`
  return `em ${d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: days > 300 ? 'numeric' : undefined })}`
}
