// Tema claro ou escuro (27/12/2026). Por padrão segue o celular; no Perfil dá para fixar Claro ou Escuro.
// A escolha fica só neste aparelho (não é dado da conta, não vai para o banco) e não é CACHE: o storage.js não apaga.
// O index.html tem uma cópia curtinha desta conta, que roda antes do CSS, para a tela não piscar escura ao abrir.
export const THEME_KEY = 'poscredito:tema'
export const THEMES = [
  { id: 'sistema', icon: 'celular', title: 'Igual ao celular', hint: 'Fica claro ou escuro junto com o seu celular' },
  { id: 'claro', icon: 'sol', title: 'Claro', hint: 'Fundo branco, sempre' },
  { id: 'escuro', icon: 'lua', title: 'Escuro', hint: 'Fundo preto, sempre' },
]
// Cor da barra do navegador e do celular em cada tema (o mesmo fundo de --bg no index.css)
const BAR = { claro: '#f6f4f2', escuro: '#0b0c10' }

export function themeChoice() {
  try {
    const v = localStorage.getItem(THEME_KEY)
    return THEMES.some((t) => t.id === v) ? v : 'sistema'
  } catch { return 'sistema' }
}

const mq = () => { try { return window.matchMedia('(prefers-color-scheme: light)') } catch { return null } }

/** O tema que vale agora: 'claro' ou 'escuro' */
export function resolvedTheme(choice = themeChoice()) {
  if (choice === 'claro' || choice === 'escuro') return choice
  return mq()?.matches ? 'claro' : 'escuro'
}

export function applyTheme() {
  const t = resolvedTheme()
  const root = document.documentElement
  root.dataset.tema = t
  root.style.colorScheme = t === 'claro' ? 'light' : 'dark'
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', BAR[t]))
  return t
}

export function setThemeChoice(id) {
  try { if (id === 'sistema') localStorage.removeItem(THEME_KEY); else localStorage.setItem(THEME_KEY, id) } catch { /* aba anônima */ }
  applyTheme()
  window.dispatchEvent(new Event('poscredito:tema'))
}

/** Liga ao abrir o app: aplica e acompanha quando o celular troca de claro para escuro (ou o contrário) */
export function startTheme() {
  applyTheme()
  const m = mq()
  const f = () => { if (themeChoice() === 'sistema') { applyTheme(); window.dispatchEvent(new Event('poscredito:tema')) } }
  try { m?.addEventListener('change', f) } catch { /* navegador antigo */ }
  window.addEventListener('storage', (e) => { if (e.key === THEME_KEY) applyTheme() })
}
