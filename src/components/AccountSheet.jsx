import { useEffect, useState } from 'react'
import { ASK, goAuth, keepForSignup } from '../guest'
import { startGoogle } from '../googleLogin'
import { img } from '../tmdb'
import GoogleIcon from './GoogleIcon'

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
  convite: ['Guarde o que você marcou', 'Crie sua conta grátis: tudo o que você marcou neste aparelho vai junto e fica salvo em qualquer aparelho.'],
}

// Quando a pessoa tocou num título (Quero assistir / Já vi): o pedido mostra a capa e o nome dele
const WITH_TITLE = {
  quero: ['Guarde este título no seu Quero assistir', (t) => `${t} entra na sua lista assim que a conta for criada.`],
  javi: ['Marque este título como visto', (t) => `${t} entra como visto assim que a conta for criada.`],
}
const PERKS = 'Conta grátis em 1 toque. Sua lista fica salva em qualquer aparelho e o app avisa das estreias.'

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
  const [ask, setAsk] = useState(null)
  const [err, setErr] = useState(null)
  useEffect(() => {
    const open = (e) => { setErr(null); setAsk({ reason: e.detail?.reason || 'quero', title: e.detail?.title, poster: e.detail?.poster }) }
    window.addEventListener(ASK, open)
    return () => window.removeEventListener(ASK, open)
  }, [])
  if (!ask) return null
  const { reason } = ask
  const withTitle = ask.title && WITH_TITLE[reason]
  const [title, text] = withTitle ? [withTitle[0], withTitle[1](ask.title)] : WHY[reason] || WHY.quero
  const close = () => setAsk(null)
  // Google direto daqui: guarda o título e conta o toque como "criar conta" antes de sair do app
  const google = async () => {
    keepForSignup(reason, 'pedido-criar')
    const { error } = await startGoogle()
    if (error) setErr(error)
  }
  const go = (mode, step) => { close(); goAuth(mode, reason, step) }
  return (
    <div className="sheetwrap" onClick={close}>
      <div className="sheet accsheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <div className={withTitle ? 'acctop' : undefined}>
          {withTitle && <img className="acccover" src={img(ask.poster, 'w185') || './simbolo.svg'} alt="" width="64" height="96" />}
          <div>
            <h2>{title}</h2>
            <p className="muted">{text}</p>
          </div>
        </div>
        <p className="accperks">{PERKS}</p>
        <div className="accbtns">
          <button className="btn google wide" onClick={google}><GoogleIcon /> Continuar com Google</button>
          <button className="btn wide" onClick={() => go('criar', 'pedido-criar')}>Usar e-mail</button>
          {err && <p className="err" role="alert">{err}</p>}
          <div className="acclinks">
            <button className="link" onClick={() => go('entrar', 'pedido-entrar')}>Já tenho conta</button>
            <button className="link muted" onClick={close}>Agora não</button>
          </div>
        </div>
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
