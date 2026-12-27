// Convite para criar conta, para quem usa sem conta e já marcou algo: no Início é um cartão (no lugar das boas-vindas
// e da chamada de testadores) e nas outras páginas uma faixa fina no topo. O × esconde até a pessoa marcar mais 2 coisas
// (2 episódios ou 2 títulos). Nada disso sai do aparelho.
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { useStore } from '../store'
import { isGuest, goAuth, keepForSignup, openInvite, countStep } from '../guest'
import { startGoogle } from '../googleLogin'
import { installed } from '../install'
import GoogleIcon from './GoogleIcon'
import { Icone } from './Icone'

const CLOSED = 'poscredito:convite-fechado' // quantas marcações havia quando a pessoa fechou (preferência, não é cache)
const EV = 'poscredito:convite'
export const AGAIN = 2

/** Marcações feitas: cada episódio conta 1; filme ou série sem episódio marcado conta 1 */
export function countMarks(s) {
  let n = 0
  for (const t of Object.values(s.titles || {})) {
    if (!t?.status) continue
    const eps = t.media_type === 'tv' ? Object.keys(s.episodes?.[t.tmdb_id] || {}).length : 0
    if (!eps) n++
  }
  for (const eps of Object.values(s.episodes || {})) n += Object.keys(eps || {}).length
  return n
}
const countTitles = (s) => Object.values(s.titles || {}).filter((t) => t?.status).length

const readClosed = () => { try { const v = localStorage.getItem(CLOSED); return v == null ? null : Number(v) || 0 } catch { return null } }

/** iPhone ou iPad usando pelo navegador (sem instalar): o Safari pode apagar o que ficou no aparelho depois de uns 7 dias sem abrir */
export function iosBrowser() {
  try {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    return ios && !installed()
  } catch { return false }
}

function useInvite() {
  const marks = useStore(countMarks)
  const titles = useStore(countTitles)
  const [closedAt, setClosedAt] = useState(readClosed)
  useEffect(() => {
    const f = () => setClosedAt(readClosed())
    window.addEventListener(EV, f)
    return () => window.removeEventListener(EV, f)
  }, [])
  const show = isGuest() && marks > 0 && (closedAt == null || marks >= closedAt + AGAIN)
  const close = () => { try { localStorage.setItem(CLOSED, String(marks)) } catch { /* ignora */ } window.dispatchEvent(new Event(EV)) }
  const heading = titles === 1 ? 'Seu 1 título está só neste aparelho' : titles > 1 ? `Seus ${titles} títulos estão só neste aparelho` : 'O que você marcou está só neste aparelho'
  return { show, close, heading }
}

const PHONE = 'M8 2h8a2.5 2.5 0 0 1 2.5 2.5v15A2.5 2.5 0 0 1 16 22H8a2.5 2.5 0 0 1-2.5-2.5v-15A2.5 2.5 0 0 1 8 2zM11 18h2'

/** Cartão do Início */
export function InviteCard() {
  const v = useInvite()
  const [err, setErr] = useState(null)
  if (!v.show) return null
  const google = async () => {
    keepForSignup('convite', 'convite')
    const { error } = await startGoogle()
    if (error) setErr(error)
  }
  return (
    <section className="guestinvite" aria-label="Convite para criar conta">
      <button type="button" className="gix" onClick={v.close} aria-label="Fechar convite"><Icone nome="fechar" size={16} /></button>
      <h2 className="gititle">
        <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--gold-text)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={PHONE} /></svg>
        <span>{v.heading}</span>
      </h2>
      <p className="gitext">Crie sua conta grátis para não perder nada e ver sua lista em qualquer aparelho.</p>
      {iosBrowser() && <p className="muted xs gios">No iPhone, o navegador pode apagar o que você marcou depois de uns 7 dias sem abrir.</p>}
      <button type="button" className="btn google wide" onClick={google}><GoogleIcon /> Continuar com Google</button>
      <div className="girow">
        <button type="button" className="btn" onClick={() => goAuth('criar', 'convite', 'convite')}>Usar e-mail</button>
        <button type="button" className="link" onClick={() => goAuth('entrar', 'convite')}>Já tenho conta</button>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
    </section>
  )
}

/** Faixa fina no topo das outras páginas */
export default function GuestInvite() {
  const v = useInvite()
  const { pathname } = useLocation()
  if (!v.show || pathname === '/') return null
  return (
    <div className="guestbar" role="region" aria-label="Convite para criar conta">
      <p>{v.heading}</p>
      <button type="button" className="btn primary sm" onClick={() => { countStep('convite'); openInvite() }}>Criar conta</button>
      <button type="button" className="gix" onClick={v.close} aria-label="Fechar convite"><Icone nome="fechar" size={16} /></button>
    </div>
  )
}
