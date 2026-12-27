import { useEffect, useState } from 'react'
import { Card } from './ui'
import { useStore, updateTitle, removeTitle, setMeta, setEpisodes, getState } from '../store'
import { details, season, titleOf, typeOf } from '../tmdb'
import { infoFrom, toItems } from '../pages/Details'
import { toast } from './Toast'
import { useRelease } from '../releases'
import { needAccount } from '../guest'
import { Icone, IconeTexto } from './Icone'

// Sem conta: pede a conta e guarda o título para entrar na lista depois do cadastro
const blocked = (it, t, status) => needAccount(status === 'quero' ? 'quero' : status === 'assistido' ? 'javi' : 'episodio', { info: { media_type: t, tmdb_id: it.id, title: titleOf(it), poster_path: it.poster_path }, status })

const BADGE = { assistido: '✓ Já vi', assistindo: '▶ Vendo', quero: '☆ Quero', abandonei: '✕ Larguei' }

/** Capa com selo do seu status e botão rápido "Já vi" */
export default function QuickCard({ it, type, note }) {
  const t = typeOf(it, type)
  const key = `${t}:${it.id}`
  const row = useStore((s) => s.titles[key])
  const done = row?.status === 'assistido'
  const date = it.release_date || it.first_air_date || ''
  const rel = useRelease(t, it.id, it)
  // só libera "Já vi" depois da estreia no Brasil (sem data conhecida, trata como "em breve")
  const soon = rel.known ? rel.phase === 'soon' : !date || date > new Date().toISOString().slice(0, 10)
  const [busy, setBusy] = useState(false)

  function wantIt() {
    if (blocked(it, t, 'quero')) return
    updateTitle({ media_type: t, tmdb_id: it.id, title: titleOf(it), poster_path: it.poster_path, genre_ids: it.genre_ids }, { status: 'quero' })
    toast(`“${titleOf(it)}” em Quero assistir`, { label: 'Desfazer', fn: () => removeTitle(t, it.id) })
  }

  function seenMovie() {
    if (blocked(it, t, 'assistido')) return
    const prev = row ? { status: row.status } : null
    updateTitle({ media_type: t, tmdb_id: it.id, title: titleOf(it), poster_path: it.poster_path, genre_ids: it.genre_ids }, { status: 'assistido' })
    // completa duração e gêneros em segundo plano
    details(t, it.id).then((d) => {
      const { runtime, genre_ids, anime, poster_path } = infoFrom(d, t)
      setMeta(key, { runtime, genre_ids, anime, poster_path: poster_path || it.poster_path })
    }, () => {})
    toast(`“${titleOf(it)}” marcado como visto`, {
      label: 'Desfazer',
      fn: () => (prev ? updateTitle({ media_type: t, tmdb_id: it.id }, prev) : removeTitle(t, it.id)),
    })
  }

  // Série: marca todos os episódios já lançados (sem repassar para o "Assistir junto")
  async function seenShow() {
    if (blocked(it, 'tv', 'assistindo')) return
    setBusy(true)
    try {
      const d = await details('tv', it.id)
      const info = infoFrom(d, 'tv')
      const seasons = (d.seasons || []).filter((x) => x.season_number > 0)
      const all = await Promise.all(seasons.map((x) => season(it.id, x.season_number)))
      const items = all.flatMap(toItems)
      const before = { ...(getState().episodes[it.id] || {}) }
      const prev = row ? { status: row.status } : null
      const added = items.filter((e) => !before[`${e.season}-${e.episode}`])
      if (!prev?.status) updateTitle(info, { status: 'assistindo' }, { share: false })
      setEpisodes(info, items, true, { share: false })
      if (items.length && added.length === 0) updateTitle(info, { status: 'assistido' }, { share: false })
      toast(`${items.length} episódios de “${titleOf(it)}” marcados`, {
        label: 'Desfazer',
        fn: () => {
          setEpisodes(info, added, false)
          if (prev) updateTitle(info, prev, { share: false })
          else removeTitle('tv', it.id)
        },
      })
    } catch {
      toast('Sem internet para buscar os episódios. Tente de novo.')
    }
    setBusy(false)
  }

  return (
    <div className="qcard">
      <Card it={it} type={type} badge={BADGE[row?.status]} note={note} />
      {soon
        ? !row?.status && <button className="btn sm qbtn" onClick={wantIt}>Quero assistir</button>
        : !done && <button className="btn sm qbtn" disabled={busy} onClick={t === 'tv' ? seenShow : seenMovie}>{busy ? 'Marcando…' : t === 'tv' && row?.status === 'assistindo' ? 'Marcar tudo' : 'Já vi'}</button>}
    </div>
  )
}

