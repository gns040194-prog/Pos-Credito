import { useEffect, useState } from 'react'
import { cities, setCity, getCity } from '../cinemas'

const norm = (s = '') => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export default function CityPicker({ onClose }) {
  const [list, setList] = useState(null)
  const [q, setQ] = useState('')
  const [err, setErr] = useState(false)
  const cur = getCity()
  useEffect(() => { cities().then(setList, () => setErr(true)) }, [])
  const shown = (list || []).filter((c) => !q || norm(c.name).includes(norm(q)) || norm(c.uf) === norm(q)).slice(0, 80)
  return (
    <div className="sheetwrap" onClick={onClose}>
      <div className="sheet custsheet" role="dialog" aria-label="Escolher cidade" onClick={(e) => e.stopPropagation()}>
        <div className="custtop">
          <div className="grab" />
          <p className="sheettitle"><b>Sua cidade</b></p>
          <p className="muted xs custsub">Para mostrar em quais cinemas os filmes estão passando.</p>
          <input className="searchbox" autoFocus placeholder="Buscar cidade…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar cidade" style={{ marginTop: 8 }} />
        </div>
        <div className="custbody">
          {err && <p className="muted sm">Não consegui carregar as cidades. Verifique a internet.</p>}
          {!list && !err && <div className="spinner" />}
          <ul className="citylist">
            {shown.map((c) => (
              <li key={c.id}><button className={cur?.id === c.id ? 'on' : ''} onClick={() => { setCity(c); onClose() }}>{c.name} <span className="muted">· {c.uf}</span></button></li>
            ))}
          </ul>
          {list && !shown.length && <p className="muted sm">Nenhuma cidade encontrada.</p>}
        </div>
        <div className="btnrow custbtns"><button className="btn ghost grow" onClick={onClose}>Fechar</button></div>
      </div>
    </div>
  )
}
