// Contador do tutorial: cada tela que aparece soma 1 no total do dia, sem guardar quem é
// (sem identificador, sem e-mail, sem IP). Serve para ver em que tela as pessoas param.
// Só conta a primeira vez da conta (rever o tutorial pelo "Sobre" não conta) e cada tela uma vez só.
// Se a chamada falhar, o tutorial segue normal: o contador nunca atrapalha.
import { supabase } from './supabase'

export const STEPS = ['capas', 'marcou', 'pulou', 'apelido', 'categorias', 'pronto']
const sent = new Set()

export function countStep(step) {
  try {
    if (!supabase || !STEPS.includes(step) || sent.has(step)) return
    sent.add(step)
    supabase.rpc('count_onboarding_step', { p_step: step }).then(() => {}, () => {})
  } catch { /* ignora */ }
}