/** Capa compacta do Início: selo de status + botão pequeno no canto */
export function HomeCard({ it, type, note, progress, inRow = false, eager = false }) {
  const t = typeOf(it, type)
  const key = `${t}:${it.id}`
  const row = useStore((s) => s.titles[key])
  const date = it.release_date || it.first_air_date || ''
  const rel = useRelease(t, it.id, it)
  const soon = rel.known ? rel.phase === 'soon' : !date || date > new Date().toISOString().slice(0, 10)
  const done = row?.status === 'assistido' || (t === 'tv' && row?.status === 'assistindo') || (soon && row?.status)

  function mark(e) {
    e.preventDefault()
    hintDone()
    const prev = row?.status ? { status: row.status } : null
    const status = soon ? 'quero' : t === 'movie' ? 'assistido' : 'assistindo'
    if (blocked(it, t, status)) return
    updateTitle({ media_type: t, tmdb_id: it.id, title: titleOf(it), poster_path: it.poster_path, genre_ids: it.genre_ids }, { status })
    if (!soon) details(t, it.id).then((d) => {
      const { runtime, total_episodes, genre_ids, anime, poster_path } = infoFrom(d, t)
      setMeta(key, { runtime, total_episodes, genre_ids, anime, poster_path: poster_path || it.poster_path })
    }, () => {})
    const msg = soon ? `“${titleOf(it)}” em Quero assistir` : t === 'movie' ? `“${titleOf(it)}” marcado como visto` : `“${titleOf(it)}” em Assistindo — marque os episódios quando quiser`
    toast(msg, { label: 'Desfazer', fn: () => (prev ? updateTitle({ media_type: t, tmdb_id: it.id }, prev) : removeTitle(t, it.id)) })
  }

  return (
    <div className="hcard">
      <Card it={it} type={type} badge={BADGE[row?.status]} note={note} progress={progress} row={inRow} eager={eager} />
      {!done && (
        <button className="minicheck" onClick={mark} aria-label={soon ? `Quero assistir ${titleOf(it)}` : t === 'movie' ? `Já vi ${titleOf(it)}` : `Assistindo ${titleOf(it)}`}>
          <Icone nome={soon ? 'estrela' : 'confirmar'} size={16} />
        </button>
      )}
    </div>
  )
}

// Dica das capas do Início: aparece até a pessoa usar o ☆/✓ pela primeira vez (ou fechar no ×)
const HINT = 'poscredito:dica-capas' // preferência da pessoa (não é cache)
const HINT_EV = 'poscredito:dica-capas'
const hintSeen = () => { try { return !!localStorage.getItem(HINT) } catch { return true } }
function hintDone() {
  if (hintSeen()) return
  try { localStorage.setItem(HINT, '1') } catch { /* ignora */ }
  window.dispatchEvent(new Event(HINT_EV))
}

export function CheckHint() {
  const [seen, setSeen] = useState(hintSeen)
  useEffect(() => {
    const f = () => setSeen(true)
    window.addEventListener(HINT_EV, f)
    return () => window.removeEventListener(HINT_EV, f)
  }, [])
  if (seen) return null
  return (
    <p className="checkhint">
      <span>Nas capas: <b><IconeTexto nome="estrela" /></b> quero ver · <b><IconeTexto nome="confirmar" /></b> já vi</span>
      <button type="button" className="introx" onClick={hintDone} aria-label="Fechar dica"><Icone nome="fechar" size={16} /></button>
    </p>
  )
}
