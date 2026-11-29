// ☕ Apoie o desenvolvimento: doação voluntária por Pix (sem vantagens em troca)
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { SUPPORT, supportVisible } from '../config'
import { pixPayload } from '../pix'
import { Icon, BACK } from '../components/ui'
import { toast } from '../components/Toast'

export default function Support() {
  const nav = useNavigate()
  const [amount, setAmount] = useState(null)
  const [svg, setSvg] = useState('')
  const code = SUPPORT.pixKey ? pixPayload({ key: SUPPORT.pixKey, name: SUPPORT.pixName, city: SUPPORT.pixCity, amount }) : ''
  useEffect(() => {
    if (!code) return
    let live = true
    import('qrcode-generator').then(({ default: qrcode }) => {
      const q = qrcode(0, 'M'); q.addData(code); q.make()
      if (live) setSvg(q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }))
    })
    return () => (live = false)
  }, [code])
  if (!supportVisible()) return <div className="page"><div className="empty"><p>Página não disponível.</p></div></div>
  async function copy() {
    try { await navigator.clipboard.writeText(code); toast('Código Pix copiado! Cole no app do seu banco 💛') }
    catch { toast('Não consegui copiar. Segure no código para copiar.') }
  }
  return (
    <div className="page support">
      <div className="dtop"><button className="back static" onClick={() => nav(-1)} aria-label="Voltar"><Icon d={BACK} /></button></div>
      <div className="phero">
        <span className="supic" aria-hidden="true">☕</span>
        <h1 className="h-sm">Apoie o desenvolvimento</h1>
        <p className="muted sm">O Pós-Crédito é gratuito, sem anúncios e sem venda de dados. Se ele faz parte das suas noites de filme,
          um cafezinho ajuda a pagar o domínio, a publicação na loja e os servidores.</p>
      </div>
      <div className="box">
        <h3 className="sgtitle">Valor (opcional)</h3>
        <div className="chips wrap">
          {SUPPORT.suggested.map((v) => <button key={v} className={`chip ${amount === v ? 'on' : ''}`} onClick={() => setAmount(amount === v ? null : v)}>R$ {v}</button>)}
          <button className={`chip ${amount === null ? 'on' : ''}`} onClick={() => setAmount(null)}>Você escolhe</button>
        </div>
        {svg && <div className="qr" dangerouslySetInnerHTML={{ __html: svg }} aria-label="QR code do Pix" />}
        <p className="muted xs center-t">Aponte a câmera do app do banco, ou copie o código:</p>
        <button className="btn primary wide" onClick={copy}>Copiar código Pix</button>
        <p className="pixcode xs">{code}</p>
      </div>
      <p className="muted xs center-t">É uma ajuda voluntária: <b>não libera nada</b> e o app continua igual para todo mundo. Obrigado de coração! 💛<br />Recebedor: {SUPPORT.pixName}</p>
    </div>
  )
}
