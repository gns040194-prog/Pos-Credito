// Chamada de testadores do teste fechado na Google Play (temporária, ligada em src/config.js → TESTER_CALL).
// Aparece no Início para quem usa pelo navegador (com ou sem conta), no Android e no computador.
// Não aparece: no app instalado pela Play (já é testador), no iPhone/iPad e depois do × (fica guardado no aparelho).
// O app da Play divide os dados com o Chrome do celular: depois de abrir o app da Play uma vez, o aviso some no Chrome também.
// Outros navegadores (Samsung Internet, Firefox) e o computador não sabem disso: lá o aviso some só no ×.
import { useState } from 'react'
import { TESTER_CALL, isStoreApp } from '../config'
import { Seal } from './Pitch'
import { Icone } from './Icone'

const CLOSED = 'poscredito:testadores-fechado' // preferência da pessoa (não é cache)
const PLAY = 'poscredito:app-da-play' // este aparelho já abriu o app da Play (não é cache)

const apple = () => {
  const u = navigator.userAgent
  return /iphone|ipad|ipod/i.test(u) || (/macintosh/i.test(u) && navigator.maxTouchPoints > 1)
}

export function testerCallVisible() {
  if (!TESTER_CALL.enabled) return false
  try {
    if (isStoreApp()) { localStorage.setItem(PLAY, '1'); return false }
    if (localStorage.getItem(PLAY) || localStorage.getItem(CLOSED)) return false
  } catch { return false } // sem como guardar o ×, melhor não mostrar
  return !apple()
}

export default function TesterCall() {
  const [show, setShow] = useState(testerCallVisible)
  if (!show) return null
  const close = () => { try { localStorage.setItem(CLOSED, '1') } catch { /* ignora */ } setShow(false) }
  return (
    <section className="testercall" aria-label="Seja testador na Google Play">
      <button type="button" className="introx" onClick={close} aria-label="Fechar aviso"><Icone nome="fechar" size={16} /></button>
      <Seal />
      <b className="tctitle">Seja testador na Google Play</b>
      <p className="tctext">Com a mesma conta Google da Play Store: entre no grupo, depois aceite o teste. Fique 14 dias para o app chegar a todos.</p>
      <div className="tcbtns">
        <a className="btn sm primary" href={TESTER_CALL.group} target="_blank" rel="noopener noreferrer">1. Entrar no grupo</a>
        <a className="btn sm ghost" href={TESTER_CALL.test} target="_blank" rel="noopener noreferrer">2. Aceitar o teste</a>
      </div>
      <img className="tcsub" src="./por-sublu.svg" alt="por Sublu" height="18" />
    </section>
  )
}
