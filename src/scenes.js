// Cena pós-créditos: tem ou não e QUANTAS (nunca onde — sem spoiler). Fonte: etiquetas oficiais do TMDB + confirmação anônima de quem viu no cinema.
import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { tmdb } from './tmdb'
import { useStore, guestSceneVote } from './store'

const KW = new Set([179430, 179431]) // aftercreditsstinger, duringcreditsstinger

/** Confirmado: vale mais que as etiquetas e os votos (sem spoiler: só quantas e a condição da sala). count 0 = nenhuma cena.
 *  Vingadores: Doutor Destino: a Disney confirmou ao Omelete em 15/12/2026 duas cenas, a segunda só nas salas Infinity Vision.
 *  Em 21/12/2026 a Disney liberou a segunda para as outras salas (Deadline, CinePOP); falta confirmação de que chegou a todos os cinemas do Brasil.
 *  Duna: Parte Três: nenhuma cena no meio nem depois dos créditos (conferido pelo dono do app em guias sem spoiler, 17/12/2026).
 *  Zootopia 2: 1 cena pós-créditos (conferido pelo dono do app, 18/12/2026). */
export const CONFIRMED = {
  'movie:1003596': { count: 2, note: 'A 2ª pode faltar em algumas salas' },
  'movie:1170608': { count: 0 },
  'movie:1084242': { count: 1 },
  // conferidos em 01/01/2027, um por um, com as fontes em ferramentas/cenas.json (as mesmas respostas das páginas /cena/)
  'movie:969681': { count: 1 }, // Homem-Aranha: Um Novo Dia (2026)
  'movie:1226863': { count: 2 }, // Super Mario Galaxy: O Filme (2026)
  'movie:454639': { count: 3 }, // Mestres do Universo (2026)
  'movie:1327819': { count: 2 }, // Cara de Um, Focinho de Outro (2026)
  'movie:1273221': { count: 2 }, // Todo Mundo em Pânico (2026)
  'movie:1061474': { count: 2 }, // Superman (2025)
  'movie:1022789': { count: 1 }, // Divertida Mente 2 (2024)
  'movie:1300968': { count: 0 }, // Jogos Vorazes: Amanhecer na Colheita (2026)
  'movie:1368337': { count: 0 }, // A Odisseia (2026)
  'movie:1400940': { count: 0 }, // Cara-de-Barro (2026)
  'movie:1381071': { count: 0 }, // Godzilla Minus Zero (2026)
  'movie:1081003': { count: 0 }, // Supergirl (2026)
  'movie:936075': { count: 0 }, // Michael (2026)
  'movie:1314481': { count: 0 }, // O Diabo Veste Prada 2 (2026)
  'movie:83533': { count: 0 }, // Avatar: Fogo e Cinzas (2025)
  'movie:1300926': { count: 3 }, // Angry Birds 3: O Filme (2026)
  'movie:1084244': { count: 2 }, // Toy Story 5 (2026)
  'movie:1159559': { count: 1 }, // Pânico 7 (2026)
  'movie:1159831': { count: 1 }, // A Noiva! (2026)
  'movie:687163': { count: 0 }, // Devoradores de Estrelas (2026)
  'movie:1315772': { count: 0, note: 'Com ceninhas durante os créditos' }, // Minions & Monstros (2026)
}
const fixedState = (f) => (f.count > 0 ? 'tem' : 'nao')
const K = 'poscredito:cenas:v1'
let cache = null
const load = () => { if (!cache) try { cache = JSON.parse(localStorage.getItem(K) || '{}') } catch { cache = {} } return cache }
const save = () => { try { localStorage.setItem(K, JSON.stringify(cache)) } catch { /* cheio */ } }

/** Quantas cenas o TMDB indica (0 = não marca; 1 ou 2 = "durante" e/ou "depois" dos créditos) ou null sem dados */
export function fromKeywords(d) {
  const list = d?.keywords?.keywords || d?.keywords?.results
  if (!list) return null
  return new Set(list.filter((k) => KW.has(k.id) || /creditsstinger/i.test(k.name || '')).map((k) => k.id)).size
}

