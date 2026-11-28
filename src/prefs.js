// Preferências simples (sincronizadas entre aparelhos)
import { getSetting, setSetting } from './store'
export const spoilerProtection = () => getSetting('spoiler') !== false
export const setSpoilerProtection = (on) => setSetting('spoiler', !!on)
