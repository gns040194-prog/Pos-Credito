import { useState } from 'react'
import { useStore, createList, toggleInList } from '../store'
import { toast } from './Toast'

const EMOJIS = ['📋', '🎃', '❤️', '🍿', '😂', '😱', '🏆', '🧸', '🎄', '🌙']

/** Escolher listas para um título (marcar/desmarcar) e criar lista nova */
export default function ListSheet({ it, onClose }) {
  const lists = useStore((s) => s.lists) || {}
  const items = useStore((s) => s.listItems) || {}
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('📋')
  const key = `${it.media_type}:${it.tmdb_id}`
  const sorted = Object.values(lists).sort((a, b) => (a.position ?? 0) - (b.position ?? 0) || a.created_at?.localeCompare(b.created_at))

  function create(e) {
    e.preventDefault()
    if (!name.trim()) return
    const id = createList(name, emoji)
    toggleInList(id, it)
    toast(`Adicionado a “${name.trim()}”`)
    setName('')
  }
  return (
    <div className="sheetwrap" onClick={onClose}>
      <div className="sheet custsheet listsheet" role="dialog" aria-label="Adicionar a uma lista" onClick={(e) => e.stopPropagation()}>
        <div className="custtop">
          <div className="grab" />
          <p className="sheettitle">Adicionar <b>{it.title}</b> a…</p>
        </div>
        <div className="custbody">
          {!sorted.length && <p className="muted sm">Você ainda não tem listas. Crie a primeira abaixo.</p>}
          <ul className="citylist">
            {sorted.map((l) => {
              const on = !!items[l.id]?.[key]
              return (
                <li key={l.id}>
                  <button className={on ? 'on' : ''} onClick={() => toggleInList(l.id, it)} aria-pressed={on}>
                    <span className="lcheck">{on ? '✓' : ''}</span> {l.emoji || '📋'} {l.name} <span className="muted xs">· {Object.keys(items[l.id] || {}).length}</span>
                  </button>
                </li>
              )
            })}
          </ul>
          <form className="newlist" onSubmit={create}>
            <p className="custhead">Nova lista</p>
            <div className="emojis">{EMOJIS.map((x) => <button type="button" key={x} className={emoji === x ? 'on' : ''} onClick={() => setEmoji(x)}>{x}</button>)}</div>
            <div className="row-h">
              <input maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Filmes para o Halloween" aria-label="Nome da lista" />
              <button className="btn primary" disabled={!name.trim()}>Criar</button>
            </div>
          </form>
        </div>
        <div className="btnrow custbtns"><button className="btn primary grow" onClick={onClose}>Pronto</button></div>
      </div>
    </div>
  )
}
