import { useEffect, useState } from 'react'
import { supabase, sendRecoveryEmail } from '../supabase'
import { startGoogle } from '../googleLogin'
import GoogleIcon from '../components/GoogleIcon'
import { countLoginView } from '../visits'
import { PITCH, Seal } from '../components/Pitch'

const MSG = {
  'Invalid login credentials': 'E-mail ou senha incorretos.',
  'User already registered': 'Este e-mail já tem conta. Use "Entrar".',
  'Email not confirmed': 'Confirme seu e-mail pelo link que enviamos antes de entrar.',
  'New password should be different from the old password.': 'A nova senha precisa ser diferente da atual.',
}
const RULE = 'A senha precisa ter pelo menos 8 caracteres, com letras e números.'
const strong = (p) => p.length >= 8 && /[a-zA-Z]/.test(p) && /\d/.test(p)
const tr = (m) => MSG[m] || (m?.includes('Password should') || m?.toLowerCase().includes('weak') ? RULE : m)

const LINK_ERROR = 'Esse link do e-mail já foi usado ou venceu. Para trocar a senha, toque em “Esqueci minha senha” e peça um novo.'

export default function Auth({ recovery, start, onBack, backLabel = '← Voltar ao convite', onVisit, linkError }) {
  const [mode, setMode] = useState(recovery ? 'nova' : start || 'entrar')
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [again, setAgain] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(linkError ? { ok: false, t: LINK_ERROR } : null)
  const [saved, setSaved] = useState(false)

  // Conta a abertura da tela de login (só o total do dia, sem saber quem é). Troca de senha não conta.
  useEffect(() => { if (!recovery) countLoginView() }, [recovery])

  async function submit(e) {
    e.preventDefault()
    if ((mode === 'criar' || mode === 'nova') && !strong(pass)) return setMsg({ ok: false, t: RULE })
    if (mode === 'nova' && pass !== again) return setMsg({ ok: false, t: 'A confirmação não bate com a nova senha.' })
    setBusy(true)
    setMsg(null)
    let r
    const redirectTo = window.location.origin + window.location.pathname
    if (mode === 'entrar') r = await supabase.auth.signInWithPassword({ email, password: pass })
    else if (mode === 'criar') {
      r = await supabase.auth.signUp({ email, password: pass, options: { emailRedirectTo: redirectTo } })
      if (!r.error && !r.data.session) setMsg({ ok: true, t: 'Conta criada! Abra o link que enviamos para o seu e-mail para confirmar.' })
    } else if (mode === 'esqueci') {
      r = await sendRecoveryEmail(email, redirectTo)
      if (!r.error) setMsg({ ok: true, t: 'Se o e-mail tiver conta, você vai receber um link para criar uma nova senha.' })
    } else if (mode === 'nova') {
      r = await supabase.auth.updateUser({ password: pass })
      if (!r.error) {
        // confirma na tela e entra no app já com a senha nova
        setSaved(true)
        setMsg({ ok: true, t: 'Senha nova salva! Entrando…' })
        setTimeout(() => { window.history.replaceState(null, '', window.location.pathname); window.location.reload() }, 1500)
        return
      }
    }
    if (r?.error) setMsg({ ok: false, t: tr(r.error.message) })
    setBusy(false)
  }

  async function google() {
    setMsg(null)
    const { error } = await startGoogle()
    if (error) setMsg({ ok: false, t: tr(error) })
  }

  const titles = { entrar: 'Entrar', criar: 'Criar conta', esqueci: 'Recuperar senha', nova: 'Nova senha' }
  return (
    <div className="auth">
      {onBack && <button className="link authback" onClick={onBack}>{backLabel}</button>}
      <img src="./simbolo.svg" alt="" width="72" height="72" />
      <h1>Pós-Crédito</h1>
      <p className="pitch">{PITCH}</p>
      {!recovery && <Seal />}
      <form onSubmit={submit} className="authform">
        {mode !== 'nova' && (
          <>
            <button type="button" className="btn google" onClick={google}>
              <GoogleIcon />
              Entrar com Google
            </button>
            <div className="or"><span>ou com e-mail</span></div>
          </>
        )}
        <h2>{titles[mode]}</h2>
        {mode !== 'nova' && (
          <label>E-mail
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
        )}
        {mode !== 'esqueci' && (
          <label>{mode === 'nova' ? 'Nova senha' : 'Senha'}
            <input type="password" required minLength={mode === 'entrar' ? 6 : 8} autoComplete={mode === 'entrar' ? 'current-password' : 'new-password'}
              value={pass} onChange={(e) => setPass(e.target.value)} />
            {mode !== 'entrar' && <span className="xs">Mínimo de 8 caracteres, com letras e números.</span>}
          </label>
        )}
        {mode === 'nova' && (
          <label>Confirme a nova senha
            <input type="password" required minLength={8} autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} />
          </label>
        )}
        {msg && <p className={msg.ok ? 'ok' : 'err'} role="alert">{msg.t}</p>}
        <button className="btn primary" disabled={busy || saved}>{busy || saved ? 'Aguarde…' : titles[mode]}</button>
        {mode === 'entrar' && <button type="button" className="btn ghost" onClick={() => setMode('criar')}>Criar conta</button>}
        {mode === 'criar' && <button type="button" className="btn ghost" onClick={() => setMode('entrar')}>Já tenho conta</button>}
        <p className="muted xs terms">Ao continuar, você concorda com os <a href="#/termos">Termos de uso</a> e a <a href="#/privacidade">Política de privacidade</a>.</p>
        <div className="authlinks">
          {mode === 'esqueci' && <button type="button" className="link" onClick={() => setMode('entrar')}>Já tenho conta</button>}
          {mode === 'esqueci' && <button type="button" className="link" onClick={() => setMode('criar')}>Criar conta</button>}
          {mode === 'entrar' && <button type="button" className="link" onClick={() => setMode('esqueci')}>Esqueci minha senha</button>}
        </div>
      </form>
      {onVisit && !recovery && <button className="btn wide ghost visitbtn" onClick={onVisit}>Dar uma olhada sem conta</button>}
    </div>
  )
}
