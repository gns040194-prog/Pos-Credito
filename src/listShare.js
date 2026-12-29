// Link público de uma lista: quem recebe vê a lista sem entrar na bolha de ninguém (diferente da indicação).
// O código do link é um token da própria lista (supabase/listas.sql): o dono gera quando compartilha
// e pode desligar quando quiser em "Parar de compartilhar" — o link antigo para de valer na hora.
import { supabase } from './supabase'
import { LINK_COM_PREVIA, VERSAO_PREVIA } from './config'
import { setListShareToken } from './store'

// Link novo (/l/<código>): o WhatsApp mostra a prévia da lista (servidor/previa-lista.js). Só onde a hospedagem
// tem a prévia (previa-ligada.txt com "sim", gravado na publicação da Cloudflare); senão, o link com #, que o app abre igual.
let temPrevia = null
async function hospedagemTemPrevia() {
  if (!LINK_COM_PREVIA) return false
  temPrevia ??= fetch('/previa-ligada.txt', { cache: 'no-store' })
    .then((r) => (r.ok ? r.text() : ''))
    .then((t) => t.trim() === 'sim')
    .catch(() => { temPrevia = null; return false })
  return temPrevia
}
export const listUrl = async (token) =>
  (await hospedagemTemPrevia()) ? `${location.origin}/l/${token}?v=${encodeURIComponent(VERSAO_PREVIA)}` : `${location.origin}${location.pathname}#/lista-publica/${token}`

const texto = (list) => `Olha a minha lista “${list.name}” no Pós-Crédito 🍿`

/** Garante o código da lista (gera no servidor na primeira vez) e devolve o endereço público dela */
export async function ensureListLink(list) {
  let token = list.share_token
  if (!token) {
    const { data, error } = await supabase.rpc('share_list', { p_id: list.id })
    if (error) throw error
    token = data
    setListShareToken(list.id, token)
  }
  return listUrl(token)
}

/** Desliga o link público da lista (a lista continua existindo, só o link morre) */
export async function stopListSharing(list) {
  const { error } = await supabase.rpc('unshare_list', { p_id: list.id })
  if (error) throw error
  setListShareToken(list.id, null)
}

/** Botão do WhatsApp: abre a conversa já com a mensagem e o link prontos */
export async function shareListWhatsApp(list) {
  const url = await ensureListLink(list)
  window.open(`https://wa.me/?text=${encodeURIComponent(`${texto(list)}\n${url}`)}`, '_blank')
}

/** Compartilhar genérico: a folha do sistema; sem ela, copia o link. Devolve 'shared' ou 'copied' */
export async function shareList(list) {
  const url = await ensureListLink(list)
  if (navigator.share) {
    try { await navigator.share({ title: list.name, text: texto(list), url }); return 'shared' } catch (e) { if (e.name === 'AbortError') return 'shared' }
  }
  await navigator.clipboard.writeText(`${texto(list)}\n${url}`)
  return 'copied'
}

/** Prévia pública de uma lista pelo código do link (aberta para quem não tem conta; supabase/listas.sql) */
export async function fetchPublicList(token) {
  const { data, error } = await supabase.rpc('list_preview', { p_token: token })
  if (error) throw error
  return data
}
