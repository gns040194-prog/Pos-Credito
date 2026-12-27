import { useEffect, useState } from 'react'
import { useGroup } from '../store'
import { shareTitle } from './Bubble'
import { inviteTogether, TogetherMembers } from './Together'
import { Icon, USERS } from './ui'
import { isAdmin, sharePromo } from '../divulga'
import { toast } from './Toast'

export const SHARE_ICON = 'compartilhar'
const MEGAPHONE = 'megafone'
const GIFT = 'presente'

/** Menu de compartilhar (de baixo para cima): Indicar, Assistir junto e, só para o admin, o link de divulgação */
export default function ShareSheet({ info, progress, open, onClose }) {
  const group = useGroup(`${info.media_type}:${info.tmdb_id}`)
  const [busy, setBusy] = useState(null)
  const [admin, setAdmin] = useState(false)
  useEffect(() => { if (open) isAdmin().then(setAdmin, () => {}) }, [open])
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
      else if (kind === 'divulgar') { if ((await sharePromo(info)) === 'copied') toast('Link de divulgação copiado 📣') }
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
        {admin && (
          <button className="sheetopt" disabled={!!busy} onClick={() => run('divulgar')}>
            <span className="ico"><Icon d={MEGAPHONE} size={22} /></span>
            <span className="grow"><b>{busy === 'divulgar' ? 'Abrindo…' : 'Link de divulgação'}</b><span className="muted xs">Sem seu nome e sem entrar na sua bolha · só você vê</span></span>
          </button>
        )}
        <TogetherMembers info={info} progress={progress} />
        <button className="btn wide ghost" onClick={onClose}>Fechar</button>
      </div>
    </div>
  )
}
