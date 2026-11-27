import { useEffect, useState } from 'react'
import { useStore, useGroup, createInvite, leaveGroup, fetchGroupProgress, setEpisodes, displayName } from '../store'
import { Avatar, Icon, USERS } from './ui'

/** Progresso dos outros membros numa série: { userId: Set('s-e') } */
export function useGroupProgress(showId) {
  const group = useGroup(`tv:${showId}`)
  const myEps = useStore((s) => s.episodes[showId])
  const [progress, setProgress] = useState({})
  const ids = group?.members.join(',') || ''
  useEffect(() => {
    let live = true
    if (!ids) return setProgress({})
    fetchGroupProgress(Number(showId), ids.split(',')).then((p) => live && setProgress(p), () => {})
    return () => (live = false)
  }, [showId, ids, myEps])
  return { group, progress }
}

export function inviteUrl(gid) {
  return `${location.origin}${location.pathname}#/convite/${gid}`
}

async function share(title, url) {
  const text = `Bora assistir "${title}" junto no Pós-Crédito? Quando um de nós marcar um episódio, marca pro outro também 🍿`
  if (navigator.share) {
    try {
      await navigator.share({ title: 'Pós-Crédito', text, url })
      return
    } catch (e) {
      if (e.name === 'AbortError') return
    }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`, '_blank')
}

export default function Together({ info, progress }) {
  const key = `${info.media_type}:${info.tmdb_id}`
  const group = useGroup(key)
  const myEps = useStore((s) => s.episodes[info.tmdb_id]) || {}
  useStore((s) => s.names)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  async function invite() {
    setBusy(true)
    try {
      const gid = group?.ids[0] || (await createInvite(info))
      await share(info.title, inviteUrl(gid))
    } catch {
      alert('Precisa de internet para criar o convite.')
    }
    setBusy(false)
  }
  async function copy() {
    try {
      const gid = group?.ids[0] || (await createInvite(info))
      await navigator.clipboard.writeText(inviteUrl(gid))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      alert('Não foi possível copiar o link.')
    }
  }
  async function leave() {
    if (!confirm(`Sair do Assistir junto de "${info.title}"? Seus episódios marcados continuam na sua lista.`)) return
    try { await leaveGroup(key) } catch { alert('Precisa de internet para sair do grupo.') }
  }
  function equalize(uid) {
    const missing = [...(progress[uid] || [])].filter((k) => !myEps[k])
    const items = missing.map((k) => { const [season, episode] = k.split('-').map(Number); return { season, episode } })
    if (!items.length) return
    if (!confirm(`Marcar ${items.length} episódio${items.length > 1 ? 's' : ''} que ${displayName(uid)} já viu?`)) return
    setEpisodes(info, items, true, { share: false })
  }

  if (!group?.members.length)
    return (
      <section className="box together">
        <div className="row-h"><Icon d={USERS} size={20} /><h2 className="nomb">Assistir junto</h2></div>
        <p className="muted sm">Convide alguém: quando um marcar {info.media_type === 'tv' ? 'um episódio' : 'o filme'}, marca para o outro também, com aviso.</p>
        <div className="btnrow">
          <button className="btn primary" disabled={busy} onClick={invite}>{busy ? 'Criando…' : 'Convidar pelo WhatsApp'}</button>
          <button className="btn ghost" onClick={copy}>{copied ? 'Link copiado!' : 'Copiar link'}</button>
        </div>
        {group && <p className="muted xs">Convite criado — aguardando alguém entrar.</p>}
      </section>
    )

  return (
    <section className="box together">
      <div className="row-h"><Icon d={USERS} size={20} /><h2 className="nomb">Assistindo junto</h2></div>
      <ul className="members">
        {group.members.map((uid) => {
          const theirs = progress[uid]
          const ahead = theirs ? [...theirs].filter((k) => !myEps[k]).length : 0
          return (
            <li key={uid}>
              <Avatar id={uid} name={displayName(uid)} size={32} />
              <div className="grow">
                <strong>{displayName(uid)}</strong>
                {info.media_type === 'tv' && theirs && <span className="muted xs">{theirs.size} episódio{theirs.size === 1 ? '' : 's'} assistido{theirs.size === 1 ? '' : 's'}</span>}
              </div>
              {ahead > 0 && <button className="btn sm" onClick={() => equalize(uid)}>Igualar (+{ahead})</button>}
            </li>
          )
        })}
      </ul>
      <div className="btnrow">
        <button className="btn ghost sm" disabled={busy} onClick={invite}>Convidar mais</button>
        <button className="btn ghost sm" onClick={copy}>{copied ? 'Copiado!' : 'Copiar link'}</button>
        <button className="link danger" onClick={leave}>Sair</button>
      </div>
    </section>
  )
}

/** Bolinhas de quem já viu o episódio */
export function WhoWatched({ progress, k }) {
  const who = Object.entries(progress).filter(([, set]) => set.has(k)).map(([uid]) => uid)
  if (!who.length) return null
  return (
    <span className="who" aria-label={`Visto por ${who.map(displayName).join(', ')}`}>
      {who.slice(0, 3).map((uid) => <Avatar key={uid} id={uid} name={displayName(uid)} size={18} />)}
      {who.length > 3 && <span className="xs muted">+{who.length - 3}</span>}
    </span>
  )
}
