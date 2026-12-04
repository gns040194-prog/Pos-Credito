// Link de divulgação: mostra o título com "Indicação do Pós-Crédito", sem o nome de ninguém,
// e quem entra por ele NÃO vira parte da bolha de ninguém. Só o dono do app (admin) gera o link.
import { supabase } from './supabase'

/** Marca no aparelho que a pessoa viu a prévia de divulgação antes de entrar (vale até abrir o título) */
export const PROMO_FLAG = 'poscredito:veioDaDivulgacao'

const SLUG = { movie: 'filme', tv: 'serie' }
export const promoUrl = (type, id) => `${location.origin}${location.pathname}#/divulga/${SLUG[type]}/${id}`
/** "filme"/"serie" do endereço → tipo do TMDB */
export const promoType = (s) => ({ filme: 'movie', serie: 'tv' })[String(s).toLowerCase()] || null

// Pergunta ao servidor uma vez por conta se ela é admin (o botão só aparece para você)
const admins = new Map()
export async function isAdmin() {
  const { data } = await supabase.auth.getSession()
  const uid = data.session?.user?.id
  if (!uid) return false
  if (!admins.has(uid)) admins.set(uid, supabase.rpc('is_admin').then(({ data: ok, error }) => !error && ok === true, () => false))
  return admins.get(uid)
}

/**
 * Chamado ao abrir o título pelo link já logado. Se a pessoa viu a prévia antes de entrar,
 * avisa o servidor (que só conta contas criadas nas últimas 24 h, uma vez por conta).
 * Nunca atrapalha nada se falhar. Devolve true quando veio da prévia.
 */
export function countPromoSignup() {
  let came = false
  try { came = !!localStorage.getItem(PROMO_FLAG); localStorage.removeItem(PROMO_FLAG) } catch { /* ignora */ }
  if (came) supabase.rpc('count_promo_signup').then(() => {}, () => {})
  return came
}

export async function sharePromo(info) {
  const url = promoUrl(info.media_type, info.tmdb_id)
  const text = `"${info.title}" no Pós-Crédito 🍿`
  if (navigator.share) {
    try { await navigator.share({ title: info.title, text, url }); return 'shared' } catch (e) { if (e.name === 'AbortError') return 'shared' }
  }
  await navigator.clipboard.writeText(url)
  return 'copied'
}
