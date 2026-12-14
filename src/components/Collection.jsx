import { useAsync } from '../useAsync'
import { collection } from '../tmdb'
import { useStore } from '../store'
import QuickCard from './QuickCard'
import { bar } from './ui'

/** Outros filmes da mesma franquia, em ordem de lançamento */
export default function Collection({ col, currentId }) {
  const q = useAsync(() => collection(col.id), [col.id], 'colecao')
  const titles = useStore((s) => s.titles)
  const parts = (q.data?.parts || [])
    .filter((p) => p.release_date)
    .sort((a, b) => a.release_date.localeCompare(b.release_date))
    .map((p) => ({ ...p, media_type: 'movie' }))
  if (parts.length < 2) return null
  const seen = parts.filter((p) => titles[`movie:${p.id}`]?.status === 'assistido').length
  return (
    <section className="box colbox">
      <div className="between">
        <h2 className="nomb">{q.data.name.replace(/\s*-\s*Coleção$|^Coleção\s*/i, '') || q.data.name}</h2>
        <span className="muted sm">{seen} de {parts.length} vistos</span>
      </div>
      <div className="pbar sm"><div style={bar(seen / parts.length)} /></div>
      <div className="hscroll colrow">
        {parts.map((p, i) => (
          <div key={p.id} className={`colitem ${p.id === currentId ? 'current' : ''}`}>
            <span className="colnum">{i + 1}</span>
            {p.id === currentId ? <div className="qcard"><QuickCard it={p} type="movie" /><span className="muted xs center-t">você está aqui</span></div> : <QuickCard it={p} type="movie" />}
          </div>
        ))}
      </div>
    </section>
  )
}
