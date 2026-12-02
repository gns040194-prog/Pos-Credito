// Lembra a posição da rolagem e as listas já carregadas, para o "voltar" continuar de onde parou
import { useEffect, useRef } from 'react'

const positions = new Map() // location.key -> scrollY
const lists = new Map() // url -> estado da lista

export const listCache = {
  get: (url) => lists.get(url),
  set: (url, st) => { if (st?.items?.length) lists.set(url, st) },
}

// Recebe o endereço que a tela mostra (com as transições, ele troca um instante depois do endereço real)
export function ScrollManager({ loc, nav }) {
  const prev = useRef(loc.key)
  // Guarda a posição da tela anterior ainda durante a troca, antes de a nova página mudar a altura
  if (prev.current !== loc.key) {
    positions.set(prev.current, window.scrollY)
    prev.current = loc.key
  }
  useEffect(() => {
    const saved = positions.get(loc.key)
    if (nav === 'POP' && saved) {
      // espera o conteúdo crescer o suficiente para voltar à posição
      let tries = 0
      const tick = () => {
        const max = document.documentElement.scrollHeight - innerHeight
        if (max >= saved - 4 || tries++ > 60) window.scrollTo(0, Math.min(saved, Math.max(max, 0)))
        else requestAnimationFrame(tick)
      }
      requestAnimationFrame(tick)
    } else {
      window.scrollTo(0, 0)
    }
  }, [loc.key]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}
