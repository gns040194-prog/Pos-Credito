import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAsync } from '../useAsync'
import { dubCast, dubPhotos, wikiUrl } from '../dub'
import { titleOf, yearOf } from '../tmdb'
import { Avatar } from './ui'

/** Seção "Dublagem brasileira" (só aparece quando a Dublagem Wiki tem o título) */
export default function DubCast({ d, type }) {
  const q = useAsync(() => dubCast({ type, id: d.id, title: titleOf(d), original: d.original_title || d.original_name, year: yearOf(d) }), [type, d.id], 'dub')
  const [all, setAll] = useState(false)
  const [photos, setPhotos] = useState({})
  const pages = (q.data?.cast || []).map((r) => r.dubbers[0].page).join('|')
  useEffect(() => {
    let live = true
    if (pages) dubPhotos(pages.split('|')).then((p) => live && setPhotos(p), () => {})
    return () => (live = false)
  }, [pages])
  if (!q.data?.cast?.length) return null
  const list = all ? q.data.cast : q.data.cast.slice(0, 15)
  return (
    <section className="box">
      <h2>Dublagem brasileira</h2>
      <div className="hscroll dubrow">
        {list.map((r, i) => {
          const dub = r.dubbers[0]
          return (
            <Link key={i} to={`/dublador/${encodeURIComponent(dub.page)}`} className="dubcard">
              {photos[dub.page] ? <img className="dubphoto" src={photos[dub.page]} alt="" loading="lazy" referrerPolicy="no-referrer" /> : <Avatar id={dub.page} name={dub.name} size={64} />}
              <strong>{r.dubbers.map((x) => x.name).join(' / ')}</strong>
              <span className="xs">{r.character}</span>
              {r.original && <span className="muted xs">{r.original}</span>}
            </Link>
          )
        })}
        {!all && q.data.cast.length > 15 && <button className="card moretile dubmore" onClick={() => setAll(true)}><span>Ver todos</span><span>{q.data.cast.length}</span></button>}
      </div>
      <p className="muted xs">Fonte: <a href={wikiUrl(q.data.page)} target="_blank" rel="noreferrer">Dublagem Wiki</a> (CC BY-SA)</p>
    </section>
  )
}
