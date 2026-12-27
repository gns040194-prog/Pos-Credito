// Calendário em formato de agenda: mini mês com pontinhos + lista por dia (Hoje, Amanhã, Sex 5/12…)
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { img } from '../tmdb'
import { useStore } from '../store'
import { todayBR } from '../releases'
import { buildCalendar, cachedCalendar, googleCalendarUrl, NEXT_DAYS } from '../calendar'
import { Icone, IconeTexto } from './Icone'

const FILTERS = [['tudo', 'Tudo'], ['series', 'Séries'], ['filmes', 'Filmes'], ['animes', 'Animes']]
const WEEK = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']
const MONTHS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
const addDays = (iso, n) => new Date(new Date(iso + 'T12:00').getTime() + n * 864e5).toISOString().slice(0, 10)
const ICON = { ep: 'serie', season: 'temporada', show: 'pipoca', movie: 'filme', event: 'ingresso' }

function dayLabel(iso, today) {
  if (iso === today) return 'Hoje'
  if (iso === addDays(today, 1)) return 'Amanhã'
  if (iso === addDays(today, -1)) return 'Ontem'
  const d = new Date(iso + 'T12:00')
  const w = d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')
  return `${w[0].toUpperCase() + w.slice(1)}, ${d.getDate()}/${d.getMonth() + 1}`
}
const fits = (it, f) => f === 'tudo' || (f === 'animes' ? it.anime : f === 'filmes' ? it.media_type === 'movie' && !it.anime : f === 'series' ? it.media_type === 'tv' && !it.anime : true)

export default function CalendarView() {
  const today = todayBR()
  const episodes = useStore((s) => s.episodes)
  const groups = useStore((s) => s.groups)
  const nTitles = useStore((s) => Object.keys(s.titles).length)
  const [items, setItems] = useState(cachedCalendar)
  const [loading, setLoading] = useState(!items)
  const [filter, setFilter] = useState('tudo')
  const [month, setMonth] = useState(today.slice(0, 7))
  useEffect(() => {
    let live = true
    buildCalendar().then((r) => live && (setItems(r), setLoading(false)), () => live && setLoading(false))
    return () => (live = false)
  }, [nTitles])

  const seen = (it) => it.ep && episodes[it.tmdb_id]?.[it.ep]
  const shown = useMemo(() => (items || []).filter((it) => fits(it, filter) && !(it.date < today && seen(it))), [items, filter, episodes]) // eslint-disable-line react-hooks/exhaustive-deps
  const past = shown.filter((it) => it.date < today)
  const next = shown.filter((it) => it.date >= today)
  const byDay = next.reduce((m, it) => ((m[it.date] ||= []).push(it), m), {})
  const days = new Set(shown.map((it) => it.date))

  // mini mês
  const [y, mo] = month.split('-').map(Number)
  const first = new Date(y, mo - 1, 1), len = new Date(y, mo, 0).getDate()
  const cells = [...Array(first.getDay()).fill(null), ...Array.from({ length: len }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)]
  const maxMonth = addDays(today, NEXT_DAYS).slice(0, 7), minMonth = today.slice(0, 7)
  const shift = (n) => { const d = new Date(y, mo - 1 + n, 1); setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`) }
  const jump = (iso) => {
    const target = Object.keys(byDay).sort().find((d) => d >= iso)
    document.getElementById(target ? `dia-${target}` : 'cal-fim')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const row = (it, i) => {
    const together = it.tmdb_id && groups[`${it.media_type}:${it.tmdb_id}`]?.members?.length > 0
    const body = <>
      {it.poster_path ? <img className="calposter" src={img(it.poster_path, 'w92')} alt="" loading="lazy" /> : <span className="calposter calic"><Icone nome={ICON[it.kind]} size={22} /></span>}
      <span className="grow"><strong>{it.title}</strong><span className={`muted xs ${it.kind !== 'ep' ? 'calhl' : ''}`}><IconeTexto nome={ICON[it.kind]} /> {it.sub}</span></span>
      {together && <span className="caltog" title="Vocês assistem juntos" aria-label="Assistindo junto"><Icone nome="juntos" size={16} /></span>}
      {seen(it) && <span className="calok" role="img" aria-label="Já visto"><Icone nome="confirmar" size={16} /></span>}
    </>
    return (
      <li key={i} className="calitem">
        {it.tmdb_id ? <Link to={`/t/${it.media_type}/${it.tmdb_id}`} className="calmain">{body}</Link> : <div className="calmain">{body}</div>}
        <a className="calg" href={googleCalendarUrl(it)} target="_blank" rel="noopener" aria-label={`Adicionar ${it.title} ao Google Agenda`} title="Adicionar ao Google Agenda">＋📅</a>
      </li>
    )
  }

  return (
    <div className="cal">
      <div className="calmonth">
        <div className="calmhead">
          <button className="link" disabled={month <= minMonth} onClick={() => shift(-1)} aria-label="Mês anterior"><Icone nome="voltar" size={20} /></button>
          <b>{MONTHS[mo - 1]} {y}</b>
          <button className="link" disabled={month >= maxMonth} onClick={() => shift(1)} aria-label="Próximo mês"><Icone nome="avancar" size={20} /></button>
        </div>
        <div className="calgrid">
          {WEEK.map((w, i) => <span key={'w' + i} className="calw">{w}</span>)}
          {cells.map((d, i) => d ? (
            <button key={d} className={`calday ${d === today ? 'today' : ''} ${d < today ? 'past' : ''}`} onClick={() => jump(d)} disabled={d < today && !days.has(d)}>
              {Number(d.slice(8))}{days.has(d) && <i />}
            </button>
          ) : <span key={'e' + i} />)}
        </div>
      </div>
      <div className="chips calf">{FILTERS.map(([k, l]) => <button key={k} className={`chip ${filter === k ? 'on' : ''}`} onClick={() => setFilter(k)}>{l}</button>)}</div>

      {loading && !items && <div className="calload"><div className="spinner" /><p className="muted sm">Montando seu calendário…</p></div>}
      {past.length > 0 && (
        <section className="calsec">
          <h3 className="sgtitle">Saiu esta semana · ainda não viu</h3>
          <ul className="calist">{past.map(row)}</ul>
        </section>
      )}
      {Object.keys(byDay).sort().map((d) => (
        <section key={d} className="calsec" id={`dia-${d}`}>
          <h3 className={`sgtitle ${d === today ? 'caltoday' : ''}`}>{dayLabel(d, today)}</h3>
          <ul className="calist">{byDay[d].map(row)}</ul>
        </section>
      ))}
      {items && !shown.length && <div className="empty"><p>Nada {filter === 'tudo' ? '' : 'neste filtro '}nos próximos {NEXT_DAYS} dias.</p><p className="muted sm">Episódios das séries que você assiste e estreias do seu “Quero assistir” aparecem aqui.</p></div>}
      <p className="muted xs calnote" id="cal-fim">Datas do TMDB (estreias de filmes: data do Brasil). Episódios podem chegar ao streaming daqui com algumas horas de diferença.</p>
    </div>
  )
}
