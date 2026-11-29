// Minha conta: dados da conta, backup, sair e excluir conta
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'
import { disablePush } from '../push'
import { useStore, useSyncStatus, sync, getState, getSetting } from '../store'
import { Row, Group } from '../components/Settings'
import { Icon, BACK } from '../components/ui'

export function exportData(user) {
  const s = getState()
  const data = {
    app: 'Pós-Crédito', gerado_em: new Date().toISOString(),
    conta: { email: user.email, apelido: s.names[user.id] || null },
    titulos: s.titles, episodios: s.episodes, listas: s.lists, itens_das_listas: s.listItems, favoritos: s.favs,
    configuracoes: { cidade: getSetting('cidade') || null, inicio: getSetting('inicio') || null, spoiler: getSetting('spoiler') },
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `pos-credito-meus-dados-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

function clearDevice() {
  try { Object.keys(localStorage).filter((k) => k.startsWith('poscredito:')).forEach((k) => localStorage.removeItem(k)) } catch { /* ignora */ }
}

function DeleteSheet({ user, onClose }) {
  const [txt, setTxt] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  const ok = txt.trim().toUpperCase() === 'EXCLUIR'
  async function go() {
    setBusy(true); setErr(null)
    try { await disablePush() } catch { /* segue */ }
    const { error } = await supabase.rpc('delete_my_account')
    if (error) {
      setBusy(false)
      setErr(/fetch|network/i.test(error.message || '') ? 'Sem internet. Conecte-se e tente de novo.'
        : error.code === 'PGRST202' ? 'A exclusão ainda não foi ativada no servidor. Tente mais tarde.'
        : 'Não consegui excluir agora. Tente de novo em instantes.')
      return
    }
    clearDevice()
    await supabase.auth.signOut({ scope: 'local' }).catch(() => {})
    location.hash = '#/'
    location.reload()
  }
  return (
    <div className="sheetwrap" onClick={busy ? undefined : onClose}>
      <div className="sheet delsheet" role="dialog" aria-label="Excluir conta" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <p className="sheettitle"><b>Excluir conta</b></p>
        <p className="sm">Isso apaga <b>na hora e para sempre</b>:</p>
        <ul className="sm dellist">
          <li>sua lista, episódios, notas e listas personalizadas;</li>
          <li>favoritos, configurações e estatísticas;</li>
          <li>sua bolha, indicações e os grupos de “Assistir junto” que você criou;</li>
          <li>seu login ({user.email}).</li>
        </ul>
        <button className="btn wide ghost" onClick={() => exportData(user)}>💾 Baixar meus dados antes</button>
        <label className="sm delconfirm"><span>Para confirmar, digite <b>EXCLUIR</b></span>
          <input value={txt} onChange={(e) => setTxt(e.target.value)} autoCapitalize="characters" autoComplete="off" aria-label="Digite EXCLUIR para confirmar" />
        </label>
        {err && <p className="err sm" role="alert">{err}</p>}
        <div className="delbtns">
          <button className="btn ghost" onClick={onClose} disabled={busy}>Cancelar</button>
          <button className="btn danger" disabled={!ok || busy} onClick={go}>{busy ? 'Excluindo…' : 'Excluir conta'}</button>
        </div>
      </div>
    </div>
  )
}

export default function Account({ user }) {
  const nav = useNavigate()
  const lastSync = useStore((s) => s.lastSync)
  const pending = useStore((s) => s.outbox.length)
  const status = useSyncStatus()
  const [del, setDel] = useState(false)
  const providers = user.app_metadata?.providers || [user.app_metadata?.provider].filter(Boolean)
  const how = providers.includes('google') ? (providers.includes('email') ? 'Google e e-mail com senha' : 'Conta Google') : 'E-mail e senha'
  const since = user.created_at ? new Date(user.created_at).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }) : null
  const syncText = status === 'offline' ? 'Sem internet — tudo salvo no aparelho' : status === 'error' ? 'Falha ao sincronizar — toque para tentar' :
    status === 'syncing' ? 'Sincronizando…' : pending ? `${pending} alteração(ões) aguardando` : lastSync ? `Tudo certo · ${new Date(lastSync).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}` : 'Tudo certo'

  async function wipe() {
    if (!confirm('Zerar sua lista (títulos, notas, episódios e listas)? Sua conta continua. Isso não pode ser desfeito.')) return
    const r = await Promise.all([
      supabase.from('watched_episodes').delete().eq('user_id', user.id),
      supabase.from('user_titles').delete().eq('user_id', user.id),
      supabase.from('user_lists').delete().eq('user_id', user.id),
    ])
    if (r.some((x) => x.error && /fetch|network/i.test(x.error.message || ''))) return alert('Precisa de internet para zerar a lista.')
    try { localStorage.removeItem(`poscredito:${user.id}`) } catch { /* ignora */ }
    location.reload()
  }

  return (
    <div className="page profile">
      <div className="dtop"><button className="back static" onClick={() => nav(-1)} aria-label="Voltar"><Icon d={BACK} /></button></div>
      <h1 className="h-sm">Minha conta</h1>
      <Group>
        <Row icon="✉️" title={user.email} sub={`Entrada: ${how}${since ? ` · desde ${since}` : ''}`} />
        <Row icon="🔄" title="Sincronizar" sub={syncText} onClick={sync} />
      </Group>
      <Group title="Seus dados">
        <Row icon="📥" title="Importar de outro app" sub="IMDb, Letterboxd ou Netflix" onClick={() => nav('/importar')} chevron />
        <Row icon="💾" title="Baixar meus dados" sub="Arquivo com tudo o que está na sua conta" onClick={() => exportData(user)} />
        <Row icon="🧹" title="Zerar minha lista" sub="Apaga títulos, notas e episódios, mas mantém a conta" onClick={wipe} />
      </Group>
      <Group>
        <Row icon="↩️" title="Sair" onClick={async () => { await disablePush(); supabase.auth.signOut() }} />
        <Row icon="🗑️" title="Excluir conta" sub="Apaga a conta e todos os dados" danger onClick={() => setDel(true)} />
      </Group>
      {del && <DeleteSheet user={user} onClose={() => setDel(false)} />}
    </div>
  )
}
