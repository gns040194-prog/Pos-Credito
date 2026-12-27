import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useStore, updateTitle } from '../store'
import { Poster, Stars } from './ui'
import { Icone } from './Icone'

const K = 'poscredito:avaliar'
const read = () => { try { return JSON.parse(localStorage.getItem(K) || '{}') } catch { return {} } }
const write = (v) => { try { localStorage.setItem(K, JSON.stringify(v)) } catch { /* ignora */ } }

/** Lembrete discreto: avaliar o que já foi assistido */
export default function RateStrip() {
  const titles = useStore((s) => s.titles)
  const [prefs, setPrefs] = useState(read)
  const ignored = new Set(prefs.ignored || [])
  const snoozed = prefs.until && Date.now() < prefs.until
  const list = Object.values(titles)
    .filter((t) => t.status === 'assistido' && !t.rating && !ignored.has(t.key))
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .slice(0, 10)
  if (snoozed || !list.length) return null

  const save = (v) => { setPrefs(v); write(v) }
  return (
    <section className="row rate">
      <div className="rowhead">
        <h2>Dê sua nota</h2>
        <button className="link" onClick={() => save({ ...prefs, until: Date.now() + 7 * 864e5 })}>Agora não</button>
      </div>
      <p className="muted xs rate-sub">Suas notas melhoram as sugestões e a nota da sua bolha.</p>
      <div className="hscroll">
        {list.map((t) => (
          <div key={t.key} className="ratecard">
            <button className="x" aria-label={`Não avaliar ${t.title}`} onClick={() => save({ ...prefs, ignored: [...ignored, t.key] })}><Icone nome="fechar" size={16} /></button>
            <Link to={`/t/${t.media_type}/${t.tmdb_id}`}><Poster path={t.poster_path} alt={t.title} size="w185" /></Link>
            <span className="cardtitle">{t.title}</span>
            <Stars value={null} onChange={(rating) => rating && updateTitle({ media_type: t.media_type, tmdb_id: t.tmdb_id }, { rating })} />
          </div>
        ))}
      </div>
    </section>
  )
}
