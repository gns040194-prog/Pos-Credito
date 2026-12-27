import { useDislikes } from '../dislike'
import { lazy, Suspense, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import PushToggle from '../components/PushToggle'
import PushTime from '../components/PushTime'
import ThemePicker from '../components/ThemePicker'
import { useStore, useProfile } from '../store'
import { Row, Group } from '../components/Settings'
import { CONTACT_EMAIL } from '../config'
import { StatsPanel } from './Stats'
import CityPicker from '../components/CityPicker'
import { getCity } from '../cinemas'
import { spoilerProtection, setSpoilerProtection } from '../prefs'
import { Avatar, Icon, BACK } from '../components/ui'
import { supportVisible } from '../config'
import { useFlag } from '../flags'
import { Icone } from '../components/Icone'
import Assistindo from '../components/Assistindo'

const EditarPerfil = lazy(() => import('../components/EditarPerfil'))

const PEN = 'editar'

export default function Profile({ user }) {
  const nope = useDislikes()
  const pix = useFlag('pix') // apoio por Pix: interruptor do painel (desligado se não der para ler)
  const nav = useNavigate()
  const myName = useStore((s) => s.names[user.id]) || user.email.split('@')[0]
  const me = useProfile(user.id)
  const novo = useStore((s) => s.perfilCols !== false) // o banco já tem foto, frase e assistindo agora
  const [editing, setEditing] = useState(false)
  const [cityOpen, setCityOpen] = useState(false)
  const [city, setCityState] = useState(getCity)
  useEffect(() => {
    const f = () => { setCityState(getCity()); setSpoiler(spoilerProtection()) }
    window.addEventListener('poscredito:cidade', f); window.addEventListener('poscredito:spoiler', f)
    return () => { window.removeEventListener('poscredito:cidade', f); window.removeEventListener('poscredito:spoiler', f) }
  }, [])
  const [spoiler, setSpoiler] = useState(spoilerProtection)

  return (
    <div className="page profile">
      <div className="dtop"><button className="back static" onClick={() => nav(-1)} aria-label="Voltar"><Icon d={BACK} /></button></div>

      <div className="pcols">
      <div className="pcol">
      <div className="phero">
        <button className="pava" onClick={() => setEditing(true)} aria-label="Trocar foto ou avatar">
          <Avatar id={user.id} name={myName} size={100} />
          {novo && <span className="pcam" aria-hidden="true"><Icone nome="foto" size={16} /></span>}
        </button>
        <button className="pname" onClick={() => setEditing(true)} aria-label="Editar perfil">
          {myName} <Icon d={PEN} size={16} />
        </button>
        {me?.bio ? <p className="pbio">{me.bio}</p> : novo && <button className="link sm" onClick={() => setEditing(true)}>Escrever uma frase sobre você</button>}
        <Assistindo p={me} />
        <span className="muted xs">{novo ? 'Só a sua bolha e quem assiste junto com você veem isso' : 'Seu apelido aparece para quem assiste junto com você'}</span>
      </div>

      {/* Logo de cara: rever o tutorial e falar com a gente (antes ficavam escondidos no Sobre) */}
      <Group>
        <Row icon="tutorial" title="Ver tutorial de novo" sub="E deixar o app com a sua cara" onClick={() => window.dispatchEvent(new Event('poscredito:tutorial'))} />
        <Row icon="ideia" title="Sugestões e problemas" sub="Mande ideias, avise de erros, acompanhe o andamento" onClick={() => nav('/sugestoes')} chevron />
        {CONTACT_EMAIL && <Row icon="conversa" title="Fale conosco" sub="Dúvidas, ideias ou problemas" onClick={() => (location.href = `mailto:${CONTACT_EMAIL}?subject=Pós-Crédito`)} />}
      </Group>

      <h2 className="ptitle">Seus números</h2>
      <StatsPanel />

      </div>
      <div className="pcol">
      <Group title="Preferências">
        <PushToggle row />
        <PushTime />
        <ThemePicker />
        <Row icon="olho-fechado" title="Proteção contra spoiler" sub="Desfoca imagens e esconde resumos de episódios que você não viu"
          onClick={() => { setSpoilerProtection(!spoiler); setSpoiler(!spoiler) }}
          right={<span className={`switch ${spoiler ? 'on' : ''}`} aria-hidden="true"><i /></span>} />
        <Row icon="local" title="Sua cidade" sub={city ? `${city.name} · ${city.uf} — para ver os cinemas` : 'Escolha para ver em quais cinemas os filmes estão'} onClick={() => setCityOpen(true)} />
        {nope.length > 0 && <Row icon="nao-curto" title="Não curto" sub={`${nope.length} título${nope.length > 1 ? 's' : ''} fora das suas recomendações`} onClick={() => nav('/nao-curto')} chevron />}
        <Row icon="personalizar" title="Personalizar início" sub="Ordem e fileiras da tela inicial" onClick={() => nav('/', { state: { personalizar: true } })} chevron />
      </Group>
      <Group title="Social">
        <Row icon="bolha" title="Juntos" sub="Sua bolha, escolher juntos e o que vocês assistem junto" onClick={() => nav('/juntos')} chevron />
      </Group>
      <Group>
        <Row icon="perfil" title="Minha conta" sub="Dados, backup, sair e excluir conta" onClick={() => nav('/conta')} chevron />
        <Row icon="sobre" title="Sobre" sub="Tutorial, privacidade e termos" onClick={() => nav('/sobre')} chevron />
        {supportVisible() && pix && <Row icon="apoiar" title="Apoiar o desenvolvedor" sub="Opcional, por Pix. Não libera nada." onClick={() => nav('/apoie')} chevron />}
      </Group>

      </div>
      </div>
      {cityOpen && <CityPicker onClose={() => setCityOpen(false)} />}
      {editing && <Suspense fallback={null}><EditarPerfil user={user} onClose={() => setEditing(false)} /></Suspense>}
    </div>
  )
}
