// "Escolher juntos": cada pessoa arrasta capas; o que TODOS curtirem vira match.
import { supabase } from './supabase'
import { tmdb, catByKey, isAnime, titleOf, yearOf } from './tmdb'
import { getState, myId, updateTitle } from './store'
import { suggestions } from './suggest'
import { dislikedSet } from './dislike'

export const KINDS = [['tudo', 'Tanto faz'], ['movie', 'Filmes'], ['tv', 'Séries'], ['anime', 'Animes']]
// Streamings mais comuns no Brasil (ids do TMDB/JustWatch)
export const PROVIDERS = [[8, 'Netflix'], [119, 'Prime Video'], [337, 'Disney+'], [1899, 'Max'], [307, 'Globoplay'], [350, 'Apple TV+'], [531, 'Paramount+'], [283, 'Crunchyroll']]

export const matchUrl = (sid) => `${location.origin}${location.pathname}#/juntos/${sid}`
const SEEN = ['assistido', 'abandonei', 'assistindo']

export async function createMatch({ kind, cat, provider, users }) {
  const p = PROVIDERS.find((x) => x[0] === provider)
  const { data, error } = await supabase.rpc('create_match', {
    p_kind: kind, p_genre: null, p_genre_name: cat || null, p_provider: provider || null, p_provider_name: p?.[1] || null, p_users: users,
  })
  if (error) throw error
  return data
}
export async function joinMatch(sid) {
  const { data, error } = await supabase.rpc('join_match', { p_session: sid })
  if (error) throw error
  return data
}
export async function vote(sid, card, v) {
  const { data, error } = await supabase.rpc('vote_match', { p_session: sid, p_media: card.media_type, p_tmdb: card.tmdb_id, p_vote: v })
  if (error) throw error
  return data
}
export async function choose(sid, card) {
  const { error } = await supabase.rpc('choose_match', { p_session: sid, p_media: card.media_type, p_tmdb: card.tmdb_id })
  if (error) throw error
  updateTitle({ media_type: card.media_type, tmdb_id: card.tmdb_id, title: card.title, poster_path: card.poster_path }, { status: getState().titles[`${card.media_type}:${card.tmdb_id}`]?.status || 'quero' }, { share: false })
}
export async function endMatch(sid) {
  await supabase.from('match_sessions').update({ status: 'encerrada', updated_at: new Date().toISOString() }).eq('id', sid)
}
export async function leaveMatch(sid) {
  await supabase.from('match_members').delete().eq('session_id', sid).eq('user_id', myId())
}

/** Tudo da sessão: { session, members: [{user_id, nickname}], cards, votes } */
export async function loadSession(sid) {
  const [s, m, c, v] = await Promise.all([
    supabase.from('match_sessions').select('*').eq('id', sid).maybeSingle(),
    supabase.from('match_members').select('user_id, joined_at').eq('session_id', sid),
    supabase.from('match_cards').select('*').eq('session_id', sid).order('position'),
    supabase.from('match_votes').select('user_id, media_type, tmdb_id, vote').eq('session_id', sid),
  ])
  for (const r of [s, m, c, v]) if (r.error) throw r.error
  if (!s.data) return null
  const ids = m.data.map((x) => x.user_id)
  const p = ids.length ? await supabase.from('profiles').select('user_id, nickname').in('user_id', ids) : { data: [] }
  const names = Object.fromEntries((p.data || []).map((x) => [x.user_id, x.nickname]))
  return { session: s.data, members: m.data.map((x) => ({ ...x, nickname: names[x.user_id] || 'Alguém' })), cards: c.data, votes: v.data }
}

/** Minhas escolhas recentes (abertas ou escolhidas nos últimos 30 dias) */
export async function mySessions() {
  const since = new Date(Date.now() - 30 * 864e5).toISOString()
  const { data: mine, error } = await supabase.from('match_members').select('session_id').eq('user_id', myId())
  if (error) throw error
  const ids = mine.map((x) => x.session_id)
  if (!ids.length) return []
  const [s, m, c] = await Promise.all([
    supabase.from('match_sessions').select('*').in('id', ids).neq('status', 'encerrada').gte('updated_at', since).order('created_at', { ascending: false }),
    supabase.from('match_members').select('session_id, user_id').in('session_id', ids),
    supabase.from('match_cards').select('session_id, title, matched_at').in('session_id', ids).not('matched_at', 'is', null),
  ])
  const users = [...new Set((m.data || []).map((x) => x.user_id))]
  const p = users.length ? await supabase.from('profiles').select('user_id, nickname').in('user_id', users) : { data: [] }
  const names = Object.fromEntries((p.data || []).map((x) => [x.user_id, x.nickname]))
  return (s.data || []).map((x) => ({
    ...x,
    members: (m.data || []).filter((y) => y.session_id === x.id).map((y) => ({ user_id: y.user_id, nickname: names[y.user_id] || 'Alguém' })),
    matches: (c.data || []).filter((y) => y.session_id === x.id).length,
  }))
}

// ---------- montar o baralho com o gosto de quem entra ----------
function kindOk(kind, type, anime) {
  if (kind === 'anime') return !!anime
  if (kind === 'movie') return type === 'movie' && !anime
  if (kind === 'tv') return type === 'tv' && !anime
  return true
}
function topGenres(titles) {
  const w = {}
  for (const t of titles) if (t.status === 'assistido' || t.status === 'assistindo') for (const g of t.genre_ids || []) w[g] = (w[g] || 0) + ((t.rating ?? 3.5) - 2)
  return Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([g]) => Number(g))
}
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
const onProvider = (d, provider) => !provider || (d['watch/providers']?.results?.BR?.flatrate || []).some((p) => p.provider_id === provider)

