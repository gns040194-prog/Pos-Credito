// Horário dos avisos: manhã, tarde, noite ou não receber (vale para a conta, em todos os aparelhos)
import { useEffect, useState } from 'react'
import { Row } from './Settings'
import { PUSH_TIMES, pushTime, setPushTime } from '../prefs'
import { Icone } from './Icone'

const subOf = (t) => (t.id === 'nenhum' ? 'Nada no celular: os avisos ficam só na tela Avisos' : `${t.title}, ${t.hour}`)

export default function PushTime() {
  const [cur, setCur] = useState(pushTime)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const f = () => setCur(pushTime())
    window.addEventListener('poscredito:avisos', f)
    return () => window.removeEventListener('poscredito:avisos', f)
  }, [])
  const t = PUSH_TIMES.find((x) => x.id === cur)
  function pick(id) { setPushTime(id); setCur(id); setOpen(false) }
  return (
    <>
      <Row icon="relogio" title="Horário dos avisos" sub={subOf(t)} onClick={() => setOpen(true)} chevron />
      {open && (
        <div className="sheetwrap" onClick={() => setOpen(false)}>
          <div className="sheet pushtimesheet" role="dialog" aria-label="Horário dos avisos" onClick={(e) => e.stopPropagation()}>
            <div className="grab" />
            <p className="sheettitle"><b>Quando você quer receber os avisos?</b></p>
            <p className="muted xs pushtimehint">Episódio novo, estreia e temporada nova chegam juntos, num aviso só, no horário que você escolher. O que alguém do Assistir junto marca para você chega na hora.</p>
            {PUSH_TIMES.map((x) => (
              <button key={x.id} className={`sheetopt ${x.id === cur ? 'on' : ''}`} onClick={() => pick(x.id)} aria-pressed={x.id === cur}>
                <span className="ico" aria-hidden="true"><Icone nome={x.icon} size={22} /></span>
                <span className="grow"><b>{x.title}</b><span className="muted xs">{x.hour}{x.id === 'manha' ? ' · padrão' : ''}</span></span>
                {x.id === cur && <span className="pushtimeok" aria-hidden="true"><Icone nome="confirmar" size={20} /></span>}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
