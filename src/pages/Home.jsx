import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Row, Card, Icon, BELL } from '../components/ui'
import { trending, popular, popularAnime, GENRES } from '../tmdb'
import { useAsync } from '../useAsync'
import { bubbleTop, fmtAvg } from '../bubble'
import { useStore, useUnread } from '../store'

const reasonText = (t) =>
  t.reason === 'genero' && t.genre_id ? (t.genre_id === 16 && t.anime ? 'Porque você curte anime' : `Porque você curte ${GENRES[t.genre_id] || 'esse gênero'}`)
    : t.reason === 'gosto' ? 'Gosto parecido com o seu' : null

export default function Home() {
  const titles = useStore((s) => s.titles)
  const episodes = useStore((s) => s.episodes)
  const unread = useUnread()
  const watching = useMemo(
    () => Object.values(titles).filter((t) => t.status === 'assistindo').sort((a, b) => b.updated_at.localeCompare(a.updated_at)),
    [titles],
  )
  const tr = useAsync(() => trending(), [])
  const pm = useAsync(() => popular('movie'), [])
  const pt = useAsync(() => popular('tv'), [])
  const pa = useAsync(() => popularAnime(), [])
  const bt = useAsync(() => bubbleTop(), [])
  const offline = tr.error && pm.error

  return (
    <div className="page">
      <header className="top brand">
        <img src="./icon.svg" alt="" width="34" height="34" />
        <h1 className="grow">Pós-Crédito</h1>
        <Link to="/avisos" className="bell" aria-label={unread ? `${unread} avisos novos` : 'Avisos'}>
          <Icon d={BELL} />
          {unread > 0 && <span className="dot">{unread > 9 ? '9+' : unread}</span>}
        </Link>
      </header>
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
      {bt.data?.length > 0 && (
        <section className="row">
          <h2>Bem avaliados pela sua bolha</h2>
          <div className="hscroll">
            {bt.data.map((t) => <Card key={t.media_type + t.tmdb_id} it={t} type={t.media_type} badge={`★ ${fmtAvg(t.avg_rating)}`} note={reasonText(t)} />)}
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
