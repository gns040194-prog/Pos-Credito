// Marcação que desliza até a opção escolhida (botões de status do título e filtro de tipo da Busca).
// Leve: sem biblioteca. Um <span className="slide"> dentro do grupo é levado até o botão marcado
// ([data-slide].on), com um leve balanço no fim (curva no CSS). Quem pediu menos movimento no celular
// vê só um esmaecer curto no lugar novo. Sem opção marcada, a marcação some.
import { useLayoutEffect } from 'react'

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** Posiciona a marcação do grupo `ref` (chame a cada render: ela só se move se a opção mudou) */
export function useSlide(ref) {
  useLayoutEffect(() => {
    const box = ref.current
    const ind = box?.querySelector(':scope > .slide')
    if (!ind) return
    const place = (animate) => {
      const on = box.querySelector(':scope > [data-slide].on')
      if (!on) { ind.style.opacity = '0'; return }
      const pos = `${on.offsetLeft},${on.offsetTop},${on.offsetWidth},${on.offsetHeight}`
      if (ind.dataset.pos === pos && ind.style.opacity === '1') return
      const first = !ind.dataset.pos || !animate
      const wasHidden = ind.style.opacity !== '1'
      if (first) ind.style.transition = 'none' // primeira vez (ou tela mudou de largura): vai direto, sem deslizar
      ind.style.width = on.offsetWidth + 'px'
      ind.style.height = on.offsetHeight + 'px'
      ind.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`
      ind.style.opacity = '1'
      ind.dataset.pos = pos
      if (first) { void ind.offsetWidth; ind.style.transition = '' }
      if (animate && reduced() && !wasHidden) ind.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' })
    }
    place(true)
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => place(false))
    ro.observe(box)
    return () => ro.disconnect()
  })
}
