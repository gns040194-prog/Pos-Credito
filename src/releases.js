// Lançamentos: sabe se um título ainda vai estrear ("Em breve") ou está nos cinemas agora.
// Busca a data de estreia no Brasil só quando precisa e guarda no aparelho (S.U.B.L.U.: leve).
import { useEffect, useState } from 'react'
import { tmdb } from './tmdb'
import { getCity, chains } from './cinemas'

const K = 'poscredito:lanc:v1'
const DAY = 864e5
const CINEMA_DAYS = 60
const PRE_DAYS = 7 // pré-estreia: filmes liberam o "Já vi" até 7 dias antes
let cache = null
const load = () => { if (!cache) try { cache = JSON.parse(localStorage.getItem(K) || '{}') } catch { cache = {} } return cache }
let saveT = 0
const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(K, JSON.stringify(cache)) } catch { /* cheio */ } }, 400) }

export const todayBR = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10)
const daysFrom = (iso) => (new Date(iso + 'T12:00').getTime() - Date.now()) / DAY
const SOON_TV = ['Planned', 'In Production', 'Post Production', 'Rumored']
const SEEN = ['assistido', 'assistindo', 'abandonei']

// ---------- busca (fila com no máximo 3 ao mesmo tempo) ----------
const listeners = new Map()
const queue = []
const pending = new Set()
let running = 0
function emit(key) { listeners.get(key)?.forEach((f) => f()) }
function pump() {
  while (running < 3 && queue.length) {
    const job = queue.shift()
    running++
    job().finally(() => { running--; pump() })
  }
}
function request(key, fn) {
  if (pending.has(key)) return
  pending.add(key)
  queue.push(async () => {
    try { await fn() } catch { /* sem internet: tenta de novo outra hora */ }
    pending.delete(key)
    emit(key)
  })
  pump()
}

async function fetchInfo(type, id) {
  if (type === 'tv') {
    const d = await tmdb(`/tv/${id}`)
    return { d: d.first_air_date || null, st: d.status || null }
  }
  const d = await tmdb(`/movie/${id}`, { append_to_response: 'release_dates' })
  const br = d.release_dates?.results?.find((r) => r.iso_3166_1 === 'BR')?.release_dates || []
  const th = br.find((r) => r.type === 3) || br.find((r) => r.type === 2)
  const any = th || br.find((r) => r.type === 4) || br[0]
  return { d: any?.release_date?.slice(0, 10) || d.release_date || null, th: !!th, t: d.title, o: d.original_title }
}

// a informação ainda vale? perto da estreia confere todo dia; longe, uma vez por mês
function fresh(e) {
  if (!e) return false
  const age = Date.now() - e.at
  if (!e.d) return age < DAY
  const diff = daysFrom(e.d)
  return age < (diff > -CINEMA_DAYS - 10 && diff < 120 ? DAY : 30 * DAY)
}

/** Fase do título: 'soon' (ainda não estreou), 'cinema' (nos cinemas agora) ou null. Também devolve a data. */
export function useRelease(type, id, it = {}) {
  const key = `${type}:${id}`
  const [, tick] = useState(0)
  const c = load()
  const e = c[key]
  const today = todayBR()
  const hint = it.release_date || it.first_air_date || null
  const seen = SEEN.includes(it.status)

  // precisa buscar? títulos já vistos não; datas antigas do catálogo também não
  let need = !seen && id != null && !fresh(e)
  if (need && hint && !e) {
    if (type === 'tv' || hint > today) need = false // catálogo já diz que é futuro (ou série já no ar)
    else if (daysFrom(hint) < -CINEMA_DAYS - 10) need = false // lançou há muito tempo
  }

  const city = type === 'movie' ? getCity() : null
  useEffect(() => {
    const f = () => tick((x) => x + 1)
    const set = listeners.get(key) || new Set()
    set.add(f); listeners.set(key, set)
    return () => { set.delete(f) }
  }, [key])
  useEffect(() => {
    if (need) request(key, async () => { cache[key] = { ...(await fetchInfo(type, id)), at: Date.now() }; save() })
  }, [key, need]) // eslint-disable-line react-hooks/exhaustive-deps

  if (seen) return { phase: null, date: null, known: true }
  const info = e ? (e.d || !hint ? e : { ...e, d: hint }) : hint ? { d: hint, th: null } : null
  if (!info) return { phase: null, date: null, known: false }
  const d = info.d
  if (type === 'tv') {
    if (d ? d > today : SOON_TV.includes(info.st)) return { phase: 'soon', date: d, known: true }
    return { phase: null, date: d, known: true }
  }
  if (!d || d > today) return { phase: 'soon', date: d, known: true, early: !!d && daysFrom(d) <= PRE_DAYS }
  // nos cinemas: estreou nos cinemas do Brasil há até 60 dias
  if (!e?.th || -daysFrom(d) > CINEMA_DAYS) return { phase: null, date: d, known: true }
  if (!city) return { phase: 'cinema', date: d, known: true }
  // com cidade escolhida: só se estiver passando lá (Ingresso.com), conferido a cada 6 h
  const cc = e.c
  if (!cc || cc.city !== city.id || Date.now() - cc.at > 6 * 3600e3) {
    request(key + ':cine', async () => {
      const r = await chains(city.id, { id, title: e.t, original_title: e.o })
      cache[key] = { ...cache[key], c: { city: city.id, ok: !!(r?.encontrado && r.redes?.length), at: Date.now() } }
      save()
      emit(key)
    })
    return { phase: null, date: d, known: true }
  }
  return { phase: cc.ok ? 'cinema' : null, date: d, known: true }
}

/** Situação a partir dos detalhes completos do TMDB (página do filme/série):
 *  { soon: ainda não estreou, early: filme em semana de pré-estreia (já pode marcar "Já vi"), date } */
export function releaseState(type, d) {
  if (!d) return { soon: false, early: false, date: null }
  const today = todayBR()
  if (type === 'tv') return { soon: d.first_air_date ? d.first_air_date > today : SOON_TV.includes(d.status), early: false, date: d.first_air_date || null }
  const br = d.release_dates?.results?.find((r) => r.iso_3166_1 === 'BR')?.release_dates || []
  const first = br.map((r) => r.release_date?.slice(0, 10)).filter(Boolean).sort()[0]
  const date = first || d.release_date || null
  const soon = !date || date > today
  return { soon, early: soon && !!date && daysFrom(date) <= PRE_DAYS, date }
}

const MES = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ']
/** "16 DEZ" (ou "DEZ 2027" se for em outro ano) */
export function ribbonDate(iso) {
  if (!iso) return null
  const [y, m, d] = iso.split('-').map(Number)
  return y === new Date().getFullYear() || daysFrom(iso) < 200 ? `${d} ${MES[m - 1]}` : `${MES[m - 1]} ${y}`
}

/** Data de estreia no Brasil (com cache): { d: 'AAAA-MM-DD' | null, th: estreia nos cinemas?, st } */
export async function releaseInfo(type, id) {
  const key = `${type}:${id}`
  const c = load()
  if (fresh(c[key])) return c[key]
  try { c[key] = { ...(await fetchInfo(type, id)), at: Date.now() }; save() } catch { /* sem internet: usa o que tiver */ }
  return c[key] || null
}
