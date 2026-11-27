import { useState } from 'react'
import { supabase } from '../supabase'

const MSG = {
  'Invalid login credentials': 'E-mail ou senha incorretos.',
  'User already registered': 'Este e-mail já tem conta. Use "Entrar".',
  'Email not confirmed': 'Confirme seu e-mail pelo link que enviamos antes de entrar.',
}
const tr = (m) => MSG[m] || (m?.includes('Password should') ? 'A senha precisa ter pelo menos 6 caracteres.' : m)

export default function Auth({ recovery }) {
  const [mode, setMode] = useState(recovery ? 'nova' : 'entrar')
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    let r
    const redirectTo = window.location.origin + window.location.pathname
    if (mode === 'entrar') r = await supabase.auth.signInWithPassword({ email, password: pass })
    else if (mode === 'criar') {
      r = await supabase.auth.signUp({ email, password: pass, options: { emailRedirectTo: redirectTo } })
      if (!r.error && !r.data.session) setMsg({ ok: true, t: 'Conta criada! Abra o link que enviamos para o seu e-mail para confirmar.' })
    } else if (mode === 'esqueci') {
      r = await supabase.auth.resetPasswordForEmail(email, { redirectTo })
      if (!r.error) setMsg({ ok: true, t: 'Se o e-mail tiver conta, você vai receber um link para criar uma nova senha.' })
    } else if (mode === 'nova') {
      r = await supabase.auth.updateUser({ password: pass })
      if (!r.error) {
        window.history.replaceState(null, '', window.location.pathname)
        window.location.reload()
      }
    }
    if (r?.error) setMsg({ ok: false, t: tr(r.error.message) })
    setBusy(false)
  }

  const titles = { entrar: 'Entrar', criar: 'Criar conta', esqueci: 'Recuperar senha', nova: 'Nova senha' }
  return (
    <div className="auth">
      <img src="./icon.svg" alt="" width="72" height="72" />
      <h1>Pós-Crédito</h1>
      <p className="muted">Seus filmes e séries, episódio por episódio.</p>
      <form onSubmit={submit} className="authform">
        <h2>{titles[mode]}</h2>
        {mode !== 'nova' && (
          <label>E-mail
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
        )}
        {mode !== 'esqueci' && (
          <label>{mode === 'nova' ? 'Nova senha' : 'Senha'}
            <input type="password" required minLength={6} autoComplete={mode === 'entrar' ? 'current-password' : 'new-password'}
              value={pass} onChange={(e) => setPass(e.target.value)} />
          </label>
        )}
        {msg && <p className={msg.ok ? 'ok' : 'err'} role="alert">{msg.t}</p>}
        <button className="btn primary" disabled={busy}>{busy ? 'Aguarde…' : titles[mode]}</button>
        <div className="authlinks">
          {mode !== 'entrar' && <button type="button" className="link" onClick={() => setMode('entrar')}>Já tenho conta</button>}
          {mode !== 'criar' && mode !== 'nova' && <button type="button" className="link" onClick={() => setMode('criar')}>Criar conta</button>}
          {mode === 'entrar' && <button type="button" className="link" onClick={() => setMode('esqueci')}>Esqueci minha senha</button>}
        </div>
      </form>
    </div>
  )
}