/** Situação final: 'tem' | 'nao' | '?', quantas cenas (count) e quantas pessoas confirmaram */
export function sceneState(tmdbN, votes) {
  const sim = votes?.sim || 0, nao = votes?.nao || 0
  const count = votes?.qtd || tmdbN || null // prioridade para o que as pessoas responderam
  if (tmdbN) return { state: 'tem', count, confirm: sim }
  if (sim >= 2 && sim > nao) return { state: 'tem', count, confirm: sim }
  if (nao >= 3 && nao > sim * 2) return { state: 'nao', count: 0, confirm: nao }
  return { state: '?', count: null, confirm: 0 }
}
export const sceneText = (n) => (n >= 3 ? 'Tem 3 ou mais cenas pós-créditos' : n === 2 ? 'Tem 2 cenas pós-créditos' : n === 1 ? 'Tem 1 cena pós-créditos' : 'Tem cena pós-créditos')

/** Página do título: junta TMDB + votos (e o meu voto) */
export function useScene(type, id, d) {
  const [votes, setVotes] = useState(null)
  const key = `${type}:${id}`
  const tmdbFlag = fromKeywords(d)
  const fixed = CONFIRMED[key]
  const localVote = useStore((s) => s.sceneVotes?.[key]) // sem conta: voto guardado no aparelho
  useEffect(() => {
    if (!supabase || !id) return
    let live = true
    supabase.rpc('scene_stats', { p_media: type, p_tmdb: Number(id) }).then(({ data, error }) => live && setVotes(error ? {} : data || {}))
    return () => (live = false)
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { // guarda para as capas
    if (tmdbFlag == null && !fixed) return
    const c = load(); const s = fixed ? fixedState(fixed) : sceneState(tmdbFlag, votes).state
    c[key] = { tem: s === 'tem', at: Date.now() }; save()
  }, [key, tmdbFlag, votes]) // eslint-disable-line react-hooks/exhaustive-deps
  /** n = quantas cenas (0 = nenhuma) */
  async function vote(n) {
    const has = n > 0
    setVotes((v) => ({ ...v, sim: (v?.sim || 0) + (has ? 1 : 0) - (v?.meu === true ? 1 : 0), nao: (v?.nao || 0) + (has ? 0 : 1) - (v?.meu === false ? 1 : 0), qtd: has ? v?.qtd || n : v?.qtd, meu: has }))
    if (guestSceneVote(type, id, n)) return // sem conta: vai para o servidor quando a conta for criada
    const { data: u } = await supabase.auth.getUser()
    await supabase.from('scene_votes').upsert({ user_id: u.user.id, media_type: type, tmdb_id: Number(id), has_scene: has, scenes: has ? n : 0 })
  }
  const st = sceneState(tmdbFlag, votes)
  return { ...st, ...(fixed && { state: fixedState(fixed), count: fixed.count, note: fixed.note, fixed: true,
    confirm: fixed.count > 0 ? votes?.sim || 0 : votes?.nao || 0 }),
    loaded: !!fixed || (votes != null && tmdbFlag != null), mine: votes?.meu ?? (localVote != null ? localVote > 0 : null), vote }
}

/** Capas em cartaz: só consulta as etiquetas do TMDB (leve, guardado por 7 dias) */
export function useSceneCard(id, enabled) {
  const key = `movie:${id}`
  const [, tick] = useState(0)
  const e = enabled ? load()[key] : null
  const fresh = !!CONFIRMED[key] || (e && Date.now() - e.at < 7 * 864e5)
  useEffect(() => {
    if (!enabled || fresh) return
    let live = true
    tmdb(`/movie/${id}/keywords`).then((r) => {
      const tem = (r.keywords || []).some((k) => KW.has(k.id) || /creditsstinger/i.test(k.name || ''))
      load()[key] = { tem, at: Date.now() }; save()
      if (live) tick((x) => x + 1)
    }, () => {})
    return () => (live = false)
  }, [enabled, key, fresh])
  return enabled && (CONFIRMED[key] ? CONFIRMED[key].count > 0 : !!load()[key]?.tem)
}
