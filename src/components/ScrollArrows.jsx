// Setinhas ‹ › nas fileiras que rolam para o lado: só no computador (mouse), ao passar por cima.
// Um único par de botões serve todas as fileiras, sem mexer no código de cada uma.
import { useEffect, useRef, useState } from 'react'
import { Icone } from './Icone'

const canHover = () => typeof matchMedia !== 'undefined' && matchMedia('(hover: hover) and (pointer: fine)').matches

export default function ScrollArrows() {
  const [box, setBox] = useState(null) // { top, left, right, height, canL, canR }
  const target = useRef(null)
  const hideT = useRef(0)

  useEffect(() => {
    if (!canHover()) return
    const measure = () => {
      const el = target.current
      if (!el || !el.isConnected) return setBox(null)
      const r = el.getBoundingClientRect()
      const max = el.scrollWidth - el.clientWidth
      if (max < 8 || r.bottom < 0 || r.top > innerHeight) return setBox(null)
      setBox({ top: r.top, left: r.left, right: r.right, height: Math.min(r.height, 260), canL: el.scrollLeft > 4, canR: el.scrollLeft < max - 4 })
    }
    const over = (e) => {
      if (e.target.closest?.('.sarrow')) { clearTimeout(hideT.current); return }
      const el = e.target.closest?.('.hscroll')
      if (el) {
        clearTimeout(hideT.current)
        if (el !== target.current) { target.current?.removeEventListener('scroll', measure); target.current = el; el.addEventListener('scroll', measure, { passive: true }) }
        measure()
      } else if (target.current) {
        clearTimeout(hideT.current)
        hideT.current = setTimeout(() => { target.current?.removeEventListener('scroll', measure); target.current = null; setBox(null) }, 120)
      }
    }
    const onScroll = () => target.current && measure()
    document.addEventListener('mouseover', over)
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)
    return () => { document.removeEventListener('mouseover', over); removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll) }
  }, [])

  if (!box) return null
  const go = (dir) => { const el = target.current; if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' }) }
  const style = (side) => ({ top: box.top + box.height / 2 - 22, left: side === 'l' ? box.left + 4 : box.right - 48 })
  return (
    <>
      {box.canL && <button className="sarrow" style={style('l')} aria-label="Voltar fileira" onClick={() => go(-1)}><Icone nome="voltar" size={22} /></button>}
      {box.canR && <button className="sarrow" style={style('r')} aria-label="Avançar fileira" onClick={() => go(1)}><Icone nome="avancar" size={22} /></button>}
    </>
  )
}
