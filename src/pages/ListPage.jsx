import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useStore, renameList, deleteList, toggleInList } from '../store'
import { Card, Icon, BACK } from '../components/ui'
import { Icone, IconeTexto } from '../components/Icone'

export default function ListPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const l = useStore((s) => s.lists?.[id])
  const items = useStore((s) => s.listItems?.[id]) || {}
  const titles = useStore((s) => s.titles)
  const [menu, setMenu] = useState(false)
  const [edit, setEdit] = useState(false)
  if (!l) return <div className="page"><div className="empty"><p>Lista não encontrada.</p><button className="btn" onClick={() => nav('/lista?aba=listas')}>Ver minhas listas</button></div></div>
  const list = Object.values(items).sort((a, b) => (b.added_at || '').localeCompare(a.added_at || ''))
  const seen = list.filter((it) => titles[`${it.media_type}:${it.tmdb_id}`]?.status === 'assistido').length

  return (
    <div className="page">
      <header className="top">
        <div className="row-h">
          <button className="back static" onClick={() => nav(-1)} aria-label="Voltar"><Icon d={BACK} /></button>
          {edit ? (
            <form className="grow row-h" onSubmit={(e) => { e.preventDefault(); const v = e.target.nome.value; if (v.trim()) renameList(id, v); setEdit(false) }}>
              <input name="nome" className="renameinput" defaultValue={l.name} autoFocus maxLength={40} aria-label="Nome da lista" />
              <button className="btn sm primary">Salvar</button>
            </form>
          ) : <h1 className="h-sm grow">{l.emoji || '📋'} {l.name}</h1>}
          <div className="menuwrap">
            <button className="back static" onClick={() => setMenu(!menu)} aria-label="Opções da lista"><Icone nome="opcoes" size={20} /></button>
            {menu && (
              <div className="menu" role="menu">
                <button role="menuitem" onClick={() => { setMenu(false); setEdit(true) }}><IconeTexto nome="editar" /> Renomear</button>
                <button role="menuitem" className="danger" onClick={() => { setMenu(false); if (confirm(`Apagar a lista “${l.name}”? Os títulos continuam na sua Minha lista.`)) { deleteList(id); nav(-1) } }}>Apagar lista</button>
              </div>
            )}
          </div>
        </div>
      </header>
      <p className="muted sm">{list.length} título{list.length === 1 ? '' : 's'}{list.length ? ` · ${seen} visto${seen === 1 ? '' : 's'}` : ''}</p>
      {!list.length && <div className="empty"><p>Lista vazia. Abra um filme ou série, toque em ⋮ e em “Adicionar a uma lista”.</p></div>}
      <div className="grid">
        {list.map((it) => (
          <div key={`${it.media_type}${it.tmdb_id}`} className="recard gridcard">
            <Card it={{ ...it }} type={it.media_type} badge={titles[`${it.media_type}:${it.tmdb_id}`]?.status === 'assistido' ? '✓ Já vi' : null} />
            <button className="x" aria-label={`Tirar ${it.title} da lista`} onClick={() => toggleInList(id, it)}><Icone nome="fechar" size={16} /></button>
          </div>
        ))}
      </div>
    </div>
  )
}
