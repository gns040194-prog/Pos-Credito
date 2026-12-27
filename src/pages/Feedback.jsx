// 💡 Sugestões e problemas: mandar ideia, problema ou elogio e acompanhar o andamento
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon, BACK } from '../components/ui'
import { Icone } from '../components/Icone'
import { toast } from '../components/Toast'
import { sendFeedback, myFeedback } from '../feedback'

const KINDS = [['ideia', 'Ideia', 'ideia'], ['problema', 'Problema', 'problema'], ['elogio', 'Elogio', 'coracao']]
const STATUS = { nova: ['Recebida', 'st-nova'], planejada: ['Planejada', 'st-plan'], feita: ['Feita! 🎉', 'st-feita'], nao: ['Não vamos fazer', 'st-nao'] }
const PH = { ideia: 'O que faria o app ficar ainda melhor para você?', problema: 'O que aconteceu? Em qual tela? Se puder, diga o passo a passo.', elogio: 'Conta pra gente o que você mais curte 😊' }

export default function Feedback() {
  const nav = useNavigate()
  const [kind, setKind] = useState('ideia')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [list, setList] = useState(null)
  const load = () => myFeedback().then(setList, () => setList([]))
  useEffect(() => { load() }, [])
  async function send() {
    if (text.trim().length < 3) return
    setBusy(true)
    try { await sendFeedback(kind, text); setText(''); toast('Recebido! Obrigado por ajudar a melhorar o app 💛'); load() }
    catch { toast('Precisa de internet para enviar.') }
    setBusy(false)
  }
  return (
    <div className="page feedback">
      <div className="dtop"><button className="back static" onClick={() => nav(-1)} aria-label="Voltar"><Icon d={BACK} /></button></div>
      <h1 className="h-sm">Sugestões e problemas</h1>
      <p className="muted sm">Tudo é lido. Quando uma sugestão sua virar realidade, você recebe um aviso.</p>
      <div className="box">
        <div className="chips">{KINDS.map(([k, l, ic]) => <button key={k} className={`chip ${kind === k ? 'on' : ''}`} onClick={() => setKind(k)}><Icone nome={ic} size={18} /> {l}</button>)}</div>
        <textarea className="fbtext" rows={5} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder={PH[kind]} aria-label="Sua mensagem" />
        <button className="btn primary wide" disabled={busy || text.trim().length < 3} onClick={send}>{busy ? 'Enviando…' : 'Enviar'}</button>
      </div>
      {list?.length > 0 && (
        <section className="sgroup">
          <h3 className="sgtitle">Suas mensagens</h3>
          <ul className="settings fblist">
            {list.map((f) => (
              <li key={f.id}>
                <div className="fbitem">
                  <span className={`fbst ${STATUS[f.status]?.[1] || ''}`}>{STATUS[f.status]?.[0] || f.status}</span>
                  <p className="sm">{f.body}</p>
                  {f.admin_note && <p className="muted xs">Resposta: {f.admin_note}</p>}
                  <span className="muted xs">{new Date(f.created_at).toLocaleDateString('pt-BR')}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
