// Pesquisa de satisfação discreta no Início: nota de 0 a 10 + comentário opcional
import { useState } from 'react'
import { shouldAskSatisfaction, sendSatisfaction, markAsked } from '../feedback'
import { toast } from './Toast'
import { useStore } from '../store'

export default function SatisfactionCard() {
  const [done, setDone] = useState(false)
  const [score, setScore] = useState(null)
  const [comment, setComment] = useState('')
  useStore((st) => st.lastSync) // decide de novo quando a conta termina de carregar
  if (done || !shouldAskSatisfaction()) return null
  const setShow = (v) => setDone(!v)
  const close = () => { markAsked(); setDone(true) }
  async function send() {
    try { await sendSatisfaction(score, comment); toast('Obrigado! Sua opinião ajuda muito 💛') } catch { /* fica no aparelho? não: só agradece */ }
    setShow(false)
  }
  return (
    <div className="retrocard satcard">
      <div className="satin">
        <strong>De 0 a 10, quanto você indicaria o Pós-Crédito a um amigo?</strong>
        <div className="satnums">{Array.from({ length: 11 }, (_, i) => <button key={i} className={score === i ? 'on' : ''} onClick={() => setScore(i)}>{i}</button>)}</div>
        <div className="satlbl muted xs"><span>Nada provável</span><span>Muito provável</span></div>
        {score != null && <>
          <textarea className="fbtext" rows={2} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={score >= 9 ? 'O que você mais gosta? (opcional)' : 'O que faria você dar uma nota maior? (opcional)'} />
          <button className="btn primary wide" onClick={send}>Enviar</button>
        </>}
      </div>
      <button className="x" aria-label="Agora não" onClick={close}>×</button>
    </div>
  )
}
