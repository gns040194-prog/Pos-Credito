import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Card, Spinner, ErrorBox } from '../components/ui'
import { searchMulti, isAnime } from '../tmdb'

export default function Search() {
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState(params.get('q') || '')
  const [type, setType] = useState(params.get('tipo') || 'todos')
  const [res, setRes] = useState({ items: [], page: 0, total: 0, loading: false, error: null })
  const query = params.get('q') || ''

  useEffect(() => {
    const t = setTimeout(() => {
      if (q.trim() !== query) setParams(q.trim() ? { q: q.trim(), tipo: type } : {}, { replace: true })
    }, 350)
    return () => clearTimeout(t)
  }, [q]) // eslint-disable-line react-hooks/exhaustive-deps

  async function load(page) {
    setRes((r) => ({ ...r, loading: true, error: null }))
    try {
      const d = await searchMulti(query, page)
      setRes((r) => ({ items: page === 1 ? d.results : [...r.items, ...d.results], page, total: d.total_pages, loading: false, error: null }))
    } catch (error) {
      setRes((r) => ({ ...r, loading: false, error }))
    }
  }
  useEffect(() => {
    if (query) load(1)
    else setRes({ items: [], page: 0, total: 0, loading: false, error: null })
  }, [query]) // eslint-disable-line react-hooks/exhaustive-deps

  const items = res.items.filter((i) => type === 'todos' || (type === 'anime' ? isAnime(i) : i.media_type === type))

  return (
    <div className="page">
      <header className="top">
        <input className="searchbox" type="search" autoFocus placeholder="Buscar filme ou série…" value={q}
          onChange={(e) => setQ(e.target.value)} enterKeyHint="search" aria-label="Buscar" />
        <div className="chips">
          {[['todos', 'Todos'], ['movie', 'Filmes'], ['tv', 'Séries'], ['anime', 'Animes']].map(([id, l]) => (
            <button key={id} className={`chip ${type === id ? 'on' : ''}`} onClick={() => setType(id)}>{l}</button>
          ))}
        </div>
      </header>
      {!query && <div className="empty"><p>Digite o nome de um filme ou série.</p></div>}
      {query && res.error && !res.items.length && <ErrorBox retry={() => load(1)}>Não foi possível buscar. Verifique sua internet.</ErrorBox>}
      {query && !res.loading && !res.error && !items.length && <div className="empty"><p>Nenhum resultado para “{query}”.</p></div>}
      <div className="grid">{items.map((it) => <Card key={it.media_type + it.id} it={it} />)}</div>
      {res.loading && <Spinner />}
      {!res.loading && res.page > 0 && res.page < res.total && (
        <button className="btn wide" onClick={() => load(res.page + 1)}>Carregar mais</button>
      )}
    </div>
  )
}
