// Modo offline (service worker): registra, busca versão nova ao voltar ao app e aceita quando o navegador recusa.
// Antes o registro era automático: a recusa (comum em navegador dentro de outro app, como WhatsApp ou Instagram)
// virava "erro" no aviso, e aparelho com o app aberto há dias ficava preso numa versão antiga.
import { registerSW } from 'virtual:pwa-register'

export function startOffline() {
  registerSW({
    immediate: true,
    onRegisteredSW(_url, reg) {
      if (!reg) return
      // Voltou ao app: procura versão nova. Se houver, ela assume e a página recarrega sozinha (autoUpdate).
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && navigator.onLine !== false) reg.update().catch(() => {})
      })
    },
    onRegisterError() {
      // Navegador recusou o modo offline: o app continua funcionando, só sem offline e sem notificações.
    },
  })
}
