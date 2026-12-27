// Retrospectiva do ano: cartões para passar de lado + imagem para compartilhar
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useStore, displayName, myId } from '../store'
import { img } from '../tmdb'
import { fmtRating } from '../components/ui'
import { watchedItems, summarize, useTitleMeta, fmtHours, yearsWithData, MONTHS } from '../stats'
import { shareRetro } from '../retroShare'
import { yearVoice } from '../voice'
import { Avatar } from '../components/ui'
import { Icone, IconeTexto } from '../components/Icone'

const plural = (n, a, b) => `${n.toLocaleString('pt-BR')} ${n === 1 ? a : b}`

export default function Retro() {
  const { ano } = useParams()
  const year = Number(ano) || new Date().getFullYear()
  const nav = useNavigate()
  const titles = useStore((s) => s.titles)
  const episodes = useStore((s) => s.episodes)
  const groups = useStore((s) => s.groups)
  const items = watchedItems(titles, episodes, { year })
  const { meta, pending } = useTitleMeta(items.map((i) => i.t.key))
  const S = summarize(items, meta, groups)
  const years = yearsWithData(titles, episodes)
  const track = useRef(null)
  const [at, setAt] = useState(0)
  const [busy, setBusy] = useState(false)
  const me = displayName(myId()).split(' ')[0]
  // A voz do ano: busca na Dublagem Wiki depois que os detalhes dos títulos chegaram
  const [voice, setVoice] = useState(undefined) // undefined = procurando; null = sem dados suficientes
  const [vprog, setVprog] = useState(null)
  const vsig = pending ? '' : `${year}:${items.length}`
  useEffect(() => {
    if (!vsig || !items.length) return
    let live = true
    setVoice(undefined)
    yearVoice(items, meta, (a, b) => live && setVprog([a, b])).then((v) => live && setVoice(v), () => live && setVoice(null)).finally(() => live && setVprog(null))
    return () => { live = false }
  }, [vsig]) // eslint-disable-line react-hooks/exhaustive-deps
  S.voice = voice || null

  const cards = []
  cards.push(
    <div className="rc rc-intro" key="intro">
      <img src="./simbolo.svg" alt="" width="64" height="64" />
      <span className="rkick">Retrospectiva</span>
      <strong className="rbig">{year}</strong>
      <p>{me !== 'Alguém' ? `${me}, este foi o seu ano` : 'Este foi o seu ano'} em filmes e séries.</p>
      {years.length > 1 && (
        <div className="ryears">{years.map((y) => <button key={y} className={y === year ? 'on' : ''} onClick={() => nav(`/retrospectiva/${y}`, { replace: true })}>{y}</button>)}</div>
      )}
      <span className="rhint">Passe para o lado →</span>
    </div>,
  )
  if (!items.length) {
    cards.push(<div className="rc rc-time" key="nada"><p>Nada registrado em {year} ainda.</p><p className="rsmall">Marque o que você assistiu e volte aqui.</p></div>)
  } else {
    cards.push(
      <div className="rc rc-time" key="tempo">
        <span className="rkick">Você passou</span>
        <strong className="rbig">{Math.floor(S.minutes / 60).toLocaleString('pt-BR')}<small> {Math.floor(S.minutes / 60) === 1 ? 'hora' : 'horas'}</small></strong>
        <span className="rkick">assistindo{S.minutes >= 2880 ? ` · ${fmtHours(S.minutes)}` : ''}</span>
        <div className="rnums">
          {S.movies > 0 && <div><b>{S.movies}</b>{S.movies === 1 ? 'filme' : 'filmes'}</div>}
          {S.eps > 0 && <div><b>{S.eps}</b>{S.eps === 1 ? 'episódio' : 'episódios'}</div>}
          {S.shows > 0 && <div><b>{S.shows}</b>{S.shows === 1 ? 'série' : 'séries'}</div>}
        </div>
      </div>,
    )
    if (S.genres[0]) cards.push(
      <div className="rc rc-genre" key="genero">
        <span className="rkick">Seu gênero do ano</span>
        <strong className="rmid">{S.genres[0].name}</strong>
        <ol className="rlist">{S.genres.slice(0, 4).map((g) => <li key={g.id}><span>{g.name}</span><span>{g.pct}%</span></li>)}</ol>
      </div>,
    )
    if (S.bestMonth >= 0) {
      const max = Math.max(...S.byMonth.map((m) => m.min), 1)
      cards.push(
        <div className="rc rc-month" key="mes">
          <span className="rkick">Mês mais maratonado</span>
          <strong className="rmid">{MONTHS[S.bestMonth][0].toUpperCase() + MONTHS[S.bestMonth].slice(1)}</strong>
          <p className="rsmall">{fmtHours(S.byMonth[S.bestMonth].min)} de tela</p>
          <div className="rbars">{S.byMonth.map((m, i) => <div key={i} className={i === S.bestMonth ? 'on' : ''}><i style={{ height: `${Math.max(3, (m.min / max) * 100)}%` }} /><span>{MONTHS[i][0].toUpperCase()}</span></div>)}</div>
        </div>,
      )
    }
    if (S.topShow && S.topShow.eps.length) cards.push(
      <div className="rc rc-show" key="serie">
        <span className="rkick">A série que mais te prendeu</span>
        {S.topShow.t.poster_path && <img className="rposter" src={img(S.topShow.t.poster_path, 'w342')} alt="" />}
        <strong className="rmid">{S.topShow.t.title}</strong>
        <p className="rsmall">{plural(S.topShow.eps.length, 'episódio', 'episódios')} em {year}</p>
      </div>,
    )
    if (S.best.length) cards.push(
      <div className="rc rc-best" key="notas">
        <span className="rkick">Suas melhores notas</span>
        <div className="rposters">
          {S.best.map((b) => (
            <div key={b.t.key}>
              {b.t.poster_path ? <img src={img(b.t.poster_path, 'w185')} alt="" /> : <span className="rph">{b.t.title}</span>}
              <span>★ {fmtRating(b.t.rating)}</span>
            </div>
          ))}
        </div>
        <p className="rsmall">{S.best[0].t.title}</p>
      </div>,
    )
    if (S.people[0]) cards.push(
      <div className="rc rc-face" key="ator">
        <span className="rkick">O rosto do seu ano</span>
        {S.people[0].f && <img className="rface" src={img(S.people[0].f, 'w185')} alt="" />}
        <strong className="rmid">{S.people[0].name}</strong>
        <p className="rsmall">apareceu em {S.people[0].n} títulos que você viu</p>
      </div>,
    )
    if (voice) cards.push(
      <div className="rc rc-voice" key="voz">
        <span className="rkick">A voz do seu ano</span>
        <Link to={`/dublador/${encodeURIComponent(voice.page)}`} className="rvoice">
          {voice.photo ? <img className="rface" src={voice.photo} alt="" referrerPolicy="no-referrer" /> : <Avatar id={voice.page} name={voice.name} size={120} />}
          <strong className="rmid">{voice.name}</strong>
        </Link>
        <p className="rsmall">deu voz a {plural(voice.n, 'personagem', 'personagens')} que você acompanhou em {year}</p>
        <ul className="rroles">{voice.roles.slice(0, 3).map((r, i) => <li key={i}><b>{r.character}</b> em {r.title}</li>)}</ul>
        <p className="rjoke">(se você assistiu dublado 😄)</p>
      </div>,
    )
    if (S.countries.length || S.networks.length) cards.push(
      <div className="rc rc-world" key="mundo">
        {S.countries.length > 0 && <>
          <span className="rkick">Você viajou por</span>
          <strong className="rmid">{plural(countAll(items, meta), 'país', 'países')}</strong>
          <div className="rflags">{S.countries.slice(0, 5).map((c) => <span key={c.id} title={c.name}>{c.flag}</span>)}</div>
          <p className="rsmall">{S.countries[0].flag} {S.countries[0].name} liderou com {S.countries[0].pct}%</p>
        </>}
        {S.networks[0] && <p className="rsmall rnet">Onde mais passaram suas séries: <b>{S.networks[0].name}</b></p>}
      </div>,
    )
    if (S.mates[0]) cards.push(
      <div className="rc rc-together" key="juntos">
        <span className="rkick">Melhor companhia</span>
        <strong className="rmid">{S.mates[0].name}</strong>
        <p className="rsmall">Vocês assistiram {plural(S.mates[0].n, 'título', 'títulos')} juntos em {year} 🍿</p>
      </div>,
    )
    cards.push(
      <div className="rc rc-end" key="fim">
        <span className="rkick">Seu {year} no Pós-Crédito</span>
        <ul className="rsum">
          <li><b>{fmtHours(S.minutes)}</b> assistindo</li>
          <li><b>{S.count}</b> títulos</li>
          {S.genres[0] && <li>Gênero: <b>{S.genres[0].name}</b></li>}
          {S.topShow?.eps.length > 0 && <li>Série: <b>{S.topShow.t.title}</b></li>}
          {S.best[0] && <li>Melhor nota: <b>{S.best[0].t.title}</b></li>}
          {voice && <li>Voz do ano: <b>{voice.name}</b></li>}
        </ul>
        <button className="btn primary" disabled={busy} onClick={async () => { setBusy(true); try { await shareRetro(year, S) } finally { setBusy(false) } }}>
          {busy ? 'Gerando imagem…' : 'Compartilhar'}
        </button>
      </div>,
    )
  }

  const go = (i) => track.current?.children[i]?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' })
  return (
    <div className="retro">
      <div className="rtop">
        <div className="rdots">{cards.map((_, i) => <i key={i} className={i <= at ? 'on' : ''} />)}</div>
        <button className="rclose" aria-label="Fechar" onClick={() => (window.history.length > 1 ? nav(-1) : nav('/perfil'))}><Icone nome="fechar" size={16} /></button>
      </div>
      <div className="rtrack" ref={track} onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {cards.map((c, i) => <section key={i} className="rslide" onClick={(e) => { if (e.target.closest('button, a')) return; go(e.clientX < innerWidth * 0.3 ? i - 1 : i + 1) }}>{c}</section>)}
      </div>
      {pending > 0 && <p className="rload">Juntando detalhes de {pending} título{pending > 1 ? 's' : ''}…</p>}
      {!pending && vprog && vprog[0] < vprog[1] && <p className="rload"><IconeTexto nome="microfone" /> Procurando as vozes do seu ano… {vprog[0]}/{vprog[1]}</p>}
    </div>
  )
}

function countAll(items, meta) {
  const s = new Set()
  for (const i of items) for (const c of meta[i.t.key]?.c || []) s.add(c)
  return s.size
}
