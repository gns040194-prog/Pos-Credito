import { lazy, Suspense, useEffect, useState } from 'react'
// Telas usadas com menos frequência carregam só quando abertas (o app abre mais rápido)
import { HashRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { supabase } from './supabase'
import { isConfigured } from './config'
import { loadUser, clearUser } from './store'
import { BottomNav, SyncBadge, Spinner } from './components/ui'
import Auth from './pages/Auth'
import Home from './pages/Home'
import Search from './pages/Search'
import Details from './pages/Details'
const Season = lazy(() => import('./pages/Season'))
import MyList from './pages/MyList'
const Stats = lazy(() => import('./pages/Stats'))
import Profile from './pages/Profile'
import Notifications from './pages/Notifications'
const Invite = lazy(() => import('./pages/Invite'))
const Recommendation = lazy(() => import('./pages/Recommendation'))
const Explore = lazy(() => import('./pages/Explore'))
const Person = lazy(() => import('./pages/Person'))
const Dubber = lazy(() => import('./pages/Dubber'))
const Import = lazy(() => import('./pages/Import'))
const ListPage = lazy(() => import('./pages/ListPage'))
const Retro = lazy(() => import('./pages/Retro'))
const Juntos = lazy(() => import('./pages/Juntos'))
const Support = lazy(() => import('./pages/Support'))
const Feedback = lazy(() => import('./pages/Feedback'))
const Calendar = lazy(() => import('./pages/Calendar'))
const NotLiked = lazy(() => import('./pages/NotLiked'))
import { pingToday } from './feedback'
import { supportVisible } from './config'
const Match = lazy(() => import('./pages/Match'))
const Account = lazy(() => import('./pages/Account'))
const About = lazy(() => import('./pages/About'))
const Legal = lazy(() => import('./pages/Legal'))
const PublicInvite = lazy(() => import('./pages/PublicInvite'))
const Divulga = lazy(() => import('./pages/Divulga'))
import Toaster from './components/Toast'
import ErrorBoundary from './components/ErrorScreen'
import ScrollArrows from './components/ScrollArrows'
import InstallBanner from './components/InstallBanner'
import { ScrollManager } from './scrollMemory'
import { useShownLocation } from './transitions'
import Onboarding, { tutorialSeen } from './components/Onboarding'
import { getState, subscribe } from './store'

// Guarda o convite aberto antes do login (o login com Google perde o # do endereço)
const INV = 'poscredito:convite'
// (o link de divulgação é #/divulga/filme/123 ou #/divulga/serie/123: sem id de ninguém)
const DIVULGA = /^#\/(divulga)\/((?:filme|serie)\/\d+)/i
const m = location.hash.match(/#\/(convite|indicacao|juntos)\/([0-9a-f-]{36})/i) || location.hash.match(DIVULGA)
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
  const get = () => { const m = location.hash.match(/^#\/(indicacao|convite|juntos)\/([0-9a-f-]{36})/i) || location.hash.match(DIVULGA); return m ? { kind: m[1].toLowerCase(), id: m[2] } : null }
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

// Telas do app: trocam dentro da transição (deslizar/esmaecer) quando o navegador suporta
function Pages({ user }) {
  const shown = useShownLocation()
  return (
    <>
      <ScrollManager loc={shown.loc} nav={shown.type} />
      <ErrorBoundary resetKey={shown.loc}><Suspense fallback={<Spinner />}><Routes location={shown.loc}>
        <Route path="/" element={<Home />} />
        <Route path="/buscar" element={<Search />} />
        <Route path="/lista" element={<MyList />} />
        <Route path="/stats" element={<Stats />} />
        <Route path="/perfil" element={<Profile user={user} />} />
        <Route path="/t/:type/:id" element={<Details />} />
        <Route path="/avisos" element={<Notifications />} />
        <Route path="/convite/:gid" element={<Invite />} />
        <Route path="/indicacao/:sid" element={<Recommendation />} />
        <Route path="/divulga/:tipo/:id" element={<Divulga />} />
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
        <Route path="/conta" element={<Account user={user} />} />
        <Route path="/sobre" element={<About />} />
        <Route path="/privacidade" element={<Legal doc="privacidade" />} />
        <Route path="/termos" element={<Legal doc="termos" />} />
        <Route path="/t/tv/:id/temporada/:n" element={<Season />} />
      </Routes></Suspense></ErrorBoundary>
    </>
  )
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
    if (!recovery && legal) return <Suspense fallback={<Spinner />}><Legal doc={legal} standalone /></Suspense>
    // link de indicação/convite sem conta: mostra a prévia primeiro (U de Útil)
    if (!recovery && invite && !authMode) return <Suspense fallback={<Spinner />}><PublicInvite kind={invite.kind} id={invite.id} onAuth={setAuthMode} /></Suspense>
    return <Auth recovery={recovery} start={authMode} onBack={invite ? () => setAuthMode(null) : null} />
  }

  return (
    <HashRouter>
      <PendingInvite />
      <SyncBadge />
      <main>
        <Pages user={session.user} />
      </main>
      {tutorial ? <Onboarding onDone={() => setTutorial(false)} /> : <InstallBanner floating />}
      <Toaster />
      <ScrollArrows />
      <BottomNav />
    </HashRouter>
  )
}
