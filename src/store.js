// Armazenamento local-first: tudo é salvo no aparelho na hora e
// sincronizado com o Supabase quando houver internet.
import { useSyncExternalStore } from 'react'
import { supabase } from './supabase'

const empty = () => ({ titles: {}, episodes: {}, outbox: [], lastSync: null, groups: {}, notifs: [], names: {}, favs: {} })
let uid = null
let userMeta = {}
let noExtraCols = false
let state = empty()
let syncing = false
let syncStatus = 'idle' // idle | syncing | offline | error
const listeners = new Set()

const storageKey = () => `poscredito:${uid}`
function persist() {
  try {
    localStorage.setItem(storageKey(), JSON.stringify(state))
  } catch {
    /* armazenamento cheio ou bloqueado */
  }
}
function emit() {
  listeners.forEach((l) => l())
}
function set(next, { save = true } = {}) {
  state = next
  if (save) persist()
  emit()
}

export function loadUser(user) {
  uid = user.id
  userMeta = { email: user.email, name: user.user_metadata?.full_name || user.user_metadata?.name }
  try {
    state = { ...empty(), ...JSON.parse(localStorage.getItem(storageKey()) || '{}') }
  } catch {
    state = empty()
  }
  emit()
  sync()
  import('./push').then((m) => m.refreshPush())
}
export function clearUser() {
  uid = null
  state = empty()
  emit()
}

export const subscribe = (l) => (listeners.add(l), () => listeners.delete(l))
export const useStore = (sel) => useSyncExternalStore(subscribe, () => sel(state))
export const useSyncStatus = () => useSyncExternalStore(subscribe, () => syncStatus)
export const getState = () => state
export const myId = () => uid

const keyOf = (type, id) => `${type}:${id}`
const epKey = (s, e) => `${s}-${e}`

function enqueue(op) {
  state = { ...state, outbox: [...state.outbox, op] }
}

// ---------- Títulos ----------
function blank(info) {
  return {
    key: keyOf(info.media_type, info.tmdb_id),
    media_type: info.media_type,
    tmdb_id: info.tmdb_id,
    title: info.title,
    poster_path: info.poster_path || null,
    status: null,
    favorite: false,
    rating: null,
    notes: '',
    runtime: info.runtime || null,
    total_episodes: info.total_episodes || null,
    updated_at: new Date().toISOString(),
  }
}

/** info: {media_type, tmdb_id, title, poster_path, runtime, total_episodes}; patch: campos a alterar */
export function updateTitle(info, patch, { share = true } = {}) {
  const key = keyOf(info.media_type, info.tmdb_id)
  const prev = state.titles[key] || blank(info)
  const meta = {}
  for (const f of ['title', 'poster_path', 'runtime', 'total_episodes', 'genre_ids', 'anime']) if (info[f] != null) meta[f] = info[f]
  const row = { ...prev, ...meta, ...patch, updated_at: new Date().toISOString() }
  const titles = { ...state.titles, [key]: row }
  state = { ...state, titles }
  enqueue({ t: 'title', row })
  if (share && row.media_type === 'movie' && patch.status === 'assistido' && prev.status !== 'assistido' && state.groups[key])
    enqueue({ t: 'shareMovie', tmdb_id: row.tmdb_id, runtime: row.runtime })
  set(state)
  sync()
}

/** Importação em lote: [{ info, status, rating }] — nunca rebaixa o que já existe */
export function importTitles(list) {
  const RANK = { quero: 1, abandonei: 2, assistindo: 2, assistido: 3 }
  const titles = { ...state.titles }
  const rows = []
  const now = new Date().toISOString()
  for (const { info, status, rating } of list) {
    const key = keyOf(info.media_type, info.tmdb_id)
    const prev = titles[key]
    const keep = prev?.status && (RANK[prev.status] || 0) >= (RANK[status] || 0)
    const meta = {}
    for (const f of ['title', 'poster_path', 'genre_ids', 'anime']) if (info[f] != null) meta[f] = info[f]
    const row = { ...(prev || blank(info)), ...meta, status: keep ? prev.status : status, rating: prev?.rating ?? rating ?? null, updated_at: now }
    titles[key] = row
    rows.push(row)
  }
  state = { ...state, titles }
  if (rows.length) enqueue({ t: 'bulk', rows })
  set(state)
  sync()
  return rows.length
}

/** Atualiza dados descritivos (gêneros etc.) sem mexer na data de alteração */
export function setMeta(key, fields) {
  const prev = state.titles[key]
  if (!prev) return
  const row = { ...prev, ...fields }
  state = { ...state, titles: { ...state.titles, [key]: row } }
  enqueue({ t: 'title', row })
  set(state)
  sync()
}

