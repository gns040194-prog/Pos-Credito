// Transições entre telas (View Transitions do navegador): deslizar ao abrir e ao voltar, esmaecer entre as abas
// e a capa tocada "voando" até a página do título. Leve: sem biblioteca, só CSS animado pelo próprio navegador.
// Onde o navegador não suporta, ou quem pediu menos movimento no celular, a tela troca na hora, como antes.
import { startTransition, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useLocation, useNavigationType } from 'react-router-dom'

const TABS = new Set(['/', '/buscar', '/juntos', '/lista'])
const DETAILS = /^\/t\/(movie|tv)\/\d+$/

/** Tipo de transição entre dois caminhos (null = troca na hora) */
export function kindOf(from, to, type) {
  if (from === to || type === 'REPLACE') return null // filtros, busca e redirecionamentos não animam
  if (TABS.has(from) && TABS.has(to)) return 'tab'
  if (type === 'POP') return 'back'
  return TABS.has(to) ? 'tab' : 'forward'
}

const canAnimate = () => !!document.startViewTransition && !document.hidden &&
  !matchMedia('(prefers-reduced-motion: reduce)').matches

// Capa tocada por último (para virar a capa da página do título)
let tapped = null
if (typeof document !== 'undefined') {
  document.addEventListener('click', (e) => { tapped = e.target.closest?.('a[href*="#/t/"]')?.querySelector('img.poster') || null }, true)
}
const visible = (el) => { const r = el?.isConnected && el.getBoundingClientRect(); return r && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth }

let current = null
let flying = null // capa da página do título ainda marcada de uma transição anterior

/** Endereço que a tela mostra: segue o endereço real, mas troca dentro da transição */
export function useShownLocation() {
  const loc = useLocation()
  const type = useNavigationType()
  const [shown, setShown] = useState({ loc, type })
  const latest = useRef(null)
  latest.current = { loc, type }

  useLayoutEffect(() => {
    if (loc === shown.loc) return
    const kind = kindOf(shown.loc.pathname, loc.pathname, type)
    if (!kind || !canAnimate()) { startTransition(() => setShown(latest.current)); return } // como antes: sem animação

    const root = document.documentElement
    if (flying) { flying.style.viewTransitionName = ''; flying = null } // voltou rápido: a capa antiga não pode ficar marcada
    const from = kind === 'forward' && DETAILS.test(loc.pathname) && visible(tapped) ? tapped : null
    let to = null
    if (from) from.style.viewTransitionName = 'poster'
    root.dataset.vt = kind
    const vt = document.startViewTransition(() => {
      flushSync(() => setShown(latest.current))
      if (from) {
        from.style.viewTransitionName = ''
        to = document.querySelector('.dhead .poster')
        if (to) { to.style.viewTransitionName = 'poster'; flying = to }
      }
    })
    current = vt
    vt.finished.catch(() => {}).finally(() => {
      if (to && flying === to) { to.style.viewTransitionName = ''; flying = null }
      if (current === vt) { delete root.dataset.vt; current = null }
    })
    vt.ready.catch(() => {}) // transição pulada (ex.: outra começou) não vira erro
    vt.updateCallbackDone?.catch(() => {})
  }, [loc]) // eslint-disable-line react-hooks/exhaustive-deps

  return shown
}
