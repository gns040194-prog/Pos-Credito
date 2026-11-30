// "Época" das recomendações: recente = últimos 6 anos (séries ainda no ar também contam).
// Clássico só aparece para quem já tem clássicos na lista.
import { todayBR, releaseInfo } from './releases'

export const RECENT_YEARS = 6
const RUNNING = ['Returning Series', 'In Production', 'Planned', 'Pilot']
const SAW = ['assistido', 'assistindo', 'quero']

export const nowYear = () => Number(todayBR().slice(0, 4))
export const itemYear = (it) => Number((it?.release_date || it?.first_air_date || '').slice(0, 4)) || null

/** Ano que representa a "época" de um título (detalhes completos do TMDB).
 *  Filme: ano de lançamento. Série: ano atual se ainda está no ar; senão, ano do último episódio. */
export function eraYear(type, d) {
  if (!d) return null
  if (type === 'tv') {
    if (RUNNING.includes(d.status)) return nowYear()
    return Number((d.last_air_date || d.first_air_date || '').slice(0, 4)) || null
  }
  return Number((d.release_date || '').slice(0, 4)) || null
}

/** A partir de que ano recomendar para esta pessoa. Padrão: últimos 6 anos.
 *  Se a lista tem pelo menos 2 títulos antigos, libera até um pouco antes do 2º mais antigo. */
export function eraFloor(titles) {
  const cut = nowYear() - RECENT_YEARS
  const ys = Object.values(titles || {})
    .filter((t) => t.year && (SAW.includes(t.status) || t.rating))
    .map((t) => t.year)
    .sort((a, b) => a - b)
  return ys.length >= 2 && ys[1] < cut ? ys[1] - 2 : cut
}

/** A série (antiga) ainda está no ar? Usa o cache de lançamentos (não repete busca) */
export async function stillOn(id) {
  const r = await releaseInfo('tv', id)
  return !!r && RUNNING.includes(r.st)
}

/** Bônus de 0 a 1 para títulos recentes (1 = deste ano) */
export function freshness(y, live = false) {
  if (live) return 0.7
  if (!y) return 0.5 // ainda sem data (vai estrear)
  return Math.max(0, 1 - (nowYear() - y) / RECENT_YEARS)
}
