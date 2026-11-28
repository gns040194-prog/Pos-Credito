// Personalizar o Início: mostrar/esconder e reordenar as fileiras (salvo no aparelho)
import { useRef, useState } from 'react'
import { CATEGORIES } from '../tmdb'
export const HOME_SECTIONS = [
  ['continuar', 'Continuar assistindo'],
  ['quero', 'Quero assistir'],
  ['novidades', 'Novidades das suas séries'],
  ['proximos', 'Próximos episódios das suas séries'],
  ['sugeridos', 'Sugeridos para você'],
  ['fav-atores', 'Dos seus atores favoritos'],
  ['fav-vozes', 'Das suas vozes favoritas'],
  ['nota', 'Dê sua nota'],
  ['indicados', 'Indicados para você'],
  ['bolha', 'Bem avaliados pela sua bolha'],
  ['em-alta', 'Em alta na semana'],
  ['cinemas', 'Em cartaz nos cinemas'],
  ['lancamentos-filmes', 'Filmes em lançamento'],
  ['lancamentos-series', 'Séries com episódios novos'],
  ['filmes', 'Filmes populares'],
  ['series', 'Séries populares'],
  ['animes', 'Animes populares'],
  ...CATEGORIES.map((c) => [`cat:${c.key}`, `Categoria: ${c.name}`]),
]
const K = 'poscredito:inicio'
const ids = HOME_SECTIONS.map(([id]) => id)

export function loadPrefs() {
  try {
    const p = JSON.parse(localStorage.getItem(K) || 'null')
    if (p?.order) {
      // inclui fileiras novas que surgirem em versões futuras
      const order = p.order.filter((id) => ids.includes(id))
      const hidden = (p.hidden || []).filter((id) => ids.includes(id))
      for (const id of ids.filter((x) => !order.includes(x))) {
        // fileira nova: entra logo depois da que vem antes dela no padrão
        const d = ids.indexOf(id)
        const before = ids.slice(0, d).reverse().find((x) => order.includes(x))
        order.splice(before ? order.indexOf(before) + 1 : 0, 0, id)
        if (id.startsWith('cat:')) hidden.push(id) // categorias novas começam desligadas
      }
      return { order, hidden }
    }
  } catch { /* ignora */ }
  return defaults()
}
const defaults = () => ({ order: ids, hidden: ids.filter((id) => id.startsWith('cat:')) })
export function savePrefs(p) {
  try { localStorage.setItem(K, JSON.stringify(p)) } catch { /* ignora */ }
  window.dispatchEvent(new Event('poscredito:inicio'))
}

const label = (id) => HOME_SECTIONS.find(([k]) => k === id)?.[1] || id

export default function HomeCustomizer({ prefs, onChange, onClose }) {
  const on = prefs.order.filter((id) => !prefs.hidden.includes(id))
  const off = prefs.order.filter((id) => prefs.hidden.includes(id))
  const [drag, setDrag] = useState(null) // { id, from, y0, dy, h }
  const listRef = useRef(null)

  const commit = (enabled, hidden) => onChange({ order: [...enabled, ...prefs.order.filter((id) => hidden.includes(id))], hidden })
  const remove = (id) => commit(on.filter((x) => x !== id), [...prefs.hidden, id])
  const add = (id) => commit([...on, id], prefs.hidden.filter((x) => x !== id))

  function start(e, id, i) {
    const row = e.currentTarget.closest('li')
    e.currentTarget.setPointerCapture(e.pointerId)
    setDrag({ id, from: i, y0: e.clientY, dy: 0, h: row.getBoundingClientRect().height })
  }
  function move(e) {
    if (!drag) return
    setDrag((d) => ({ ...d, dy: e.clientY - d.y0 }))
    // rola a lista quando o dedo chega perto das bordas
    const box = listRef.current?.closest('.custbody')
    if (box) {
      const r = box.getBoundingClientRect()
      if (e.clientY < r.top + 60) box.scrollTop -= 8
      else if (e.clientY > r.bottom - 60) box.scrollTop += 8
    }
  }
  const target = drag ? Math.max(0, Math.min(on.length - 1, drag.from + Math.round(drag.dy / drag.h))) : -1
  function end() {
    if (!drag) return
    const next = [...on]
    next.splice(drag.from, 1)
    next.splice(target, 0, drag.id)
    setDrag(null)
    commit(next, prefs.hidden)
  }
  const shift = (i) => {
    if (!drag || i === drag.from) return 0
    if (drag.from < target && i > drag.from && i <= target) return -drag.h
    if (drag.from > target && i < drag.from && i >= target) return drag.h
    return 0
  }
  const rows = off.filter((id) => !id.startsWith('cat:'))
  const cats = off.filter((id) => id.startsWith('cat:'))

  return (
    <div className="sheetwrap" onClick={onClose}>
      <div className="sheet custsheet" role="dialog" aria-label="Personalizar início" onClick={(e) => e.stopPropagation()}>
        <div className="custtop">
          <div className="grab" />
          <p className="sheettitle"><b>Personalizar início</b></p>
          <p className="muted xs custsub">Segure o ≡ e arraste para mudar a ordem. Fica salvo neste aparelho.</p>
        </div>
        <div className="custbody">

        <p className="custhead">No seu Início</p>
        <ul className="custlist" ref={listRef}>
          {on.map((id, i) => {
            const me = drag?.id === id
            return (
              <li key={id} className={me ? 'dragging' : ''} style={{ transform: `translateY(${me ? drag.dy : shift(i)}px)`, transition: me ? 'none' : 'transform .15s' }}>
                <span className="handle" onPointerDown={(e) => start(e, id, i)} onPointerMove={move} onPointerUp={end} onPointerCancel={end} aria-label={`Arrastar ${label(id)}`} role="button">≡</span>
                <span className="grow sm">{label(id).replace('Categoria: ', '')}</span>
                <button className="rmv" onClick={() => remove(id)} aria-label={`Tirar ${label(id)}`}>−</button>
              </li>
            )
          })}
          {!on.length && <li className="muted sm">Nenhuma fileira. Adicione abaixo.</li>}
        </ul>

        {rows.length > 0 && (
          <>
            <p className="custhead">Adicionar fileiras</p>
            <div className="addchips">{rows.map((id) => <button key={id} className="chip sm" onClick={() => add(id)}>+ {label(id)}</button>)}</div>
          </>
        )}
        {cats.length > 0 && (
          <>
            <p className="custhead">Categorias</p>
            <div className="addchips">{cats.map((id) => <button key={id} className="chip sm" onClick={() => add(id)}>+ {label(id).replace('Categoria: ', '')}</button>)}</div>
          </>
        )}

        </div>
        <div className="btnrow custbtns">
          <button className="btn ghost" onClick={() => onChange(defaults())}>Restaurar padrão</button>
          <button className="btn primary grow" onClick={onClose}>Pronto</button>
        </div>
      </div>
    </div>
  )
}
