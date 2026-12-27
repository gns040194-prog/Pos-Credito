import { useEffect, useState } from 'react'
import { getCity, chains, maybeInTheaters, chainColor, chainAbbr } from '../cinemas'
import CityPicker from './CityPicker'
import { useEvent, fmtDay } from '../events'
import { todayBR } from '../releases'
import { IconeTexto } from './Icone'

/** Linha da campanha (ex.: Semana do Cinema) para filmes já em cartaz */
function EventLine({ d, release }) {
  const cur = useEvent()
  if (!cur?.live || !cur.ev.cinema) return null
  if (release && release > todayBR()) return null // pré-venda/pré-estreia não entra na promoção
  const { ev } = cur
  return <p className="evline sm"><IconeTexto nome="ingresso" /> <b>{ev.title}</b>{ev.price ? `: ingressos ${ev.price}` : ''} até {fmtDay(ev.ends)}{ev.note ? <span className="muted"> · {ev.note}</span> : null}</p>
}

/** "Nos cinemas da sua cidade": redes que passam o filme (sem horários) */
export default function Theaters({ d, scene }) {
  const [city, setCityState] = useState(getCity)
  const [res, setRes] = useState(null)
  const [open, setOpen] = useState(null)
  const [picking, setPicking] = useState(false)
  const show = maybeInTheaters(d)
  useEffect(() => {
    const f = () => setCityState(getCity())
    window.addEventListener('poscredito:cidade', f)
    return () => window.removeEventListener('poscredito:cidade', f)
  }, [])
  useEffect(() => {
    let live = true
    setRes(null)
    if (show && city) chains(city.id, d).then((r) => live && setRes(r), () => live && setRes({ erro: true }))
    return () => (live = false)
  }, [city?.id, d.id]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!show) return null
  if (!city)
    return (
      <section className="box theaters">
        <h2><IconeTexto nome="filme" /> Nos cinemas</h2>
        {scene && <p className="staytill sm"><IconeTexto nome="cena" /> Fique até o fim: {scene}!</p>}
        <EventLine d={d} release={d.release_date} />
        <p className="muted sm">Escolha sua cidade para ver em quais redes este filme está passando.</p>
        <button className="btn sm" onClick={() => setPicking(true)}>Escolher cidade</button>
        {picking && <CityPicker onClose={() => setPicking(false)} />}
      </section>
    )
  if (!res || res.erro || !res.encontrado || !res.redes?.length) return null // carregando, erro ou não está em cartaz aí

  const hoje = new Date().toISOString().slice(0, 10)
  return (
    <section className="box theaters">
      <div className="between">
        <h2 className="nomb"><IconeTexto nome="filme" /> Nos cinemas de {city.name}</h2>
        <button className="link" onClick={() => setPicking(true)}>trocar</button>
      </div>
      {scene && <p className="staytill sm"><IconeTexto nome="cena" /> Fique até o fim: {scene}!</p>}
      <EventLine d={d} release={res.data} />
      {res.data && res.data > hoje && <p className="muted xs">Pré-venda · estreia em {new Date(res.data + 'T12:00').toLocaleDateString('pt-BR')}</p>}
      <div className="chainrow">
        {res.redes.map((r) => (
          <button key={r.rede} className={`chain ${open === r.rede ? 'on' : ''}`} onClick={() => setOpen(open === r.rede ? null : r.rede)}>
            <span className="chainlogo" style={{ background: chainColor(r.rede) }}>{chainAbbr(r.rede)}</span>
            <span className="grow"><b>{r.rede}</b><span className="muted xs">{r.cinemas.length} cinema{r.cinemas.length > 1 ? 's' : ''}</span></span>
          </button>
        ))}
      </div>
      {open && (
        <ul className="theaterlist">
          {res.redes.find((r) => r.rede === open)?.cinemas.map((c) => <li key={c.nome} className="sm">{c.nome}{c.bairro ? <span className="muted"> · {c.bairro}</span> : null}</li>)}
        </ul>
      )}
      <p className="muted xs">Fonte: Ingresso.com</p>
      {picking && <CityPicker onClose={() => setPicking(false)} />}
    </section>
  )
}
