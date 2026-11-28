import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useStore } from '../store'
import { Card } from '../components/ui'

const TABS = [
  ['assistindo', 'Assistindo'],
  ['quero', 'Quero assistir'],
  ['assistido', 'Já vi'],
  ['abandonei', 'Abandonei'],
  ['fav', 'Favoritos'],
]
const tabKey = 'poscredito:tab'

export default function MyList() {
  const titles = useStore((s) => s.titles)
  const episodes = useStore((s) => s.episodes)
  const [params] = useSearchParams()
  const [tab, setTab] = useState(() => {
    const fromLink = params.get('aba')
    if (fromLink && TABS.some(([id]) => id === fromLink)) return fromLink
    try { return localStorage.getItem(tabKey) || 'assistindo' } catch { return 'assistindo' }
  })
  const [type, setType] = useState('todos')
  const [sort, setSort] = useState('recente')
  const choose = (t) => {
    setTab(t)
    try { localStorage.setItem(tabKey, t) } catch { /* ignora */ }
  }

  const all = Object.values(titles)
  const counts = Object.fromEntries(TABS.map(([id]) => [id, all.filter((t) => (id === 'fav' ? t.favorite : t.status === id)).length]))
  const items = useMemo(() => {
    const l = all.filter((t) => (tab === 'fav' ? t.favorite : t.status === tab)).filter((t) => type === 'todos' || t.media_type === type)
    if (sort === 'recente') l.sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    if (sort === 'nome') l.sort((a, b) => (a.title || '').localeCompare(b.title || '', 'pt-BR'))
    if (sort === 'nota') l.sort((a, b) => (b.rating || 0) - (a.rating || 0))
    return l
  }, [titles, tab, type, sort]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="page">
      <header className="top"><h1>Minha lista</h1></header>
      <div className="tabs" role="tablist">
        {TABS.map(([id, l]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => choose(id)}>
            {l} <span className="count">{counts[id]}</span>
          </button>
        ))}
      </div>
      <div className="filters">
        <div className="chips">
          {[['todos', 'Todos'], ['movie', 'Filmes'], ['tv', 'Séries']].map(([id, l]) => (
            <button key={id} className={`chip ${type === id ? 'on' : ''}`} onClick={() => setType(id)}>{l}</button>
          ))}
        </div>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Ordenar">
          <option value="recente">Recentes</option>
          <option value="nome">Nome</option>
          <option value="nota">Sua nota</option>
        </select>
      </div>
      {!items.length ? (
        <div className="empty">
          <p>Nada aqui ainda.</p>
          <Link className="btn primary" to="/buscar">Buscar títulos</Link>
        </div>
      ) : (
        <div className="grid">
          {items.map((t) => {
            const n = Object.keys(episodes[t.tmdb_id] || {}).length
            return (
              <Card key={t.key} it={t} type={t.media_type}
                badge={t.rating ? `★ ${t.rating}` : t.media_type === 'tv' && n ? `${n}${t.total_episodes ? '/' + t.total_episodes : ''} ep` : null}
                progress={t.media_type === 'tv' && t.total_episodes && tab === 'assistindo' ? n / t.total_episodes : null} />
            )
          })}
        </div>
      )}
    </div>
  )
}
