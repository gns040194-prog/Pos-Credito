import { useStore } from '../store'

const fmtH = (min) => {
  const h = Math.floor(min / 60)
  const d = Math.floor(h / 24)
  return d >= 2 ? `${d} dias e ${h % 24} h` : `${h} h ${min % 60} min`
}

export function StatsPanel() {
  const titles = Object.values(useStore((s) => s.titles))
  const episodes = useStore((s) => s.episodes)

  const movies = titles.filter((t) => t.media_type === 'movie' && t.status === 'assistido')
  const shows = titles.filter((t) => t.media_type === 'tv')
  const allEps = Object.entries(episodes).flatMap(([sid, m]) => {
    const fallback = titles.find((t) => t.key === `tv:${sid}`)?.runtime || 0
    return Object.values(m).map((e) => ({ ...e, runtime: e.runtime || fallback }))
  })
  const movieMin = movies.reduce((a, t) => a + (t.runtime || 0) * (1 + (t.rewatch_count || 0)), 0)
  const epMin = allEps.reduce((a, e) => a + (e.runtime || 0), 0)
  const rated = titles.filter((t) => t.rating)
  const avg = rated.length ? (rated.reduce((a, t) => a + t.rating, 0) / rated.length).toFixed(1) : '—'

  // Episódios + filmes por mês (últimos 6 meses)
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date()
    d.setDate(1)
    d.setMonth(d.getMonth() - (5 - i))
    return { key: d.toISOString().slice(0, 7), label: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''), eps: 0, mov: 0 }
  })
  const idx = Object.fromEntries(months.map((m, i) => [m.key, i]))
  allEps.forEach((e) => { const i = idx[e.watched_at?.slice(0, 7)]; if (i != null) months[i].eps++ })
  movies.forEach((m) => { const i = idx[m.updated_at?.slice(0, 7)]; if (i != null) months[i].mov++ })
  const max = Math.max(1, ...months.map((m) => m.eps + m.mov))


  const series = shows.filter((t) => t.status === 'assistido').length
  const going = shows.filter((t) => t.status === 'assistindo').length
  return (
    <div className="stats">
      <div className="shero">
        <span className="muted xs">TEMPO ASSISTIDO</span>
        <strong>{fmtH(movieMin + epMin)}</strong>
        <span className="muted xs">{rated.length ? `Sua nota média ★ ${String(avg).replace('.', ',')}` : 'Dê notas para ver sua média'}{going ? ` · ${going} série${going > 1 ? 's' : ''} em andamento` : ''}</span>
      </div>
      <div className="stiles">
        <div><strong>{movies.length}</strong><span>{movies.length === 1 ? 'filme' : 'filmes'}</span></div>
        <div><strong>{allEps.length}</strong><span>{allEps.length === 1 ? 'episódio' : 'episódios'}</span></div>
        <div><strong>{series}</strong><span>{series === 1 ? 'série completa' : 'séries completas'}</span></div>
      </div>
      <div className="bars" role="img" aria-label="Episódios e filmes assistidos por mês">
        {months.map((m) => (
          <div key={m.key} className="barcol">
            <span className="xs">{m.eps + m.mov || ''}</span>
            <div className="bar">
              <div className="b-mov" style={{ height: `${(m.mov / max) * 100}%` }} />
              <div className="b-eps" style={{ height: `${(m.eps / max) * 100}%` }} />
            </div>
            <span className="muted xs">{m.label}</span>
          </div>
        ))}
      </div>
      <div className="legend xs"><span><i className="b-eps" /> Episódios</span><span><i className="b-mov" /> Filmes</span><span className="muted">últimos 6 meses</span></div>
    </div>
  )
}

export default function Stats() {
  return <div className="page"><header className="top"><h1>Seus números</h1></header><StatsPanel /></div>
}
