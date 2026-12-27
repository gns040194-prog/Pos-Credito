// A frase do app e o selo da fase de testes: os mesmos no Início de quem está sem conta e na tela de entrada.
import { useState } from 'react'
import { goAuth } from '../guest'
import { Icone } from './Icone'

export const PITCH = 'Onde assistir, cena pós-créditos e dublagem. Tudo num lugar.'
export const SEAL = '100% gratuito, estamos em fase de testes'

export function Seal() {
  return <span className="seal">{SEAL}</span>
}

const CLOSED = 'poscredito:boasvindas-fechado' // preferência da pessoa (não é cache)

/** Bloco de boas-vindas no Início de quem está sem conta: some ao criar conta ou no × */
export function GuestIntro() {
  const [closed, setClosed] = useState(() => { try { return !!localStorage.getItem(CLOSED) } catch { return false } })
  if (closed) return null
  const close = () => { try { localStorage.setItem(CLOSED, '1') } catch { /* ignora */ } setClosed(true) }
  return (
    <section className="guestintro" aria-label="Sobre o Pós-Crédito">
      <button type="button" className="introx" onClick={close} aria-label="Fechar apresentação"><Icone nome="fechar" size={16} /></button>
      <p className="pitch">{PITCH}</p>
      <Seal />
      <button type="button" className="btn primary" onClick={() => goAuth('criar', 'inicio', 'inicio')}>Criar conta grátis</button>
    </section>
  )
}