export function removeTitle(type, id) {
  const key = keyOf(type, id)
  const titles = { ...state.titles }
  delete titles[key]
  const episodes = { ...state.episodes }
  const hadEps = type === 'tv' && episodes[id]
  delete episodes[id]
  state = { ...state, titles, episodes }
  enqueue({ t: 'untitle', key })
  if (hadEps) enqueue({ t: 'clearEps', show_id: id })
  set(state)
  sync()
}

// ---------- Episódios ----------
/** items: [{season, episode, runtime}] ; on: marcar (true) ou desmarcar (false) */
export function setEpisodes(showInfo, items, on, { share = true } = {}) {
  if (!items.length) return
  const id = showInfo.tmdb_id
  const cur = { ...(state.episodes[id] || {}) }
  const now = new Date().toISOString()
  const changed = []
  for (const it of items) {
    const k = epKey(it.season, it.episode)
    if (on && !cur[k]) {
      cur[k] = { runtime: it.runtime || null, watched_at: now }
      changed.push({ ...it, watched_at: now })
    } else if (!on && cur[k]) {
      delete cur[k]
      changed.push(it)
    }
  }
  if (!changed.length) return
  state = { ...state, episodes: { ...state.episodes, [id]: cur } }
  enqueue({ t: 'eps', show_id: id, on, items: changed })
  if (on && share && state.groups[keyOf('tv', id)]) enqueue({ t: 'shareEps', show_id: id, items: changed })

  // Ajusta o status da série automaticamente
  const row = state.titles[keyOf('tv', id)]
  const count = Object.keys(cur).length
  const total = showInfo.total_episodes || row?.total_episodes
  let status = row?.status ?? null
  if (on && (!status || status === 'quero')) status = 'assistindo'
  if (on && total && count >= total) status = 'assistido'
  if (!on && status === 'assistido' && total && count < total) status = 'assistindo'
  if (!row || status !== row.status) {
    updateTitle({ ...showInfo, media_type: 'tv' }, { status })
    return
  }
  set(state)
  sync()
}

export const watchedSet = (id) => state.episodes[id] || {}

// ---------- Sincronização ----------
const isNetErr = (e) => typeof navigator !== 'undefined' && (navigator.onLine === false || /fetch|network/i.test(e?.message || ''))

async function flush() {
  while (state.outbox.length) {
    const op = state.outbox[0]
    let error
    if (op.t === 'bulk') {
      const base = (r) => ({ user_id: uid, key: r.key, media_type: r.media_type, tmdb_id: r.tmdb_id, title: r.title, poster_path: r.poster_path, status: r.status, favorite: r.favorite || false, rating: r.rating, notes: r.notes || '', runtime: r.runtime, total_episodes: r.total_episodes, updated_at: r.updated_at })
      for (let i = 0; i < op.rows.length && !error; i += 400) {
        const chunk = op.rows.slice(i, i + 400)
        ;({ error } = await supabase.from('user_titles').upsert(chunk.map((r) => (noExtraCols ? base(r) : { ...base(r), genre_ids: r.genre_ids ?? null, anime: r.anime ?? null }))))
        if (error && error.code === 'PGRST204') { noExtraCols = true; ({ error } = await supabase.from('user_titles').upsert(chunk.map(base))) }
      }
    } else if (op.t === 'fav' || op.t === 'unfav') {
      const r = op.t === 'fav'
        ? await supabase.from('favorite_people').upsert({ user_id: uid, kind: op.f.kind, ref: op.f.ref, name: op.f.name, photo: op.f.photo || null })
        : await supabase.from('favorite_people').delete().eq('user_id', uid).eq('kind', op.kind).eq('ref', op.ref)
      if (r.error && isNetErr(r.error)) error = r.error
      else if (r.error) console.warn('favoritos', r.error) // tabela ainda não criada: mantém só no aparelho
    } else if (op.t === 'shareEps' || op.t === 'shareMovie') {
      const r = op.t === 'shareEps'
        ? await supabase.rpc('share_episodes', { p_show: op.show_id, p_items: op.items.map(({ season, episode, runtime }) => ({ season, episode, runtime })) })
        : await supabase.rpc('share_movie', { p_tmdb: op.tmdb_id, p_runtime: op.runtime || null })
      // Compartilhar é "melhor esforço": só tenta de novo se for falta de internet
      if (r.error && isNetErr(r.error)) error = r.error
      else if (r.error) console.warn('share', r.error)
    } else if (op.t === 'title') {
      const { key, media_type, tmdb_id, title, poster_path, status, favorite, rating, notes, runtime, total_episodes, updated_at, genre_ids, anime } = op.row
      const base = { user_id: uid, key, media_type, tmdb_id, title, poster_path, status, favorite, rating, notes, runtime, total_episodes, updated_at }
      ;({ error } = await supabase.from('user_titles').upsert(noExtraCols ? base : { ...base, genre_ids: genre_ids ?? null, anime: anime ?? null }))
      // Banco ainda sem as colunas novas: envia sem elas
      if (error && error.code === 'PGRST204') {
        noExtraCols = true
        ;({ error } = await supabase.from('user_titles').upsert(base))
      }
    } else if (op.t === 'untitle') {
      ;({ error } = await supabase.from('user_titles').delete().eq('user_id', uid).eq('key', op.key))
    } else if (op.t === 'clearEps') {
      ;({ error } = await supabase.from('watched_episodes').delete().eq('user_id', uid).eq('show_id', op.show_id))
    } else if (op.t === 'eps') {
      if (op.on) {
        const rows = op.items.map((i) => ({
          user_id: uid, show_id: op.show_id, season: i.season, episode: i.episode, runtime: i.runtime || null, watched_at: i.watched_at,
        }))
        for (let i = 0; i < rows.length && !error; i += 500)
          ({ error } = await supabase.from('watched_episodes').upsert(rows.slice(i, i + 500)))
      } else {
        const bySeason = {}
        op.items.forEach((i) => (bySeason[i.season] ||= []).push(i.episode))
        for (const [s, eps] of Object.entries(bySeason)) {
          if (error) break
          ;({ error } = await supabase
            .from('watched_episodes').delete()
            .eq('user_id', uid).eq('show_id', op.show_id).eq('season', Number(s)).in('episode', eps))
        }
      }
    }
    if (error) throw error
    state = { ...state, outbox: state.outbox.slice(1) }
    persist()
  }
}

