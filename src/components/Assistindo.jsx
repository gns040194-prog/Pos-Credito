// Cartãozinho "Assistindo agora" do Perfil (o seu e o de quem está na sua bolha)
import { Link } from 'react-router-dom'
import { img } from '../tmdb'

export default function Assistindo({ p, link = true }) {
  if (!p?.watching_key || !p.watching_title) return null
  const [type, id] = p.watching_key.split(':')
  const miolo = (
    <>
      {p.watching_poster ? <img src={img(p.watching_poster, 'w92')} alt="" /> : <span className="aposter" />}
      <span className="grow"><span className="atag">Assistindo agora</span><b>{p.watching_title}</b></span>
    </>
  )
  return link ? <Link className="assistindo" to={`/t/${type}/${id}`}>{miolo}</Link> : <div className="assistindo">{miolo}</div>
}
