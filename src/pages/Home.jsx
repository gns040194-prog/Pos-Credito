import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import HomeCustomizer, { loadPrefs, savePrefs } from '../components/HomeCustomizer'
import { CategoryRow, FavActorsRow, FavVoicesRow } from '../components/ExtraRows'
import { catByKey } from '../tmdb'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Row, Card, Icon, BELL, Avatar } from '../components/ui'
import { GENRES, fetchList } from '../tmdb'
import { suggestions } from '../suggest'
import { Dislikeable, useDislikedSet } from '../dislike'
import { followedShows } from '../tvwatch'
import RateStrip from '../components/RateStrip'
import NextEpCard from '../components/NextEpCard'
import { useAsync } from '../useAsync'
import { bubbleTop, fmtAvg, myRecommendations, dismissRecommendation, fromText } from '../bubble'
import { useStore, useUnread, myId, getSetting, setSetting } from '../store'
import { retroYear, yearsWithData } from '../stats'
import { useEvent, isHidden, hide, span, fmtDay } from '../events'
import SatisfactionCard from '../components/SatisfactionCard'
import { isGuest, goAuth } from '../guest'
import { GuestIntro } from '../components/Pitch'
import TesterCall, { testerCallVisible } from '../components/TesterCall'
import { InviteCard, countMarks } from '../components/GuestInvite'
import { Icone, IconeTexto } from '../components/Icone'

// O que quem está sem conta vê no Início: as fileiras públicas e as que saem do que ela marcou no aparelho
// (fora: as que dependem do servidor, como bolha, indicados e a pergunta de nota)
const PUBLIC_SECTIONS = new Set(['em-alta', 'cinemas', 'lancamentos-filmes', 'lancamentos-series', 'filmes', 'series', 'animes',
  'continuar', 'quero', 'novidades', 'proximos', 'sugeridos', 'fav-atores', 'fav-vozes'])

// Fileiras que vêm do TMDB (públicas): carregam sob demanda e não repetem título entre si
const LISTS_ON_HOME = ['em-alta', 'cinemas', 'lancamentos-filmes', 'lancamentos-series', 'filmes', 'series', 'animes']
// as fileiras que já carregaram nesta visita (voltar ao Início não faz esperar de novo)
const reached = new Set()

