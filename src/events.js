// Campanhas (ex.: Semana do Cinema): cadastradas na tabela app_events do Supabase pelo dono do app.
// O app mostra um cartão no Início 7 dias antes e durante, uma fileira própria durante e uma linha no quadro dos cinemas.
import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { getSetting, setSetting } from './store'
import { todayBR } from './releases'

const K = 'poscredito:eventos'
const BEFORE = 7
let mem = null
let inflight = null

function cached() {
  if (mem) return mem
  try { mem = JSON.parse(localStorage.getItem(K) || 'null') } catch { mem = null }
  return mem
}
async function refresh() {
  if (!supabase) return
  const since = new Date(Date.now() - 3 * 3600e3 - 2 * 864e5).toISOString().slice(0, 10)
  const { data, error } = await supabase.from('app_events').select('id, title, starts, ends, price, note, url, cinema').eq('active', true).gte('ends', since).order('starts')
  if (error) { mem = { at: Date.now(), list: cached()?.list || [] }; return } // tabela ainda não criada: segue sem campanhas
  mem = { at: Date.now(), list: data }
  try { localStorage.setItem(K, JSON.stringify(mem)) } catch { /* ignora */ }
}

const days = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5)
/** Todas as campanhas guardadas no aparelho (para o calendário) */
export const allEvents = () => cached()?.list || []
/** A campanha da vez: { ev, live (acontecendo), soon (começa em até 7 dias), daysLeft } ou null */
export function currentEvent(list = cached()?.list || []) {
  const today = todayBR()
  for (const ev of list) {
    if (ev.ends < today) continue
    if (ev.starts <= today) return { ev, live: true, soon: false, daysLeft: days(today, ev.ends) }
    if (days(today, ev.starts) <= BEFORE) return { ev, live: false, soon: true, daysUntil: days(today, ev.starts) }
  }
  return null
}

export function useEvent() {
  const [, tick] = useState(0)
  useEffect(() => {
    const c = cached()
    if (c && Date.now() - c.at < 6 * 3600e3) return
    inflight ||= refresh().finally(() => { inflight = null })
    inflight.then(() => tick((x) => x + 1))
  }, [])
  return currentEvent()
}

// Esconder (por campanha): 'card' = cartão, 'row' = fileira
export const isHidden = (ev, what) => (getSetting('eventosOcultos') || []).includes(`${ev.id}:${what}`)
export function hide(ev, what) {
  const cur = getSetting('eventosOcultos') || []
  setSetting('eventosOcultos', [...cur.filter((x) => !x.startsWith(ev.id) || x !== `${ev.id}:${what}`), `${ev.id}:${what}`].slice(-20))
}

export const fmtDay = (iso) => new Date(iso + 'T12:00').toLocaleDateString('pt-BR', { day: 'numeric', month: 'numeric' })
export const span = (ev) => `${fmtDay(ev.starts)} a ${fmtDay(ev.ends)}`
