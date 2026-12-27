// Preferências simples (sincronizadas entre aparelhos)
import { getSetting, setSetting } from './store'
export const spoilerProtection = () => getSetting('spoiler') !== false
export const setSpoilerProtection = (on) => setSetting('spoiler', !!on)

// Horário dos avisos no celular (episódio novo, estreia, temporada nova, campanha): chegam juntos, num aviso só, na faixa escolhida.
// O banco lê esta escolha em user_settings (chave "avisos"); sem escolha, vale a manhã.
export const PUSH_TIMES = [
  { id: 'manha', icon: 'sol-nascendo', title: 'De manhã', hour: 'às 7h' },
  { id: 'tarde', icon: 'sol', title: 'À tarde', hour: 'às 12h' },
  { id: 'noite', icon: 'lua', title: 'À noite', hour: 'às 20h' },
  { id: 'nenhum', icon: 'sino-desligado', title: 'Não receber', hour: 'Nada no celular. Tudo fica na tela Avisos do app' },
]
export const pushTime = () => (PUSH_TIMES.some((t) => t.id === getSetting('avisos')) ? getSetting('avisos') : 'manha')
export function setPushTime(id) {
  if (!PUSH_TIMES.some((t) => t.id === id)) return
  setSetting('avisos', id)
  window.dispatchEvent(new Event('poscredito:avisos'))
}
