import { supabase } from '../supabase'
import PushToggle from '../components/PushToggle'
import BubbleSettings from '../components/BubbleSettings'
import { disablePush } from '../push'
import { useState } from 'react'
import { useStore, useSyncStatus, sync, getState, setNickname } from '../store'

export default function Profile({ user }) {
  const lastSync = useStore((s) => s.lastSync)
  const pending = useStore((s) => s.outbox.length)
  const status = useSyncStatus()
  const myName = useStore((s) => s.names[user.id]) || ''
  const [nick, setNick] = useState(null)
  const [saved, setSaved] = useState(false)
  async function saveNick(e) {
    e.preventDefault()
    try {
      await setNickname(nick ?? myName)
      setSaved(true)
      setNick(null)
      setTimeout(() => setSaved(false), 2000)
    } catch {
      alert('Precisa de internet para salvar o apelido.')
    }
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

  return (
    <div className="page">
      <header className="top"><h1>Perfil</h1></header>
      <section className="box">
        <p className="muted sm">Conectado como</p>
        <p><strong>{user.email}</strong></p>
        <form className="nickform" onSubmit={saveNick}>
          <label className="muted sm" htmlFor="nick">Apelido (aparece para quem assiste junto com você)</label>
          <div className="row-h">
            <input id="nick" maxLength={30} value={nick ?? myName} onChange={(e) => setNick(e.target.value)} placeholder="Seu apelido" />
            <button className="btn" disabled={nick === null || !nick.trim()}>{saved ? 'Salvo!' : 'Salvar'}</button>
          </div>
        </form>
      </section>
      <PushToggle />
      <BubbleSettings />
      <section className="box">
        <h2>Sincronização</h2>
        <p className="sm">
          {status === 'offline' ? 'Sem internet. Suas alterações estão salvas no aparelho.' :
            status === 'error' ? 'Houve uma falha ao sincronizar.' :
            status === 'syncing' ? 'Sincronizando…' : 'Tudo sincronizado.'}
        </p>
        {pending > 0 && <p className="muted sm">{pending} alteração(ões) aguardando envio.</p>}
        {lastSync && <p className="muted xs">Última sincronização: {new Date(lastSync).toLocaleString('pt-BR')}</p>}
        <button className="btn" onClick={sync}>Sincronizar agora</button>
      </section>
      <section className="box">
        <h2>Seus dados</h2>
        <div className="btnrow">
          <button className="btn" onClick={exportData}>Baixar cópia (backup)</button>
          <button className="btn ghost danger" onClick={wipe}>Apagar meus dados</button>
        </div>
      </section>
      <button className="btn wide" onClick={async () => { await disablePush(); supabase.auth.signOut() }}>Sair</button>
      <footer className="credits">
        <img src="https://www.themoviedb.org/assets/2/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg" alt="TMDB" height="14" />
        <p className="muted xs">Este app usa a API do TMDB, mas não é endossado nem certificado pelo TMDB.</p>
      </footer>
    </div>
  )
}
