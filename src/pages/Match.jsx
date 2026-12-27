// Tela do "Escolher juntos": baralho de capas para arrastar (← não · ↑ já vi · curti →)
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { img } from '../tmdb'
import { useStore, myId, updateTitle, removeTitle } from '../store'
import { Avatar, Icon, BACK, Spinner } from '../components/ui'
import { toast } from '../components/Toast'
import { loadSession, joinMatch, contribute, vote, choose, endMatch, markSeen, matchUrl, KINDS } from '../juntos'
import { catByKey } from '../tmdb'
import { dislikedSet } from '../dislike'
import { Icone, IconeTexto } from '../components/Icone'

const SEEN = ['assistido', 'abandonei', 'assistindo']
const NOPE = 3 // voto automático "não curto": a carta some do baralho de todo mundo
const keyOf = (c) => `${c.media_type}:${c.tmdb_id}`

async function shareLink(sid) {
  const url = matchUrl(sid)
  const text = 'Bora escolher juntos o que assistir? Arrasta as capas no Pós-Crédito e o que todo mundo curtir vira match 🍿'
  if (navigator.share) { try { await navigator.share({ title: 'Escolher juntos', text, url }); return } catch (e) { if (e.name === 'AbortError') return } }
  window.open(`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`, '_blank')
}

function SwipeCard({ card, onVote, top }) {
  const ref = useRef(null)
  const start = useRef(null)
  const [d, setD] = useState({ x: 0, y: 0, anim: false })
  const [more, setMore] = useState(false)
  const fly = (v) => {
    const x = v === 1 ? 700 : v === -1 ? -700 : 0, y = v === 2 ? -900 : 0
    setD({ x, y, anim: true })
    setTimeout(() => onVote(v), 220)
  }
  useEffect(() => {
    if (!top) return
    const key = (e) => { if (e.key === 'ArrowRight') fly(1); else if (e.key === 'ArrowLeft') fly(-1); else if (e.key === 'ArrowUp') fly(2) }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }) // eslint-disable-line react-hooks/exhaustive-deps
  if (!top) return <div className="mcard behind"><img src={img(card.poster_path, 'w500')} alt="" /></div>
  const down = (e) => { if (e.target.closest('button')) return; start.current = { x: e.clientX, y: e.clientY }; ref.current.setPointerCapture(e.pointerId) }
  const move = (e) => { if (start.current) setD({ x: e.clientX - start.current.x, y: e.clientY - start.current.y, anim: false }) }
  const up = () => {
    if (!start.current) return
    start.current = null
    if (d.x > 100) fly(1)
    else if (d.x < -100) fly(-1)
    else if (d.y < -120 && Math.abs(d.x) < 80) fly(2)
    else setD({ x: 0, y: 0, anim: true })
  }
  const like = Math.max(0, Math.min(1, d.x / 100)), nope = Math.max(0, Math.min(1, -d.x / 100)), seen = Math.max(0, Math.min(1, -d.y / 120))
  return (
    <div ref={ref} className={`mcard ${d.anim ? 'anim' : ''}`} style={{ transform: `translate(${d.x}px, ${d.y}px) rotate(${d.x / 18}deg)` }}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <img src={img(card.poster_path, 'w500')} alt="" draggable="false" />
      <span className="mstamp like" style={{ opacity: like }}>CURTI</span>
      <span className="mstamp nope" style={{ opacity: nope }}>NÃO</span>
      <span className="mstamp seen" style={{ opacity: seen }}>JÁ VI</span>
      <div className="minfo">
        <strong>{card.title}</strong>
        <span className="muted xs">{[card.media_type === 'tv' ? 'Série' : 'Filme', card.year].filter(Boolean).join(' · ')}</span>
        {card.overview && <p className={more ? '' : 'clamp3'} onClick={() => setMore(!more)}>{card.overview}</p>}
      </div>
      <div className="mbtns">
        <button className="mb nope" aria-label="Não" onClick={() => fly(-1)}><Icone nome="fechar" size={24} /></button>
        <button className="mb seen" aria-label="Já vi" onClick={() => fly(2)}><Icone nome="olho" size={20} /></button>
        <button className="mb like" aria-label="Curti" onClick={() => fly(1)}><Icone nome="coracao-cheio" size={24} /></button>
      </div>
    </div>
  )
}

