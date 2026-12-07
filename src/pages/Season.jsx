import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { details, season as fetchSeason, img } from '../tmdb'
import { useAsync } from '../useAsync'
import { useStore, setEpisodes as saveEpisodes } from '../store'
import { needAccount } from '../guest'
import { Icon, BACK, CHECK, Spinner, ErrorBox } from '../components/ui'
import { infoFrom, toItems, aired } from './Details'
import { useGroupProgress, WhoWatched } from '../components/Together'
import { spoilerProtection } from '../prefs'

export default function Season() {
  const { id, n } = useParams()
  const nav = useNavigate()
  const show = useAsync(() => details('tv', id), [id])
  const q = useAsync(() => fetchSeason(id, n), [id, n])
  const eps = useStore((s) => s.episodes[id]) || {}
  const [select, setSelect] = useState(false)
  const [sel, setSel] = useState(() => new Set())
  const [open, setOpen] = useState(null)
  const [busy, setBusy] = useState(false)
  const [reveal, setReveal] = useState(() => new Set())
  const spoilerOn = spoilerProtection()
  const { progress } = useGroupProgress(id)

  if (q.loading || show.loading) return <div className="page"><Spinner /></div>
  if (q.error || show.error) return <div className="page"><ErrorBox retry={() => (q.retry(), show.retry())}>Não foi possível carregar a temporada.</ErrorBox></div>

  const info = infoFrom(show.data, 'tv')
  const list = q.data.episodes
  const k = (e) => `${e.season_number}-${e.episode_number}`
  const hide = (e) => spoilerOn && !eps[k(e)]
  const item = (e) => ({ season: e.season_number, episode: e.episode_number, runtime: e.runtime })
  const seen = list.filter((e) => eps[k(e)]).length
  const allSeen = seen === list.filter(aired).length && seen > 0
  // Sem conta: marcar episódio pede para criar conta (a série entra em Assistindo depois do cadastro)
  const setEpisodes = (i, items, on) => { if (!needAccount('episodio', on ? { info, status: 'assistindo' } : null)) saveEpisodes(i, items, on) }

  async function upTo(e) {
    if (needAccount('episodio', { info, status: 'assistindo' })) return
    setBusy(true)
    const items = list.filter((x) => x.episode_number <= e.episode_number).map(item)
    const prev = show.data.seasons.filter((s) => s.season_number > 0 && s.season_number < e.season_number)
    try {
      const prevData = await Promise.all(prev.map((s) => fetchSeason(id, s.season_number)))
      items.unshift(...prevData.flatMap(toItems))
    } catch {
      alert('Sem internet: marquei só os episódios desta temporada.')
    }
    setEpisodes(info, items, true)
    setBusy(false)
  }
  const toggleSel = (e) => {
    const s = new Set(sel)
    s.has(k(e)) ? s.delete(k(e)) : s.add(k(e))
    setSel(s)
  }
  const applySel = (on) => {
    setEpisodes(info, list.filter((e) => sel.has(k(e))).map(item), on)
    setSel(new Set())
    setSelect(false)
  }

  return (
    <div className="page">
      <header className="top row-h">
        <button className="back static" onClick={() => nav(-1)} aria-label="Voltar"><Icon d={BACK} /></button>
        <div className="grow">
          <h1 className="h-sm">{q.data.name}</h1>
          <span className="muted sm">{info.title} · {seen} de {list.length} assistidos</span>
        </div>
      </header>
      <div className="btnrow pad">
        <button className="btn" onClick={() => setEpisodes(info, allSeen ? list.map(item) : toItems(q.data), !allSeen)}>
          <Icon d={CHECK} size={16} /> {allSeen ? 'Desmarcar temporada' : 'Marcar temporada'}
        </button>
        <button className={`btn ghost ${select ? 'on' : ''}`} onClick={() => (setSelect(!select), setSel(new Set()))}>
          {select ? 'Cancelar seleção' : 'Selecionar vários'}
        </button>
      </div>
      {busy && <p className="muted sm pad">Marcando…</p>}
      <ul className="eplist">
        {list.map((e) => {
          const on = !!eps[k(e)]
          const chosen = sel.has(k(e))
          const future = !aired(e)
          return (
            <li key={e.id} className={`ep ${on ? 'seen' : ''} ${chosen ? 'chosen' : ''}`}>
              <button className="epmain" onClick={() => (select ? toggleSel(e) : setOpen(open === e.id ? null : e.id))}>
                {e.still_path ? <img src={img(e.still_path, 'w300')} alt="" loading="lazy" className={hide(e) ? 'spoil' : ''} /> : <div className="still ph" />}
                <div className="grow">
                  <strong>{e.episode_number}. {e.name}</strong>
                  <WhoWatched progress={progress} k={k(e)} />
                  <span className="muted xs">
                    {[e.air_date ? new Date(e.air_date + 'T12:00').toLocaleDateString('pt-BR') : 'Sem data', e.runtime ? `${e.runtime} min` : null, future ? 'Ainda não lançado' : null].filter(Boolean).join(' · ')}
                  </span>
                </div>
              </button>
              {select ? (
                <span className={`tick ${chosen ? 'on' : ''}`} aria-hidden="true"><Icon d={CHECK} size={18} /></span>
              ) : (
                <button className={`tick ${on ? 'on' : ''}`} aria-pressed={on} aria-label={`${on ? 'Desmarcar' : 'Marcar'} episódio ${e.episode_number}`}
                  onClick={() => setEpisodes(info, [item(e)], !on)}><Icon d={CHECK} size={18} /></button>
              )}
              {open === e.id && !select && (
                <div className="epmore">
                  {e.overview && (hide(e) && !reveal.has(e.id)
                    ? <button className="link" onClick={() => setReveal(new Set(reveal).add(e.id))}>Mostrar resumo (pode ter spoiler)</button>
                    : <p className="sm">{e.overview}</p>)}
                  {!future && <button className="btn sm" disabled={busy} onClick={() => upTo(e)}>Marcar até aqui (inclui temporadas anteriores)</button>}
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {select && (
        <div className="selbar">
          <span>{sel.size} selecionado{sel.size === 1 ? '' : 's'}</span>
          <button className="btn ghost" disabled={!sel.size} onClick={() => applySel(false)}>Desmarcar</button>
          <button className="btn primary" disabled={!sel.size} onClick={() => applySel(true)}>Marcar</button>
        </div>
      )}
    </div>
  )
}
