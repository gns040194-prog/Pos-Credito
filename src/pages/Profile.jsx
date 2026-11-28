import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'
import PushToggle from '../components/PushToggle'
import BubbleSettings from '../components/BubbleSettings'
import { disablePush } from '../push'
import { useStore, useSyncStatus, sync, getState, setNickname } from '../store'
import { StatsPanel } from './Stats'
import CityPicker from '../components/CityPicker'
import { getCity } from '../cinemas'
import { spoilerProtection, setSpoilerProtection } from '../prefs'
import { Avatar, Icon, BACK } from '../components/ui'

const PEN = 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z'

function Row({ icon, title, sub, onClick, danger, right, children }) {
  return (
    <li>
      <button className={`srow ${danger ? 'danger' : ''}`} onClick={onClick}>
        <span className="sicon" aria-hidden="true">{icon}</span>
        <span className="grow"><span className="stitle">{title}</span>{sub && <span className="muted xs">{sub}</span>}</span>
        {right}
      </button>
      {children}
    </li>
  )
}

export default function Profile({ user }) {
  const nav = useNavigate()
  const lastSync = useStore((s) => s.lastSync)
  const pending = useStore((s) => s.outbox.length)
  const status = useSyncStatus()
  const myName = useStore((s) => s.names[user.id]) || user.email.split('@')[0]
  const [editing, setEditing] = useState(false)
  const [nick, setNick] = useState('')
  const [bubbleOpen, setBubbleOpen] = useState(false)
  const [cityOpen, setCityOpen] = useState(false)
  const [city, setCityState] = useState(getCity)
  useEffect(() => {
    const f = () => { setCityState(getCity()); setSpoiler(spoilerProtection()) }
    window.addEventListener('poscredito:cidade', f); window.addEventListener('poscredito:spoiler', f)
    return () => { window.removeEventListener('poscredito:cidade', f); window.removeEventListener('poscredito:spoiler', f) }
  }, [])
  const [spoiler, setSpoiler] = useState(spoilerProtection)

  async function saveNick(e) {
    e.preventDefault()
    if (!nick.trim()) return setEditing(false)
    try { await setNickname(nick); setEditing(false) } catch { alert('Precisa de internet para salvar o apelido.') }
  }
  async function wipe() {
    if (!confirm('Apagar TODOS os seus dados (lista, notas e episódios)? Isso não pode ser desfeito.')) return
    await supabase.from('watched_episodes').delete().eq('user_id', user.id)
    await supabase.from('user_titles').delete().eq('user_id', user.id)
    try { localStorage.removeItem(`poscredito:${user.id}`) } catch { /* ignora */ }
    location.reload()
  }
  function exportData() {
    const { titles, episodes } = getState()
    const blob = new Blob([JSON.stringify({ titles, episodes }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'pos-credito-backup.json'
    a.click()
  }
  const syncText = status === 'offline' ? 'Sem internet — tudo salvo no aparelho' : status === 'error' ? 'Falha ao sincronizar — toque para tentar' :
    status === 'syncing' ? 'Sincronizando…' : pending ? `${pending} alteração(ões) aguardando` : lastSync ? `Tudo certo · ${new Date(lastSync).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : 'Tudo certo'

  return (
    <div className="page profile">
      <div className="dtop"><button className="back static" onClick={() => nav(-1)} aria-label="Voltar"><Icon d={BACK} /></button></div>

      <div className="phero">
        <Avatar id={user.id} name={myName} size={76} />
        {editing ? (
          <form className="nickedit" onSubmit={saveNick}>
            <input autoFocus maxLength={30} value={nick} onChange={(e) => setNick(e.target.value)} placeholder="Seu apelido" aria-label="Apelido" />
            <button className="btn sm primary">Salvar</button>
          </form>
        ) : (
          <button className="pname" onClick={() => { setNick(myName); setEditing(true) }} aria-label="Editar apelido">
            {myName} <Icon d={PEN} size={16} />
          </button>
        )}
        <span className="muted xs">{user.email}</span>
        <span className="muted xs">Seu apelido aparece para quem assiste junto com você</span>
      </div>

      <h2 className="ptitle">Seus números</h2>
      <StatsPanel />

      <ul className="settings">
        <PushToggle row />
        <Row icon="🫧" title="Sua bolha" sub="Quem você indicou e quem te indicou" onClick={() => setBubbleOpen(!bubbleOpen)}
          right={<span className={`chev ${bubbleOpen ? 'open' : ''}`}>›</span>}>
          {bubbleOpen && <div className="sexpand"><BubbleSettings embedded /></div>}
        </Row>
        <Row icon="🔄" title="Sincronizar" sub={syncText} onClick={sync} />
        <Row icon="🙈" title="Proteção contra spoiler" sub="Desfoca imagens e esconde resumos de episódios que você não viu"
          onClick={() => { setSpoilerProtection(!spoiler); setSpoiler(!spoiler) }}
          right={<span className={`switch ${spoiler ? 'on' : ''}`} aria-hidden="true"><i /></span>} />
        <Row icon="🎬" title="Sua cidade" sub={city ? `${city.name} · ${city.uf} — para ver os cinemas` : 'Escolha para ver em quais cinemas os filmes estão'} onClick={() => setCityOpen(true)} />
        <Row icon="📥" title="Importar de outro app" sub="IMDb, Letterboxd ou Netflix" onClick={() => nav('/importar')} />
        <Row icon="🎓" title="Ver tutorial de novo" sub="E deixar o app com a sua cara" onClick={() => window.dispatchEvent(new Event('poscredito:tutorial'))} />
        <Row icon="💾" title="Baixar cópia dos meus dados" sub="Arquivo de backup" onClick={exportData} />
        <Row icon="🗑️" title="Apagar meus dados" danger onClick={wipe} />
        <Row icon="↩️" title="Sair" danger onClick={async () => { await disablePush(); supabase.auth.signOut() }} />
      </ul>

      {cityOpen && <CityPicker onClose={() => setCityOpen(false)} />}
      <footer className="credits">
        <img src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg" alt="TMDB" height="14" />
        <p className="muted xs">Este app usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.</p>
      </footer>
    </div>
  )
}
