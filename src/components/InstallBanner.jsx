// Aviso de instalar o app: discreto, com × para fechar (volta só depois de 30 dias). Regras em src/install.js.
// O aviso que flutua acima da barra de baixo não aparece na página do título (ali a pessoa está lendo
// "Onde assistir" e o aviso cobria parte dele) e, onde aparece, a tela ganha espaço embaixo para nada ficar escondido.
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useInstall } from '../install'
import { Icone } from './Icone'

const SHARE = 'M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1'

export default function InstallBanner({ floating = false }) {
  return floating ? <FloatingInstall /> : <Bar />
}

// página do título (e das temporadas): /t/...
const READING = /^\/t\//

function FloatingInstall() {
  const { pathname } = useLocation()
  const { kind } = useInstall()
  const show = !!kind && !READING.test(pathname)
  useEffect(() => {
    document.documentElement.classList.toggle('installbar-on', show)
    return () => document.documentElement.classList.remove('installbar-on')
  }, [show])
  return show ? <Bar floating /> : null
}

function Bar({ floating = false }) {
  const { kind, install, close } = useInstall()
  if (!kind) return null
  return (
    <div className={`installbar${floating ? ' floating' : ''}`} role="region" aria-label="Instalar o app">
      <img src="./icon.svg" alt="" width="36" height="36" />
      {kind === 'android' ? (
        <>
          <p className="grow"><b>Instale o Pós-Crédito</b><span>Abre mais rápido e avisa dos episódios novos.</span></p>
          <button type="button" className="btn primary sm" onClick={install}>Instalar</button>
        </>
      ) : (
        <p className="grow"><b>Instale no seu iPhone</b>
          <span>Toque em <svg className="ishare" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Compartilhar"><path d={SHARE} /></svg> Compartilhar e depois em “Adicionar à Tela de Início”.</span>
        </p>
      )}
      <button type="button" className="installx" onClick={close} aria-label="Agora não"><Icone nome="fechar" size={16} /></button>
    </div>
  )
}
