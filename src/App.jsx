import { useEffect, useState } from 'react'
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom'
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

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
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

  const uid = session?.user?.id
  useEffect(() => {
    if (uid) loadUser(uid)
    else clearUser()
  }, [uid])

  if (!isConfigured)
    return (
      <div className="auth">
        <h1>Configuração pendente</h1>
        <p className="muted">Faltam as chaves do TMDB e do Supabase. Veja o README do projeto.</p>
      </div>
    )
  if (session === undefined) return <Spinner />
  if (!session || recovery) return <Auth recovery={recovery} />

  return (
    <HashRouter>
      <ScrollTop />
      <SyncBadge />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/buscar" element={<Search />} />
          <Route path="/lista" element={<MyList />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/perfil" element={<Profile user={session.user} />} />
          <Route path="/t/:type/:id" element={<Details />} />
          <Route path="/t/tv/:id/temporada/:n" element={<Season />} />
        </Routes>
      </main>
      <BottomNav />
    </HashRouter>
  )
}
