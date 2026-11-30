import { useCallback, useEffect, useRef, useState } from 'react'
import { listCache } from '../scrollMemory'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { LISTS, DECADES, MOVIE_GENRES, TV_GENRES, GENRES, fetchList, catByKey } from '../tmdb'
import { suggestions } from '../suggest'
import QuickCard from '../components/QuickCard'
import { Dislikeable, DislikeHint, useDislikedSet } from '../dislike'
import { Icon, BACK, Spinner, ErrorBox } from '../components/ui'

const PAGE = 20

export default function Explore() {
  const { list } = useParams()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const genre = params.get('genero') || ''
  const decade = params.get('decada') || ''
  const sug = list === 'sugeridos'
  const nope = useDislikedSet()
  const c = catByKey(params.get('cat') || '')
  const L0 = sug ? { title: 'Sugeridos para você', type: 'all' } : LISTS[list]
  const L = c && L0 ? { ...L0, title: c.name } : L0
  const url = useLocation().pathname + useLocation().search
  const cached = useRef(listCache.get(url))
  const [st, setSt] = useState(() => (cached.current ? { ...cached.current, loading: false, error: null } : { items: [], page: 0, total: 1, loading: false, error: null }))
  const all = useRef([])
  useEffect(() => { listCache.set(url, { ...st, all: all.current }) }, [url, st])
  const busy = useRef(false)
  const sentinel = useRef(null)

  const load = useCallback(async (page) => {
    if (busy.current) return
    busy.current = true
    setSt((s) => ({ ...s, loading: true, error: null }))
    try {
      let results, total
      if (sug) {
        if (page === 1) all.current = await suggestions({ seeds: 15, pages: 2 })
        results = all.current.slice((page - 1) * PAGE, page * PAGE)
        total = Math.ceil(all.current.length / PAGE)
      } else {
        const d = await fetchList(list, page, { genre, decade })
        results = d.results.filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
        total = Math.min(d.total_pages || 1, 500)
      }
      setSt((s) => {
        const seen = new Set(page === 1 ? [] : s.items.map((i) => i.media_type + i.id))
        const fresh = results.filter((r) => !seen.has(r.media_type + r.id))
        return { items: page === 1 ? fresh : [...s.items, ...fresh], page, total, loading: false, error: null }
      })
    } catch (error) {
      setSt((s) => ({ ...s, loading: false, error }))
    }
    busy.current = false
  }, [list, genre, decade, sug])

  useEffect(() => {
    busy.current = false
    if (cached.current) {
      // voltou para esta lista: mantém o que já estava carregado
      if (sug && cached.current.all) all.current = cached.current.all
      cached.current = null
      return
    }
    setSt({ items: [], page: 0, total: 1, loading: false, error: null })
    load(1)
  }, [load]) // eslint-disable-line react-hooks/exhaustive-deps

  // carrega mais ao chegar perto do fim
  useEffect(() => {
    const el = sentinel.current
    if (!el) return
    const io = new IntersectionObserver((e) => {
      if (e[0].isIntersecting && !busy.current && st.page > 0 && st.page < st.total && !st.error) load(st.page + 1)
    }, { rootMargin: '800px' })
    io.observe(el)
    return () => io.disconnect()
  }, [st.page, st.total, st.error, load])

  if (!L) return <div className="page"><ErrorBox>Lista não encontrada.</ErrorBox></div>
  const genres = L.type === 'movie' ? MOVIE_GENRES : L.type === 'tv' ? TV_GENRES : []
  const filters = !sug && !LISTS[list]?.path
  const setF = (k, v) => setParams((cur) => {
    const p = new URLSearchParams(cur)
    v ? p.set(k, v) : p.delete(k)
    return p
  }, { replace: true })

  return (
    <div className="page">
      <header className="top">
        <div className="row-h">
          <button className="back static" onClick={() => nav(-1)} aria-label="Voltar"><Icon d={BACK} /></button>
          <h1 className="h-sm grow">{L.title}</h1>
          {c && c.movie && c.tv && (
            <div className="seg segtop">
              <button className={list === 'filmes' ? 'on' : ''} onClick={() => nav(`/explorar/filmes?genero=${c.movie}&cat=${c.key}${decade ? `&decada=${decade}` : ''}`, { replace: true })}>Filmes</button>
              <button className={list === 'series' ? 'on' : ''} onClick={() => nav(`/explorar/series?genero=${c.tv}&cat=${c.key}${decade ? `&decada=${decade}` : ''}`, { replace: true })}>Séries</button>
            </div>
          )}
        </div>
      </header>
        {filters && c && (
        <div className="filters2 efilters">
          <select value={decade} onChange={(e) => setF('decada', e.target.value)} aria-label="Época">
            {DECADES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
      )}
      {filters && !c && (
        <div className="filters2 efilters">
          <div className="chips">
            <button className={`chip ${!genre ? 'on' : ''}`} onClick={() => setF('genero', '')}>Todos</button>
            {genres.filter((g) => g !== L.baseGenre).map((g) => (
              <button key={g} className={`chip ${String(g) === genre ? 'on' : ''}`} onClick={() => setF('genero', String(g))}>{GENRES[g]}</button>
            ))}
          </div>
          {!L.recent && (
            <select value={decade} onChange={(e) => setF('decada', e.target.value)} aria-label="Época">
              {DECADES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          )}
        </div>
      )}
      {sug && st.page > 0 && !st.items.length && (
        <div className="empty"><p>Marque e avalie alguns títulos que você já viu para receber sugestões.</p></div>
      )}
      {!sug && st.page > 0 && !st.items.length && !st.loading && <div className="empty"><p>Nada encontrado com esses filtros.</p></div>}
      {sug && st.items.length > 0 && <DislikeHint />}
      <div className="grid">
        {st.items.filter((it) => !sug || !nope.has(`${it.media_type}:${it.id}`)).map((it) => sug
          ? <Dislikeable key={it.media_type + it.id} it={it} type={it.media_type}><QuickCard it={it} type={it.media_type} note={it.reason} /></Dislikeable>
          : <QuickCard key={it.media_type + it.id} it={it} type={it.media_type} note={null} />)}
      </div>
      {st.error && <ErrorBox retry={() => load(st.page + 1 || 1)}>Não foi possível carregar. Verifique sua internet.</ErrorBox>}
      {st.loading && <Spinner />}
      <div ref={sentinel} style={{ height: 1 }} />
      {!st.loading && st.page >= st.total && st.items.length > 0 && <p className="muted sm center-t">Fim da lista</p>}
    </div>
  )
}