export default function Match() {
  const { sid } = useParams()
  const nav = useNavigate()
  const me = myId()
  const titles = useStore((s) => s.titles)
  const [st, setSt] = useState(null) // { session, members, cards, votes }
  const [err, setErr] = useState(null)
  const [busy, setBusy] = useState(false)
  const [popup, setPopup] = useState(null) // card do match recém-feito
  const seenMatches = useRef(null)
  const contributed = useRef(false)
  // Meus votos dados nesta tela. A atualização de 4 em 4 s às vezes volta com a lista de votos de antes do meu
  // último voto chegar ao servidor; sem isso, a carta já respondida voltava para o topo do baralho.
  const sent = useRef(new Map())
  const withMine = useCallback((data) => {
    const have = new Set(data.votes.filter((v) => v.user_id === me).map(keyOf))
    const extra = [...sent.current].filter(([k]) => !have.has(k)).map(([k, v]) => {
      const [media_type, id] = k.split(':')
      return { user_id: me, media_type, tmdb_id: Number(id), vote: v }
    })
    return extra.length ? { ...data, votes: [...data.votes, ...extra] } : data
  }, [me])

  const refresh = useCallback(async () => {
    const data = await loadSession(sid)
    if (!data) return setErr('Essa escolha não existe mais.')
    setSt(withMine(data))
    const matched = data.cards.filter((c) => c.matched_at).map(keyOf)
    if (seenMatches.current) {
      const novo = data.cards.find((c) => c.matched_at && !seenMatches.current.has(keyOf(c)))
      if (novo && data.session.status === 'aberta') setPopup(novo)
    }
    seenMatches.current = new Set(matched)
    return data
  }, [sid, withMine])

  // entrar (pelo link), colocar minhas cartas e acompanhar a cada 4 s
  useEffect(() => {
    let live = true
    ;(async () => {
      try {
        let data = await loadSession(sid).catch(() => null)
        if (!data || !data.members.some((m) => m.user_id === me)) { await joinMatch(sid); data = await loadSession(sid) }
        if (!live) return
        setSt(withMine(data))
        seenMatches.current = new Set(data.cards.filter((c) => c.matched_at).map(keyOf))
        if (!contributed.current && data.session.status === 'aberta') {
          contributed.current = true
          if (await contribute(sid, data.session, data.cards)) await refresh()
        }
      } catch (e) {
        if (live) setErr(/cheio/.test(e.message || '') ? 'Esse grupo já está cheio (8 pessoas).' : 'Não consegui abrir. Verifique a internet e tente de novo.')
      }
    })()
    const t = setInterval(() => { if (document.visibilityState === 'visible') refresh().catch(() => {}) }, 4000)
    return () => { live = false; clearInterval(t) }
  }, [sid]) // eslint-disable-line react-hooks/exhaustive-deps

  // cartas que já vi somem sozinhas (voto "já vi" automático); as que eu não curto somem para todos
  useEffect(() => {
    if (!st) return
    const mine = new Set(st.votes.filter((v) => v.user_id === me).map(keyOf))
    const nope = dislikedSet()
    const auto = st.cards.filter((c) => !mine.has(keyOf(c)) && (SEEN.includes(titles[keyOf(c)]?.status) || nope.has(keyOf(c))))
      .map((c) => ({ c, v: nope.has(keyOf(c)) && !SEEN.includes(titles[keyOf(c)]?.status) ? NOPE : 2 }))
    auto.forEach(({ c, v }) => { sent.current.set(keyOf(c), v); vote(sid, c, v).catch(() => sent.current.delete(keyOf(c))) })
    if (auto.length) setSt((s) => ({ ...s, votes: [...s.votes, ...auto.map(({ c, v }) => ({ user_id: me, media_type: c.media_type, tmdb_id: c.tmdb_id, vote: v }))] }))
  }, [st?.cards.length]) // eslint-disable-line react-hooks/exhaustive-deps

  if (err) return <div className="page"><header className="top row-h"><button className="back static" onClick={() => nav('/juntos')} aria-label="Voltar"><Icon d={BACK} /></button><h1 className="h-sm">Escolher juntos</h1></header><div className="empty"><p>{err}</p></div></div>
  if (!st) return <Spinner />

  const { session, members, cards, votes } = st
  const myVotes = new Map(votes.filter((v) => v.user_id === me).map((v) => [keyOf(v), v.vote]))
  const vetoed = new Set(votes.filter((v) => v.vote === NOPE).map(keyOf))
  // fora do baralho: o que eu já respondi, o que alguém não curte e o que já está como visto na minha lista
  const deck = cards.filter((c) => !myVotes.has(keyOf(c)) && !vetoed.has(keyOf(c)) && !SEEN.includes(titles[keyOf(c)]?.status))
  const matches = cards.filter((c) => c.matched_at)
  const others = members.filter((m) => m.user_id !== me)
  const kindLabel = KINDS.find((k) => k[0] === session.kind)?.[1]
  const filters = [catByKey(session.genre_name)?.name || (session.kind !== 'tudo' ? kindLabel : null), session.provider_name].filter(Boolean).join(' · ')

  async function onVote(card, v) {
    sent.current.set(keyOf(card), v)
    setSt((s) => ({ ...s, votes: [...s.votes, { user_id: me, media_type: card.media_type, tmdb_id: card.tmdb_id, vote: v }] }))
    if (v === 2) {
      // "Já vi" põe o título na lista: avisa e deixa desfazer (um deslize para cima por engano não fica escondido)
      const prev = titles[keyOf(card)]
      markSeen(card)
      toast(`👁 “${card.title}” marcado como Já vi`, { label: 'Desfazer', fn: () => (prev?.status ? updateTitle({ media_type: card.media_type, tmdb_id: card.tmdb_id }, { status: prev.status, watched_at: prev.watched_at ?? null }, { share: false }) : removeTitle(card.media_type, card.tmdb_id)) })
    }
    try {
      const r = await vote(sid, card, v)
      if (r?.matched) { setPopup(card); seenMatches.current?.add(keyOf(card)); refresh().catch(() => {}) }
    } catch {
      // não foi salvo: a carta volta para a pessoa responder de novo
      sent.current.delete(keyOf(card))
      toast('Sem internet: esse voto não foi salvo.')
    }
  }
  async function pick(card) {
    setBusy(true)
    try { await choose(sid, card); setPopup(null); await refresh(); toast(`🍿 “${card.title}” no Quero assistir e no Assistir junto de vocês`) }
    catch { toast('Precisa de internet para confirmar.') }
    setBusy(false)
  }
  const likesOf = (c) => votes.filter((v) => keyOf(v) === keyOf(c) && v.vote === 1).length
  const pending = others.filter((m) => cards.some((c) => !vetoed.has(keyOf(c)) && !votes.some((v) => v.user_id === m.user_id && keyOf(v) === keyOf(c))))

  return (
    <div className="page match">
      <header className="top row-h">
        <button className="back static" onClick={() => nav(-1)} aria-label="Voltar"><Icon d={BACK} /></button>
        <div className="grow"><h1 className="h-sm">Escolher juntos</h1>{filters && <span className="muted xs">{filters}</span>}</div>
        <span className="avs">{members.slice(0, 4).map((m) => <Avatar key={m.user_id} id={m.user_id} name={m.nickname} size={26} />)}</span>
        <button className="btn sm" onClick={() => shareLink(sid)}>Convidar</button>
      </header>

      {session.status === 'escolhida' ? (
        <div className="mdone">
          <span className="rkick">Vocês vão assistir</span>
          {session.chosen_poster && <img className="rposter" src={img(session.chosen_poster, 'w342')} alt="" />}
          <strong className="rmid">{session.chosen_title}</strong>
          <Link className="btn primary" to={`/t/${session.chosen_type}/${session.chosen_id}`}>Abrir</Link>
          <p className="muted sm">Está no Quero assistir e no Assistir junto de todos. Bom filme! 🍿</p>
        </div>
      ) : others.length === 0 ? (
        <div className="mwait">
          <p><IconeTexto nome="convidar" /> Convide alguém para começar a escolher.</p>
          <button className="btn primary" onClick={() => shareLink(sid)}>Mandar convite</button>
          <p className="muted xs">Quem entrar pelo link também passa a fazer parte da sua bolha.</p>
          {deck.length > 0 && <p className="muted xs">Enquanto isso, já pode ir arrastando 👇</p>}
        </div>
      ) : null}

      {session.status !== 'escolhida' && (
        <>
          {matches.length > 0 && (
            <div className="mmatches">
              <span className="muted xs"><IconeTexto nome="coracao" /> {matches.length} match{matches.length > 1 ? 'es' : ''} — toque para escolher</span>
              <div className="hscroll">{matches.map((c) => <button key={keyOf(c)} className="mthumb" onClick={() => setPopup(c)}><img src={img(c.poster_path, 'w185')} alt={c.title} /></button>)}</div>
            </div>
          )}
          {deck.length ? (
            <div className="mdeck">
              {deck.slice(0, 2).reverse().map((c, i, a) => <SwipeCard key={keyOf(c)} card={c} top={i === a.length - 1} onVote={(v) => onVote(c, v)} />)}
              <p className="muted xs mhint">← não · ↑ já vi · curti →</p>
            </div>
          ) : cards.length === 0 ? (
            <div className="mwait"><Spinner /><p className="muted sm">Montando o baralho com o gosto de vocês…</p></div>
          ) : (
            <div className="mend">
              {matches.length ? <p>Acabaram as cartas! Escolha um dos matches acima 👆</p> : <p><b>Quase lá…</b> {pending.length ? `Esperando ${pending.map((m) => m.nickname).join(', ')} terminar.` : 'Ninguém curtiu a mesma coisa desta vez.'}</p>}
              <ul className="malmost">
                {cards.filter((c) => myVotes.get(keyOf(c)) === 1 && !c.matched_at).sort((a, b) => likesOf(b) - likesOf(a)).slice(0, 6).map((c) => (
                  <li key={keyOf(c)}><img src={img(c.poster_path, 'w92')} alt="" /><span className="grow sm">{c.title}</span><span className="muted xs">{likesOf(c)}/{members.length} curtiram</span></li>
                ))}
              </ul>
              {session.created_by === me && <button className="link" onClick={async () => { await endMatch(sid); nav('/juntos') }}>Encerrar esta escolha</button>}
            </div>
          )}
        </>
      )}

      {popup && (
        <div className="sheetwrap" onClick={() => setPopup(null)}>
          <div className="sheet mpop" role="dialog" aria-label="Deu match" onClick={(e) => e.stopPropagation()}>
            <span className="mpopk">Deu match! <IconeTexto nome="coracao-cheio" /></span>
            <img src={img(popup.poster_path, 'w342')} alt="" />
            <strong>{popup.title}</strong>
            {popup.overview && <p className="muted sm clamp3">{popup.overview}</p>}
            <button className="btn primary wide" disabled={busy} onClick={() => pick(popup)}>{busy ? 'Confirmando…' : 'Vamos assistir esse 🍿'}</button>
            <button className="btn ghost wide" onClick={() => setPopup(null)}>Continuar escolhendo</button>
          </div>
        </div>
      )}
    </div>
  )
}
