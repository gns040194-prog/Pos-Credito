// Aviso de instalar o app.
// Android/Chrome (e outros que oferecem): o navegador avisa que o app pode ser instalado (evento "beforeinstallprompt").
// Guardamos esse aviso e mostramos um botão "Instalar": um toque abre a janela oficial de instalação do navegador
// (a mesma do menu "Instalar e criar atalho"). O navegador não deixa abrir essa janela sem um toque da pessoa.
// iPhone/iPad: não existe essa janela, então mostramos o caminho: Compartilhar → "Adicionar à Tela de Início".
// Quem já instalou não vê nada. Fechar no × (ou recusar na janela) esconde por 30 dias.
import { useEffect, useState } from 'react'

const KEY = 'poscredito:instalar-fechado' // preferência da pessoa (não é cache)
const WAIT = 30 * 864e5

let deferred = null
const subs = new Set()
const notify = () => subs.forEach((f) => f())

export const installed = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true } catch { return false } }

// iPhone/iPad fora de navegador embutido de outro app (Instagram e Facebook não deixam adicionar à tela)
function iosCanAdd() {
  const u = navigator.userAgent
  const ios = /iphone|ipad|ipod/i.test(u) || (/macintosh/i.test(u) && navigator.maxTouchPoints > 1)
  return ios && !/FBAN|FBAV|Instagram/i.test(u)
}

function closedRecently() {
  try { return Date.now() - Number(localStorage.getItem(KEY) || 0) < WAIT } catch { return false }
}
function close() {
  try { localStorage.setItem(KEY, String(Date.now())) } catch { /* ignora */ }
  notify()
}

/** Começa a escutar o aviso do navegador (chamar antes de desenhar o app: o aviso pode chegar cedo) */
export function listenInstall() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault() // a gente mostra o nosso botão, no lugar da faixa automática do navegador
    deferred = e
    notify()
  })
  window.addEventListener('appinstalled', () => { deferred = null; notify() })
}

/** 'android' (botão Instalar), 'ios' (balão com o caminho) ou null (não mostra nada) */
function currentKind() {
  if (installed() || closedRecently()) return null
  if (deferred) return 'android'
  if (iosCanAdd()) return 'ios'
  return null
}

export function useInstall() {
  const [kind, setKind] = useState(currentKind)
  useEffect(() => {
    const f = () => setKind(currentKind())
    subs.add(f)
    f()
    return () => subs.delete(f)
  }, [])
  async function install() {
    const e = deferred
    if (!e) return
    deferred = null // a janela só pode ser aberta uma vez por aviso
    try {
      await e.prompt()
      const { outcome } = await e.userChoice
      if (outcome !== 'accepted') close()
    } catch { /* ignora */ }
    notify()
  }
  return { kind, install, close }
}
