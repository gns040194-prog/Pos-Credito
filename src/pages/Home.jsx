import { useMemo } from 'react'
import { Row, Card } from '../components/ui'
import { trending, popular, popularAnime } from '../tmdb'
import { useAsync } from '../useAsync'
import { useStore } from '../store'

export default function Home() {
  const titles = useStore((s) => s.titles)
  const episodes = useStore((s) => s.episodes)
  const watching = useMemo(
    () => Object.values(titles).filter((t) => t.status === 'assistindo').sort((a, b) => b.updated_at.localeCompare(a.updated_at)),
    [titles],
  )
  const tr = useAsync(() => trending(), [])
  const pm = useAsync(() => popular('movie'), [])
  const pt = useAsync(() => popular('tv'), [])
  const pa = useAsync(() => popularAnime(), [])
  const offline = tr.error && pm.error

  return (
    <div className="page">
      <header className="top brand"><img src="./icon.svg" alt="" width="34" height="34" /><h1>Pós-Crédito</h1></header>
      {watching.length > 0 && (
        <section className="row">
          <h2>Continuar assistindo</h2>
          <div className="hscroll">
            {watching.map((t) => {
              const n = Object.keys(episodes[t.tmdb_id] || {}).length
              return <Card key={t.key} it={t} type={t.media_type}
                progress={t.media_type === 'tv' && t.total_episodes ? n / t.total_episodes : null} />
            })}
          </div>
        </section>
      )}
      {offline ? (
        <div className="empty"><p>Sem conexão. Sua lista continua disponível em “Minha lista”.</p></div>
      ) : (
        <>
          <Row title="Em alta na semana" items={tr.data?.results} loading={tr.loading} />
          <Row title="Filmes populares" items={pm.data?.results} type="movie" loading={pm.loading} />
          <Row title="Séries populares" items={pt.data?.results} type="tv" loading={pt.loading} />
          <Row title="Animes populares" items={pa.data?.results} type="tv" loading={pa.loading} />
        </>
      )}
    </div>
  )
}
