import { useEffect, useState } from 'react'
import { bubbleStats, createShare, shareUrl, fmtAvg } from '../bubble'
import { IconeTexto } from './Icone'

export async function shareTitle(info) {
  const sid = await createShare(info)
  const url = await shareUrl(sid)
  const kind = info.media_type === 'tv' ? 'essa série' : 'esse filme'
  const text = `Acho que você vai curtir ${kind}: "${info.title}" 🍿`
  if (navigator.share) {
    try { await navigator.share({ title: info.title, text, url }); return } catch (e) { if (e.name === 'AbortError') return }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`, '_blank')
}

/** Linha discreta no topo: "Bolha: 👥 3 · ★ 4,3" */
export default function BubbleLine({ info }) {
  const [st, setSt] = useState(null)
  useEffect(() => {
    let live = true
    bubbleStats(info.media_type, info.tmdb_id).then((s) => live && setSt(s), () => {})
    return () => (live = false)
  }, [info.media_type, info.tmdb_id])
  if (!st?.size) return null
  return (
    <p className="sm bline" title={`${st.watched} pessoa(s) da sua bolha viram${st.avg != null ? `; nota média ${fmtAvg(st.avg)} com ${st.rated} avaliações` : ''}`}>
      <span className="muted">Bolha:</span> <IconeTexto nome="juntos" /> {st.watched}
      {st.avg != null && <> · <span className="bavg-s">★ {fmtAvg(st.avg)}</span></>}
    </p>
  )
}
