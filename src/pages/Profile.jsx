import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PushToggle from '../components/PushToggle'
import BubbleSettings from '../components/BubbleSettings'
import { useStore, setNickname } from '../store'
import { Row, Group } from '../components/Settings'
import { StatsPanel } from './Stats'
import CityPicker from '../components/CityPicker'
import { getCity } from '../cinemas'
import { spoilerProtection, setSpoilerProtection } from '../prefs'
import { Avatar, Icon, BACK } from '../components/ui'

const PEN = 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z'

export default function Profile({ user }) {
  const nav = useNavigate()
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
  return (
    <div className="page profile">
      <div className="dtop"><button className="back static" onClick={() => nav(-1)} aria-label="Voltar"><Icon d={BACK} /></button></div>

      <div className="pcols">
      <div className="pcol">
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

      </div>
      <div className="pcol">
      <Group title="Preferências">
        <PushToggle row />
        <Row icon="🙈" title="Proteção contra spoiler" sub="Desfoca imagens e esconde resumos de episódios que você não viu"
          onClick={() => { setSpoilerProtection(!spoiler); setSpoiler(!spoiler) }}
          right={<span className={`switch ${spoiler ? 'on' : ''}`} aria-hidden="true"><i /></span>} />
        <Row icon="🎬" title="Sua cidade" sub={city ? `${city.name} · ${city.uf} — para ver os cinemas` : 'Escolha para ver em quais cinemas os filmes estão'} onClick={() => setCityOpen(true)} />
        <Row icon="⚙️" title="Personalizar início" sub="Ordem e fileiras da tela inicial" onClick={() => nav('/', { state: { personalizar: true } })} chevron />
      </Group>
      <Group title="Social">
        <Row icon="🫧" title="Sua bolha" sub="Quem você indicou e quem te indicou" onClick={() => setBubbleOpen(!bubbleOpen)}
          right={<span className={`chev ${bubbleOpen ? 'open' : ''}`}>›</span>}>
          {bubbleOpen && <div className="sexpand"><BubbleSettings embedded /></div>}
        </Row>
      </Group>
      <Group>
        <Row icon="👤" title="Minha conta" sub="Dados, backup, sair e excluir conta" onClick={() => nav('/conta')} chevron />
        <Row icon="ℹ️" title="Sobre" sub="Tutorial, privacidade e termos" onClick={() => nav('/sobre')} chevron />
      </Group>

      </div>
      </div>
      {cityOpen && <CityPicker onClose={() => setCityOpen(false)} />}
    </div>
  )
}
