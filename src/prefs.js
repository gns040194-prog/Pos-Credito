// Preferências simples guardadas no aparelho
const K_SPOILER = 'poscredito:spoiler'
export const spoilerProtection = () => { try { return localStorage.getItem(K_SPOILER) !== '0' } catch { return true } }
export const setSpoilerProtection = (on) => { try { localStorage.setItem(K_SPOILER, on ? '1' : '0') } catch { /* ignora */ } }