/** Escolhe as cartas que esta pessoa coloca no baralho (sem nada que ela já viu) */
export async function myCandidates(session, limit) {
  const st = getState()
  const titles = Object.values(st.titles)
  const blocked = new Set([...titles.filter((t) => SEEN.includes(t.status)).map((t) => t.key), ...dislikedSet()])
  const cat = catByKey(session.genre_name)
  const kind = cat?.anime ? 'anime' : session.kind
  const provider = session.provider || null
  const out = new Map()
  const push = (type, it, d) => {
    const key = `${type}:${it.id}`
    if (out.has(key) || blocked.has(key) || out.size >= limit) return
    const year = yearOf(d || it)
    const today = new Date().toISOString().slice(0, 10)
    const date = (d || it).release_date || (d || it).first_air_date
    if (!date || date > today) return // só o que já estreou
    out.set(key, { media_type: type, tmdb_id: it.id, title: titleOf(d || it), poster_path: (d || it).poster_path || null, overview: ((d || it).overview || '').slice(0, 600), year })
  }
  const genreOf = (type) => (cat && !cat.anime ? cat[type] : null)

  // 1) o "Quero assistir" de quem entra (até 1/3 do baralho)
  const wants = shuffle(titles.filter((t) => t.status === 'quero' && kindOk(kind, t.media_type, t.anime) && (!genreOf(t.media_type) || (t.genre_ids || []).includes(genreOf(t.media_type))))).slice(0, Math.ceil(limit / 3))
  const ds = await Promise.allSettled(wants.map((t) => tmdb(`/${t.media_type}/${t.tmdb_id}`, { append_to_response: 'watch/providers' })))
  ds.forEach((r, i) => { if (r.status === 'fulfilled' && onProvider(r.value, provider)) push(wants[i].media_type, r.value, r.value) })

  // 2) descobertas pelo gosto (gêneros preferidos) + filtros escolhidos
  const types = kind === 'movie' ? ['movie'] : kind === 'tv' ? ['tv'] : kind === 'anime' ? ['tv', 'movie'] : ['movie', 'tv']
  const mine = topGenres(titles)
  const jobs = []
  for (const type of types) {
    const base = { sort_by: 'popularity.desc', 'vote_count.gte': type === 'movie' ? '300' : '100', watch_region: 'BR', include_adult: 'false' }
    if (provider) Object.assign(base, { with_watch_providers: String(provider), with_watch_monetization_types: 'flatrate' })
    if (kind === 'anime') Object.assign(base, { with_genres: '16', with_original_language: 'ja' })
    else if (genreOf(type)) base.with_genres = String(genreOf(type))
    else if (kind !== 'tudo') base.without_genres = '16'
    const page = 1 + Math.floor(Math.random() * 3)
    if (!base.with_genres && mine.length && kind !== 'anime') {
      // um pouco do gosto de cada um
      for (const g of mine.slice(0, 2)) jobs.push({ type, params: { ...base, with_genres: String(g), page } })
    }
    // duas páginas para o baralho ter variedade suficiente
    jobs.push({ type, params: { ...base, page } }, { type, params: { ...base, page: page + 1 } })
  }
  const res = await Promise.allSettled(jobs.map((j) => tmdb(`/discover/${j.type}`, j.params)))
  const pool = []
  res.forEach((r, i) => { if (r.status === 'fulfilled') for (const it of r.value.results || []) if (kind === 'anime' || kind === 'tudo' || !isAnime(it)) pool.push([jobs[i].type, it]) })
  for (const [type, it] of shuffle(pool)) push(type, it)

  // 3) completa com as sugestões do app (quando não há filtro de streaming)
  if (out.size < limit && !provider) {
    try {
      for (const it of shuffle(await suggestions())) if (kindOk(kind, it.media_type, isAnime(it)) && (!genreOf(it.media_type) || (it.genre_ids || []).includes(genreOf(it.media_type)))) push(it.media_type, it)
    } catch { /* sem sugestões */ }
  }
  return [...out.values()]
}

/** Coloca as minhas cartas no baralho (uma vez por pessoa) */
export async function contribute(sid, session, cards) {
  const me = myId()
  if (cards.some((c) => c.added_by === me)) return false
  const limit = session.created_by === me ? 24 : 12
  const mine = (await myCandidates(session, limit)).filter((c) => !cards.some((x) => x.media_type === c.media_type && x.tmdb_id === c.tmdb_id))
  if (!mine.length) return false
  const { error } = await supabase.from('match_cards').upsert(mine.map((c) => ({ ...c, session_id: sid, added_by: me, position: Math.random() })), { onConflict: 'session_id,media_type,tmdb_id', ignoreDuplicates: true })
  if (error) throw error
  return true
}

/** Marca como "Já vi" na minha lista também (gesto ↑) */
export function markSeen(card) {
  updateTitle({ media_type: card.media_type, tmdb_id: card.tmdb_id, title: card.title, poster_path: card.poster_path }, { status: 'assistido' }, { share: false })
}
