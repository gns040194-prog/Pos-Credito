// Apoiar o desenvolvedor: doação voluntária por Pix, valor livre, sem vantagens em troca.
// Só aparece em Perfil → última linha (nada no Início, sem banner nem pop-up). Some no app da Play Store.
import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { SUPPORT, supportVisible } from '../config'
import { useFlag } from '../flags'
import { pixPayload } from '../pix'
import { Icon, BACK, Spinner } from '../components/ui'
import { toast } from '../components/Toast'

export default function Support() {
  const nav = useNavigate()
  const [svg, setSvg] = useState('')
  const pix = useFlag('pix') // interruptor do painel
  // Sem valor: quem doa digita o valor no app do banco
  const code = SUPPORT.pixKey ? pixPayload({ key: SUPPORT.pixKey, name: SUPPORT.pixName, city: SUPPORT.pixCity }) : ''
  useEffect(() => {
    if (!code || !pix) return
    let live = true
    import('qrcode-generator').then(({ default: qrcode }) => {
      const q = qrcode(0, 'M'); q.addData(code); q.make()
      if (live) setSvg(q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }))
    })
    return () => (live = false)
  }, [code, pix])
  if (pix === null) return <Spinner />
  if (!supportVisible() || !pix) return <Navigate to="/" replace />
  async function copy(text, ok) {
    try { await navigator.clipboard.writeText(text); toast(ok) }
    catch { toast('Não consegui copiar. Segure no texto para copiar.') }
  }
  return (
    <div className="page support">
      <div className="dtop"><button className="back static" onClick={() => nav(-1)} aria-label="Voltar"><Icon d={BACK} /></button></div>
      <div className="phero">
        <img src="./simbolo.svg" alt="" width="56" height="56" />
        <h1 className="h-sm">Apoiar o desenvolvedor</h1>
        <p className="muted sm">O Pós-Crédito é gratuito, sem anúncios e sem assinatura. Se ele te ajuda a organizar seus filmes e séries,
          você pode apoiar voluntariamente os custos de operação. Doar é opcional e não libera nenhuma função: todo mundo usa tudo, do mesmo jeito.</p>
      </div>
      <div className="box supbox">
        <h3 className="sgtitle">Pix com valor livre</h3>
        {svg && <div className="qr" role="img" aria-label="QR code do Pix, sem valor fixo" dangerouslySetInnerHTML={{ __html: svg }} />}
        <p className="muted xs center-t">Aponte a câmera do app do seu banco. Você digita o valor que quiser lá.</p>
        <button className="btn primary wide" onClick={() => copy(SUPPORT.pixKey, 'Chave Pix copiada! Cole no app do seu banco.')}>Copiar chave Pix</button>
        <p className="pixcode xs">{SUPPORT.pixKey}</p>
        <p className="muted xs center-t">Chave aleatória · {SUPPORT.bank}<br />Recebedor: {SUPPORT.receiver}</p>
        <button className="link supcode" onClick={() => copy(code, 'Código Pix copiado! Cole no app do seu banco.')}>Copiar código Pix copia e cola</button>
      </div>
      <p className="muted xs center-t">Doar não muda nada no app nem no uso dos seus dados, que seguem sem venda e sem compartilhamento.</p>
      <a className="sublu" href="https://sublu.com.br" target="_blank" rel="noopener">
        <img src="./por-sublu.svg" alt="por Sublu" height="40" />
        <span className="muted xs">Simples, Útil, Bonito, Leve e Único</span>
      </a>
    </div>
  )
}
