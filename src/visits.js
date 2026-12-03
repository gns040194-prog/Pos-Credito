// Contador da tela de login: cada abertura soma 1 no total do dia, sem guardar quem é
// (sem IP, sem e-mail, sem identificador, sem cookie). Conta uma vez por aba aberta, para recarregar não contar de novo.
// Se a chamada falhar, a tela de login segue normal: o contador nunca atrapalha a entrada.
import { supabase } from './supabase'

const KEY = 'poscredito:login-contado'

export function countLoginView() {
  try {
    if (!supabase || sessionStorage.getItem(KEY)) return
    sessionStorage.setItem(KEY, '1')
    supabase.rpc('count_login_view').then(() => {}, () => {})
  } catch { /* ignora */ }
}