async function fetchAll(table) {
  const out = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from(table).select('*').eq('user_id', uid).range(from, from + 999)
    if (error) throw error
    out.push(...data)
    if (data.length < 1000) return out
  }
}

async function pull() {
  const [rows, eps] = await Promise.all([fetchAll('user_titles'), fetchAll('watched_episodes')])
  if (state.outbox.length) return // houve mudança local no meio; próxima sincronização resolve
  const titles = {}
  rows.forEach((r) => (titles[r.key] = { ...r, notes: r.notes || '' }))
  const episodes = {}
  eps.forEach((e) => ((episodes[e.show_id] ||= {})[epKey(e.season, e.episode)] = { runtime: e.runtime, watched_at: e.watched_at }))
  set({ ...state, titles, episodes, lastSync: new Date().toISOString() })
}

async function pullSocial() {
  const mine = await supabase.from('watch_group_members').select('group_id, watch_groups(id, media_type, tmdb_id, title)').eq('user_id', uid)
  if (mine.error) throw mine.error
  const keyByGid = {}
  const groups = {}
  for (const m of mine.data) {
    const g = m.watch_groups
    if (!g) continue
    const key = `${g.media_type}:${g.tmdb_id}`
    keyByGid[g.id] = key
    ;(groups[key] ||= { ids: [], members: [] }).ids.push(g.id)
  }
  const ids = Object.keys(keyByGid)
  let members = []
  if (ids.length) {
    const r = await supabase.from('watch_group_members').select('group_id, user_id').in('group_id', ids)
    if (r.error) throw r.error
    members = r.data
  }
  for (const m of members) {
    const g = groups[keyByGid[m.group_id]]
    if (m.user_id !== uid && !g.members.includes(m.user_id)) g.members.push(m.user_id)
  }
  const n = await supabase.from('notifications').select('*').eq('user_id', uid).order('created_at', { ascending: false }).limit(60)
  if (n.error) throw n.error
  const people = [...new Set([uid, ...members.map((m) => m.user_id), ...n.data.map((x) => x.actor_id).filter(Boolean)])]
  const p = await supabase.from('profiles').select('user_id, nickname').in('user_id', people)
  const names = {}
  ;(p.data || []).forEach((x) => (names[x.user_id] = x.nickname))
  if (!names[uid]) {
    const nick = (userMeta.name || (userMeta.email || '').split('@')[0] || 'Eu').split(' ')[0]
    const r = await supabase.from('profiles').upsert({ user_id: uid, nickname: nick })
    if (!r.error) names[uid] = nick
  }
  const f = await supabase.from('favorite_people').select('kind, ref, name, photo').eq('user_id', uid)
  const favs = f.error ? state.favs : Object.fromEntries(f.data.map((x) => [`${x.kind}:${x.ref}`, x]))
  set({ ...state, groups, notifs: n.data, names, favs: state.outbox.some((o) => o.t === 'fav' || o.t === 'unfav') ? state.favs : favs })
}

export const displayName = (id) => state.names[id] || 'Alguém'

