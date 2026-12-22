// Perfil → Não curto: o que não aparece nas suas recomendações (dá para mostrar de novo)
import { Link, useNavigate } from 'react-router-dom'
import { Icon, BACK, Poster } from '../components/ui'
import { useDislikes, removeDislike } from '../dislike'

export default function NotLiked() {
  const nav = useNavigate()
  const list = useDislikes()
  return (
    <div className="page">
      <header className="top row-h">
        <button className="back static" onClick={() => nav(-1)} aria-label="Voltar"><Icon d={BACK} /></button>
        <h1 className="h-sm grow">🙅 Não curto</h1>
      </header>
      <p className="muted sm">Estes títulos não aparecem nas suas recomendações (nem no Escolher juntos). Na busca e em “Em alta” eles continuam aparecendo. Só você vê esta lista.</p>
      {list.length === 0 ? (
        <div className="empty"><p>Nada por aqui.</p><p className="muted sm">Para usar, toque no ✕ no canto de baixo de uma capa das recomendações ou em “🙅 Não curto” na página do título.</p></div>
      ) : (
        <ul className="nopelist">
          {list.map((x) => {
            const [type, id] = x.k.split(':')
            return (
              <li key={x.k}>
                <Link to={`/t/${type}/${id}`} className="nopemain">
                  <Poster path={x.p} alt="" size="w92" />
                  <span className="grow"><strong>{x.t}</strong><span className="muted xs">{type === 'tv' ? 'Série' : 'Filme'}</span></span>
                </Link>
                <button className="btn sm" onClick={() => removeDislike(x.k)}>Mostrar de novo</button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