/** Avisa quando o lugar da fileira chega a menos de ~1 tela de distância (aí ela busca as capas) */
function Near({ on, onNear, children }) {
  const ref = useRef(null)
  useEffect(() => {
    if (on) return
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') { onNear(); return }
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { io.disconnect(); onNear() } }, { rootMargin: '600px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [on]) // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={ref} className="rowslot">{children}</div>
}

const reasonText = (t) =>
  t.reason === 'genero' && t.genre_id ? (t.genre_id === 16 && t.anime ? 'Porque você curte anime' : `Porque você curte ${GENRES[t.genre_id] || 'esse gênero'}`)
    : t.reason === 'gosto' ? 'Gosto parecido com o seu' : null

// as capas entram em cascata só na primeira vez que o Início abre (voltar para ele não repete)
let cascaded = false

export default function Home() {
  const guest = isGuest()
  const [cascade] = useState(() => { const first = !cascaded; cascaded = true; return first })
  // Um convite por vez: enquanto o aviso de testadores aparece, o "Criar conta grátis" das boas-vindas fica guardado.
  // Volta sozinho quando o teste fechado acabar (TESTER_CALL.enabled = false em src/config.js).
  const [tester] = useState(testerCallVisible)
  const mine = (fn) => () => fn()
  const server = (fn) => () => (guest ? Promise.resolve(null) : fn())
  const marked = useStore((s) => (guest ? countMarks(s) : 0))
  const titles = useStore((s) => s.titles)
  const episodes = useStore((s) => s.episodes)
  const unread = useUnread()
  const myName = useStore((s) => s.names[myId()]) || '?'
  const watching = useMemo(
    () => Object.values(titles).filter((t) => t.status === 'assistindo').sort((a, b) => b.updated_at.localeCompare(a.updated_at)),
    [titles],
  )
  const wanted = useMemo(
    () => Object.values(titles).filter((t) => t.status === 'quero').sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 20),
    [titles],
  )
  const [prefs, setPrefs] = useState(loadPrefs)
  const visible = prefs.order.filter((id) => !prefs.hidden.includes(id) && (!guest || PUBLIC_SECTIONS.has(id)))
  // M5: as fileiras públicas de baixo só buscam no TMDB quando a pessoa chega perto delas.
  // "Em alta" e "Em cartaz" sempre carregam (a campanha de cinema usa a lista), e também as 2 primeiras que aparecem.
  const [near, setNear] = useState(() => new Set([...reached, 'em-alta', 'cinemas', ...visible.filter((id) => LISTS_ON_HOME.includes(id)).slice(0, 2)]))
  const reach = (id) => { reached.add(id); setNear((n) => (n.has(id) ? n : new Set(n).add(id))) }
  const list = (id) => (near.has(id) ? fetchList(id) : Promise.resolve(null))
  const tr = useAsync(() => list('em-alta'), [near.has('em-alta')], 'home:em-alta')
  const pm = useAsync(() => list('filmes'), [near.has('filmes')], 'home:filmes')
  const pt = useAsync(() => list('series'), [near.has('series')], 'home:series')
  const pa = useAsync(() => list('animes'), [near.has('animes')], 'home:animes')
  const lf = useAsync(() => list('lancamentos-filmes'), [near.has('lancamentos-filmes')], 'home:lancamentos-filmes')
  const cn = useAsync(() => list('cinemas'), [near.has('cinemas')], 'home:cinemas')
  const ls = useAsync(() => list('lancamentos-series'), [near.has('lancamentos-series')], 'home:lancamentos-series')
  const nTitles = Object.keys(titles).length
  const nShows = Object.values(titles).filter((t) => t.media_type === 'tv' && (t.status === 'assistindo' || t.status === 'assistido')).length
  const tw = useAsync(mine(() => followedShows()), [nShows], 'home:tv')
  const sg = useAsync(mine(() => suggestions().then((l) => l.slice(0, 20))), [nTitles], 'home:sug')
  const bt = useAsync(server(() => bubbleTop()), [], 'home:bolha')
  const rec = useAsync(server(() => myRecommendations()), [], 'home:indicados')
  const [hidden, setHidden] = useState(() => new Set())
  const recs = (rec.data || []).filter((t) => {
    const k = `${t.media_type}:${t.tmdb_id}`
    const st = titles[k]?.status
    return !hidden.has(k) && st !== 'assistido' && st !== 'abandonei'
  })
  async function dismiss(t) {
    const k = `${t.media_type}:${t.tmdb_id}`
    setHidden((h) => new Set(h).add(k))
    try { await dismissRecommendation(t.media_type, t.tmdb_id) } catch { setHidden((h) => { const n = new Set(h); n.delete(k); return n }) }
  }
  const offline = tr.error && cn.error

  // O que você já viu, abandonou ou marcou como Não curto não aparece nas fileiras do Início
  const nope = useDislikedSet()
  const fresh = (list, type) => (list || []).filter((it) => {
    const k = `${it.media_type || type}:${it.id ?? it.tmdb_id}`
    const st = titles[k]?.status
    return st !== 'assistido' && st !== 'abandonei' && !nope.has(k)
  })
  useEffect(() => {
    const reload = () => setPrefs(loadPrefs())
    window.addEventListener('poscredito:inicio', reload)
    return () => window.removeEventListener('poscredito:inicio', reload)
  }, [])
  const loc = useLocation()
  const navTo = useNavigate()
  const [editing, setEditing] = useState(!!loc.state?.personalizar)
  useEffect(() => { if (loc.state?.personalizar) navTo('.', { replace: true, state: null }) }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // M1: cada título aparece uma vez só no Início, na primeira fileira pública em que entra (de cima para baixo)
  const data = { 'em-alta': [tr, null], cinemas: [cn, 'movie'], 'lancamentos-filmes': [lf, 'movie'], 'lancamentos-series': [ls, 'tv'], filmes: [pm, 'movie'], series: [pt, 'tv'], animes: [pa, 'tv'] }
  const rows = {}
  const shown = new Set()
  for (const id of visible) {
    if (!data[id]) continue
    const [q, type] = data[id]
    rows[id] = fresh(q.data?.results, type).filter((it) => !shown.has(`${it.media_type || type}:${it.id}`))
    for (const it of rows[id]) shown.add(`${it.media_type || type}:${it.id}`)
  }
  const wait = (id, q) => !near.has(id) || q.loading
  // as 4 primeiras capas da primeira fileira que aparece carregam antes das outras (o resto só quando chega perto da tela)
  const empty = { continuar: !watching.length, quero: !wanted.length, novidades: !tw.data?.news?.length, proximos: !tw.data?.upcoming?.length,
    sugeridos: !sg.loading && !sg.data?.length, nota: true, indicados: !recs.length, bolha: !bt.data?.length, 'fav-atores': true, 'fav-vozes': true }
  const firstId = visible.find((id) => !empty[id] && !id.startsWith('cat:'))
  const P = (id) => (id === firstId ? 4 : 0)
  // ✕ de Não curto em toda fileira que o app monta (sem conta, fica guardado no aparelho).
  // A dica do ✕ aparece uma vez só, na primeira dessas fileiras.
  const nc = true
  const hintId = nc ? visible.find((id) => (id === 'sugeridos' ? !empty.sugeridos : LISTS_ON_HOME.includes(id) || id.startsWith('cat:'))) : null
  const H = (id) => id === hintId
  const SECTIONS = {
    continuar: watching.length > 0 && (
      <section className="row">
        <h2>Continuar assistindo</h2>
        <div className="hscroll">
          {watching.map((t) => (t.media_type === 'tv' ? <NextEpCard key={t.key} t={t} /> : <Card key={t.key} it={t} type={t.media_type} />))}
        </div>
      </section>
    ),
    quero: <Row priority={P('quero')} title="Quero assistir" items={wanted} quick={false} more="/lista?aba=quero" />,
    novidades: <Row title="Novidades das suas séries" items={tw.data?.news} type="tv" note={(it) => it.note} />,
    proximos: <Row title="Próximos episódios das suas séries" items={tw.data?.upcoming} type="tv" note={(it) => it.note} more="/calendario" moreLabel="Ver calendário" />,
    sugeridos: <Row priority={P('sugeridos')} title="Sugeridos para você" items={fresh(sg.data).filter((it) => !nope.has(`${it.media_type}:${it.id}`))} loading={sg.loading && !sg.data} more="/explorar/sugeridos" note={(it) => it.reason} dislike hint={H('sugeridos')} />,
    nota: <RateStrip />,
    indicados: recs.length > 0 && (
      <section className="row">
        <h2>Indicados para você</h2>
        <div className="hscroll">
          {recs.map((t) => (
            <div key={t.media_type + t.tmdb_id} className="recard">
              <Card it={t} type={t.media_type} note={fromText(t.from_names)} />
              <button className="x" aria-label={`Dispensar ${t.title}`} onClick={() => dismiss(t)}><Icone nome="fechar" size={16} /></button>
            </div>
          ))}
        </div>
      </section>
    ),
    bolha: bt.data?.some((t) => !nope.has(`${t.media_type}:${t.tmdb_id}`)) && (
      <section className="row">
        <h2>Bem avaliados pela sua bolha</h2>
        <div className="hscroll">
          {bt.data.filter((t) => !nope.has(`${t.media_type}:${t.tmdb_id}`)).map((t) => <Dislikeable key={t.media_type + t.tmdb_id} it={t} type={t.media_type}><Card it={t} type={t.media_type} badge={`★ ${fmtAvg(t.avg_rating)}`} note={reasonText(t)} /></Dislikeable>)}
        </div>
      </section>
    ),
    'em-alta': !offline && <Row priority={P('em-alta')} title="Em alta na semana" items={rows['em-alta']} dislike={nc} hint={H('em-alta')} loading={wait('em-alta', tr)} more="/explorar/em-alta" />,
    cinemas: !offline && <Row priority={P('cinemas')} title="Em cartaz nos cinemas" items={rows.cinemas} dislike={nc} hint={H('cinemas')} type="movie" loading={wait('cinemas', cn)} more="/explorar/cinemas" />,
    'lancamentos-filmes': !offline && <Row priority={P('lancamentos-filmes')} title="Filmes em lançamento" items={rows['lancamentos-filmes']} dislike={nc} hint={H('lancamentos-filmes')} type="movie" loading={wait('lancamentos-filmes', lf)} more="/explorar/lancamentos-filmes" />,
    'lancamentos-series': !offline && <Row priority={P('lancamentos-series')} title="Séries com episódios novos" items={rows['lancamentos-series']} dislike={nc} hint={H('lancamentos-series')} type="tv" loading={wait('lancamentos-series', ls)} more="/explorar/lancamentos-series" />,
    filmes: !offline && <Row priority={P('filmes')} title="Filmes populares" items={rows.filmes} dislike={nc} hint={H('filmes')} type="movie" loading={wait('filmes', pm)} more="/explorar/filmes" />,
    series: !offline && <Row priority={P('series')} title="Séries populares" items={rows.series} dislike={nc} hint={H('series')} type="tv" loading={wait('series', pt)} more="/explorar/series" />,
    animes: !offline && <Row priority={P('animes')} title="Animes populares" items={rows.animes} dislike={nc} hint={H('animes')} type="tv" loading={wait('animes', pa)} more="/explorar/animes" />,
    'fav-atores': !offline && <FavActorsRow />,
    'fav-vozes': !offline && <FavVoicesRow />,
  }
  const section = (id) => (id.startsWith('cat:') ? !offline && catByKey(id.slice(4)) && <CategoryRow c={catByKey(id.slice(4))} hint={H(id)} /> : SECTIONS[id])

  return (
    <div className={`page home${cascade ? ' cascade' : ''}`}>
      <header className="top brand">
        <img src="./icon.svg" alt="" width="34" height="34" />
        <h1 className="grow">Pós-Crédito</h1>
        {guest ? <button className="btn primary enter" onClick={() => goAuth('entrar', 'entrar', 'topo')}>Entrar</button> : (
          <>
            <Link to="/avisos" className="bell" aria-label={unread ? `${unread} avisos novos` : 'Avisos'}>
              <Icon d={BELL} />
              {unread > 0 && <span className="dot">{unread > 9 ? '9+' : unread}</span>}
            </Link>
            <Link to="/perfil" className="me" aria-label="Perfil e seus números"><Avatar id={myId() || ''} name={myName} size={40} /></Link>
          </>
        )}
      </header>
      {/* sem conta e já marcou algo: o convite para criar conta toma o lugar das boas-vindas e da chamada de testadores */}
      {guest && marked > 0 ? <InviteCard /> : (
        <>
          {guest && !tester && <GuestIntro />}
          <TesterCall />
        </>
      )}
      {guest && <GuestSearch />}
      {!guest && <StartCard n={nTitles} />}
      {!guest && <RetroCard titles={titles} episodes={episodes} />}
      {!guest && <SatisfactionCard />}
      <EventBlock items={fresh(cn.data?.results, 'movie')} loading={cn.loading} offline={offline} dislike={nc} />
      {visible.map((id) => (LISTS_ON_HOME.includes(id)
        ? <Near key={id} on={near.has(id)} onNear={() => reach(id)}>{section(id)}</Near>
        : <Fragment key={id}>{section(id)}</Fragment>))}
      {offline && <div className="empty"><p>{guest ? 'Sem conexão. Tente de novo quando a internet voltar.' : 'Sem conexão. Sua lista continua disponível em “Minha lista”.'}</p></div>}
      {!guest && <button className="btn wide ghost custom" onClick={() => setEditing(true)}><IconeTexto nome="personalizar" /> Personalizar início</button>}
      {editing && <HomeCustomizer prefs={prefs} onChange={(p) => { setPrefs(p); savePrefs(p) }} onClose={() => setEditing(false)} />}
    </div>
  )
}

/** Conta quase vazia: um empurrão discreto para marcar os 3 primeiros. Some ao chegar em 3 ou no ×. */
function StartCard({ n }) {
  const uid = myId()
  const key = `poscredito:comece:${uid}`
  const synced = useStore((s) => !!s.lastSync) // espera a lista chegar do servidor (não pisca para quem já tem títulos)
  const [closed, setClosed] = useState(false)
  // lê o × a cada desenho: na abertura do app a conta pode ainda não estar carregada
  let seen = closed
  try { seen = seen || !!localStorage.getItem(key) } catch { /* ignora */ }
  if (!uid || !synced || seen || n >= 3) return null
  const close = () => { try { localStorage.setItem(key, '1') } catch { /* ignora */ } setClosed(true) }
  return (
    <div className="retrocard eventcard startcard">
      <div className="evinner">
        <Icone nome="pipoca" size={24} className="evic" />
        <span className="grow">
          <strong>Marque 3 que você já viu</strong>
          <span className="muted xs">{n ? `${n} de 3 · ` : ''}Toque no ✓ das capas abaixo. É com eles que montamos suas sugestões.</span>
        </span>
      </div>
      <button className="x" aria-label="Dispensar" onClick={close}><Icone nome="fechar" size={16} /></button>
    </div>
  )
}

/** Cartão discreto da retrospectiva: dezembro até 15 de janeiro, some quando você fecha */
function RetroCard({ titles, episodes }) {
  const y = retroYear()
  const [closed, setClosed] = useState(() => getSetting('retroVisto') === y)
  if (!y || closed || !yearsWithData(titles, episodes).includes(y)) return null
  const close = () => { setSetting('retroVisto', y); setClosed(true) }
  return (
    <div className="retrocard">
      <Link to={`/retrospectiva/${y}`} onClick={close}>
        <Icone nome="presente" size={24} className="evic" />
        <span className="grow"><strong>Sua retrospectiva {y} chegou</strong><span className="muted xs">Seu ano em filmes e séries</span></span>
        <span className="chev"><Icone nome="avancar" size={18} /></span>
      </Link>
      <button className="x" aria-label="Dispensar" onClick={close}><Icone nome="fechar" size={16} /></button>
    </div>
  )
}

/** Campanha (ex.: Semana do Cinema): cartão nos 7 dias antes; durante, uma fileira própria. Tudo com "×". */
function EventBlock({ items, loading, offline, dislike }) {
  const cur = useEvent()
  const [, tick] = useState(0)
  if (!cur) return null
  const { ev, live } = cur
  const close = (what) => { hide(ev, what); tick((x) => x + 1) }
  const until = cur.daysLeft === 0 ? 'hoje é o último dia' : `até ${fmtDay(ev.ends)}`
  if (live && ev.cinema && !offline) {
    if (isHidden(ev, 'row') || (!loading && !items?.length)) return null
    return (
      <section className="row eventrow">
        <div className="between">
          <h2 className="nomb"><IconeTexto nome="ingresso" /> {ev.title}</h2>
          <button className="x" aria-label={`Esconder ${ev.title}`} onClick={() => close('row')}><Icone nome="fechar" size={16} /></button>
        </div>
        <p className="muted sm evsub">{[ev.price && `Ingressos ${ev.price}`, until, ev.note].filter(Boolean).join(' · ')}</p>
        <div className="hscroll">
          {loading ? Array.from({ length: 4 }, (_, i) => <div key={i} className="card skel" />) : items.map((it) => (dislike
            ? <Dislikeable key={it.id} it={it} type="movie"><Card it={it} type="movie" /></Dislikeable>
            : <Card key={it.id} it={it} type="movie" />))}
        </div>
      </section>
    )
  }
  if (isHidden(ev, 'card')) return null
  const text = live ? `É agora! ${ev.title}` : `Vem aí: ${ev.title}`
  const sub = live ? [ev.price && `Ingressos ${ev.price}`, until].filter(Boolean).join(' · ') : [span(ev), ev.price && `ingressos ${ev.price}`].filter(Boolean).join(' · ')
  const inner = <>
    <Icone nome="ingresso" size={24} className="evic" />
    <span className="grow"><strong>{text}</strong><span className="muted xs">{sub}</span></span>
    {ev.url && <span className="chev"><Icone nome="avancar" size={18} /></span>}
  </>
  return (
    <div className="retrocard eventcard">
      {ev.url ? <a href={ev.url} target="_blank" rel="noopener">{inner}</a> : <div className="evinner">{inner}</div>}
      <button className="x" aria-label="Dispensar" onClick={() => close('card')}><Icone nome="fechar" size={16} /></button>
    </div>
  )
}

// Sem conta: barra de busca no topo do Início (leva para a Busca com o que a pessoa digitou)
function GuestSearch() {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const go = (e) => {
    e.preventDefault()
    const v = q.trim()
    nav(v ? `/buscar?q=${encodeURIComponent(v)}` : '/buscar')
  }
  return (
    <form className="homesearch" role="search" onSubmit={go}>
      <input className="searchbox" type="search" placeholder="Buscar filme, série ou anime…" value={q}
        onChange={(e) => setQ(e.target.value)} enterKeyHint="search" aria-label="Buscar filme, série ou anime" />
    </form>
  )
}
