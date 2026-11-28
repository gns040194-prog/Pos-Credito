// Personalizar o Início: mostrar/esconder e reordenar as fileiras (salvo no aparelho)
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
      const added = ids.filter((id) => !p.order.includes(id))
      const order = [...p.order.filter((id) => ids.includes(id)), ...added]
      // categorias novas começam desligadas
      return { order, hidden: [...(p.hidden || []).filter((id) => ids.includes(id)), ...added.filter((id) => id.startsWith('cat:'))] }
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
  const move = (i, d) => {
    const order = [...prefs.order]
    const j = i + d
    if (j < 0 || j >= order.length) return
    ;[order[i], order[j]] = [order[j], order[i]]
    onChange({ ...prefs, order })
  }
  const toggle = (id) => onChange({ ...prefs, hidden: prefs.hidden.includes(id) ? prefs.hidden.filter((x) => x !== id) : [...prefs.hidden, id] })

  return (
    <div className="sheetwrap" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label="Personalizar início" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <p className="sheettitle"><b>Personalizar início</b></p>
        <p className="muted xs" style={{ marginTop: -6 }}>Escolha o que aparece e em que ordem. Ligue as categorias que você curte (estão no fim da lista). Fica salvo neste aparelho.</p>
        <ul className="custlist">
          {prefs.order.map((id, i) => {
            const on = !prefs.hidden.includes(id)
            return (
              <li key={id} className={on ? '' : 'off'}>
                <div className="arrows">
                  <button onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Subir ${label(id)}`}>▲</button>
                  <button onClick={() => move(i, 1)} disabled={i === prefs.order.length - 1} aria-label={`Descer ${label(id)}`}>▼</button>
                </div>
                <span className="grow sm">{label(id)}</span>
                <button className={`switch ${on ? 'on' : ''}`} role="switch" aria-checked={on} aria-label={`Mostrar ${label(id)}`} onClick={() => toggle(id)}><i /></button>
              </li>
            )
          })}
        </ul>
        <div className="btnrow">
          <button className="btn ghost" onClick={() => onChange(defaults())}>Restaurar padrão</button>
          <button className="btn primary grow" onClick={onClose}>Pronto</button>
        </div>
      </div>
    </div>
  )
}
