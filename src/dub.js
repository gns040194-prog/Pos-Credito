// Busca na Dublagem Wiki (dublagem.fandom.com) e ligação com o TMDB
import { parseCast, parseWorks, infobox } from './dubwiki'
import { tmdb } from './tmdb'
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config'
import { reportError } from './errors'

const API = 'https://dublagem.fandom.com/api.php'
export const wikiUrl = (page) => `https://dublagem.fandom.com/wiki/${encodeURIComponent(page.replace(/ /g, '_'))}`

// Plano B (27/12/2026): primeiro pela função "dublagem" do Supabase, que guarda uma cópia e a usa se a wiki cair.
// Se a função não existir ou não responder, vai direto na wiki pelo resto da sessão (como antes).
const PROXY = SUPABASE_URL ? `${SUPABASE_URL}/functions/v1/dublagem` : ''
let semProxy = !PROXY
const tempo = (ms) => (typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined)
const daWiki = (d) => !!d && typeof d === 'object' && ('query' in d || 'batchcomplete' in d) && !('error' in d)

async function api(params) {
  if (!semProxy) {
    try {
      const u = new URL(PROXY)
      for (const [k, v] of Object.entries({ ...params, format: 'json', formatversion: '2' })) u.searchParams.set(k, v)
      const r = await fetch(u, { headers: { apikey: SUPABASE_ANON_KEY }, signal: tempo(12000) })
      if (r.ok) { const d = await r.json(); if (daWiki(d)) return d }
      if (r.status !== 502) semProxy = true // 502 = a wiki caiu e não havia cópia: tenta direto só desta vez
    } catch { semProxy = true }
  }
  const u = new URL(API)
  for (const [k, v] of Object.entries({ ...params, format: 'json', formatversion: '2', origin: '*' })) u.searchParams.set(k, v)
  const r = await fetch(u)
  if (!r.ok) {
    reportError(new Error('Fonte fora do ar: Dublagem Wiki'), `wiki ${r.status}`) // mesma mensagem do servidor: o admin recebe um aviso só por dia
    throw new Error('wiki ' + r.status)
  }
  return r.json()
}

async function contents(titles) {
  if (!titles.length) return []
  const d = await api({ action: 'query', prop: 'revisions', rvprop: 'content', rvslots: 'main', redirects: '1', titles: titles.join('|') })
  return (d.query?.pages || []).filter((p) => !p.missing && p.revisions).map((p) => ({ title: p.title, text: p.revisions[0].slots.main.content }))
}

const cacheGet = (k, ttlDays) => {
  try { const c = JSON.parse(localStorage.getItem(k) || 'null'); if (c && Date.now() - c.at < ttlDays * 864e5) return c } catch { /* ignora */ }
  return null
}
const cacheSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify({ ...v, at: Date.now() })) } catch { /* ignora */ } }
const mem = new Map()

const yearOk = (ano, year) => !ano || !year || Math.abs(Number(ano) - Number(year)) <= 1
const norm = (s = '') => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

/** Elenco de dublagem de um título do TMDB (ou null se a wiki não tiver) */
export async function dubCast({ type, id, title, original, year }) {
  const key = `poscredito:dub:${type}:${id}`
  if (mem.has(key)) return mem.get(key)
  const c = cacheGet(key, 7)
  if (c) { mem.set(key, c.v); return c.v }

  const base = (t) => norm(t.replace(/\s*\([^)]*\)\s*$/, ''))
  const sameName = (p, ib) => base(p.title) === norm(title) || (original && norm(ib.original).includes(norm(original)) && norm(original).length > 2)
  const pick = (pages, strict) => {
    for (const p of pages) {
      const ib = infobox(p.text)
      if (!yearOk(ib.ano, year)) continue
      if (strict && !sameName(p, ib)) continue
      const cast = parseCast(p.text)
      if (cast.length) return { page: p.title, cast: cast.slice(0, 200) }
    }
    return null
  }
  const suffix = type === 'tv' ? ['(série)', '(série de TV)', '(anime)'] : ['(filme)']
  let found = pick(await contents([title, ...suffix.map((s) => `${title} ${s}`), original].filter(Boolean).slice(0, 6)), true)
  if (!found) {
    const s = await api({ action: 'query', list: 'search', srsearch: title, srlimit: '6', srnamespace: '0' })
    const hits = (s.query?.search || []).map((h) => h.title)
    // prefere títulos parecidos com o nome do TMDB
    hits.sort((a, b) => Number(norm(b).startsWith(norm(title))) - Number(norm(a).startsWith(norm(title))))
    found = pick(await contents(hits.slice(0, 5)), true)
  }
  const v = found || null
  mem.set(key, v)
  cacheSet(key, { v })
  return v
}

