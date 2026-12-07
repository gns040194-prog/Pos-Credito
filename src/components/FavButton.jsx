import { useFav, toggleFav } from '../store'
import { Icon, HEART } from './ui'
import { toast } from './Toast'
import { needAccount } from '../guest'

export default function FavButton({ kind, refId, name, photo }) {
  const on = useFav(kind, String(refId))
  return (
    <button className={`favbtn ${on ? 'on' : ''}`} aria-pressed={on} aria-label={on ? `Tirar ${name} dos favoritos` : `Favoritar ${name}`}
      onClick={() => { if (needAccount('favorito')) return; const now = toggleFav({ kind, ref: String(refId), name, photo }); toast(now ? `${name} nos seus favoritos — aparece no Início` : `${name} saiu dos favoritos`) }}>
      <Icon d={HEART} size={18} fill={on ? 'currentColor' : 'none'} /> {on ? 'Favorito' : 'Favoritar'}
    </button>
  )
}
