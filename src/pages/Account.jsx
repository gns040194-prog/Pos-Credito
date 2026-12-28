// Minha conta: dados da conta, trocar senha, backup, sair e excluir conta
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../supabase'
import { disablePush } from '../push'
import { apagarFotos } from '../perfil'
import { useStore, useSyncStatus, sync, getState, getSetting } from '../store'
import { Row, Group } from '../components/Settings'
import { Icon, BACK } from '../components/ui'
import { IconeTexto } from '../components/Icone'

export function exportData(user) {
  const s = getState()
  const data = {
    app: 'Pós-Crédito', gerado_em: new Date().toISOString(),
    conta: { email: user.email, apelido: s.names[user.id] || null, perfil: s.profiles?.[user.id] || null },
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
    try { await apagarFotos() } catch { /* sem foto ou sem a pasta ainda: segue */ }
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
          <li>seu perfil (foto ou avatar, frase e assistindo agora);</li>
          <li>sua bolha, indicações e os grupos de “Assistir junto” que você criou;</li>
          <li>seu login ({user.email}).</li>
        </ul>
        <button className="btn wide ghost" onClick={() => exportData(user)}><IconeTexto nome="baixar" /> Baixar meus dados antes</button>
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

// Mesma regra do cadastro (tela de entrada)
const PW_RULE = 'A senha precisa ter pelo menos 8 caracteres, com letras e números.'
const strongPw = (p) => p.length >= 8 && /[a-zA-Z]/.test(p) && /\d/.test(p)
const offline = (e) => /fetch|network/i.test(e?.message || '')

/** Trocar senha logado: confere a senha atual, depois grava a nova (sem chave especial, só o próprio login) */
function PasswordSheet({ user, onClose }) {
  const [cur, setCur] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const [done, setDone] = useState(false)
  const fail = (t) => { setMsg(t); setBusy(false) }

  async function save(e) {
    e.preventDefault()
    setMsg(null)
    if (!cur) return setMsg('Digite sua senha atual.')
    if (!strongPw(next)) return setMsg(PW_RULE)
    if (next !== again) return setMsg('A confirmação não bate com a nova senha.')
    if (next === cur) return setMsg('A nova senha precisa ser diferente da atual.')
    setBusy(true)
    // 1) Confere a senha atual entrando de novo com ela (mesma conta, nada muda se estiver errada)
    const chk = await supabase.auth.signInWithPassword({ email: user.email, password: cur })
    if (chk.error) return fail(offline(chk.error) ? 'Sem internet. Conecte-se e tente de novo.'
      : /invalid login/i.test(chk.error.message || '') ? 'Senha atual incorreta.'
      : 'Não consegui conferir sua senha agora. Tente de novo em instantes.')
    if (chk.data?.user?.id && chk.data.user.id !== user.id) return fail('Não consegui conferir sua senha agora. Tente de novo em instantes.')
    // 2) Grava a nova senha
    const { error } = await supabase.auth.updateUser({ password: next })
    if (error) {
      const m = error.message || ''
      return fail(offline(error) ? 'Sem internet. Conecte-se e tente de novo.'
        : /different from the old|same_password/i.test(m + (error.code || '')) ? 'A nova senha precisa ser diferente da atual.'
        : /password should|weak/i.test(m) ? PW_RULE
        : 'Não consegui trocar a senha agora. Tente de novo em instantes.')
    }
    setBusy(false)
    setDone(true)
  }

  return (
    <div className="sheetwrap" onClick={busy ? undefined : onClose}>
      <div className="sheet" role="dialog" aria-label="Trocar senha" onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <p className="sheettitle"><b>Trocar senha</b></p>
        {done ? (
          <>
            <p className="ok" role="status">Senha trocada! Da próxima vez que entrar, use a nova senha.</p>
            <button className="btn primary wide" onClick={onClose}>Pronto</button>
          </>
        ) : (
          <form className="pwform" onSubmit={save}>
            <label>Senha atual
              <input type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} />
            </label>
            <label>Nova senha
              <input type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} />
              <span className="xs">Mínimo de 8 caracteres, com letras e números.</span>
            </label>
            <label>Confirme a nova senha
              <input type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />
            </label>
            {msg && <p className="err" role="alert">{msg}</p>}
            <p className="muted xs">Esqueceu a senha atual? Saia e toque em “Esqueci minha senha” na tela de entrada.</p>
            <div className="delbtns">
              <button type="button" className="btn ghost" onClick={onClose} disabled={busy}>Cancelar</button>
              <button className="btn primary" disabled={busy}>{busy ? 'Trocando…' : 'Trocar senha'}</button>
            </div>
          </form>
        )}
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
  const [pw, setPw] = useState(false)
  const providers = user.app_metadata?.providers || [user.app_metadata?.provider].filter(Boolean)
  // Quem entrou só com Google não tem senha aqui (a senha é a da conta Google)
  const hasPassword = providers.length === 0 || providers.includes('email')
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
        <Row icon="email" title={user.email} sub={`Entrada: ${how}${since ? ` · desde ${since}` : ''}`} />
        {hasPassword && <Row icon="chave" title="Trocar senha" sub="Pede a senha atual e a nova" onClick={() => setPw(true)} />}
        <Row icon="sincronizar" title="Sincronizar" sub={syncText} onClick={sync} />
      </Group>
      <Group title="Seus dados">
        <Row icon="importar" title="Importar de outro app" sub="IMDb, Letterboxd, Netflix ou TV Time" onClick={() => nav('/importar')} chevron />
        <Row icon="baixar" title="Baixar meus dados" sub="Arquivo com tudo o que está na sua conta" onClick={() => exportData(user)} />
        <Row icon="limpar" title="Zerar minha lista" sub="Apaga títulos, notas e episódios, mas mantém a conta" onClick={wipe} />
      </Group>
      <Group>
        <Row icon="sair" title="Sair" onClick={async () => { await disablePush(); supabase.auth.signOut() }} />
        <Row icon="apagar" title="Excluir conta" sub="Apaga a conta e todos os dados" danger onClick={() => setDel(true)} />
      </Group>
      {pw && <PasswordSheet user={user} onClose={() => setPw(false)} />}
      {del && <DeleteSheet user={user} onClose={() => setDel(false)} />}
    </div>
  )
}
