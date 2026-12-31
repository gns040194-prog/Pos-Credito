import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { acceptInvite } from '../store'
import { Spinner, Poster, Icon, USERS } from '../components/ui'

export default function Invite() {
  const { gid } = useParams()
  const [st, setSt] = useState({ loading: true })
  useEffect(() => {
    let live = true
    acceptInvite(gid).then(
      (g) => live && setSt({ g }),
      (e) => live && setSt({ error: /invalido|invalid|uuid/i.test(e.message) ? 'Este convite não existe mais.' : /grupo cheio/i.test(e.message) ? 'Este grupo já está cheio (máximo de 8 pessoas).' : navigator.onLine ? 'Não foi possível aceitar o convite.' : 'Sem internet. Abra o convite de novo quando estiver conectado.' }),
    )
    return () => (live = false)
  }, [gid])

  if (st.loading) return <div className="page"><Spinner /></div>
  if (st.error) return <div className="page"><div className="empty"><p>{st.error}</p><Link className="btn" to="/">Ir para o início</Link></div></div>
  const { g } = st
  return (
    <div className="page">
      <div className="empty invite">
        <div className="invposter"><Poster path={g.poster_path} alt={g.title} /></div>
        <p className="row-h center"><Icon d={USERS} size={18} /> Você entrou no <b>Assistir junto</b></p>
        <h1>{g.title}</h1>
        <p className="muted sm">Quando alguém do grupo marcar um {g.media_type === 'tv' ? 'episódio' : 'filme'}, ele também fica marcado para você — e você recebe um aviso. Se não tiver visto, é só desmarcar do seu lado.</p>
        <Link className="btn primary" to={`/t/${g.media_type}/${g.tmdb_id}`}>Abrir {g.media_type === 'tv' ? 'série' : 'filme'}</Link>
      </div>
    </div>
  )
}
