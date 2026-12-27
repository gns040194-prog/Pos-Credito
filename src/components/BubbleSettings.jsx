import { useEffect, useState } from 'react'
import { bubbleInfo, removeFromBubble } from '../bubble'
import { Avatar } from './ui'
import { loadProfiles } from '../store'
import PerfilAmigo from './PerfilAmigo'

export default function BubbleSettings({ embedded }) {
  const [info, setInfo] = useState(null)
  const [aberto, setAberto] = useState(null) // pessoa da bolha com o perfil aberto
  const load = () => bubbleInfo().then(setInfo, () => setInfo({ error: true }))
  useEffect(() => { load() }, [])
  useEffect(() => { if (info?.direct?.length) loadProfiles(info.direct.map((p) => p.user_id)).catch(() => {}) }, [info])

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
              <button className="grow memberbtn" onClick={() => setAberto(p)} aria-label={`Ver o perfil de ${p.nickname}`}>
                <Avatar id={p.user_id} name={p.nickname} size={32} />
                <span className="grow">{p.nickname}</span>
              </button>
              <button className="link danger" onClick={() => remove(p)}>Remover</button>
            </li>
          ))}
        </ul>
      )}
      <p className="muted xs">Ninguém vê a sua lista. A bolha só vê o que você mostra no seu Perfil e, nos títulos, quantas pessoas viram e a nota média quando houver 3 ou mais avaliações.</p>
      {aberto && <PerfilAmigo id={aberto.user_id} name={aberto.nickname} onClose={() => setAberto(null)} />}
    </Wrap>
  )
}
