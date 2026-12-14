import { useEffect, useState } from 'react'
import { ASK, goAuth } from '../guest'

// O que aparece quando quem está sem conta toca em algo que guarda dados (S de Simples: uma frase e dois botões)
export const WHY = {
  quero: ['Guarde o que você quer assistir', 'Crie sua conta grátis e este título já entra no seu Quero assistir.'],
  javi: ['Marque o que você já viu', 'Crie sua conta grátis e este título já entra como visto na sua lista.'],
  episodio: ['Acompanhe seus episódios', 'Com conta, o app lembra onde você parou e avisa dos episódios novos.'],
  favorito: ['Favorite quem você curte', 'Com conta, seus atores e vozes favoritos aparecem no Início.'],
  lista: ['Monte suas listas', 'Com conta, você cria listas do seu jeito, como “Filmes para o Halloween”.'],
  naocurto: ['Ajuste as sugestões', 'Com conta, o app tira das sugestões o que você não curte.'],
  cena: ['Avise da cena pós-créditos', 'Com conta, você conta para todo mundo se o título tem cena depois dos créditos.'],
  juntos: ['Assista junto com amigos', 'Com conta, você chama amigos, combina o que ver e vê o que a sua turma curtiu.'],
  minhalista: ['Sua lista fica aqui', 'Com conta, tudo o que você quer ver e já viu fica guardado, em qualquer aparelho.'],
  perfil: ['Seus números ficam aqui', 'Com conta, você vê quantas horas assistiu, seus gêneros e sua retrospectiva.'],
}

function Buttons({ reason, onClose }) {
  return (
    <div className="accbtns">
      <button className="btn primary wide" onClick={() => { onClose?.(); goAuth('criar', reason, 'pedido-criar') }}>Criar conta grátis</button>
      <button className="btn wide" onClick={() => { onClose?.(); goAuth('entrar', reason, 'pedido-entrar') }}>Já tenho conta</button>
      {onClose && <button className="link muted" onClick={onClose}>Agora não</button>}
    </div>
  )
}

/** Pedido de conta (abre quando um visitante toca em Quero assistir, Já vi, episódios etc.) */
export default function AccountSheet() {
  const [reason, setReason] = useState(null)
  useEffect(() => {
    const open = (e) => setReason(e.detail?.reason || 'quero')
    window.addEventListener(ASK, open)
    return () => window.removeEventListener(ASK, open)
  }, [])
  if (!reason) return null
  const [title, text] = WHY[reason] || WHY.quero
  const close = () => setReason(null)
  return (
    <div className="sheetwrap" onClick={close}>
      <div className="sheet accsheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <h2>{title}</h2>
        <p className="muted">{text}</p>
        <Buttons reason={reason} onClose={close} />
      </div>
    </div>
  )
}

/** Tela inteira para quem abre Juntos, Minha lista ou Perfil sem conta */
export function GuestWall({ reason }) {
  const [title, text] = WHY[reason] || WHY.minhalista
  return (
    <div className="page">
      <div className="empty guestwall">
        <img src="./simbolo.svg" alt="" width="64" height="64" />
        <h1>{title}</h1>
        <p>{text}</p>
        <Buttons reason={reason} />
      </div>
    </div>
  )
}
