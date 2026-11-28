import { Card } from './ui'
import { useStore, updateTitle, removeTitle, setMeta } from '../store'
import { details, titleOf, typeOf } from '../tmdb'
import { infoFrom } from '../pages/Details'
import { toast } from './Toast'

const BADGE = { assistido: '✓ Visto', assistindo: '▶ Vendo', quero: '☆ Quero', abandonei: '✕ Larguei' }

/** Capa com selo do seu status e botão rápido "Já vi" */
export default function QuickCard({ it, type, note }) {
  const t = typeOf(it, type)
  const key = `${t}:${it.id}`
  const row = useStore((s) => s.titles[key])
  const done = row?.status === 'assistido' || (t === 'tv' && row?.status === 'assistindo')

  function seen() {
    const prev = row ? { status: row.status } : null
    const status = t === 'movie' ? 'assistido' : 'assistindo'
    updateTitle({ media_type: t, tmdb_id: it.id, title: titleOf(it), poster_path: it.poster_path, genre_ids: it.genre_ids }, { status })
    // completa duração, episódios e gêneros em segundo plano
    details(t, it.id).then((d) => {
      const { runtime, total_episodes, genre_ids, anime, poster_path } = infoFrom(d, t)
      setMeta(key, { runtime, total_episodes, genre_ids, anime, poster_path: poster_path || it.poster_path })
    }, () => {})
    toast(t === 'movie' ? `“${titleOf(it)}” marcado como visto` : `“${titleOf(it)}” em Assistindo — marque os episódios quando quiser`, {
      label: 'Desfazer',
      fn: () => (prev ? updateTitle({ media_type: t, tmdb_id: it.id }, prev) : removeTitle(t, it.id)),
    })
  }

  return (
    <div className="qcard">
      <Card it={it} type={type} badge={BADGE[row?.status]} note={note} />
      {!done && <button className="btn sm qbtn" onClick={seen}>Já vi</button>}
    </div>
  )
}
