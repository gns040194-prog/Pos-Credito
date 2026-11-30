import { useEffect, useState } from 'react'
import { HashRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { supabase } from './supabase'
import { isConfigured } from './config'
import { loadUser, clearUser } from './store'
import { BottomNav, SyncBadge, Spinner } from './components/ui'
import Auth from './pages/Auth'
import Home from './pages/Home'
import Search from './pages/Search'
import Details from './pages/Details'
import Season from './pages/Season'
import MyList from './pages/MyList'
import Stats from './pages/Stats'
import Profile from './pages/Profile'
import Notifications from './pages/Notifications'
import Invite from './pages/Invite'
import Recommendation from './pages/Recommendation'
import Explore from './pages/Explore'
import Person from './pages/Person'
import Dubber from './pages/Dubber'
import Import from './pages/Import'
import ListPage from './pages/ListPage'
import Retro from './pages/Retro'
import Juntos from './pages/Juntos'
import Support from './pages/Support'
import Feedback from './pages/Feedback'
import Calendar from './pages/Calendar'
import NotLiked from './pages/NotLiked'
import { pingToday } from './feedback'
import { supportVisible } from './config'
import Match from './pages/Match'
import Account from './pages/Account'
import About from './pages/About'
import Legal from './pages/Legal'
import PublicInvite from './pages/PublicInvite'
import Toaster from './components/Toast'
import ScrollArrows from './components/ScrollArrows'
import { ScrollManager } from './scrollMemory'
import Onboarding, { tutorialSeen } from './components/Onboarding'
import { getState, subscribe } from './store'

// Guarda o convite aberto antes do login (o login com Google perde o # do endereço)
const INV = 'poscredito:convite'
const m = location.hash.match(/#\/(convite|indicacao|juntos)\/([0-9a-f-]{36})/i)
if (m) try { localStorage.setItem(INV, `${m[1]}/${m[2]}`) } catch { /* ignora */ }

function PendingInvite() {
  const nav = useNavigate()
  useEffect(() => {
    let gid = null
    try { gid = localStorage.getItem(INV); localStorage.removeItem(INV) } catch { /* ignora */ }
    if (gid && !location.hash.includes(gid.split('/').pop())) nav(`/${gid.includes('/') ? gid : `convite/${gid}`}`)
  }, [nav])
  return null
}


function useInviteHash() {
  const get = () => { const m = location.hash.match(/^#\/(indicacao|convite|juntos)\/([0-9a-f-]{36})/i); return m ? { kind: m[1], id: m[2] } : null }
  const [inv, setInv] = useState(get)
  useEffect(() => {
    const f = () => setInv(get())
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return inv
}

function useLegalHash() {
  const get = () => (location.hash.match(/^#\/(privacidade|termos)\b/) || [])[1] || null
  const [doc, setDoc] = useState(get)
  useEffect(() => {
    const f = () => setDoc(get())
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  return doc
}

export default function App() {
  const [session, setSession] = useState(undefined)
  const [recovery, setRecovery] = useState(false)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((ev, s) => {
      if (ev === 'PASSWORD_RECOVERY') setRecovery(true)
      setSession(s)
      if (s && location.search.includes('code=') && ev !== 'PASSWORD_RECOVERY')
        history.replaceState(null, '', location.pathname + location.hash)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const legal = useLegalHash()
  const invite = useInviteHash()
  const [authMode, setAuthMode] = useState(null)
  const uid = session?.user?.id
  const [tutorial, setTutorial] = useState(false)
  // conta nova (lista vazia) e tutorial nunca visto: mostra depois da 1ª sincronização
  useEffect(() => {
    if (!uid || tutorialSeen(uid)) return
    const check = () => { const st = getState(); if (st.lastSync) { if (!Object.keys(st.titles).length) setTutorial(true); unsub() } }
    const unsub = subscribe(check)
    check()
    const open = () => setTutorial(true)
    window.addEventListener('poscredito:tutorial', open)
    return () => { unsub(); window.removeEventListener('poscredito:tutorial', open) }
  }, [uid])
  useEffect(() => {
    const open = () => setTutorial(true)
    window.addEventListener('poscredito:tutorial', open)
    return () => window.removeEventListener('poscredito:tutorial', open)
  }, [])
  useEffect(() => {
    if (uid) { loadUser(session.user); pingToday().catch(() => {}) }
    else clearUser()
  }, [uid]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!isConfigured)
    return (
      <div className="auth">
        <h1>Configuração pendente</h1>
        <p className="muted">Faltam as chaves do TMDB e do Supabase. Veja o README do projeto.</p>
      </div>
    )
  if (session === undefined) return <Spinner />
  if (!session || recovery) {
    // Política e termos ficam abertos para quem não tem conta
    if (!recovery && legal) return <Legal doc={legal} standalone />
    // link de indicação/convite sem conta: mostra a prévia primeiro (U de Útil)
    if (!recovery && invite && !authMode) return <PublicInvite kind={invite.kind} id={invite.id} onAuth={setAuthMode} />
    return <Auth recovery={recovery} start={authMode} onBack={invite ? () => setAuthMode(null) : null} />
  }

  return (
    <HashRouter>
      <ScrollManager />
      <PendingInvite />
      <SyncBadge />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/buscar" element={<Search />} />
          <Route path="/lista" element={<MyList />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/perfil" element={<Profile user={session.user} />} />
          <Route path="/t/:type/:id" element={<Details />} />
          <Route path="/avisos" element={<Notifications />} />
          <Route path="/convite/:gid" element={<Invite />} />
          <Route path="/indicacao/:sid" element={<Recommendation />} />
          <Route path="/explorar/:list" element={<Explore />} />
          <Route path="/pessoa/:id" element={<Person />} />
          <Route path="/dublador/:name" element={<Dubber />} />
          <Route path="/importar" element={<Import />} />
          <Route path="/lista/:id" element={<ListPage />} />
          <Route path="/retrospectiva/:ano" element={<Retro />} />
          <Route path="/juntos" element={<Juntos />} />
          <Route path="/sugestoes" element={<Feedback />} />
          <Route path="/calendario" element={<Calendar />} />
          <Route path="/nao-curto" element={<NotLiked />} />
          {supportVisible() && <Route path="/apoie" element={<Support />} />}
          <Route path="/juntos/:sid" element={<Match />} />
          <Route path="/conta" element={<Account user={session.user} />} />
          <Route path="/sobre" element={<About />} />
          <Route path="/privacidade" element={<Legal doc="privacidade" />} />
          <Route path="/termos" element={<Legal doc="termos" />} />
          <Route path="/t/tv/:id/temporada/:n" element={<Season />} />
        </Routes>
      </main>
      {tutorial && <Onboarding onDone={() => setTutorial(false)} />}
      <Toaster />
      <ScrollArrows />
      <BottomNav />
    </HashRouter>
  )
}
