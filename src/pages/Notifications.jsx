import { useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useStore, markNotifsRead, displayName } from '../store'
import { Avatar, Icon, BACK } from '../components/ui'
import PushToggle from '../components/PushToggle'
import { Icone, IconeTexto } from '../components/Icone'

const ago = (iso) => {
  const m = Math.round((Date.now() - new Date(iso)) / 60000)
  if (m < 1) return 'agora'
  if (m < 60) return `há ${m} min`
  const h = Math.round(m / 60)
  if (h < 24) return `há ${h} h`
  const d = Math.round(h / 24)
  return d < 7 ? `há ${d} dia${d > 1 ? 's' : ''}` : new Date(iso).toLocaleDateString('pt-BR')
}

const SERIES = { new_episode: 'serie', new_season: 'temporada', show_ended: 'fim', show_canceled: 'cancelada', movie_release: 'filme', show_premiere: 'pipoca', event: 'ingresso', match_invite: 'match', match: 'coracao', match_chosen: 'filme', match_joined: 'juntos', feedback: 'ideia', feedback_done: 'temporada' }

function text(n) {
  if (SERIES[n.kind]) return <><b>{n.title}</b> — {n.message}</>
  const who = displayName(n.actor_id)
  if (n.kind === 'episodes') return <><b>{who}</b> marcou {n.count} episódio{n.count > 1 ? 's' : ''} de <b>{n.title}</b> para você</>
  if (n.kind === 'movie') return <><b>{who}</b> marcou <b>{n.title}</b> como “Já vi” para você</>
  if (n.kind === 'rec_watched') return <><b>{who}</b> assistiu <b>{n.title}</b>, que você indicou</>
  if (n.kind === 'joined') return <><b>{who}</b> entrou no Assistir junto de <b>{n.title}</b></>
  if (n.kind === 'app_error') return <><b><IconeTexto nome="alerta" /> Erro no app</b> — {n.message} <span className="muted">(detalhes em Supabase → app_errors)</span></>
  return n.message || n.title
}

export default function Notifications() {
  const nav = useNavigate()
  const notifs = useStore((s) => s.notifs)
  useStore((s) => s.names)
  useEffect(() => {
    const t = setTimeout(() => markNotifsRead(), 1200)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="page">
      <header className="top row-h">
        <button className="back static" onClick={() => nav(-1)} aria-label="Voltar"><Icon d={BACK} /></button>
        <h1 className="h-sm grow">Avisos</h1>
      </header>
      <PushToggle compact />
      {!notifs.length && <div className="empty"><p>Nenhum aviso ainda. Use “Assistir junto” em uma série para acompanhar com alguém.</p></div>}
      <ul className="notifs">
        {notifs.map((n) => (
          <li key={n.id} className={n.read_at ? '' : 'new'}>
            <Link to={n.link || (n.tmdb_id ? `/t/${n.media_type}/${n.tmdb_id}` : '/')}>
              {SERIES[n.kind] ? <span className="sysav" aria-hidden="true"><Icone nome={SERIES[n.kind]} size={20} /></span> : <Avatar id={n.actor_id || ''} name={displayName(n.actor_id)} size={34} />}
              <div className="grow">
                <span className="sm">{text(n)}</span>
                <span className="muted xs">{ago(n.created_at)}{n.kind === 'episodes' ? ' · toque para conferir e desmarcar se não viu' : ''}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
