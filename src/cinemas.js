// Cinemas (via função "cinemas" no Supabase, que consulta o Ingresso.com)
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config'

const FN = `${SUPABASE_URL}/functions/v1/cinemas`
const K_CITY = 'poscredito:cidade'
const mem = new Map()

async function call(params) {
  const u = new URL(FN)
  for (const [k, v] of Object.entries(params)) if (v) u.searchParams.set(k, v)
  const r = await fetch(u, { headers: { apikey: SUPABASE_ANON_KEY } })
  if (!r.ok) throw new Error('cinemas ' + r.status)
  return r.json()
}

export function getCity() {
  try { return JSON.parse(localStorage.getItem(K_CITY) || 'null') } catch { return null }
}
export function setCity(c) {
  try { localStorage.setItem(K_CITY, JSON.stringify(c)) } catch { /* ignora */ }
  window.dispatchEvent(new Event('poscredito:cidade'))
}

export async function cities() {
  const k = 'poscredito:cidades'
  try { const c = JSON.parse(localStorage.getItem(k) || 'null'); if (c && Date.now() - c.at < 7 * 864e5) return c.v } catch { /* ignora */ }
  const v = await call({ acao: 'cidades' })
  try { localStorage.setItem(k, JSON.stringify({ at: Date.now(), v })) } catch { /* ignora */ }
  return v
}

/** Redes que passam o filme na cidade: { encontrado, data, redes: [{ rede, cinemas }] } */
export async function chains(cityId, d) {
  const key = `${cityId}:${d.id}`
  if (mem.has(key)) return mem.get(key)
  const p = call({ acao: 'redes', cidade: cityId, titulo: d.title, original: d.original_title }).catch((e) => { mem.delete(key); throw e })
  mem.set(key, p)
  return p
}

/** Filme provavelmente nos cinemas: estreia recente ou próxima */
export function maybeInTheaters(d) {
  const br = d.release_dates?.results?.find((r) => r.iso_3166_1 === 'BR')?.release_dates || []
  const dates = [...br.filter((r) => r.type === 3 || r.type === 2).map((r) => r.release_date?.slice(0, 10)), d.release_date].filter(Boolean)
  const now = Date.now()
  return dates.some((x) => { const t = new Date(x + 'T12:00').getTime(); return t > now - 150 * 864e5 && t < now + 60 * 864e5 })
}

const COLORS = { Cinemark: '#e50914', 'Cinépolis': '#1a4fa0', Kinoplex: '#f37021', UCI: '#7b2cbf', Cinesystem: '#e4002b', Cineflix: '#00a3e0', 'Cine Araújo': '#d4a017', Moviecom: '#c8102e', Cineart: '#0b7a3e', Centerplex: '#ff6f00', 'Espaço Itaú': '#ec7000' }
export const chainColor = (name) => COLORS[name] || ['#5eb0ef', '#3dd68c', '#f5c451', '#c084fc', '#ff8b3e'][[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 5]

const ABBR = { Cinemark: 'CK', 'Cinépolis': 'CP', Cinesystem: 'CS', Cineflix: 'CF', Kinoplex: 'KP', Moviecom: 'MC', 'Cine Araújo': 'CA', UCI: 'UCI', Cineart: 'CT', Centerplex: 'CX', 'Espaço Itaú': 'EI', Cinesercla: 'SC', GNC: 'GNC', PlayArte: 'PA', 'Reserva Cultural': 'RC', Arcoplex: 'AX', Cinemais: 'CM', 'Petra Belas Artes': 'BA' }
export const chainAbbr = (name) => ABBR[name] || name.split(/\s+/).filter((w) => !/^cine$/i.test(w)).map((w) => w[0]).join('').slice(0, 3).toUpperCase() || name.slice(0, 2).toUpperCase()
