import { useEffect, useState } from 'react'
import { useStore, myId, setNickname, updateTitle } from '../store'
import { CATEGORIES, fetchList, titleOf, img } from '../tmdb'
import { loadPrefs, savePrefs } from './HomeCustomizer'
import { Icon, CHECK } from './ui'

const K = (uid) => `poscredito:tutorial:${uid}`
export const tutorialSeen = (uid) => { try { return !!localStorage.getItem(K(uid)) } catch { return true } }
export const markTutorial = (uid) => { try { localStorage.setItem(K(uid), '1') } catch { /* ignora */ } }

const SLIDES = [
  { icon: '🍿', title: 'Bem-vindo ao Pós-Crédito', text: 'Seus filmes, séries e animes num só lugar — o que você já viu, o que está vendo e o que quer ver.' },
  { icon: '✓', title: 'Marque o que você vê', text: 'Use “Já vi” e “Quero assistir”, ou o ✓ no canto das capas. Em séries, marque episódio por episódio, a temporada toda ou “até aqui”.' },
  { icon: '👥', title: 'Assista junto e indique', text: 'Na seta de compartilhar de cada título: “Assistir junto” marca os episódios para os dois, e “Indicar” manda o título para alguém.' },
  { icon: '♡', title: 'Do seu jeito', text: 'Favorite atores e dubladores para receber títulos deles no Início, e escolha as fileiras em ⚙️ Personalizar início.' },
]

function Dots({ n, i }) {
  return <div className="obdots">{Array.from({ length: n }, (_, k) => <span key={k} className={k === i ? 'on' : ''} />)}</div>
}