/** Página de um dublador */
export async function dubber(page) {
  const key = `poscredito:dubber:${page}`
  if (mem.has(key)) return mem.get(key)
  const [p] = await contents([page])
  if (!p) throw new Error('não encontrado')
  const ib = infobox(p.text)
  let photo = null
  if (ib.imagem) {
    try {
      const d = await api({ action: 'query', titles: `Arquivo:${ib.imagem}`, prop: 'imageinfo', iiprop: 'url', iiurlwidth: '240' })
      photo = d.query?.pages?.[0]?.imageinfo?.[0]?.thumburl || null
    } catch { /* sem foto */ }
  }
  const v = { page: p.title, name: ib.nome || p.title, born: ib.nascimento, photo, groups: parseWorks(p.text) }
  mem.set(key, v)
  return v
}

const KIND_TYPE = (k = '') => (/s[ée]rie|novela|reality|anime|minis/i.test(k) ? 'tv' : /filme|longa/i.test(k) ? 'movie' : null)

/** Liga um trabalho da wiki a um título do TMDB (com cache) */
export async function matchWork(item) {
  const key = `poscredito:dubmatch:${norm(item.title)}:${item.year}`
  const c = cacheGet(key, 30)
  if (c) return c.v
  const d = await tmdb('/search/multi', { query: item.title })
  const want = KIND_TYPE(item.kind)
  const res = d.results.filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
  const y = (r) => (r.release_date || r.first_air_date || '').slice(0, 4)
  const best = res.find((r) => y(r) === item.year && (!want || r.media_type === want)) ||
    res.find((r) => yearOk(y(r), item.year) && (!want || r.media_type === want)) ||
    (!item.year ? res.find((r) => !want || r.media_type === want) : null)
  const v = best ? { id: best.id, media_type: best.media_type, title: best.title, name: best.name, poster_path: best.poster_path, release_date: best.release_date, first_air_date: best.first_air_date, genre_ids: best.genre_ids } : null
  cacheSet(key, { v })
  return v
}

/** Fotos de vários dubladores de uma vez: { page: url } */
export async function dubPhotos(pages) {
  const out = {}
  const todo = []
  for (const p of [...new Set(pages)]) {
    const k = `poscredito:dubfoto:${p}`
    const c = cacheGet(k, 30)
    if (c) out[p] = c.v
    else todo.push(p)
  }
  for (let i = 0; i < todo.length; i += 50) {
    const chunk = todo.slice(i, i + 50)
    const d = await api({ action: 'query', prop: 'pageimages', piprop: 'thumbnail', pithumbsize: '160', redirects: '1', titles: chunk.join('|') })
    const redir = Object.fromEntries((d.query?.redirects || []).map((r) => [r.to, r.from]))
    const norm2 = Object.fromEntries((d.query?.normalized || []).map((r) => [r.to, r.from]))
    for (const p of d.query?.pages || []) {
      const asked = norm2[redir[p.title] || p.title] || redir[p.title] || p.title
      const url = p.thumbnail?.source || null
      out[asked] = url
      cacheSet(`poscredito:dubfoto:${asked}`, { v: url })
    }
    for (const p of chunk) if (!(p in out)) { out[p] = null; cacheSet(`poscredito:dubfoto:${p}`, { v: null }) }
  }
  return out
}
