import { useState } from 'react'
import { Card } from './ui'
import { useStore, updateTitle, removeTitle, setMeta, setEpisodes, getState } from '../store'
import { details, season, titleOf, typeOf } from '../tmdb'
import { infoFrom, toItems } from '../pages/Details'
import { toast } from './Toast'

const BADGE = { assistido: '✓ Já vi', assistindo: '▶ Vendo', quero: '☆ Quero', abandonei: '✕ Larguei' }

/** Capa com selo do seu status e botão rápido "Já vi" */
export default function QuickCard({ it, type, note }) {
  const t = typeOf(it, type)
  const key = `${t}:${it.id}`
  const row = useStore((s) => s.titles[key])
  const done = row?.status === 'assistido'
  const date = it.release_date || it.first_air_date || ''
  const today = new Date().toISOString().slice(0, 10)
  const soon = !date || date > today
  const [busy, setBusy] = useState(false)

  function wantIt() {
    updateTitle({ media_type: t, tmdb_id: it.id, title: titleOf(it), poster_path: it.poster_path, genre_ids: it.genre_ids }, { status: 'quero' })
    toast(`“${titleOf(it)}” em Quero assistir`, { label: 'Desfazer', fn: () => removeTitle(t, it.id) })
  }

  function seenMovie() {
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

  const soonNote = soon ? (date ? `Estreia ${new Date(date + 'T12:00').toLocaleDateString('pt-BR')}` : 'Ainda sem data') : null
  return (
    <div className="qcard">
      <Card it={it} type={type} badge={BADGE[row?.status] || (soon ? 'Em breve' : null)} note={[note, soonNote].filter(Boolean).join(' · ') || null} />
      {soon
        ? !row?.status && <button className="btn sm qbtn" onClick={wantIt}>Quero assistir</button>
        : !done && <button className="btn sm qbtn" disabled={busy} onClick={t === 'tv' ? seenShow : seenMovie}>{busy ? 'Marcando…' : t === 'tv' && row?.status === 'assistindo' ? 'Marcar tudo' : 'Já vi'}</button>}
    </div>
  )
}
