import { useEffect, useState } from 'react'
import { useStore, myId, setNickname, updateTitle } from '../store'
import { CATEGORIES, fetchList, titleOf, img } from '../tmdb'
import { loadPrefs, savePrefs } from './HomeCustomizer'
import { Icon, CHECK } from './ui'
import { countStep } from '../onboardingStats'
import { Icone } from './Icone'

const K = (uid) => `poscredito:tutorial:${uid}`
export const tutorialSeen = (uid) => { try { return !!localStorage.getItem(K(uid)) } catch { return true } }
export const markTutorial = (uid) => { try { localStorage.setItem(K(uid), '1') } catch { /* ignora */ } }

export default function Onboarding({ onDone }) {
  const uid = myId()
  // Começa direto nas capas: o primeiro título fica a um toque (antes eram 4 telas de texto e uma escolha)
  const [step, setStep] = useState(0) // 0 já vi (capas), 1 apelido, 2 categorias, 3 pronto
  const [first] = useState(() => !tutorialSeen(uid)) // só a primeira vez da conta entra no contador
  const myName = useStore((s) => s.names[uid]) || ''
  const [nick, setNick] = useState('')
  const [cats, setCats] = useState(() => new Set())
  const [seen, setSeen] = useState(() => new Map())
  const [pop, setPop] = useState(null)
  useEffect(() => { if (myName && !nick) setNick(myName) }, [myName]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (first) countStep(['capas', 'apelido', 'categorias', 'pronto'][step]) }, [step, first])
  useEffect(() => {
    if (step !== 0 || pop) return
    Promise.all(['em-alta', 'filmes', 'series'].map((l) => fetchList(l).then((d) => d.results, () => [])))
      .then((ls) => {
        const out = []; const keys = new Set()
        for (let i = 0; i < 20; i++) for (const l of ls) { const it = l[i]; if (it && (it.media_type === 'movie' || it.media_type === 'tv') && !keys.has(it.media_type + it.id)) { keys.add(it.media_type + it.id); out.push(it) } }
        setPop(out.slice(0, 30))
      })
  }, [step, pop])

  const finish = () => { markTutorial(uid); onDone() }
  const skipAll = () => { if (first) countStep('pulou'); finish() }
  async function saveNick() { if (nick.trim() && nick.trim() !== myName) { try { await setNickname(nick) } catch { /* tenta depois no Perfil */ } } setStep(2) }
  function saveCats() {
    if (cats.size) {
      const p = loadPrefs()
      const chosen = [...cats].map((k) => `cat:${k}`)
      const rest = p.order.filter((id) => !chosen.includes(id))
      const at = Math.max(0, rest.indexOf('sugeridos') + 1)
      savePrefs({ order: [...rest.slice(0, at), ...chosen, ...rest.slice(at)], hidden: p.hidden.filter((id) => !chosen.includes(id)) })
    }
    setStep(3)
  }
  function saveSeen() {
    for (const it of seen.values()) updateTitle({ media_type: it.media_type, tmdb_id: it.id, title: titleOf(it), poster_path: it.poster_path, genre_ids: it.genre_ids }, { status: it.media_type === 'movie' ? 'assistido' : 'assistindo' })
    if (seen.size && first) countStep('marcou')
    setStep(1)
  }
  const toggle = (set, setter, k, v) => { const n = new (set instanceof Map ? Map : Set)(set); n.has(k) ? n.delete(k) : set instanceof Map ? n.set(k, v) : n.add(k); setter(n) }

  return (
    <div className="ob" role="dialog" aria-label="Tutorial">
      {step === 0 && (
        <div className="obslide wide">
          <button className="obskip" onClick={skipAll}>Pular</button>
          <h1>Bem-vindo! Já viu algum destes?</h1>
          <p>Toque nos que você já viu. É com eles que o Pós-Crédito monta suas sugestões.</p>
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
          {seen.size ? (
            <button className="btn primary wide obsticky" onClick={saveSeen}>{`Pronto (${seen.size} ${seen.size === 1 ? 'visto' : 'vistos'})`}</button>
          ) : (
            // Nada marcado: deixa claro que dá para seguir sem marcar agora (antes o botão dizia só "Continuar")
            <div className="obsticky oblater">
              <button className="btn wide" onClick={saveSeen}>Marcar depois</button>
              <p>Dá para marcar pelo ✓ das capas no Início.</p>
            </div>
          )}
        </div>
      )}

      {step === 1 && (
        <div className="obslide">
          <button className="obskip" onClick={() => setStep(2)}>Pular</button>
          <h1>Como quer ser chamado?</h1>
          <p>Seu apelido aparece só para quem assiste junto com você.</p>
          <input className="obinput" maxLength={30} value={nick} onChange={(e) => setNick(e.target.value)} placeholder="Seu apelido" aria-label="Apelido" />
          <button className="btn primary wide" onClick={saveNick}>Continuar</button>
        </div>
      )}

      {step === 2 && (
        <div className="obslide wide">
          <button className="obskip" onClick={() => setStep(3)}>Pular</button>
          <h1>O que você curte?</h1>
          <p>Cada categoria escolhida vira uma fileira no seu Início.</p>
          <div className="obcats">
            {CATEGORIES.map((c) => (
              <button key={c.key} className={`chip ${cats.has(c.key) ? 'on' : ''}`} onClick={() => toggle(cats, setCats, c.key)}><Icone nome={c.icon} size={18} /> {c.name}</button>
            ))}
          </div>
          <button className="btn primary wide" onClick={saveCats}>{cats.size ? `Continuar (${cats.size})` : 'Continuar'}</button>
        </div>
      )}

      {step === 3 && (
        <div className="obslide">
          <div className="obicon"><Icone nome="filme" size={44} /></div>
          <h1>Tudo pronto!</h1>
          <p>Marque o que for vendo com o ✓ das capas ou “Já vi”. Para assistir junto com alguém, use a seta de compartilhar de cada título.</p>
          <button className="btn primary wide" onClick={finish}>Ir para o início</button>
        </div>
      )}
    </div>
  )
}
