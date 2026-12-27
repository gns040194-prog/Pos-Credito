// "Não curto": títulos que a pessoa não quer ver. Saem do Início todo (toda fileira que o app monta ganha o ✕),
// das sugestões e do match; a busca e o "Ver tudo" das fileiras continuam mostrando.
// Fica nas configurações da conta (sincroniza entre aparelhos, sem tabela nova) e é privado.
import { useEffect, useState } from 'react'
import { getSetting, setSetting } from './store'
import { titleOf } from './tmdb'
import { toast } from './components/Toast'
import { needAccount } from './guest'
import { Icone } from './components/Icone'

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

// "Não curto" só por um toque de propósito: o ✕ no canto de baixo da capa (longe do ✓ "Já vi", que fica em cima).
// Segurar o dedo não marca mais nada: rolando a tela, o dedo parava numa capa e marcava sem querer.
// Último "Não curto" (vale para todas as capas: a capa que desliza para o lugar não pode ser marcada junto num toque duplo)
let lastFire = 0

export const hasMouse = () => typeof matchMedia !== 'undefined' && matchMedia('(hover: hover) and (pointer: fine)').matches

/** Envolve uma capa de recomendação com o ✕ de "Não curto".
 *  No celular o ✕ fica sempre à vista; no computador aparece ao passar o mouse, e o botão direito é atalho. */
export function Dislikeable({ it, type, children }) {
  const t = it.media_type || type
  const fire = () => { lastFire = Date.now(); addDislike(it, t) }
  // no celular, segurar o dedo abre o menu do navegador ("salvar imagem"…): o menu não aparece e nada é marcado
  return (
    <div className="dislikeable"
      onContextMenu={(e) => { e.preventDefault(); if (hasMouse() && Date.now() - lastFire > 1000) fire() }}
      onClickCapture={(e) => { if (Date.now() - lastFire < 1000) { e.preventDefault(); e.stopPropagation() } }}>
      {children}
      <span className="nopezone">
        <button type="button" className="nopebtn" title="Não curto" aria-label={`Não curto: ${titleOf(it)}`}
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); fire() }}>
          <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </button>
      </span>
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
        ? <span>Dica: passe o mouse numa capa e clique no ✕ (ou use o botão direito) para dizer <b>Não curto</b> e ela some do seu Início.</span>
        : <span>Dica: toque no ✕ no canto de baixo de uma capa para dizer <b>Não curto</b> e ela some do seu Início.</span>}
      <button className="link" aria-label="Fechar dica" onClick={() => { setSetting('dicaNaoCurto', true); setSeen(true) }}><Icone nome="fechar" size={16} /></button>
    </p>
  )
}
