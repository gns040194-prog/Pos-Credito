import { Link, NavLink } from 'react-router-dom'
import { useRelease, ribbonDate } from '../releases'
import { useSceneCard } from '../scenes'
import { img, titleOf, yearOf, typeOf } from '../tmdb'
import { useSyncStatus } from '../store'
import { HomeCard as QuickHome, CheckHint } from './QuickCard'
import { Dislikeable, DislikeHint } from '../dislike'

export const STATUS = [
  { id: 'quero', label: 'Quero assistir' },
  { id: 'assistindo', label: 'Assistindo' },
  { id: 'assistido', label: 'Já vi' },
  { id: 'abandonei', label: 'Abandonei' },
]
export const statusLabel = (s) => STATUS.find((x) => x.id === s)?.label

const I = {
  home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16l-4.3-4.3',
  list: 'M5 4h14v17l-7-4-7 4z',
  stats: 'M5 20V10m7 10V4m7 16v-7',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0',
  together: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm13 10v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
}
export function Icon({ d, size = 22, fill = 'none' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}
export const HEART = 'M12 21s-7.5-4.6-9.5-9.3C1.2 8.4 3.3 5 6.8 5c2 0 3.6 1.1 5.2 3 1.6-1.9 3.2-3 5.2-3 3.5 0 5.6 3.4 4.3 6.7C19.5 16.4 12 21 12 21z'
export const CHECK = 'M5 12.5l4.5 4.5L19 7.5'
export const BACK = 'M15 5l-7 7 7 7'

export function BottomNav() {
  const items = [
    ['/', 'Início', I.home],
    ['/buscar', 'Buscar', I.search],
    ['/juntos', 'Juntos', I.together],
    ['/lista', 'Minha lista', I.list],
  ]
  return (
    <nav className="bottomnav">
      {items.map(([to, label, d]) => (
        <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'on' : '')}>
          <Icon d={d} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}

export function SyncBadge() {
  const s = useSyncStatus()
  if (s === 'idle') return null
  const txt = { syncing: 'Sincronizando…', offline: 'Sem internet — salvo no aparelho', error: 'Falha ao sincronizar' }[s]
  return <div className={`syncbadge ${s}`}>{txt}</div>
}

/** Barra de progresso: anima por transform (mais leve que mudar a largura). v de 0 a 1 */
export const bar = (v) => ({ transform: `scaleX(${Math.max(0, Math.min(1, v || 0))})` })

// Largura da capa nas fileiras (igual ao CSS de .hscroll .card): no tablet e no computador o navegador escolhe w185 ou w342 pela tela
const ROW_SIZES = '(min-width: 1440px) 180px, (min-width: 1024px) 168px, 150px'
// No celular a capa da fileira tem 112 px: a de 185 px já fica nítida e pesa cerca de um terço da de 342 px
// (sem isso, celular de tela densa pedia a de 342 px e a primeira capa demorava mais a aparecer)
const PHONE = '(max-width: 767px)'

/**
 * Capa. captioned: o nome já aparece escrito ao lado (o leitor de tela não lê duas vezes).
 * row: capa de fileira (leve: w185 ou w342 conforme a tela). eager: das primeiras da tela (carrega antes das outras).
 */
export function Poster({ path, alt, size = 'w342', captioned = false, row = false, eager = false }) {
  const src = img(path, size)
  if (!src) return <div className="poster ph" aria-hidden={captioned || undefined}>{alt}</div>
  const set = row ? { srcSet: `${img(path, 'w185')} 185w, ${img(path, 'w342')} 342w`, sizes: ROW_SIZES } : {}
  const image = <img className="poster" src={src} {...set} alt={captioned ? '' : alt} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" />
  if (!row) return image
  return <picture><source media={PHONE} srcSet={img(path, 'w185')} />{image}</picture>
}

/** Cartão a partir de um resultado do TMDB */
export function Card({ it, type, badge, progress, note, row = false, eager = false }) {
  const t = typeOf(it, type)
  const id = it.id ?? it.tmdb_id
  const name = it.title && !it.id ? it.title : titleOf(it)
  const rel = useRelease(t, id, it)
  const soon = rel.phase === 'soon'
  const scene = useSceneCard(id, rel.phase === 'cinema' && t === 'movie')
  return (
    <Link to={`/t/${t}/${id}`} className="card">
      <div className={`cardimg ${soon ? 'soon' : ''}`}>
        <Poster path={it.poster_path} alt={name} captioned row={row} eager={eager} />
        {soon && <span className="ribbon" aria-label={`Em breve${rel.date ? `, estreia em ${new Date(rel.date + 'T12:00').toLocaleDateString('pt-BR')}` : ''}`}>EM BREVE{rel.date ? <> · {ribbonDate(rel.date)}</> : null}</span>}
        {rel.phase === 'cinema' && <span className="cinebadge">{scene && <i className="pcpill" title="Tem cena pós-créditos">✦ pós-créditos</i>}🎬 Nos cinemas</span>}
        {badge && !(soon && /Quero|Em breve/.test(badge)) && <span className="badge">{badge}</span>}
        {progress != null && (
          <div className="pbar sm"><div style={bar(progress)} /></div>
        )}
      </div>
      <div className="cardtitle">{name}</div>
      {note && <div className="cardnote">{note}</div>}
      {it.id && <div className="cardsub">{it.rerelease ? <span className="rerelease">Relançamento</span> : [t === 'tv' ? 'Série' : 'Filme', yearOf(it)].filter(Boolean).join(' · ')}</div>}
    </Link>
  )
}

/** Lugar guardado de uma capa enquanto a fileira carrega (mesma altura da capa com nome e ano: a tela não pula) */
// mesmas classes de texto da capa real (título de 2 linhas + 1 linha embaixo): a fileira não pula ao carregar
export const SkelCard = () => <div className="card skel" aria-hidden="true"><div className="skelimg" /><div className="cardtitle"><span className="skelbar">&nbsp;</span><br />&nbsp;</div><div className="cardsub"><span className="skelbar short">&nbsp;</span></div></div>

/** priority: quantas capas do começo carregam primeiro (só na primeira fileira da tela) */
export function Row({ title, items, type, loading, more, moreLabel = 'Ver tudo', note, quick = true, dislike = false, hint = true, priority = 0 }) {
  if (!loading && !items?.length) return null
  return (
    <section className="row">
      <div className="rowhead">
        <h2>{title}</h2>
        {more && <Link to={more} className="seeall" aria-label={`${moreLabel} de ${title}`}>{moreLabel}</Link>}
      </div>
      {dislike && hint && <DislikeHint />}
      {priority > 0 && quick && <CheckHint />}
      <div className="hscroll">
        {loading && Array.from({ length: 6 }).map((_, i) => <SkelCard key={i} />)}
        {items?.map((it, i) => {
          const eager = i < priority
          const el = quick && it.id ? <QuickHome key={(it.media_type || type) + it.id} it={it} type={type} note={note?.(it)} inRow eager={eager} /> : <Card key={(it.media_type || type) + (it.id ?? it.tmdb_id)} it={it} type={type} note={note?.(it)} row eager={eager} />
          return dislike ? <Dislikeable key={(it.media_type || type) + (it.id ?? it.tmdb_id)} it={it} type={type}>{el}</Dislikeable> : el
        })}
        {more && !loading && (
          <Link to={more} className="card moretile"><span>Ver mais</span><span aria-hidden="true">→</span></Link>
        )}
      </div>
    </section>
  )
}

/** Estrelas: 1º toque = nota cheia, 2º toque na mesma = meia, 3º = apaga */
export function Stars({ value, onChange }) {
  const v = value == null ? null : Number(value)
  const tap = (n) => onChange(v === n ? n - 0.5 : v === n - 0.5 ? null : n)
  return (
    <div className="stars" role="group" aria-label={v ? `Sua nota: ${String(v).replace('.', ',')}` : 'Sua nota'}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button key={n} type="button" aria-label={`${n} estrela${n > 1 ? 's' : ''}`} aria-pressed={v != null && v >= n - 0.5}
          className={v >= n ? 'on' : v >= n - 0.5 ? 'half' : ''} onClick={() => tap(n)}>★</button>
      ))}
    </div>
  )
}
export const fmtRating = (r) => String(Number(r)).replace('.', ',')

export const Spinner = () => <div className="spinner" aria-label="Carregando" />
export const ErrorBox = ({ children, retry }) => (
  <div className="empty">
    <p>{children}</p>
    {retry && <button className="btn" onClick={retry}>Tentar de novo</button>}
  </div>
)

export const BELL = 'M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9zm4.3 13a1.94 1.94 0 0 0 3.4 0'
export const USERS = 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm13 10v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75'

const COLORS = ['#e5484d', '#3dd68c', '#f5c451', '#5eb0ef', '#c084fc', '#ff8b3e', '#2dd4bf']
export const colorOf = (id = '') => COLORS[[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length]

export function Avatar({ id, name, size = 26 }) {
  return (
    <span className="avatar" title={name} style={{ width: size, height: size, fontSize: size * 0.46, background: colorOf(id) }}>
      {(name || '?').trim().charAt(0).toUpperCase()}
    </span>
  )
}
