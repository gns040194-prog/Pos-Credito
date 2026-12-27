// Aba "Juntos": escolher juntos (match), o que vocês assistem junto e a sua bolha.
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useStore, displayName } from '../store'
import { Avatar, Card } from '../components/ui'
import BubbleSettings from '../components/BubbleSettings'
import { bubbleInfo } from '../bubble'
import { CATEGORIES } from '../tmdb'
import { createMatch, mySessions, KINDS, PROVIDERS } from '../juntos'
import { toast } from '../components/Toast'
import { Icone, IconeTexto } from '../components/Icone'

function NewMatch({ onClose }) {
  const nav = useNavigate()
  const [kind, setKind] = useState('tudo')
  const [cat, setCat] = useState(null)
  const [provider, setProvider] = useState(null)
  const [people, setPeople] = useState(null)
  const [chosen, setChosen] = useState(new Set())
  const [busy, setBusy] = useState(false)
  useEffect(() => { bubbleInfo().then((b) => setPeople(b?.direct || []), () => setPeople([])) }, [])
  const cats = CATEGORIES.filter((c) => !c.anime && (kind === 'movie' ? c.movie : kind === 'tv' ? c.tv : kind === 'anime' ? false : c.movie && c.tv))
  async function go() {
    setBusy(true)
    try {
      const sid = await createMatch({ kind, cat, provider, users: [...chosen] })
      onClose()
      nav(`/juntos/${sid}`)
    } catch { toast('Precisa de internet para começar.'); setBusy(false) }
  }
  const toggle = (id) => setChosen((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })
  return (
    <div className="sheetwrap" onClick={onClose}>
      <div className="sheet custsheet newmatch" role="dialog" aria-label="Escolher juntos" onClick={(e) => e.stopPropagation()}>
        <div className="custtop">
          <div className="grab" />
          <p className="sheettitle"><b><IconeTexto nome="match" /> Escolher juntos</b></p>
          <p className="muted xs custsub">Cada um arrasta as capas. O que todo mundo curtir vira match.</p>
        </div>
        <div className="custbody">
          <h3 className="sgtitle">O quê</h3>
          <div className="chips wrap">{KINDS.map(([k, l]) => <button key={k} className={`chip ${kind === k ? 'on' : ''}`} onClick={() => { setKind(k); setCat(null) }}>{l}</button>)}</div>
          {cats.length > 0 && <>
            <h3 className="sgtitle">Gênero <span className="muted">(opcional)</span></h3>
            <div className="chips wrap">{cats.map((c) => <button key={c.key} className={`chip ${cat === c.key ? 'on' : ''}`} onClick={() => setCat(cat === c.key ? null : c.key)}><Icone nome={c.icon} size={18} /> {c.name}</button>)}</div>
          </>}
          <h3 className="sgtitle">Onde <span className="muted">(opcional)</span></h3>
          <div className="chips wrap">{PROVIDERS.map(([id, n]) => <button key={id} className={`chip ${provider === id ? 'on' : ''}`} onClick={() => setProvider(provider === id ? null : id)}>{n}</button>)}</div>
          <h3 className="sgtitle">Com quem</h3>
          {people === null ? <p className="muted sm">Carregando sua bolha…</p> : people.length ? (
            <div className="chips wrap">{people.map((p) => <button key={p.user_id} className={`chip ${chosen.has(p.user_id) ? 'on' : ''}`} onClick={() => toggle(p.user_id)}><Avatar id={p.user_id} name={p.nickname} size={20} /> {p.nickname}</button>)}</div>
          ) : <p className="muted sm">Sua bolha ainda está vazia.</p>}
          <p className="muted xs">Depois você também pode mandar o link para quem não está na sua bolha.</p>
        </div>
        <div className="custbtns">
          <button className="btn primary wide" disabled={busy} onClick={go}>{busy ? 'Começando…' : chosen.size ? `Começar com ${chosen.size === 1 ? people.find((p) => chosen.has(p.user_id))?.nickname : `${chosen.size} pessoas`}` : 'Começar e mandar o link'}</button>
        </div>
      </div>
    </div>
  )
}

export default function Juntos() {
  const groups = useStore((s) => s.groups)
  const titles = useStore((s) => s.titles)
  useStore((s) => s.names)
  const [sessions, setSessions] = useState(null)
  const [newOpen, setNewOpen] = useState(false)
  useEffect(() => { mySessions().then(setSessions, () => setSessions([])) }, [])
  const together = Object.entries(groups).filter(([, g]) => g.members.length).map(([key, g]) => ({ key, g, t: titles[key] })).filter((x) => x.t)
  const status = (s) => s.status === 'escolhida' ? `Vão assistir: ${s.chosen_title}` : s.matches ? `${s.matches} match${s.matches > 1 ? 'es' : ''}` : s.members.length < 2 ? 'Esperando alguém entrar' : 'Arrastando…'

  return (
    <div className="page juntos">
      <header className="top"><h1>Juntos</h1></header>
      <button className="mstart" onClick={() => setNewOpen(true)}>
        <span className="mstartic" aria-hidden="true"><Icone nome="match" size={30} /></span>
        <span className="grow"><strong>Escolher juntos</strong><span className="muted sm">Não sabem o que assistir? Arrastem as capas e deixem dar match.</span></span>
        <span className="chev"><Icone nome="avancar" size={18} /></span>
      </button>

      {sessions?.length > 0 && (
        <section className="sgroup">
          <h3 className="sgtitle">Suas escolhas</h3>
          <ul className="settings">
            {sessions.map((s) => (
              <li key={s.id}>
                <Link className="srow" to={`/juntos/${s.id}`}>
                  <span className="avs">{s.members.slice(0, 3).map((m) => <Avatar key={m.user_id} id={m.user_id} name={m.nickname} size={26} />)}</span>
                  <span className="grow"><span className="stitle">{s.members.map((m) => m.nickname).join(', ')}</span><span className="muted xs">{status(s)}</span></span>
                  <span className="chev"><Icone nome="avancar" size={18} /></span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="row">
        <h2>Assistindo junto</h2>
        {together.length ? (
          <div className="hscroll">
            {together.map(({ key, g, t }) => <Card key={key} it={t} type={t.media_type} note={`com ${g.members.map(displayName).join(', ')}`} />)}
          </div>
        ) : <p className="muted sm">Filmes, séries e animes que vocês acompanham juntos aparecem aqui. Para começar, abra um título e toque em compartilhar → <b>Assistir junto</b>.</p>}
      </section>

      <section className="sgroup">
        <h3 className="sgtitle">Sua bolha</h3>
        <div className="box"><BubbleSettings embedded /></div>
      </section>
      {newOpen && <NewMatch onClose={() => setNewOpen(false)} />}
    </div>
  )
}
