import { useEffect, useState } from 'react'
import { pushStatus, enablePush, disablePush } from '../push'

const ERR = {
  denied: 'As notificações estão bloqueadas. Libere em: Configurações do Android → Apps → Chrome (ou Pós-Crédito) → Notificações.',
  unsupported: 'Este navegador não aceita notificações. No Android, use o Chrome e instale o app na tela inicial.',
  function: 'O servidor de notificações ainda não foi configurado.',
}

export default function PushToggle({ compact }) {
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
  if (compact)
    return (
      <div className="pushbanner">
        <span className="sm">🔔 Receba os avisos mesmo com o app fechado</span>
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
