import { lazy, Suspense, useEffect, useState } from 'react'
// Telas usadas com menos frequência carregam só quando abertas (o app abre mais rápido)
import { HashRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { supabase, AUTH_LINK } from './supabase'
import { isConfigured, VISITOR_MODE } from './config'
import { loadUser, loadGuest, clearUser, updateTitle, myId } from './store'
import { setGuestFlag, countVisit, takePending, countVisitorSignup, GO_AUTH, justSavedKey } from './guest'
import { captureRede, countLinkSignup } from './origem'
import AccountSheet, { GuestWall } from './components/AccountSheet'
import GuestInvite from './components/GuestInvite'
import { BottomNav, SyncBadge, Spinner } from './components/ui'
import Auth from './pages/Auth'
import Home from './pages/Home'
import Search from './pages/Search'
import Details from './pages/Details'
const Season = lazy(() => import('./pages/Season'))
const MyList = lazy(() => import('./pages/MyList')) // M5: abre só quando a pessoa vai à aba
const Stats = lazy(() => import('./pages/Stats'))
const Profile = lazy(() => import('./pages/Profile')) // M5: abre só quando a pessoa vai à aba
const Notifications = lazy(() => import('./pages/Notifications')) // M5: abre só quando a pessoa vai à aba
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
const PublicList = lazy(() => import('./pages/PublicList'))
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
const LISTA_PUBLICA = /^#\/(lista-publica)\/([0-9a-f-]{36})/i
const m = location.hash.match(/#\/(convite|indicacao|juntos)\/([0-9a-f-]{36})/i) || location.hash.match(DIVULGA) || location.hash.match(LISTA_PUBLICA)
if (m) try { localStorage.setItem(INV, `${m[1]}/${m[2]}`) } catch { /* ignora */ }
// Link de divulgação por rede (?de=instagram): guarda a rede para contar se a pessoa criar conta
captureRede()

function PendingInvite() {
  const nav = useNavigate()
  useEffect(() => {
    let gid = null
    try { gid = localStorage.getItem(INV); localStorage.removeItem(INV) } catch { /* ignora */ }
    if (gid && !location.hash.includes(gid.split('/').pop())) nav(`/${gid.includes('/') ? gid : `convite/${gid}`}`)
  }, [nav])
  return null
}


// Visitante (sem conta): título tocado antes do cadastro entra na lista assim que a conta carrega
function PendingGuest() {
  const nav = useNavigate()
  const [it] = useState(takePending)
  useEffect(() => {
    const reason = countVisitorSignup()
    if (!it) return
    let done = false
    const apply = () => {
      if (done || !myId()) return
      done = true
      unsub()
      updateTitle({ media_type: it.media_type, tmdb_id: it.tmdb_id, title: it.title, poster_path: it.poster_path }, { status: it.status })
      nav(`/t/${it.media_type}/${it.tmdb_id}`, { state: { visitante: true, salvo: it.status, motivo: reason } })
    }
    const unsub = subscribe(apply)
    apply()
    return unsub
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

// Sem conta, o app abre direto no Início (modo visitante). A tela de entrada fica no botão "Entrar"
// e no endereço #/entrar (para quem já tem conta ir direto ao login).
const LOGIN_HASH = /^#\/entrar\b/
const startsVisiting = () => VISITOR_MODE && !LOGIN_HASH.test(location.hash)

function useInviteHash() {
  const get = () => { const m = location.hash.match(/^#\/(indicacao|convite|juntos)\/([0-9a-f-]{36})/i) || location.hash.match(DIVULGA) || location.hash.match(LISTA_PUBLICA); return m ? { kind: m[1].toLowerCase(), id: m[2] } : null }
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
function Pages({ user, guest }) {
  const shown = useShownLocation()
  // Sem conta: Minha lista, listas, calendário e Não curto funcionam com o que está no aparelho; as telas que precisam do servidor mostram o convite para criar conta
  const g = (el, reason = 'minhalista') => (guest ? <GuestWall reason={reason} /> : el)
  return (
    <>
      <ScrollManager loc={shown.loc} nav={shown.type} />
      <ErrorBoundary resetKey={shown.loc}><Suspense fallback={<Spinner />}><Routes location={shown.loc}>
        <Route path="/" element={<Home />} />
        <Route path="/buscar" element={<Search />} />
        <Route path="/lista" element={<MyList />} />
        <Route path="/stats" element={g(<Stats />, 'perfil')} />
        <Route path="/perfil" element={g(<Profile user={user} />, 'perfil')} />
        <Route path="/t/:type/:id" element={<Details />} />
        <Route path="/avisos" element={g(<Notifications />, 'juntos')} />
        <Route path="/convite/:gid" element={g(<Invite />, 'juntos')} />
        <Route path="/indicacao/:sid" element={g(<Recommendation />, 'juntos')} />
        <Route path="/divulga/:tipo/:id" element={g(<Divulga />, 'quero')} />
        <Route path="/explorar/:list" element={<Explore />} />
        <Route path="/pessoa/:id" element={<Person />} />
        <Route path="/dublador/:name" element={<Dubber />} />
        <Route path="/importar" element={g(<Import />)} />
        <Route path="/lista/:id" element={<ListPage />} />
        <Route path="/lista-publica/:token" element={<PublicList />} />
        <Route path="/retrospectiva/:ano" element={g(<Retro />, 'perfil')} />
        <Route path="/juntos" element={g(<Juntos />, 'juntos')} />
        <Route path="/sugestoes" element={g(<Feedback />, 'perfil')} />
        <Route path="/calendario" element={<Calendar />} />
        <Route path="/nao-curto" element={<NotLiked />} />
        {supportVisible() && <Route path="/apoie" element={g(<Support />, 'perfil')} />}
        <Route path="/juntos/:sid" element={g(<Match />, 'juntos')} />
        <Route path="/conta" element={g(<Account user={user} />, 'perfil')} />
        <Route path="/sobre" element={<About />} />
        <Route path="/privacidade" element={<Legal doc="privacidade" />} />
        <Route path="/termos" element={<Legal doc="termos" />} />
        <Route path="/t/tv/:id/temporada/:n" element={<Season />} />
        <Route path="/entrar" element={<Navigate to="/" replace />} />
        {/* endereço desconhecido volta para o Início (nunca uma tela vazia) */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes></Suspense></ErrorBoundary>
    </>
  )
}

export default function App() {
  const [session, setSession] = useState(undefined)
  const [recovery, setRecovery] = useState(() => !!AUTH_LINK?.recovery)
  // link do e-mail que já foi usado ou venceu: avisa na tela de entrada
  const [linkError, setLinkError] = useState(() => AUTH_LINK?.error || null)

  useEffect(() => {
    if (!supabase) return
    // Link de recuperação de senha (funciona em qualquer navegador): entra e abre a tela de nova senha
    if (AUTH_LINK?.recovery && !AUTH_LINK.used) {
      AUTH_LINK.used = true
      supabase.auth.setSession(AUTH_LINK.recovery).then(({ error }) => { if (error) { setRecovery(false); setLinkError('expirado') } })
    }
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
  // Modo visitante: olhar o app sem conta (some ao entrar; volta pelo "Continuar sem conta")
  const [visiting, setVisiting] = useState(startsVisiting)
  const [fromGuest, setFromGuest] = useState(false)
  const guest = VISITOR_MODE && session === null && visiting && !recovery && !linkError
  setGuestFlag(guest)
  useEffect(() => { if (guest) countVisit() }, [guest])
  // entrou na conta: ao sair dela depois, volta para a tela de entrada (não para o modo visitante)
  useEffect(() => { if (uid) { setVisiting(false); setFromGuest(false) } }, [uid])
  useEffect(() => {
    const go = (e) => { setVisiting(false); setFromGuest(true); setAuthMode(e.detail?.mode || 'criar'); window.scrollTo(0, 0) }
    window.addEventListener(GO_AUTH, go)
    return () => window.removeEventListener(GO_AUTH, go)
  }, [])
  const [tutorial, setTutorial] = useState(false)
  // conta nova (lista vazia) e tutorial nunca visto: mostra depois da 1ª sincronização
  useEffect(() => {
    if (!uid || tutorialSeen(uid)) return
    const check = () => { const st = getState(); if (st.lastSync) { if (!Object.keys(st.titles).filter((k) => k !== justSavedKey()).length) setTutorial(true); unsub() } }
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
    if (uid) { loadUser(session.user); pingToday().catch(() => {}); countLinkSignup() }
    else if (guest) loadGuest() // sem conta: o que a pessoa marca fica no aparelho
    else clearUser()
  }, [uid, guest]) // eslint-disable-line react-hooks/exhaustive-deps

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
    if (!recovery && invite && !authMode) return <Suspense fallback={<Spinner />}>{invite.kind === 'lista-publica' ? <PublicList token={invite.id} onAuth={setAuthMode} /> : <PublicInvite kind={invite.kind} id={invite.id} onAuth={setAuthMode} />}</Suspense>
    if (guest) return (
      <HashRouter key="visitante">
        <GuestInvite />
        <main>
          <Pages guest />
        </main>
        <AccountSheet />
        <InstallBanner floating />
        <Toaster />
        <ScrollArrows />
        <BottomNav />
      </HashRouter>
    )
    const backToGuest = VISITOR_MODE && !recovery && !invite ? () => { if (LOGIN_HASH.test(location.hash)) location.hash = '#/'; setAuthMode(null); setLinkError(null); setVisiting(true) } : null
    return <Auth recovery={recovery} start={authMode} key={authMode || 'entrar'} linkError={!recovery && !!linkError}
      onBack={invite ? () => setAuthMode(null) : fromGuest ? backToGuest : null} backLabel={invite ? '← Voltar ao convite' : '← Continuar sem conta'}
      onVisit={!fromGuest ? backToGuest : null} />
  }

  return (
    <HashRouter>
      <PendingInvite />
      {VISITOR_MODE && <PendingGuest />}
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
