// Armazenamento local-first: tudo é salvo no aparelho na hora e
// sincronizado com o Supabase quando houver internet.
import { useSyncExternalStore } from 'react'
import { supabase } from './supabase'

const empty = () => ({ titles: {}, episodes: {}, outbox: [], lastSync: null, groups: {}, notifs: [], names: {}, profiles: {}, favs: {}, lists: {}, listItems: {}, sceneVotes: {} })
let uid = null
let guest = false // sem conta: tudo fica só neste aparelho, sem enviar nada
let userMeta = {}
let noHalf = false
const missingCols = new Set() // colunas que o banco ainda não tem
const EXTRA_COLS = ['genre_ids', 'anime', 'rewatch_count', 'watched_at', 'year']
const extras = (r) => { const o = {}; for (const c of EXTRA_COLS) if (!missingCols.has(c)) o[c] = c === 'rewatch_count' ? r[c] || 0 : r[c] ?? null; return o }
const missingFrom = (e) => (e?.message?.match(/'([a-z_]+)' column/) || [])[1]
let state = empty()
let syncing = false
let syncStatus = 'idle' // idle | syncing | offline | error
const listeners = new Set()

export const GUEST_KEY = 'poscredito:visitante'
const storageKey = () => (guest ? GUEST_KEY : `poscredito:${uid}`)
const canSave = () => !!uid || guest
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
  guest = false
  uid = user.id
  userMeta = { email: user.email, name: user.user_metadata?.full_name || user.user_metadata?.name, created: user.created_at }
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
  guest = false
  state = empty()
  emit()
}
/** Sem conta: o que a pessoa marca fica guardado só neste aparelho até ela criar a conta */
export function loadGuest() {
  uid = null
  guest = true
  try {
    state = { ...empty(), ...JSON.parse(localStorage.getItem(GUEST_KEY) || '{}'), outbox: [] }
  } catch {
    state = empty()
  }
  emit()
}

export const subscribe = (l) => (listeners.add(l), () => listeners.delete(l))
export const useStore = (sel) => useSyncExternalStore(subscribe, () => sel(state))
export const useSyncStatus = () => useSyncExternalStore(subscribe, () => syncStatus)
export const getState = () => state
export const myId = () => uid
/** Dias desde que a conta foi criada */
export const accountDays = () => (userMeta.created ? (Date.now() - new Date(userMeta.created).getTime()) / 864e5 : 0)

const keyOf = (type, id) => `${type}:${id}`
const epKey = (s, e) => `${s}-${e}`

