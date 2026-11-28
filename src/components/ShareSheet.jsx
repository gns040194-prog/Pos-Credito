import { useEffect, useState } from 'react'
import { useGroup } from '../store'
import { shareTitle } from './Bubble'
import { inviteTogether, TogetherMembers } from './Together'
import { Icon, USERS } from './ui'

export const SHARE_ICON = 'M14 4.5 21.5 12 14 19.5V15c-6.2 0-9.6 1.6-12 5.5C3 14 6.4 9.8 14 9V4.5z'
const GIFT = 'M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z'

/** Menu de compartilhar (de baixo para cima): Indicar e Assistir junto */
export default function ShareSheet({ info, progress, open, onClose }) {
  const group = useGroup(`${info.media_type}:${info.tmdb_id}`)
  const [busy, setBusy] = useState(null)
  useEffect(() => {
    if (!open) return
    const esc = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open, onClose])
  if (!open) return null

  async function run(kind) {
    setBusy(kind)
    try {
      if (kind === 'indicar') await shareTitle(info)
      else await inviteTogether(info, group)
      onClose()
    } catch {
      alert('Precisa de internet para compartilhar.')
    }
    setBusy(null)
  }
  const together = group?.members.length > 0
  const ep = info.media_type === 'tv' ? 'um episódio' : 'o filme'

  return (
    <div className="sheetwrap" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label="Compartilhar" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <p className="sheettitle">Compartilhar <b>{info.title}</b></p>
        <button className="sheetopt" disabled={!!busy} onClick={() => run('indicar')}>
          <span className="ico"><Icon d={GIFT} size={22} /></span>
          <span className="grow"><b>{busy === 'indicar' ? 'Abrindo…' : 'Indicar para alguém'}</b><span className="muted xs">Quem abrir entra na sua bolha</span></span>
        </button>
        <button className="sheetopt" disabled={!!busy} onClick={() => run('junto')}>
          <span className="ico"><Icon d={USERS} size={22} /></span>
          <span className="grow"><b>{busy === 'junto' ? 'Abrindo…' : together ? 'Convidar mais alguém para assistir junto' : 'Assistir junto'}</b>
            <span className="muted xs">Quando um marcar {ep}, marca para o outro também</span></span>
        </button>
        <TogetherMembers info={info} progress={progress} />
        <button className="btn wide ghost" onClick={onClose}>Fechar</button>
      </div>
    </div>
  )
}
