// Armazenamento local-first: tudo é salvo no aparelho na hora e
// sincronizado com o Supabase quando houver internet.
import { useSyncExternalStore } from 'react'
import { supabase } from './supabase'

const empty = () => ({ titles: {}, episodes: {}, outbox: [], lastSync: null })
let uid = null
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

export function loadUser(userId) {
  uid = userId
  try {
    state = { ...empty(), ...JSON.parse(localStorage.getItem(storageKey()) || '{}') }
  } catch {
    state = empty()
  }
  emit()
  sync()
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
export function updateTitle(info, patch) {
  const key = keyOf(info.media_type, info.tmdb_id)
  const prev = state.titles[key] || blank(info)
  const meta = {}
  for (const f of ['title', 'poster_path', 'runtime', 'total_episodes']) if (info[f] != null) meta[f] = info[f]
  const row = { ...prev, ...meta, ...patch, updated_at: new Date().toISOString() }
  const titles = { ...state.titles, [key]: row }
  state = { ...state, titles }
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
export function setEpisodes(showInfo, items, on) {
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
async function flush() {
  while (state.outbox.length) {
    const op = state.outbox[0]
    let error
    if (op.t === 'title') {
      const { key, media_type, tmdb_id, title, poster_path, status, favorite, rating, notes, runtime, total_episodes, updated_at } = op.row
      ;({ error } = await supabase.from('user_titles').upsert({
        user_id: uid, key, media_type, tmdb_id, title, poster_path, status, favorite, rating, notes, runtime, total_episodes, updated_at,
      }))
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
}
