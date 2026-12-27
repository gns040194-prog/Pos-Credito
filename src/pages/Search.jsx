import { useCallback, useEffect, useRef, useState } from 'react'
import { listCache } from '../scrollMemory'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { Spinner, ErrorBox } from '../components/ui'
import QuickCard from '../components/QuickCard'
import { useSlide } from '../slide'
import { searchTyped, discoverStream, CATEGORIES, DECADES, PROVIDERS, catLink, img } from '../tmdb'
import { Icone } from '../components/Icone'

const TYPES = [['todos', 'Todos'], ['movie', 'Filmes'], ['tv', 'Séries'], ['anime', 'Animes']]

export default function Search() {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') || ''
  const type = params.get('tipo') || 'todos'
  const typeRef = useRef(null) // filtro de tipo: a marcação desliza até a opção (src/slide.js)
  const typeRef2 = useRef(null)
  useSlide(typeRef)
  useSlide(typeRef2)
  const cat = params.get('cat') || ''
  const decade = params.get('decada') || ''
  const stream = params.get('stream') || ''
  const [q, setQ] = useState(query)
  const nFilters = [cat, decade, stream].filter(Boolean).length
  const [moreOpen, setMoreOpen] = useState(() => nFilters > 0) // com filtro escolhido, já abre mostrando
  const active = Boolean(query || stream) // tem texto ou, sem texto, um streaming escolhido
  const url = useLocation().pathname + useLocation().search
  const cached = useRef(listCache.get(url))
  const [st, setSt] = useState(() => (cached.current ? { ...cached.current, loading: false, error: null } : { items: [], people: [], page: 0, total: 1, loading: false, error: null }))
  useEffect(() => { listCache.set(url, st) }, [url, st])
  const busy = useRef(false)
  const sentinel = useRef(null)

  const setP = (patch) => setParams((cur) => {
    const p = new URLSearchParams(cur)
    for (const [k, v] of Object.entries(patch)) v ? p.set(k, v) : p.delete(k)
    return p
  }, { replace: true })

  useEffect(() => {
    const t = setTimeout(() => q.trim() !== query && setP({ q: q.trim() }), 350)
    return () => clearTimeout(t)
  }, [q]) // eslint-disable-line react-hooks/exhaustive-deps

  // Carrega páginas até ter resultados suficientes (os filtros são aplicados no aparelho)
  const load = useCallback(async (first) => {
    if (busy.current || !active) return
    busy.current = true
    setSt((s) => ({ ...(first ? { items: [], page: 0, total: 1 } : s), loading: true, error: null }))
    try {
      let page = first ? 0 : st.page
      let total = first ? 1 : st.total
      const got = []
      let people = null
      for (let tries = 0; tries < 5 && page < total && got.length < 12; tries++) {
        const d = query ? await searchTyped(query, type, page + 1, { cat, decade, stream }) : await discoverStream(stream, type, page + 1)
        page = d.page
        total = d.total_pages
        got.push(...d.results)
        if (people === null) people = d.people
      }
      setSt((s) => {
        const prev = first ? [] : s.items
        const seen = new Set(prev.map((i) => i.media_type + i.id))
        return { items: [...prev, ...got.filter((r) => !seen.has(r.media_type + r.id))], people: first ? people || [] : s.people, page, total, loading: false, error: null }
      })
    } catch (error) {
      setSt((s) => ({ ...s, loading: false, error }))
    }
    busy.current = false
  }, [query, active, type, cat, decade, stream, st.page, st.total])

  useEffect(() => {
    busy.current = false
    if (cached.current) { cached.current = null; return } // voltou: mantém resultados
    if (active) load(true)
    else setSt({ items: [], page: 0, total: 1, loading: false, error: null })
  }, [query, type, cat, decade, stream]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const el = sentinel.current
    if (!el) return
    const io = new IntersectionObserver((e) => {
      if (e[0].isIntersecting && !busy.current && st.page > 0 && st.page < st.total && !st.error) load(false)
    }, { rootMargin: '800px' })
    io.observe(el)
    return () => io.disconnect()
  }, [st.page, st.total, st.error, load])

  const cats = CATEGORIES.filter((c) => (type === 'movie' ? c.movie : type === 'tv' ? c.tv : type === 'anime' ? !c.anime && c.tv : true))

  return (
    <div className="page">
      <header className="top">
        <input className="searchbox" type="search" autoFocus={!query} placeholder="Buscar filme, série ou anime…" value={q}
          onChange={(e) => setQ(e.target.value)} enterKeyHint="search" aria-label="Buscar" />
      </header>
        {query && (
          <div className="filters2 sfilters">
            {/* M4: só o tipo fica à mostra; categoria, época e streaming ficam dentro de "Filtros" */}
            <div className="chips slider" ref={typeRef}>
              <span className="slide" aria-hidden="true" />
              {TYPES.map(([id, l]) => (
                <button key={id} data-slide aria-pressed={type === id} className={`chip ${type === id ? 'on' : ''}`} onClick={() => setP({ tipo: id === 'todos' ? '' : id, cat: '' })}>{l}</button>
              ))}
              <button className={`chip filtersbtn ${nFilters ? 'on' : ''}`} aria-expanded={moreOpen} aria-controls="maisfiltros" onClick={() => setMoreOpen(!moreOpen)}>
                Filtros{nFilters ? ` (${nFilters})` : ''} {moreOpen ? '▴' : '▾'}
              </button>
            </div>
            {moreOpen && (
              <div id="maisfiltros" className="morefilters">
                <div className="chips">
                  <button className={`chip sm ${!cat ? 'on' : ''}`} onClick={() => setP({ cat: '' })}>Todas as categorias</button>
                  {cats.map((c) => (
                    <button key={c.key} className={`chip sm ${cat === c.key ? 'on' : ''}`} onClick={() => setP({ cat: c.key })}>{c.name}</button>
                  ))}
                </div>
                <div className="selrow">
                  <select value={decade} onChange={(e) => setP({ decada: e.target.value })} aria-label="Época">
                    {DECADES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                  <select value={stream} onChange={(e) => setP({ stream: e.target.value })} aria-label="Streaming">
                    <option value="">Todos os streamings</option>
                    {PROVIDERS.map(([id, n]) => <option key={id} value={id}>{n}</option>)}
                  </select>
                </div>
                {nFilters > 0 && <button className="link sm" onClick={() => setP({ cat: '', decada: '', stream: '' })}>Limpar filtros</button>}
              </div>
            )}
          </div>
        )}

      {!query && (
        <section className="sfilters">
          <h2>Por streaming</h2>
          <div className="chips wrap">
            {PROVIDERS.map(([id, n]) => (
              <button key={id} className={`chip sm ${stream === String(id) ? 'on' : ''}`} aria-pressed={stream === String(id)}
                onClick={() => setP({ stream: stream === String(id) ? '' : String(id), tipo: '' })}>{n}</button>
            ))}
          </div>
          {stream && (
            <div className="chips slider" style={{ marginTop: 8 }} ref={typeRef2}>
              <span className="slide" aria-hidden="true" />
              {TYPES.map(([id, l]) => (
                <button key={id} data-slide aria-pressed={type === id} className={`chip ${type === id ? 'on' : ''}`} onClick={() => setP({ tipo: id === 'todos' ? '' : id })}>{l}</button>
              ))}
            </div>
          )}
        </section>
      )}

      {!query && !stream && (
        <section>
          <h2>Categorias</h2>
          <div className="cats">
            {CATEGORIES.map((c) => (
              <Link key={c.key} to={catLink(c)} className="cat"><span className="catemoji" aria-hidden="true"><Icone nome={c.icon} size={24} /></span>{c.name}</Link>
            ))}
          </div>
        </section>
      )}

      {active && st.error && !st.items.length && <ErrorBox retry={() => load(true)}>Não foi possível buscar. Verifique sua internet.</ErrorBox>}
      {active && !st.loading && !st.error && st.page > 0 && !st.items.length && (
        <div className="empty"><p>{query ? <>Nenhum resultado para “{query}”{cat || decade || stream ? ' com esses filtros' : ''}.</> : 'Nada encontrado nesse streaming agora.'}</p></div>
      )}
      {query && type === 'todos' && !cat && !stream && st.people?.length > 0 && (
        <section className="row">
          <h2>Pessoas</h2>
          <div className="hscroll">
            {st.people.map((p) => (
              <Link key={p.id} to={`/pessoa/${p.id}`} className="pcard">
                <img src={img(p.profile_path, 'w185')} alt="" loading="lazy" />
                <span className="cardtitle">{p.name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
      <div className="grid">{st.items.map((it) => <QuickCard key={it.media_type + it.id} it={it} type={it.media_type} />)}</div>
      {st.loading && <Spinner />}
      <div ref={sentinel} style={{ height: 1 }} />
    </div>
  )
}
