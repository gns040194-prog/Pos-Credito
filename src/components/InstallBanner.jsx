// Aviso de instalar o app: discreto, com × para fechar (volta só depois de 30 dias). Regras em src/install.js.
import { useInstall } from '../install'

const SHARE = 'M12 3v12M8 7l4-4 4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1'

export default function InstallBanner({ floating = false }) {
  const { kind, install, close } = useInstall()
  if (!kind) return null
  return (
    <div className={`installbar${floating ? ' floating' : ''}`} role="region" aria-label="Instalar o app">
      <img src="./icon-192.png" alt="" width="36" height="36" />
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
      <button type="button" className="installx" onClick={close} aria-label="Agora não">×</button>
    </div>
  )
}
