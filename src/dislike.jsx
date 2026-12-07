// "Não curto": títulos que a pessoa não quer ver nas recomendações (só nelas; busca e "Em alta" continuam mostrando).
// Fica nas configurações da conta (sincroniza entre aparelhos, sem tabela nova) e é privado.
import { useEffect, useRef, useState } from 'react'
import { getSetting, setSetting } from './store'
import { titleOf } from './tmdb'
import { toast } from './components/Toast'
import { needAccount } from './guest'

const KEY = 'naoCurto'
export const EV = 'poscredito:naoCurto'
const MAX = 500

export const dislikes = () => getSetting(KEY) || []
export const dislikedSet = () => new Set(dislikes().map((x) => x.k))
const save = (list) => { setSetting(KEY, list.slice(0, MAX)); window.dispatchEvent(new Event(EV)) }

export function addDislike(it, type) {
  if (needAccount('naocurto')) return
  const k = `${type}:${it.id ?? it.tmdb_id}`
  if (dislikedSet().has(k)) return
  if (!getSetting('dicaNaoCurto')) setSetting('dicaNaoCurto', true) // já aprendeu: a dica some
  save([{ k, t: titleOf(it), p: it.poster_path || null, g: it.genre_ids || (it.genres || []).map((g) => g.id), at: Date.now() }, ...dislikes()])
  try { navigator.vibrate?.(15) } catch { /* sem vibração */ }
  toast(`🙅 “${titleOf(it)}” em Não curto`, { label: 'Desfazer', fn: () => removeDislike(k) })
}
export function removeDislike(k) { save(dislikes().filter((x) => x.k !== k)) }

/** Lista atualizada (re-renderiza quando muda, inclusive vindo de outro aparelho) */
export function useDislikes() {
  const [v, setV] = useState(dislikes)
  useEffect(() => {
    const f = () => setV(dislikes())
    window.addEventListener(EV, f)
    return () => window.removeEventListener(EV, f)
  }, [])
  return v
}
export function useDislikedSet() {
  const v = useDislikes()
  return new Set(v.map((x) => x.k))
}

/** Peso negativo por gênero (0 a 1): "Não curto" + notas 1–2★. Só conta a partir de 2 sinais no mesmo gênero. */
export function dislikePenalty(titles) {
  const n = {}
  for (const x of dislikes()) for (const g of x.g || []) n[g] = (n[g] || 0) + 1
  for (const t of titles) if (t.rating != null && t.rating <= 2) for (const g of t.genre_ids || []) n[g] = (n[g] || 0) + 1
  const pen = {}
  for (const g in n) if (n[g] >= 2) pen[g] = Math.min(1, (n[g] - 1) / 3)
  return pen
}

// Computador com mouse (no celular/tablet de toque, segurar o dedo)
// Último "Não curto" por gesto (vale para todas as capas: a capa que desliza para o lugar não pode ser marcada junto)
let lastFire = 0

export const hasMouse = () => typeof matchMedia !== 'undefined' && matchMedia('(hover: hover) and (pointer: fine)').matches

/** Envolve uma capa de recomendação: segurar o dedo = "Não curto".
 *  No computador: botãozinho 🙅 que aparece ao passar o mouse, e o botão direito como atalho. */
export function Dislikeable({ it, type, children }) {
  const timer = useRef(0)
  const start = useRef(null)
  const t = it.media_type || type
  const fire = () => {
    lastFire = Date.now()
    // a capa some na hora; o "toque" que o celular manda ao soltar o dedo não pode abrir a capa que entrou no lugar
    const block = (e) => { e.preventDefault(); e.stopPropagation() }
    document.addEventListener('click', block, true)
    setTimeout(() => document.removeEventListener('click', block, true), 700)
    addDislike(it, t)
  }
  const cancel = () => { clearTimeout(timer.current); start.current = null }
  return (
    <div className="dislikeable"
      onTouchStart={(e) => { if (Date.now() - lastFire < 1000) return; const p = e.touches[0]; start.current = [p.clientX, p.clientY]; timer.current = setTimeout(fire, 550) }}
      onTouchMove={(e) => { const p = e.touches[0]; if (start.current && Math.hypot(p.clientX - start.current[0], p.clientY - start.current[1]) > 10) cancel() }}
      onTouchEnd={cancel} onTouchCancel={cancel}
      onContextMenu={(e) => { e.preventDefault(); if (Date.now() - lastFire > 1000) fire() }}
      onClickCapture={(e) => { if (Date.now() - lastFire < 1000) { e.preventDefault(); e.stopPropagation() } }}>
      {children}
      <button type="button" className="nopebtn" title="Não curto" aria-label={`Não curto: ${titleOf(it)}`}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); addDislike(it, t) }}>🙅</button>
    </div>
  )
}

/** Dica discreta (só até a pessoa usar uma vez ou fechar) */
export function DislikeHint() {
  const [seen, setSeen] = useState(() => !!getSetting('dicaNaoCurto'))
  useEffect(() => { const f = () => setSeen(!!getSetting('dicaNaoCurto')); window.addEventListener(EV, f); return () => window.removeEventListener(EV, f) }, [])
  if (seen) return null
  return (
    <p className="dishint muted xs">
      {hasMouse()
        ? <span>Dica: passe o mouse numa capa e clique em 🙅 (ou use o botão direito) para dizer <b>Não curto</b> e ela some das recomendações.</span>
        : <span>Dica: segure o dedo numa capa para dizer 🙅 <b>Não curto</b> e ela some das recomendações.</span>}
      <button className="link" aria-label="Fechar dica" onClick={() => { setSetting('dicaNaoCurto', true); setSeen(true) }}>×</button>
    </p>
  )
}
