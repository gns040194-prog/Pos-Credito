import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore } from '../store'
import { img } from '../tmdb'
import { watchedItems, summarize, useTitleMeta, fmtHours as fmtH, yearsWithData } from '../stats'
import { IconeTexto } from '../components/Icone'

const KINDS = [['tudo', 'Tudo'], ['filmes', 'Filmes'], ['series', 'Séries'], ['animes', 'Animes']]

function Bars({ title, list, render }) {
  if (!list.length) return null
  const max = Math.max(...list.map((x) => x.n))
  return (
    <section className="dsec">
      <h3>{title}</h3>
      <ul className="hbars">
        {list.map((x) => (
          <li key={x.id}>
            <span className="hlabel">{render ? render(x) : x.name}</span>
            <span className="htrack"><i style={{ width: `${(x.n / max) * 100}%` }} /></span>
            <span className="hval">{x.pct}%</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Details() {
  const titles = useStore((s) => s.titles)
  const episodes = useStore((s) => s.episodes)
  const groups = useStore((s) => s.groups)
  const [kind, setKind] = useState('tudo')
  const items = watchedItems(titles, episodes, { kind })
  const { meta, pending } = useTitleMeta(watchedItems(titles, episodes).map((i) => i.t.key)) // busca uma vez para todas as abas
  const S = summarize(items, meta, groups)
  return (
    <div className="sdetails">
      <div className="chips" role="tablist">
        {KINDS.map(([k, l]) => <button key={k} role="tab" aria-selected={kind === k} className={`chip ${kind === k ? 'on' : ''}`} onClick={() => setKind(k)}>{l}</button>)}
      </div>
      {!items.length ? <p className="muted sm">Nada assistido aqui ainda.</p> : <>
        <Bars title="Gêneros que você mais vê" list={S.genres} />
        <Bars title="Países de origem" list={S.countries} render={(x) => <>{x.flag} {x.name}</>} />
        {kind !== 'filmes' && <Bars title="Onde passam suas séries" list={S.networks} />}
        {S.people.length > 0 && (
          <section className="dsec">
            <h3>Quem mais aparece no que você vê</h3>
            <div className="hscroll people">
              {S.people.map((p) => (
                <Link key={p.id} to={`/pessoa/${p.id}`} className="pcard">
                  {p.f ? <img src={img(p.f, 'w185')} alt="" loading="lazy" /> : <span className="pph">{p.name[0]}</span>}
                  <span className="xs">{p.name}</span>
                  <span className="muted xs">{p.n} títulos</span>
                </Link>
              ))}
            </div>
          </section>
        )}
        {pending > 0 && <p className="muted xs">Carregando detalhes de {pending} título{pending > 1 ? 's' : ''}…</p>}
      </>}
    </div>
  )
}

export function StatsPanel() {
  const titles = Object.values(useStore((s) => s.titles))
  const episodes = useStore((s) => s.episodes)
  const allTitles = useStore((s) => s.titles)
  const [open, setOpen] = useState(false)
  const retro = yearsWithData(allTitles, episodes)[0] || null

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
  movies.forEach((m) => { const i = idx[(m.watched_at || m.updated_at)?.slice(0, 7)]; if (i != null) months[i].mov++ })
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
      {open && <Details />}
      <div className="sfoot">
        {(movies.length > 0 || allEps.length > 0) && <button className="link" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Menos detalhes ▴' : 'Mais detalhes ▾'}</button>}
        {retro && <Link className="link" to={`/retrospectiva/${retro}`}><IconeTexto nome="presente" /> Retrospectiva {retro}</Link>}
      </div>
    </div>
  )
}

export default function Stats() {
  return <div className="page"><header className="top"><h1>Seus números</h1></header><StatsPanel /></div>
}
