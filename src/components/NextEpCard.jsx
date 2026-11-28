import { useAsync } from '../useAsync'
import { useStore, setEpisodes } from '../store'
import { details } from '../tmdb'
import { Card } from './ui'
import { toast } from './Toast'

/** Próximo episódio ainda não visto (já lançado), na ordem */
export function nextEpisode(d, watched) {
  const last = d.last_episode_to_air
  if (!last) return null
  for (const s of (d.seasons || []).filter((x) => x.season_number > 0).sort((a, b) => a.season_number - b.season_number)) {
    if (s.season_number > last.season_number) break
    const max = s.season_number === last.season_number ? last.episode_number : s.episode_count
    for (let e = 1; e <= max; e++) if (!watched[`${s.season_number}-${e}`]) return { season: s.season_number, episode: e }
  }
  return null
}

/** Cartão de "Continuar assistindo" com o +1 episódio */
export default function NextEpCard({ t }) {
  const eps = useStore((s) => s.episodes[t.tmdb_id]) || {}
  const q = useAsync(() => details('tv', t.tmdb_id), [t.tmdb_id], 'nextep')
  const n = Object.keys(eps).length
  const next = q.data ? nextEpisode(q.data, eps) : null
  const progress = t.total_episodes ? n / t.total_episodes : null

  function plusOne(e) {
    e.preventDefault()
    if (!next) return
    const info = { media_type: 'tv', tmdb_id: t.tmdb_id, title: t.title, poster_path: t.poster_path, total_episodes: q.data.number_of_episodes }
    setEpisodes(info, [next], true)
    toast(`T${next.season}E${next.episode} de “${t.title}” marcado`, { label: 'Desfazer', fn: () => setEpisodes(info, [next], false) })
  }

  return (
    <div className="hcard">
      <Card it={t} type="tv" progress={progress} note={q.data ? (next ? `Próximo: T${next.season}E${next.episode}` : 'Em dia ✓') : null} />
      {next && <button className="minicheck plus" onClick={plusOne} aria-label={`Marcar T${next.season}E${next.episode} de ${t.title}`}>+1</button>}
    </div>
  )
}
