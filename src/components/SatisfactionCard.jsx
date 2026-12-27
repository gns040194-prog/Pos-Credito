// Pesquisa de satisfação discreta no Início: nota de 0 a 10 + comentário opcional
// Nota 9 ou 10: em vez da caixa de texto, um toque no que a pessoa mais curte e uma linha opcional (vai no mesmo campo de comentário)
import { useState } from 'react'
import { shouldAskSatisfaction, sendSatisfaction, markAsked, LIKES, likesComment } from '../feedback'
import { toast } from './Toast'
import { useStore } from '../store'
import { Icone } from './Icone'

export default function SatisfactionCard() {
  const [done, setDone] = useState(false)
  const [score, setScore] = useState(null)
  const [comment, setComment] = useState('')
  const [likes, setLikes] = useState([])
  const happy = score != null && score >= 9
  const toggle = (l) => setLikes((v) => (v.includes(l) ? v.filter((x) => x !== l) : LIKES.filter((x) => x === l || v.includes(x))))
  useStore((st) => st.lastSync) // decide de novo quando a conta termina de carregar
  if (done || !shouldAskSatisfaction()) return null
  const setShow = (v) => setDone(!v)
  const close = () => { markAsked(); setDone(true) }
  async function send() {
    try { await sendSatisfaction(score, happy ? likesComment(likes, comment) : comment); toast('Obrigado! Sua opinião ajuda muito 💛') } catch { /* fica no aparelho? não: só agradece */ }
    setShow(false)
  }
  return (
    <div className="retrocard satcard">
      <div className="satin">
        <strong>De 0 a 10, quanto você indicaria o Pós-Crédito a um amigo?</strong>
        <div className="satnums">{Array.from({ length: 11 }, (_, i) => <button key={i} className={score === i ? 'on' : ''} onClick={() => setScore(i)}>{i}</button>)}</div>
        <div className="satlbl muted xs"><span>Nada provável</span><span>Muito provável</span></div>
        {happy && <div className="satlikes">
          <span>Que bom! O que você mais curte?</span>
          <div className="chips wrap">{LIKES.map((l) => <button key={l} className={`chip ${likes.includes(l) ? 'on' : ''}`} aria-pressed={likes.includes(l)} onClick={() => toggle(l)}>{l}</button>)}</div>
          <label className="muted xs">Quer contar mais? (opcional)
            <input className="fbtext" maxLength={300} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Em uma linha" />
          </label>
        </div>}
        {score != null && <>
          {!happy && <textarea className="fbtext" rows={2} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="O que faria você dar uma nota maior? (opcional)" />}
          <button className="btn primary wide" onClick={send}>Enviar</button>
        </>}
      </div>
      <button className="x" aria-label="Agora não" onClick={close}><Icone nome="fechar" size={16} /></button>
    </div>
  )
}
