import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { person, filmography, img } from '../tmdb'
import { useAsync } from '../useAsync'
import QuickCard from '../components/QuickCard'
import FavButton from '../components/FavButton'
import { Icon, BACK, Spinner, ErrorBox } from '../components/ui'

const STEP = 30

export default function Person() {
  const { id } = useParams()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const type = params.get('tipo') || 'todos'
  const sort = params.get('ordem') || 'populares'
  const q = useAsync(() => person(id), [id], 'pessoa')
  const [shown, setShown] = useState(STEP)
  const sentinel = useRef(null)
  const setP = (k, v) => { setParams((cur) => { const p = new URLSearchParams(cur); v ? p.set(k, v) : p.delete(k); return p }, { replace: true }); setShown(STEP) }

  const all = q.data ? filmography(q.data) : []
  const list = all
    .filter((c) => type === 'todos' || c.media_type === type)
    .sort((a, b) => sort === 'recentes'
      ? (b.release_date || b.first_air_date || '0').localeCompare(a.release_date || a.first_air_date || '0')
      : (b.vote_count || 0) * 0.3 + (b.popularity || 0) - ((a.vote_count || 0) * 0.3 + (a.popularity || 0)))

  useEffect(() => {
    const el = sentinel.current
    if (!el) return
    const io = new IntersectionObserver((e) => e[0].isIntersecting && setShown((n) => n + STEP), { rootMargin: '600px' })
    io.observe(el)
    return () => io.disconnect()
  }, [q.data])

  if (q.loading) return <div className="page"><Spinner /></div>
  if (q.error) return <div className="page"><ErrorBox retry={q.retry}>Não foi possível carregar. Verifique sua internet.</ErrorBox></div>
  const p = q.data
  const nMovies = all.filter((c) => c.media_type === 'movie').length
  const nTv = all.length - nMovies

  return (
    <div className="page">
      <div className="dtop"><button className="back static" onClick={() => nav(-1)} aria-label="Voltar"><Icon d={BACK} /></button></div>
      <div className="personhead">
        {p.profile_path ? <img className="pphoto" src={img(p.profile_path, 'w185')} alt={p.name} /> : <div className="pphoto ph">{p.name[0]}</div>}
        <div>
          <h1>{p.name}</h1>
          <p className="muted sm">{{ Acting: 'Atuação', Directing: 'Direção', Writing: 'Roteiro', Production: 'Produção' }[p.known_for_department] || p.known_for_department}
            {p.birthday ? ` · ${new Date(p.birthday + 'T12:00').getFullYear()}` : ''}{p.place_of_birth ? ` · ${p.place_of_birth.split(',').pop().trim()}` : ''}</p>
          <p className="muted xs">{nMovies} filme{nMovies === 1 ? '' : 's'} · {nTv} série{nTv === 1 ? '' : 's'}</p>
          <FavButton kind="person" refId={p.id} name={p.name} photo={p.profile_path} />
        </div>
      </div>
      <div className="filters2 pfilters">
        <div className="chips">
          {[['todos', 'Todos'], ['movie', 'Filmes'], ['tv', 'Séries']].map(([v, l]) => (
            <button key={v} className={`chip ${type === v ? 'on' : ''}`} onClick={() => setP('tipo', v === 'todos' ? '' : v)}>{l}</button>
          ))}
        </div>
        <select value={sort} onChange={(e) => setP('ordem', e.target.value === 'populares' ? '' : e.target.value)} aria-label="Ordem">
          <option value="populares">Mais populares</option>
          <option value="recentes">Mais recentes</option>
        </select>
      </div>
      {!list.length && <div className="empty"><p>Nada encontrado.</p></div>}
      <div className="grid">
        {list.slice(0, shown).map((c) => <QuickCard key={c.media_type + c.id} it={c} type={c.media_type} note={c.roleText} />)}
      </div>
      <div ref={sentinel} style={{ height: 1 }} />
    </div>
  )
}
