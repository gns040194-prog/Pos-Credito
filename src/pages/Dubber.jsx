import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAsync } from '../useAsync'
import { dubber, matchWork, wikiUrl } from '../dub'
import QuickCard from '../components/QuickCard'
import FavButton from '../components/FavButton'
import { Icon, BACK, Spinner, ErrorBox, Avatar } from '../components/ui'

/** Um trabalho: liga ao TMDB quando aparece na tela */
function Work({ item }) {
  const ref = useRef(null)
  const [st, setSt] = useState({ state: 'idle' })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver((e) => {
      if (!e[0].isIntersecting) return
      io.disconnect()
      setSt({ state: 'loading' })
      matchWork(item).then((it) => setSt({ state: 'done', it }), () => setSt({ state: 'done', it: null }))
    }, { rootMargin: '400px' })
    io.observe(el)
    return () => io.disconnect()
  }, [item])
  if (st.state === 'done' && st.it) return <QuickCard it={st.it} type={st.it.media_type} note={item.character} />
  return (
    <div ref={ref} className="qcard">
      <Link to={`/buscar?q=${encodeURIComponent(item.title)}`} className="card">
        <div className="poster ph">{item.title}</div>
        <div className="cardtitle">{item.title}</div>
        {item.character && <div className="cardnote">{item.character}</div>}
        <div className="cardsub">{[item.kind, item.year].filter(Boolean).join(' · ')}</div>
      </Link>
    </div>
  )
}

const KINDS = [['todos', 'Todos'], ['filme', 'Filmes'], ['s[ée]rie|novela|reality|minis', 'Séries'], ['anima|anime|desenho', 'Animações']]

export default function Dubber() {
  const { name } = useParams()
  const nav = useNavigate()
  const page = decodeURIComponent(name)
  const q = useAsync(() => dubber(page), [page], 'dubber')
  const [kind, setKind] = useState('todos')
  const [shown, setShown] = useState(4)
  if (q.loading) return <div className="page"><Spinner /></div>
  if (q.error || !q.data) return <div className="page"><ErrorBox retry={q.retry}>Não foi possível carregar este dublador.</ErrorBox></div>
  const p = q.data
  const re = kind === 'todos' ? null : new RegExp(kind, 'i')
  const groups = p.groups
    .map((g) => ({ ...g, items: re ? g.items.filter((i) => re.test(`${g.actor ? '' : g.label} ${i.kind}`)) : g.items }))
    .filter((g) => g.items.length)
  const total = p.groups.reduce((a, g) => a + g.items.length, 0)

  return (
    <div className="page">
      <div className="dtop"><button className="back static" onClick={() => nav(-1)} aria-label="Voltar"><Icon d={BACK} /></button></div>
      <div className="personhead">
        {p.photo ? <img className="pphoto" src={p.photo} alt={p.name} referrerPolicy="no-referrer" /> : <Avatar id={p.page} name={p.name} size={92} />}
        <div>
          <h1>{p.name}</h1>
          <p className="muted sm">Dublador(a){p.born ? ` · ${p.born}` : ''}</p>
          <p className="muted xs">{total} trabalhos de dublagem</p>
          <FavButton kind="dubber" refId={p.page} name={p.name} photo={p.photo} />
        </div>
      </div>
      <div className="chips pfilters">
        {KINDS.map(([v, l]) => <button key={v} className={`chip ${kind === v ? 'on' : ''}`} onClick={() => { setKind(v); setShown(4) }}>{l}</button>)}
      </div>
      {groups.slice(0, shown).map((g, gi) => (
        <section key={gi} className="dubgroup">
          <h2>{g.actor ? <>Dublando <span className="accent">{g.actor}</span></> : g.label}</h2>
          <div className="grid">{g.items.map((it, i) => <Work key={it.page + i} item={it} />)}</div>
        </section>
      ))}
      {shown < groups.length && <button className="btn wide" onClick={() => setShown((n) => n + 4)}>Mostrar mais ({groups.length - shown} grupos)</button>}
      <p className="muted xs center-t">Fonte: <a href={wikiUrl(p.page)} target="_blank" rel="noreferrer">Dublagem Wiki</a> (CC BY-SA)</p>
    </div>
  )
}
