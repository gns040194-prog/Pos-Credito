import { useDislikes } from '../dislike'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PushToggle from '../components/PushToggle'
import PushTime from '../components/PushTime'
import ThemePicker from '../components/ThemePicker'
import { useStore, setNickname } from '../store'
import { Row, Group } from '../components/Settings'
import { CONTACT_EMAIL } from '../config'
import { StatsPanel } from './Stats'
import CityPicker from '../components/CityPicker'
import { getCity } from '../cinemas'
import { spoilerProtection, setSpoilerProtection } from '../prefs'
import { Avatar, Icon, BACK } from '../components/ui'
import { supportVisible } from '../config'
import { useFlag } from '../flags'

const PEN = 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z'

export default function Profile({ user }) {
  const nope = useDislikes()
  const pix = useFlag('pix') // apoio por Pix: interruptor do painel (desligado se não der para ler)
  const nav = useNavigate()
  const myName = useStore((s) => s.names[user.id]) || user.email.split('@')[0]
  const [editing, setEditing] = useState(false)
  const [nick, setNick] = useState('')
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

      {/* Logo de cara: rever o tutorial e falar com a gente (antes ficavam escondidos no Sobre) */}
      <Group>
        <Row icon="🎓" title="Ver tutorial de novo" sub="E deixar o app com a sua cara" onClick={() => window.dispatchEvent(new Event('poscredito:tutorial'))} />
        <Row icon="💡" title="Sugestões e problemas" sub="Mande ideias, avise de erros, acompanhe o andamento" onClick={() => nav('/sugestoes')} chevron />
        {CONTACT_EMAIL && <Row icon="💬" title="Fale conosco" sub="Dúvidas, ideias ou problemas" onClick={() => (location.href = `mailto:${CONTACT_EMAIL}?subject=Pós-Crédito`)} />}
      </Group>

      <h2 className="ptitle">Seus números</h2>
      <StatsPanel />

      </div>
      <div className="pcol">
      <Group title="Preferências">
        <PushToggle row />
        <PushTime />
        <ThemePicker />
        <Row icon="🙈" title="Proteção contra spoiler" sub="Desfoca imagens e esconde resumos de episódios que você não viu"
          onClick={() => { setSpoilerProtection(!spoiler); setSpoiler(!spoiler) }}
          right={<span className={`switch ${spoiler ? 'on' : ''}`} aria-hidden="true"><i /></span>} />
        <Row icon="🎬" title="Sua cidade" sub={city ? `${city.name} · ${city.uf} — para ver os cinemas` : 'Escolha para ver em quais cinemas os filmes estão'} onClick={() => setCityOpen(true)} />
        {nope.length > 0 && <Row icon="🙅" title="Não curto" sub={`${nope.length} título${nope.length > 1 ? 's' : ''} fora das suas recomendações`} onClick={() => nav('/nao-curto')} chevron />}
        <Row icon="⚙️" title="Personalizar início" sub="Ordem e fileiras da tela inicial" onClick={() => nav('/', { state: { personalizar: true } })} chevron />
      </Group>
      <Group title="Social">
        <Row icon="🫧" title="Juntos" sub="Sua bolha, escolher juntos e o que vocês assistem junto" onClick={() => nav('/juntos')} chevron />
      </Group>
      <Group>
        <Row icon="👤" title="Minha conta" sub="Dados, backup, sair e excluir conta" onClick={() => nav('/conta')} chevron />
        <Row icon="ℹ️" title="Sobre" sub="Tutorial, privacidade e termos" onClick={() => nav('/sobre')} chevron />
        {supportVisible() && pix && <Row icon="🤝" title="Apoiar o desenvolvedor" sub="Opcional, por Pix. Não libera nada." onClick={() => nav('/apoie')} chevron />}
      </Group>

      </div>
      </div>
      {cityOpen && <CityPicker onClose={() => setCityOpen(false)} />}
    </div>
  )
}
