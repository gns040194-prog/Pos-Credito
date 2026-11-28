import { useEffect, useState } from 'react'
import { bubbleInfo, removeFromBubble } from '../bubble'
import { Avatar } from './ui'

export default function BubbleSettings({ embedded }) {
  const [info, setInfo] = useState(null)
  const load = () => bubbleInfo().then(setInfo, () => setInfo({ error: true }))
  useEffect(() => { load() }, [])

  async function remove(p) {
    if (!confirm(`Tirar ${p.nickname} da sua bolha? Quem entrou por meio dessa pessoa também sai.`)) return
    try { await removeFromBubble(p.user_id); load() } catch { alert('Precisa de internet para isso.') }
  }

  if (!info) return embedded ? <p className="muted sm">Carregando…</p> : null
  if (info.error) return embedded ? <p className="muted sm">Precisa de internet para ver sua bolha.</p> : null
  const Wrap = embedded ? 'div' : 'section'
  return (
    <Wrap className={embedded ? '' : 'box'}>
      {!embedded && <h2>Sua bolha</h2>}
      <p className="sm">
        {info.size ? `${info.size} pessoa${info.size > 1 ? 's' : ''} na sua bolha.` : 'Sua bolha ainda está vazia. Use “Indicar” na página de um filme ou série.'}
        {info.size > info.direct.length && <span className="muted"> {info.size - info.direct.length === 1 ? '1 delas veio por meio de outra pessoa e fica anônima.' : `${info.size - info.direct.length} delas vieram por meio de outras pessoas e ficam anônimas.`}</span>}
      </p>
      {info.direct.length > 0 && (
        <ul className="members">
          {info.direct.map((p) => (
            <li key={p.user_id}>
              <Avatar id={p.user_id} name={p.nickname} size={28} />
              <span className="grow">{p.nickname}</span>
              <button className="link danger" onClick={() => remove(p)}>Remover</button>
            </li>
          ))}
        </ul>
      )}
      <p className="muted xs">Ninguém vê o que você assiste. A bolha só mostra quantas pessoas viram um título e a nota média quando houver 4 ou mais avaliações.</p>
    </Wrap>
  )
}
