import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { acceptShare } from '../bubble'
import { useStore, updateTitle } from '../store'
import { Spinner, Poster } from '../components/ui'

export default function Recommendation() {
  const { sid } = useParams()
  const [st, setSt] = useState({ loading: true })
  useEffect(() => {
    let live = true
    acceptShare(sid).then(
      (s) => live && setSt({ s }),
      (e) => live && setSt({ error: /invalida|uuid/i.test(e.message) ? 'Esta indicação não existe mais.' : navigator.onLine ? 'Não foi possível abrir a indicação.' : 'Sem internet. Abra o link de novo quando estiver conectado.' }),
    )
    return () => (live = false)
  }, [sid])
  const row = useStore((x) => (st.s ? x.titles[`${st.s.media_type}:${st.s.tmdb_id}`] : null))

  if (st.loading) return <div className="page"><Spinner /></div>
  if (st.error) return <div className="page"><div className="empty"><p>{st.error}</p><Link className="btn" to="/">Ir para o início</Link></div></div>
  const { s } = st
  const info = { media_type: s.media_type, tmdb_id: s.tmdb_id, title: s.title, poster_path: s.poster_path }
  return (
    <div className="page">
      <div className="empty invite">
        <div className="invposter"><Poster path={s.poster_path} alt={s.title} /></div>
        <p>{s.own ? 'Esta é a sua indicação de' : <><b>{s.from_name}</b> indicou para você</>}</p>
        <h1>{s.title}</h1>
        {!s.own && <p className="muted sm">Vocês agora estão na mesma bolha. Ninguém vê o que o outro assiste — só quantos da bolha viram e a nota média, quando houver 4 ou mais avaliações.</p>}
        <div className="btnrow center">
          <Link className="btn primary" to={`/t/${s.media_type}/${s.tmdb_id}`}>Ver {s.media_type === 'tv' ? 'série' : 'filme'}</Link>
          {!s.own && !row?.status && <button className="btn" onClick={() => updateTitle(info, { status: 'quero' })}>Quero assistir</button>}
          {!s.own && row?.status && <span className="muted sm">Já está na sua lista ✓</span>}
        </div>
      </div>
    </div>
  )
}
