import { useEffect, useState } from 'react'
import { pushStatus, enablePush, disablePush } from '../push'
import { Icone, IconeTexto } from './Icone'

const ERR = {
  denied: 'As notificações estão bloqueadas. Libere em: Configurações do Android → Apps → Chrome (ou Pós-Crédito) → Notificações.',
  unsupported: 'Este navegador não aceita notificações. No Android, use o Chrome e instale o app na tela inicial.',
  function: 'O servidor de notificações ainda não foi configurado.',
}

export default function PushToggle({ compact, row }) {
  const [st, setSt] = useState('loading')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  useEffect(() => { pushStatus().then(setSt) }, [])

  async function on() {
    setBusy(true); setMsg(null)
    try { await enablePush(); setSt('on') } catch (e) { setMsg(ERR[e.message] || 'Não foi possível ativar. Verifique a internet e tente de novo.'); setSt(await pushStatus()) }
    setBusy(false)
  }
  async function off() {
    setBusy(true); await disablePush(); setSt('off'); setBusy(false)
  }

  if (st === 'loading' || (compact && (st === 'on' || st === 'unsupported'))) return null
  if (row)
    return (
      <li>
        <button className="srow" disabled={busy || st === 'unsupported'} onClick={st === 'on' ? off : on} role="switch" aria-checked={st === 'on'}>
          <span className="sicon" aria-hidden="true"><Icone nome="sino" size={20} /></span>
          <span className="grow"><span className="stitle">Notificações no celular</span>
            <span className="muted xs">{st === 'denied' ? 'Bloqueadas nas configurações do Android' : st === 'unsupported' ? 'Não disponível neste navegador' : 'Avisos do Assistir junto e das indicações'}</span></span>
          <span className={`switch ${st === 'on' ? 'on' : ''}`} aria-hidden="true"><i /></span>
        </button>
        {msg && <p className="err xs" style={{ padding: '0 14px 10px' }}>{msg}</p>}
      </li>
    )
  if (compact)
    return (
      <div className="pushbanner">
        <span className="sm"><IconeTexto nome="sino" /> Receba os avisos mesmo com o app fechado</span>
        <button className="btn sm primary" disabled={busy} onClick={on}>Ativar</button>
        {msg && <p className="err xs">{msg}</p>}
      </div>
    )
  return (
    <section className="box">
      <h2>Notificações no celular</h2>
      <p className="sm">
        {st === 'on' ? 'Ativadas neste aparelho. Você será avisado quando alguém do “Assistir junto” marcar algo.' :
          st === 'denied' ? ERR.denied : st === 'unsupported' ? ERR.unsupported :
          'Receba um aviso quando alguém do “Assistir junto” marcar episódios para você — mesmo com o app fechado.'}
      </p>
      {st === 'off' && <button className="btn primary" disabled={busy} onClick={on}>{busy ? 'Ativando…' : 'Ativar notificações'}</button>}
      {st === 'on' && <button className="btn ghost" disabled={busy} onClick={off}>Desativar neste aparelho</button>}
      {msg && <p className="err sm">{msg}</p>}
    </section>
  )
}
