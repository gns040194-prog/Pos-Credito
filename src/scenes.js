// Cena pós-créditos: "tem ou não" (sem spoiler). Fonte: etiquetas oficiais do TMDB + confirmação anônima de quem viu no cinema.
import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { tmdb } from './tmdb'

const KW = new Set([179430, 179431]) // aftercreditsstinger, duringcreditsstinger
const K = 'poscredito:cenas:v1'
let cache = null
const load = () => { if (!cache) try { cache = JSON.parse(localStorage.getItem(K) || '{}') } catch { cache = {} } return cache }
const save = () => { try { localStorage.setItem(K, JSON.stringify(cache)) } catch { /* cheio */ } }

/** true / false (TMDB não marca) a partir dos detalhes com keywords */
export function fromKeywords(d) {
  const list = d?.keywords?.keywords || d?.keywords?.results
  if (!list) return null
  return list.some((k) => KW.has(k.id) || /creditsstinger/i.test(k.name || ''))
}

/** Situação final: 'tem' | 'nao' | '?' + quantas pessoas confirmaram */
export function sceneState(tmdbFlag, votes) {
  const sim = votes?.sim || 0, nao = votes?.nao || 0
  if (tmdbFlag) return { state: 'tem', confirm: sim }
  if (sim >= 2 && sim > nao) return { state: 'tem', confirm: sim }
  if (nao >= 3 && nao > sim * 2) return { state: 'nao', confirm: nao }
  return { state: '?', confirm: 0 }
}

/** Página do título: junta TMDB + votos (e o meu voto) */
export function useScene(type, id, d) {
  const [votes, setVotes] = useState(null)
  const key = `${type}:${id}`
  const tmdbFlag = fromKeywords(d)
  useEffect(() => {
    if (!supabase || !id) return
    let live = true
    supabase.rpc('scene_stats', { p_media: type, p_tmdb: Number(id) }).then(({ data, error }) => live && setVotes(error ? {} : data || {}))
    return () => (live = false)
  }, [key]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { // guarda para as capas
    if (tmdbFlag == null) return
    const c = load(); const s = sceneState(tmdbFlag, votes).state
    c[key] = { tem: s === 'tem', at: Date.now() }; save()
  }, [key, tmdbFlag, votes]) // eslint-disable-line react-hooks/exhaustive-deps
  async function vote(has) {
    setVotes((v) => ({ sim: (v?.sim || 0) + (has ? 1 : 0) - (v?.meu === true ? 1 : 0), nao: (v?.nao || 0) + (has ? 0 : 1) - (v?.meu === false ? 1 : 0), meu: has }))
    const { data: u } = await supabase.auth.getUser()
    await supabase.from('scene_votes').upsert({ user_id: u.user.id, media_type: type, tmdb_id: Number(id), has_scene: has })
  }
  return { ...sceneState(tmdbFlag, votes), loaded: votes != null && tmdbFlag != null, mine: votes?.meu ?? null, vote }
}

/** Capas em cartaz: só consulta as etiquetas do TMDB (leve, guardado por 7 dias) */
export function useSceneCard(id, enabled) {
  const key = `movie:${id}`
  const [, tick] = useState(0)
  const e = enabled ? load()[key] : null
  const fresh = e && Date.now() - e.at < 7 * 864e5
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
  return enabled && !!load()[key]?.tem
}