/** Favoritar pessoa: kind 'person' (ator/diretor, ref = id do TMDB) ou 'dubber' (ref = página da Dublagem Wiki) */
export function toggleFav(f) {
  const k = `${f.kind}:${f.ref}`
  const favs = { ...state.favs }
  if (favs[k]) { delete favs[k]; state = { ...state, favs }; enqueue({ t: 'unfav', kind: f.kind, ref: String(f.ref) }) }
  else { favs[k] = { ...f, ref: String(f.ref) }; state = { ...state, favs }; enqueue({ t: 'fav', f: favs[k] }) }
  set(state)
  sync()
  return !!favs[k]
}
export const useFav = (kind, ref) => useStore((s) => !!s.favs?.[`${kind}:${ref}`])
export const useGroup = (key) => useStore((s) => s.groups[key])
export const useUnread = () => useStore((s) => s.notifs.filter((n) => !n.read_at).length)

export async function setNickname(nickname) {
  const nick = nickname.trim().slice(0, 30)
  if (!nick) return
  const { error } = await supabase.from('profiles').upsert({ user_id: uid, nickname: nick, updated_at: new Date().toISOString() })
  if (error) throw error
  set({ ...state, names: { ...state.names, [uid]: nick } })
}

export async function createInvite(info) {
  const { data, error } = await supabase.rpc('create_group', {
    p_media: info.media_type, p_tmdb: info.tmdb_id, p_title: info.title, p_poster: info.poster_path || null, p_total: info.total_episodes || null,
  })
  if (error) throw error
  await pullSocial().catch(() => {})
  return data
}

export async function acceptInvite(gid) {
  const { data, error } = await supabase.rpc('join_group', { gid })
  if (error) throw error
  const g = data
  const row = state.titles[keyOf(g.media_type, g.tmdb_id)]
  if (!row?.status) updateTitle({ media_type: g.media_type, tmdb_id: g.tmdb_id, title: g.title, poster_path: g.poster_path, total_episodes: g.total_episodes }, { status: g.media_type === 'tv' ? 'assistindo' : 'quero' })
  await pullSocial().catch(() => {})
  return g
}

export async function leaveGroup(key) {
  const g = state.groups[key]
  if (!g) return
  const { error } = await supabase.from('watch_group_members').delete().eq('user_id', uid).in('group_id', g.ids)
  if (error) throw error
  await pullSocial().catch(() => {})
}

export async function markNotifsRead() {
  if (!state.notifs.some((n) => !n.read_at)) return
  const now = new Date().toISOString()
  set({ ...state, notifs: state.notifs.map((n) => ({ ...n, read_at: n.read_at || now })) }, { save: true })
  await supabase.from('notifications').update({ read_at: now }).eq('user_id', uid).is('read_at', null)
}

/** Episódios que os outros membros do grupo já viram: { userId: Set('s-e') } */
export async function fetchGroupProgress(showId, memberIds) {
  if (!memberIds?.length) return {}
  const out = {}
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('watched_episodes').select('user_id, season, episode')
      .eq('show_id', showId).in('user_id', memberIds).range(from, from + 999)
    if (error) throw error
    data.forEach((e) => (out[e.user_id] ||= new Set()).add(epKey(e.season, e.episode)))
    if (data.length < 1000) return out
  }
}

let backfilled = 0
async function backfillGenres() {
  if (noExtraCols || backfilled >= 15) return
  const { details } = await import('./tmdb')
  const { isAnime } = await import('./tmdb')
  const todo = Object.values(state.titles).filter((t) => !t.genre_ids && (t.status === 'assistido' || t.status === 'assistindo' || t.rating)).slice(0, 15 - backfilled)
  for (const t of todo) {
    backfilled++
    try {
      const d = await details(t.media_type, t.tmdb_id)
      setMeta(t.key, { genre_ids: (d.genres || []).map((g) => g.id), anime: isAnime(d) })
    } catch { /* sem internet: tenta na próxima */ }
  }
}

export async function sync() {
  if (!uid || !supabase || syncing) return
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    syncStatus = 'offline'
    emit()
    return
  }
  syncing = true
  syncStatus = 'syncing'
  emit()
  try {
    await flush()
    await pull()
    await pullSocial().catch((e) => console.warn('social', e))
    backfillGenres()
    syncStatus = state.outbox.length ? 'syncing' : 'idle'
  } catch (e) {
    console.warn('sync', e)
    syncStatus = navigator.onLine === false ? 'offline' : 'error'
  } finally {
    syncing = false
    emit()
    if (state.outbox.length && syncStatus === 'syncing') setTimeout(sync, 300)
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => sync())
  window.addEventListener('offline', () => ((syncStatus = 'offline'), emit()))
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && sync())
  setInterval(() => document.visibilityState === 'visible' && sync(), 60000)
}
