import { useEffect, useState } from 'react'
import { bubbleStats, createShare, shareUrl, fmtAvg } from '../bubble'
import { Icon } from './ui'

const SHARE = 'M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13'

export async function shareTitle(info) {
  const sid = await createShare(info)
  const url = shareUrl(sid)
  const kind = info.media_type === 'tv' ? 'essa série' : 'esse filme'
  const text = `Acho que você vai curtir ${kind}: "${info.title}" 🍿`
  if (navigator.share) {
    try { await navigator.share({ title: info.title, text, url }); return } catch (e) { if (e.name === 'AbortError') return }
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`, '_blank')
}

export default function Bubble({ info }) {
  const [st, setSt] = useState(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let live = true
    bubbleStats(info.media_type, info.tmdb_id).then((s) => live && setSt(s), () => live && setSt({ error: true }))
    return () => (live = false)
  }, [info.media_type, info.tmdb_id])

  async function share() {
    setBusy(true)
    try { await shareTitle(info) } catch { alert('Precisa de internet para indicar.') }
    setBusy(false)
  }

  const empty = !st || st.error || !st.size
  return (
    <section className="box bubble">
      <div className="between">
        <h2 className="nomb">Sua bolha</h2>
        <button className="btn sm" disabled={busy} onClick={share}><Icon d={SHARE} size={16} /> Indicar</button>
      </div>
      {empty ? (
        <p className="muted sm">
          Indique para alguém: quem abrir sua indicação entra na sua bolha. Quando 4 ou mais pessoas da bolha avaliarem um título, você vê a nota média — sem saber quem deu cada nota.
        </p>
      ) : (
        <div className="bstats">
          <span>👥 {st.watched ? `${st.watched} da bolha ${st.watched > 1 ? 'assistiram' : 'assistiu'}` : 'Ninguém da bolha viu ainda'}</span>
          {st.avg != null ? (
            <span className="bavg">★ {fmtAvg(st.avg)} <span className="muted xs">na sua bolha · {st.rated} avaliações</span></span>
          ) : st.rated > 0 ? (
            <span className="muted xs">A nota da bolha aparece com 4 avaliações (faltam {4 - st.rated})</span>
          ) : null}
        </div>
      )}
    </section>
  )
}