function enqueue(op) {
  if (!uid) return // sem conta: nada vai para o servidor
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
  if (!canSave()) return false
  const key = keyOf(info.media_type, info.tmdb_id)
  const prev = state.titles[key] || blank(info)
  const meta = {}
  for (const f of ['title', 'poster_path', 'runtime', 'total_episodes', 'genre_ids', 'anime']) if (info[f] != null) meta[f] = info[f]
  if (!prev.year && info.media_type === 'movie' && info.release_date) meta.year = Number(info.release_date.slice(0, 4)) || undefined
  const now = new Date().toISOString()
  const row = { ...prev, ...meta, ...patch, updated_at: now }
  if (patch.status === 'assistido' && prev.status !== 'assistido') row.watched_at = now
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
  if (!canSave()) return false
  const RANK = { quero: 1, abandonei: 2, assistindo: 2, assistido: 3 }
  const titles = { ...state.titles }
  const rows = []
  const now = new Date().toISOString()
  for (const { info, status, rating, date, favorite } of list) {
    const key = keyOf(info.media_type, info.tmdb_id)
    const prev = titles[key]
    const keep = prev?.status && (RANK[prev.status] || 0) >= (RANK[status] || 0)
    const meta = {}
    for (const f of ['title', 'poster_path', 'genre_ids', 'anime']) if (info[f] != null) meta[f] = info[f]
    if (!prev?.year && info.media_type === 'movie' && info.release_date) meta.year = Number(info.release_date.slice(0, 4)) || undefined
    const row = { ...(prev || blank(info)), ...meta, status: keep ? prev.status : status, rating: prev?.rating ?? rating ?? null, favorite: !!(prev?.favorite || favorite), updated_at: now }
    if (row.status === 'assistido' && !row.watched_at) row.watched_at = date || null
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
  if (!canSave()) return false
  if (!items.length) return
  const id = showInfo.tmdb_id
  const cur = { ...(state.episodes[id] || {}) }
  const now = new Date().toISOString()
  const changed = []
  for (const it of items) {
    const k = epKey(it.season, it.episode)
    if (on && !cur[k]) {
      const at = it.watched_at || now
      cur[k] = { runtime: it.runtime || null, watched_at: at }
      changed.push({ ...it, watched_at: at })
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
    if (op.t === 'settings') {
      const r = await supabase.from('user_settings').upsert({ user_id: uid, settings: settingsNow(), updated_at: new Date().toISOString() })
      if (r.error && isNetErr(r.error)) error = r.error
      else if (r.error) console.warn('configurações', r.error) // tabela ainda não criada: fica no aparelho
    } else if (op.t === 'list' || op.t === 'unlist' || op.t === 'listAdd' || op.t === 'listRemove') {
      const r = op.t === 'list' ? await supabase.from('user_lists').upsert({ ...op.l, user_id: uid })
        : op.t === 'unlist' ? await supabase.from('user_lists').delete().eq('user_id', uid).eq('id', op.id)
        : op.t === 'listAdd' ? await supabase.from('user_list_items').upsert({ ...op.it, user_id: uid })
        : await supabase.from('user_list_items').delete().eq('user_id', uid).eq('list_id', op.list_id).eq('media_type', op.media_type).eq('tmdb_id', op.tmdb_id)
      if (r.error && isNetErr(r.error)) error = r.error
      else if (r.error) console.warn('listas', r.error) // tabela ainda não criada: fica no aparelho
    } else if (op.t === 'bulk') {
      const base = (r) => ({ user_id: uid, key: r.key, media_type: r.media_type, tmdb_id: r.tmdb_id, title: r.title, poster_path: r.poster_path, status: r.status, favorite: r.favorite || false, rating: noHalf && r.rating ? Math.round(r.rating) : r.rating, notes: r.notes || '', runtime: r.runtime, total_episodes: r.total_episodes, updated_at: r.updated_at })
      for (let i = 0; i < op.rows.length && !error; i += 400) {
        const chunk = op.rows.slice(i, i + 400)
        for (let tries = 0; tries < 6; tries++) {
          ;({ error } = await supabase.from('user_titles').upsert(chunk.map((r) => ({ ...base(r), ...extras(r) }))))
          const col = error?.code === 'PGRST204' && missingFrom(error)
          if (col && !missingCols.has(col)) { missingCols.add(col); continue }
          if (error?.code === 'PGRST204' && missingCols.size < EXTRA_COLS.length) { EXTRA_COLS.forEach((c) => missingCols.add(c)); continue }
          if (error?.code === '22P02' && !noHalf) { noHalf = true; continue }
          break
        }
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
      const { key, media_type, tmdb_id, title, poster_path, status, favorite, rating, notes, runtime, total_episodes, updated_at, genre_ids, anime, rewatch_count } = op.row
      const base = { user_id: uid, key, media_type, tmdb_id, title, poster_path, status, favorite, rating: noHalf && rating ? Math.round(rating) : rating, notes, runtime, total_episodes, updated_at }
      // tenta enviar; se o banco não tiver alguma coluna nova, tira só ela e tenta de novo
      for (let tries = 0; tries < 6; tries++) {
        ;({ error } = await supabase.from('user_titles').upsert({ ...base, ...extras(op.row) }))
        const col = error?.code === 'PGRST204' && missingFrom(error)
        if (col && !missingCols.has(col)) { missingCols.add(col); continue }
        if (error?.code === 'PGRST204' && missingCols.size < EXTRA_COLS.length) { EXTRA_COLS.forEach((c) => missingCols.add(c)); continue }
        if (error?.code === '22P02' && /smallint/i.test(error.message || '') && !noHalf) { noHalf = true; base.rating = rating ? Math.round(rating) : rating; continue }
        break
      }
    } else if (op.t === 'scene') {
      // voto de cena pós-créditos dado sem conta, enviado depois do cadastro (melhor esforço)
      const r = await supabase.from('scene_votes').upsert({ user_id: uid, media_type: op.media_type, tmdb_id: op.tmdb_id, has_scene: op.n > 0, scenes: op.n > 0 ? op.n : 0 })
      if (r.error && isNetErr(r.error)) error = r.error
      else if (r.error) console.warn('cena', r.error)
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
  if (state.outbox.length) return false // houve mudança local no meio; próxima sincronização resolve
  const titles = {}
  rows.forEach((r) => (titles[r.key] = { ...r, notes: r.notes || '' }))
  const episodes = {}
  eps.forEach((e) => ((episodes[e.show_id] ||= {})[epKey(e.season, e.episode)] = { runtime: e.runtime, watched_at: e.watched_at }))
  set({ ...state, titles, episodes, lastSync: new Date().toISOString() })
  return true
}

// ---------- Do aparelho para a conta ----------
const RANK = { quero: 1, abandonei: 2, assistindo: 2, assistido: 3 }
/** Depois de entrar (e de trazer o que já estava na conta): junta o que foi marcado sem conta neste aparelho.
 *  Nunca rebaixa: se a conta já tem "Já vi", um "Quero assistir" do aparelho não muda nada. */
function adoptGuest() {
  let g = null
  try { g = JSON.parse(localStorage.getItem(GUEST_KEY) || 'null') } catch { /* ignora */ }
  if (!g) return
  const now = new Date().toISOString()
  const titles = { ...state.titles }
  const rows = []
  for (const [key, t] of Object.entries(g.titles || {})) {
    if (!t?.key || (!t.status && !t.favorite && t.rating == null)) continue
    const prev = titles[key]
    if (!prev) { const row = { ...t, updated_at: now }; titles[key] = row; rows.push(row); continue }
    const status = (RANK[prev.status] || 0) >= (RANK[t.status] || 0) ? prev.status : t.status
    const row = { ...prev, status, rating: prev.rating ?? t.rating ?? null, favorite: !!(prev.favorite || t.favorite), watched_at: prev.watched_at || t.watched_at || null, notes: prev.notes || t.notes || '' }
    if (row.status !== prev.status || row.rating !== (prev.rating ?? null) || row.favorite !== !!prev.favorite || row.notes !== (prev.notes || '')) {
      row.updated_at = now
      titles[key] = row
      rows.push(row)
    }
  }
  if (rows.length) enqueue({ t: 'bulk', rows })
  const episodes = { ...state.episodes }
  for (const [show, eps] of Object.entries(g.episodes || {})) {
    const cur = { ...(episodes[show] || {}) }
    const items = []
    for (const [k, v] of Object.entries(eps || {})) {
      if (cur[k]) continue
      const [season, episode] = k.split('-').map(Number)
      if (!Number.isFinite(season) || !Number.isFinite(episode)) continue
      cur[k] = { runtime: v?.runtime || null, watched_at: v?.watched_at || now }
      items.push({ season, episode, runtime: cur[k].runtime, watched_at: cur[k].watched_at })
    }
    if (items.length) { episodes[show] = cur; enqueue({ t: 'eps', show_id: Number(show), on: true, items }) }
  }
  const favs = { ...state.favs }
  for (const [k, f] of Object.entries(g.favs || {})) if (!favs[k] && f?.kind) { favs[k] = f; enqueue({ t: 'fav', f }) }
  const lists = { ...state.lists }
  const listItems = { ...state.listItems }
  const byName = Object.fromEntries(Object.values(lists).map((l) => [String(l.name).trim().toLowerCase(), l.id]))
  for (const [gid, l] of Object.entries(g.lists || {})) {
    const name = String(l?.name || '').trim()
    if (!name) continue
    let id = byName[name.toLowerCase()] // lista com o mesmo nome: junta nela em vez de duplicar
    if (!id) {
      id = l.id || gid
      lists[id] = { ...l, id, position: Object.keys(lists).length }
      listItems[id] = {}
      byName[name.toLowerCase()] = id
      enqueue({ t: 'list', l: { id, name: lists[id].name, emoji: lists[id].emoji ?? null, position: lists[id].position } })
    }
    const cur = { ...(listItems[id] || {}) }
    for (const [k, it] of Object.entries(g.listItems?.[gid] || {})) {
      if (cur[k] || !it?.tmdb_id) continue
      cur[k] = { ...it, list_id: id }
      enqueue({ t: 'listAdd', it: cur[k] })
    }
    listItems[id] = cur
  }
  for (const [k, n] of Object.entries(g.sceneVotes || {})) {
    const [media_type, tmdb_id] = k.split(':')
    if (media_type && Number(tmdb_id) && Number.isInteger(n)) enqueue({ t: 'scene', media_type, tmdb_id: Number(tmdb_id), n })
  }
  state = { ...state, titles, episodes, favs, lists, listItems }
  persist()
  try { localStorage.removeItem(GUEST_KEY) } catch { /* ignora */ }
  emit()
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
  const p = await selectProfiles(people)
  const names = {}
  const profiles = {}
  ;(p.data || []).forEach((x) => { names[x.user_id] = x.nickname; profiles[x.user_id] = perfilDe(x) })
  if (!names[uid]) {
    const nick = (userMeta.name || (userMeta.email || '').split('@')[0] || 'Eu').split(' ')[0]
    const r = await supabase.from('profiles').upsert({ user_id: uid, nickname: nick })
    if (!r.error) names[uid] = nick
  }
  let L = await supabase.from('user_lists').select(listCols ? 'id, name, emoji, position, created_at, share_token' : 'id, name, emoji, position, created_at').eq('user_id', uid)
  if (L.error && listCols && (L.error.code === '42703' || /column/.test(L.error.message || ''))) { listCols = false; L = await supabase.from('user_lists').select('id, name, emoji, position, created_at').eq('user_id', uid) }
  const LI = L.error ? { error: true } : await supabase.from('user_list_items').select('list_id, media_type, tmdb_id, title, poster_path, added_at').eq('user_id', uid)
  const pendingLists = state.outbox.some((o) => ['list', 'unlist', 'listAdd', 'listRemove'].includes(o.t))
  if (!L.error && !LI.error && !pendingLists) {
    const lists = Object.fromEntries(L.data.map((l) => [l.id, l]))
    const listItems = {}
    for (const it of LI.data) (listItems[it.list_id] ||= {})[`${it.media_type}:${it.tmdb_id}`] = it
    state = { ...state, lists, listItems }
  }
  const S = await supabase.from('user_settings').select('settings, updated_at').eq('user_id', uid).maybeSingle()
  if (!S.error && !state.outbox.some((o) => o.t === 'settings')) {
    const local = settingsNow()
    if (S.data && new Date(S.data.updated_at).getTime() > (local.at || 0)) applyRemoteSettings(S.data.settings, new Date(S.data.updated_at).getTime())
    else if (!S.data && Object.keys(local).some((k) => k !== 'at')) { enqueue({ t: 'settings' }); persist() } // primeira vez: envia o que já está no aparelho
    else if (S.data && (local.at || 0) > new Date(S.data.updated_at).getTime()) {
      // mudou aqui depois da conta (ex.: Não curto marcado sem conta): junta com a conta, sem perder o Não curto de outros aparelhos, e envia
      const remote = S.data.settings || {}
      const mine = local.naoCurto || []
      const seen = new Set(mine.map((x) => x.k))
      const naoCurto = [...mine, ...(remote.naoCurto || []).filter((x) => !seen.has(x.k))].slice(0, 500)
      applyRemoteSettings({ ...remote, ...local, naoCurto }, local.at)
      enqueue({ t: 'settings' })
      persist()
    }
  }
  const f = await supabase.from('favorite_people').select('kind, ref, name, photo').eq('user_id', uid)
  const favs = f.error ? state.favs : Object.fromEntries(f.data.map((x) => [`${x.kind}:${x.ref}`, x]))
  set({ ...state, groups, notifs: n.data, names: { ...state.names, ...names }, profiles: { ...state.profiles, ...profiles }, perfilCols, favs: state.outbox.some((o) => o.t === 'fav' || o.t === 'unfav') ? state.favs : favs })
}

export const displayName = (id) => state.names[id] || 'Alguém'

/** Favoritar pessoa: kind 'person' (ator/diretor, ref = id do TMDB) ou 'dubber' (ref = página da Dublagem Wiki) */
export function toggleFav(f) {
  if (!canSave()) return false
  const k = `${f.kind}:${f.ref}`
  const favs = { ...state.favs }
  if (favs[k]) { delete favs[k]; state = { ...state, favs }; enqueue({ t: 'unfav', kind: f.kind, ref: String(f.ref) }) }
  else { favs[k] = { ...f, ref: String(f.ref) }; state = { ...state, favs }; enqueue({ t: 'fav', f: favs[k] }) }
  set(state)
  sync()
  return !!favs[k]
}
// ---------- Configurações sincronizadas (cidade, Início, spoiler) ----------
const K_SET = 'poscredito:config'
const OLD_KEYS = { cidade: 'poscredito:cidade', inicio: 'poscredito:inicio', spoiler: 'poscredito:spoiler' }
function settingsNow() {
  let s = null
  try { s = JSON.parse(localStorage.getItem(K_SET) || 'null') } catch { /* ignora */ }
  if (!s) {
    // migra o que estava salvo só no aparelho
    s = { at: 0 }
    try {
      const c = localStorage.getItem(OLD_KEYS.cidade); if (c) s.cidade = JSON.parse(c)
      const i = localStorage.getItem(OLD_KEYS.inicio); if (i) s.inicio = JSON.parse(i)
      const sp = localStorage.getItem(OLD_KEYS.spoiler); if (sp != null) s.spoiler = sp !== '0'
      localStorage.setItem(K_SET, JSON.stringify(s))
    } catch { /* ignora */ }
  }
  return s
}
function applyRemoteSettings(remote, at) {
  try { localStorage.setItem(K_SET, JSON.stringify({ ...remote, at })) } catch { /* ignora */ }
  ;['poscredito:cidade', 'poscredito:inicio', 'poscredito:spoiler', 'poscredito:naoCurto', 'poscredito:avisos'].forEach((e) => window.dispatchEvent(new Event(e)))
}
export function getSetting(key) { return settingsNow()[key] }
export function setSetting(key, value) {
  const s = { ...settingsNow(), [key]: value, at: Date.now() }
  try { localStorage.setItem(K_SET, JSON.stringify(s)) } catch { /* ignora */ }
  if (uid) {
    if (!state.outbox.some((o) => o.t === 'settings')) enqueue({ t: 'settings' })
    persist(); sync()
  }
}

// ---------- Listas personalizadas ----------
const newId = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16) }))
export function createList(name, emoji = null) {
  if (!canSave()) return false
  const l = { id: newId(), name: name.trim().slice(0, 40), emoji, position: Object.keys(state.lists || {}).length, created_at: new Date().toISOString() }
  state = { ...state, lists: { ...state.lists, [l.id]: l }, listItems: { ...state.listItems, [l.id]: {} } }
  enqueue({ t: 'list', l: { id: l.id, name: l.name, emoji: l.emoji, position: l.position } })
  set(state); sync()
  return l.id
}
export function renameList(id, name, emoji) {
  const l = { ...state.lists[id], name: name.trim().slice(0, 40), emoji: emoji ?? state.lists[id].emoji }
  state = { ...state, lists: { ...state.lists, [id]: l } }
  enqueue({ t: 'list', l: { id, name: l.name, emoji: l.emoji, position: l.position } })
  set(state); sync()
}
export function deleteList(id) {
  const lists = { ...state.lists }; delete lists[id]
  const listItems = { ...state.listItems }; delete listItems[id]
  state = { ...state, lists, listItems }
  enqueue({ t: 'unlist', id })
  set(state); sync()
}
export function toggleInList(listId, it) {
  if (!canSave()) return false
  const k = `${it.media_type}:${it.tmdb_id}`
  const cur = { ...(state.listItems[listId] || {}) }
  const on = !cur[k]
  if (on) { cur[k] = { list_id: listId, ...it, added_at: new Date().toISOString() }; enqueue({ t: 'listAdd', it: cur[k] }) }
  else { delete cur[k]; enqueue({ t: 'listRemove', list_id: listId, media_type: it.media_type, tmdb_id: it.tmdb_id }) }
  state = { ...state, listItems: { ...state.listItems, [listId]: cur } }
  set(state); sync()
  return on
}

/** Guarda neste aparelho o código do link público da lista (quem gera e apaga é o servidor: share_list/unshare_list em supabase/listas.sql) */
export function setListShareToken(id, token) {
  if (!state.lists?.[id]) return
  state = { ...state, lists: { ...state.lists, [id]: { ...state.lists[id], share_token: token } } }
  set(state)
}

/** Sem conta: o voto de cena pós-créditos fica no aparelho e vai junto quando a conta for criada */
export function guestSceneVote(type, id, n) {
  if (!guest) return false
  state = { ...state, sceneVotes: { ...(state.sceneVotes || {}), [keyOf(type, id)]: n } }
  set(state)
  return true
}

export const useFav = (kind, ref) => useStore((s) => !!s.favs?.[`${kind}:${ref}`])
export const useGroup = (key) => useStore((s) => s.groups[key])
export const useUnread = () => useStore((s) => s.notifs.filter((n) => !n.read_at).length)

// Perfil: avatar (pronto ou foto), uma frase e o que está assistindo agora. Só a bolha e quem assiste junto veem.
const PERFIL = ['avatar', 'bio', 'watching_key', 'watching_title', 'watching_poster']
let perfilCols = true // o banco já tem as colunas do perfil novo (antes do script rodar, fica só o apelido)
let listCols = true // o banco já tem a coluna do link público da lista (antes de rodar supabase/listas.sql, as listas carregam sem ela)
const perfilDe = (x) => Object.fromEntries(PERFIL.map((c) => [c, x[c] ?? null]))
async function selectProfiles(ids) {
  if (perfilCols) {
    const r = await supabase.from('profiles').select(['user_id', 'nickname', ...PERFIL].join(', ')).in('user_id', ids)
    if (!r.error) return r
    if (r.error.code !== '42703' && !/column/.test(r.error.message || '')) return r
    perfilCols = false
  }
  return supabase.from('profiles').select('user_id, nickname').in('user_id', ids)
}
/** Busca o perfil de quem vai aparecer na tela (ex.: pessoas da bolha) */
export async function loadProfiles(ids) {
  const want = [...new Set(ids)].filter(Boolean)
  if (!uid || !want.length) return
  const { data, error } = await selectProfiles(want)
  if (error) throw error
  const names = { ...state.names }, profiles = { ...state.profiles }
  for (const x of data) { names[x.user_id] = x.nickname; profiles[x.user_id] = perfilDe(x) }
  set({ ...state, names, profiles, perfilCols })
}
export const useProfile = (id) => useStore((s) => s.profiles?.[id])
/** Salva apelido e perfil de uma vez: { nickname, avatar, bio, watching_key, watching_title, watching_poster } */
export async function saveProfile(fields) {
  const row = { user_id: uid, updated_at: new Date().toISOString() }
  if (fields.nickname !== undefined) { const nick = fields.nickname.trim().slice(0, 30); if (nick) row.nickname = nick }
  if (perfilCols) for (const c of PERFIL) if (fields[c] !== undefined) row[c] = c === 'bio' ? (fields.bio || '').trim().slice(0, 80) || null : fields[c] || null
  if (!row.nickname && !(perfilCols && PERFIL.some((c) => c in row))) return
  if (!row.nickname) row.nickname = state.names[uid] || 'Eu'
  const { error } = await supabase.from('profiles').upsert(row)
  if (error) throw error
  const mine = { ...(state.profiles[uid] || perfilDe({})) }
  for (const c of PERFIL) if (c in row) mine[c] = row[c]
  set({ ...state, names: { ...state.names, [uid]: row.nickname }, profiles: { ...state.profiles, [uid]: mine } })
}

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
// Completa aos poucos (até 40 por vez) os gêneros e o ano ("época") dos títulos que vieram sem essa informação
async function backfillGenres() {
  if (missingCols.has('genre_ids') || backfilled >= 40) return
  const { details, isAnime } = await import('./tmdb')
  const { eraYear } = await import('./era')
  const needYear = (t) => !t.year && !missingCols.has('year')
  const todo = Object.values(state.titles)
    .filter((t) => (!t.genre_ids && (t.status === 'assistido' || t.status === 'assistindo' || t.rating)) || needYear(t))
    .slice(0, 40 - backfilled)
  for (const t of todo) {
    backfilled++
    try {
      const d = await details(t.media_type, t.tmdb_id)
      const meta = { genre_ids: (d.genres || []).map((g) => g.id), anime: isAnime(d) }
      const y = eraYear(t.media_type, d)
      if (y && !missingCols.has('year')) meta.year = y
      setMeta(t.key, meta)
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
    if (await pull()) adoptGuest() // entrou agora vindo do modo sem conta: o que estava no aparelho vai para a conta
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