export default function Onboarding({ onDone }) {
  const uid = myId()
  const [step, setStep] = useState(0) // 0..3 slides, 4 = escolha, 5 apelido, 6 categorias, 7 já vi, 8 pronto
  const myName = useStore((s) => s.names[uid]) || ''
  const [nick, setNick] = useState('')
  const [cats, setCats] = useState(() => new Set())
  const [seen, setSeen] = useState(() => new Map())
  const [pop, setPop] = useState(null)
  useEffect(() => { if (myName && !nick) setNick(myName) }, [myName]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (step !== 7 || pop) return
    Promise.all(['em-alta', 'filmes', 'series'].map((l) => fetchList(l).then((d) => d.results, () => [])))
      .then((ls) => {
        const out = []; const keys = new Set()
        for (let i = 0; i < 20; i++) for (const l of ls) { const it = l[i]; if (it && (it.media_type === 'movie' || it.media_type === 'tv') && !keys.has(it.media_type + it.id)) { keys.add(it.media_type + it.id); out.push(it) } }
        setPop(out.slice(0, 30))
      })
  }, [step, pop])

  const finish = () => { markTutorial(uid); onDone() }
  async function saveNick() { if (nick.trim() && nick.trim() !== myName) { try { await setNickname(nick) } catch { /* tenta depois no Perfil */ } } setStep(6) }
  function saveCats() {
    if (cats.size) {
      const p = loadPrefs()
      const chosen = [...cats].map((k) => `cat:${k}`)
      const rest = p.order.filter((id) => !chosen.includes(id))
      const at = Math.max(0, rest.indexOf('sugeridos') + 1)
      savePrefs({ order: [...rest.slice(0, at), ...chosen, ...rest.slice(at)], hidden: p.hidden.filter((id) => !chosen.includes(id)) })
    }
    setStep(7)
  }
  function saveSeen() {
    for (const it of seen.values()) updateTitle({ media_type: it.media_type, tmdb_id: it.id, title: titleOf(it), poster_path: it.poster_path, genre_ids: it.genre_ids }, { status: it.media_type === 'movie' ? 'assistido' : 'assistindo' })
    setStep(8)
  }
  const toggle = (set, setter, k, v) => { const n = new (set instanceof Map ? Map : Set)(set); n.has(k) ? n.delete(k) : set instanceof Map ? n.set(k, v) : n.add(k); setter(n) }

  return (
    <div className="ob" role="dialog" aria-label="Tutorial">
      {step < 4 && (
        <>
          <button className="obskip" onClick={() => setStep(4)}>Pular</button>
          <div className="obslide" key={step}>
            <div className="obicon">{SLIDES[step].icon}</div>
            <h1>{SLIDES[step].title}</h1>
            <p>{SLIDES[step].text}</p>
          </div>
          <Dots n={4} i={step} />
          <div className="obnav">
            {step > 0 ? <button className="btn ghost" onClick={() => setStep(step - 1)}>Voltar</button> : <span />}
            <button className="btn primary" onClick={() => setStep(step + 1)}>{step === 3 ? 'Continuar' : 'Próximo'}</button>
          </div>
        </>
      )}

      {step === 4 && (
        <div className="obslide">
          <div className="obicon">✨</div>
          <h1>Quer deixar o app com a sua cara?</h1>
          <p>Leva menos de um minuto: seu apelido, as categorias que você curte e alguns títulos que já viu. Dá para mudar tudo depois.</p>
          <div className="obchoice">
            <button className="btn primary" onClick={() => setStep(5)}>Deixar com a minha cara</button>
            <button className="btn ghost" onClick={finish}>Ir para o início</button>
          </div>
        </div>
      )}

      {step === 5 && (
        <div className="obslide">
          <button className="obskip" onClick={() => setStep(6)}>Pular</button>
          <h1>Como quer ser chamado?</h1>
          <p>Seu apelido aparece só para quem assiste junto com você.</p>
          <input className="obinput" maxLength={30} value={nick} onChange={(e) => setNick(e.target.value)} placeholder="Seu apelido" aria-label="Apelido" />
          <button className="btn primary wide" onClick={saveNick}>Continuar</button>
        </div>
      )}

      {step === 6 && (
        <div className="obslide wide">
          <button className="obskip" onClick={() => setStep(7)}>Pular</button>
          <h1>O que você curte?</h1>
          <p>Cada categoria escolhida vira uma fileira no seu Início.</p>
          <div className="obcats">
            {CATEGORIES.map((c) => (
              <button key={c.key} className={`chip ${cats.has(c.key) ? 'on' : ''}`} onClick={() => toggle(cats, setCats, c.key)}>{c.emoji} {c.name}</button>
            ))}
          </div>
          <button className="btn primary wide" onClick={saveCats}>{cats.size ? `Continuar (${cats.size})` : 'Continuar'}</button>
        </div>
      )}

      {step === 7 && (
        <div className="obslide wide">
          <button className="obskip" onClick={() => setStep(8)}>Pular</button>
          <h1>Já viu algum destes?</h1>
          <p>Toque nos que você já viu. Isso ajuda nas sugestões.</p>
          {!pop ? <div className="spinner" /> : (
            <div className="obgrid">
              {pop.map((it) => {
                const k = it.media_type + it.id
                const on = seen.has(k)
                return (
                  <button key={k} className={`obposter ${on ? 'on' : ''}`} onClick={() => toggle(seen, setSeen, k, it)} aria-pressed={on} aria-label={titleOf(it)}>
                    {it.poster_path ? <img src={img(it.poster_path, 'w185')} alt="" loading="lazy" /> : <span>{titleOf(it)}</span>}
                    {on && <i><Icon d={CHECK} size={22} /></i>}
                  </button>
                )
              })}
            </div>
          )}
          <button className="btn primary wide obsticky" onClick={saveSeen}>{seen.size ? `Pronto (${seen.size} vistos)` : 'Continuar'}</button>
        </div>
      )}

      {step === 8 && (
        <div className="obslide">
          <div className="obicon">🎬</div>
          <h1>Tudo pronto!</h1>
          <p>Seu Início já está com a sua cara. Para mudar depois, use ⚙️ Personalizar início, no fim da tela inicial.</p>
          <button className="btn primary wide" onClick={finish}>Ir para o início</button>
        </div>
      )}
    </div>
  )
}
