// Modo visitante: quem não tem conta consulta o app; tudo que guarda dados pede para criar conta.
// Nada da pessoa é salvo no aparelho, só o título que ela tocou (por 30 minutos) para entrar na lista depois do cadastro.
// Os contadores somam totais do dia, sem saber quem é (sem e-mail, IP ou identificador).
import { supabase } from './supabase'

let guest = false
let asked = null // título tocado (só vira pendente se a pessoa for criar conta)
let saved = null
export const isGuest = () => guest
export const setGuestFlag = (v) => { guest = !!v }

export const ASK = 'poscredito:conta' // abre o pedido de conta
export const GO_AUTH = 'poscredito:entrar' // leva para a tela de entrada
const PENDING = 'poscredito:tituloPendente'
const CAME = 'poscredito:veioDoVisitante'
const ONCE = 'poscredito:visitante-contado'
const PENDING_MS = 30 * 60 * 1000

// Motivos aceitos pelo servidor (o mesmo vale no script do banco)
export const REASONS = ['quero', 'javi', 'episodio', 'favorito', 'lista', 'naocurto', 'cena', 'juntos', 'minhalista', 'perfil', 'entrar', 'inicio']

// M7: os toques do caminho até a conta (o mesmo vale no script supabase/caminho-visitante.sql)
// inicio = "Criar conta grátis" da apresentação; topo = "Entrar" do topo; pedido-criar / pedido-entrar = botões do pedido de conta
export const STEPS = ['inicio', 'topo', 'pedido-criar', 'pedido-entrar']

const rpc = (fn, args) => { try { supabase?.rpc(fn, args).then(() => {}, () => {}) } catch { /* nunca atrapalha */ } }

/** Conta uma visita sem conta por aba aberta */
export function countVisit() {
  try {
    if (sessionStorage.getItem(ONCE)) return
    sessionStorage.setItem(ONCE, '1')
  } catch { return }
  rpc('count_visitor_view')
}

/** Conta quantas vezes o pedido de conta apareceu, por motivo (uma vez por motivo em cada aba) */
function countPrompt(reason) {
  const k = `poscredito:pedido-${reason}`
  try {
    if (sessionStorage.getItem(k)) return
    sessionStorage.setItem(k, '1')
  } catch { return }
  rpc('count_account_prompt', { p_reason: reason })
}

/**
 * Chame antes de guardar algo. Se for visitante, mostra o pedido de conta e devolve true (pare ali).
 * pending: { info, status } para guardar o título depois do cadastro (só Quero assistir e Já vi).
 */
export function needAccount(reason, pending) {
  if (!guest) return false
  asked = pending?.info ? pending : null
  countPrompt(reason)
  // nome e capa só para o pedido mostrar o título tocado (nada disso é enviado)
  window.dispatchEvent(new CustomEvent(ASK, { detail: { reason, title: asked?.info.title || null, poster: asked?.info.poster_path || null } }))
  return true
}

/** Conta um toque no caminho até a conta (total do dia; uma vez por toque em cada aba; se o banco ainda não tiver o contador, nada acontece) */
export function countStep(step) {
  if (!STEPS.includes(step)) return
  const k = `poscredito:passo-${step}`
  try {
    if (sessionStorage.getItem(k)) return
    sessionStorage.setItem(k, '1')
  } catch { return }
  rpc('count_visitor_step', { p_step: step })
}

/** Vai para a tela de entrada (criar ou entrar), lembrando que veio do modo visitante */
export function goAuth(mode, reason = 'entrar', step) {
  keepForSignup(reason, step)
  window.dispatchEvent(new CustomEvent(GO_AUTH, { detail: { mode } }))
}

/** Antes de sair para criar conta (pela tela de entrar ou direto no Google): conta o toque, lembra de onde veio e guarda o título tocado */
export function keepForSignup(reason = 'entrar', step) {
  if (guest && step) countStep(step)
  try { localStorage.setItem(CAME, reason) } catch { /* ignora */ }
  if (asked) savePending(asked.info, asked.status)
  asked = null
}

function savePending(info, status) {
  const it = { media_type: info.media_type, tmdb_id: Number(info.tmdb_id), title: info.title, poster_path: info.poster_path || null, status, at: Date.now() }
  try { localStorage.setItem(PENDING, JSON.stringify(it)) } catch { /* ignora */ }
}

/** Título tocado antes do cadastro (some depois de ler; vale 30 minutos) */
export function takePending() {
  let it = null
  try { it = JSON.parse(localStorage.getItem(PENDING) || 'null'); localStorage.removeItem(PENDING) } catch { /* ignora */ }
  const ok = it && Date.now() - it.at < PENDING_MS && it.tmdb_id && ['quero', 'assistido', 'assistindo'].includes(it.status) ? it : null
  saved = ok ? `${ok.media_type}:${ok.tmdb_id}` : null
  return ok
}
/** Chave do título que acabou de entrar pelo cadastro (o tutorial da conta nova não conta ele) */
export const justSavedKey = () => saved

/** Depois de entrar: se veio do modo visitante, avisa o servidor (que só marca contas criadas nas últimas 24 h) */
export function countVisitorSignup() {
  let reason = null
  try { reason = localStorage.getItem(CAME); localStorage.removeItem(CAME) } catch { /* ignora */ }
  if (reason) rpc('count_visitor_signup', { p_reason: REASONS.includes(reason) ? reason : 'entrar' })
  return reason
}
