// Bolha: indicações anônimas e nota média da bolha
import { supabase } from './supabase'
import { LINK_COM_PREVIA, VERSAO_PREVIA } from './config'

const cache = new Map()

export async function createShare(info) {
  const { data, error } = await supabase.rpc('create_share', {
    p_media: info.media_type, p_tmdb: info.tmdb_id, p_title: info.title, p_poster: info.poster_path || null,
  })
  if (error) throw error
  return data
}

export async function acceptShare(sid) {
  const { data, error } = await supabase.rpc('accept_share', { sid })
  if (error) throw error
  cache.clear()
  return data
}

export async function bubbleStats(type, id) {
  const k = `${type}:${id}`
  if (cache.has(k)) return cache.get(k)
  const { data, error } = await supabase.rpc('bubble_stats', { p_media: type, p_tmdb: Number(id) })
  if (error) throw error
  cache.set(k, data)
  return data
}

export async function bubbleTop() {
  const { data, error } = await supabase.rpc('bubble_top')
  if (error) throw error
  return data
}

export async function bubbleInfo() {
  const { data, error } = await supabase.rpc('bubble_info')
  if (error) throw error
  return data
}

export async function removeFromBubble(other) {
  const { error } = await supabase.rpc('remove_from_bubble', { other })
  if (error) throw error
  cache.clear()
}

// Link novo (/i/<código>): o WhatsApp mostra o filme (servidor/previa.js). Só onde a hospedagem tem a prévia
// (previa-ligada.txt com "sim", gravado na publicação da Cloudflare); senão, o link antigo, que o app abre igual.
let temPrevia = null
async function hospedagemTemPrevia() {
  if (!LINK_COM_PREVIA) return false
  temPrevia ??= fetch('/previa-ligada.txt', { cache: 'no-store' })
    .then((r) => (r.ok ? r.text() : ''))
    .then((t) => t.trim() === 'sim')
    .catch(() => { temPrevia = null; return false })
  return temPrevia
}
export const shareUrl = async (sid) =>
  (await hospedagemTemPrevia()) ? `${location.origin}/i/${sid}?v=${encodeURIComponent(VERSAO_PREVIA)}` : `${location.origin}${location.pathname}#/indicacao/${sid}`
export const fmtAvg = (n) => Number(n).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

export async function myRecommendations() {
  const { data, error } = await supabase.rpc('my_recommendations')
  if (error) throw error
  return data
}

export async function dismissRecommendation(type, id) {
  const { error } = await supabase.rpc('dismiss_recommendation', { p_media: type, p_tmdb: Number(id) })
  if (error) throw error
}

export const fromText = (names) =>
  !names?.length ? '' : names.length === 1 ? `Indicado por ${names[0]}` : `Indicado por ${names[0]} e mais ${names.length - 1}`
