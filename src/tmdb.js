import { TMDB_TOKEN } from './config'

const BASE = 'https://api.themoviedb.org/3'
export const img = (path, size = 'w342') => (path ? `https://image.tmdb.org/t/p/${size}${path}` : null)

const mem = new Map()

export async function tmdb(path, params = {}) {
  const qs = new URLSearchParams({ language: 'pt-BR', ...params }).toString()
  const url = `${BASE}${path}?${qs}`
  if (mem.has(url)) return mem.get(url)
  const p = fetch(url, { headers: { Authorization: `Bearer ${TMDB_TOKEN}`, accept: 'application/json' } }).then(
    async (r) => {
      if (!r.ok) throw new Error(`TMDB ${r.status}`)
      return r.json()
    },
  )
  mem.set(url, p)
  p.catch(() => mem.delete(url))
  return p
}

export const titleOf = (it) => it.title || it.name || it.original_title || it.original_name || 'Sem título'
export const yearOf = (it) => (it.release_date || it.first_air_date || '').slice(0, 4)
export const typeOf = (it, fallback) => it.media_type || fallback || (it.first_air_date !== undefined ? 'tv' : 'movie')

export const searchMulti = (query, page = 1) =>
  tmdb('/search/multi', { query, page, include_adult: 'false' }).then((d) => ({
    ...d,
    results: d.results.filter((r) => r.media_type === 'movie' || r.media_type === 'tv'),
  }))

export const trending = () => tmdb('/trending/all/week')
export const popular = (type) => tmdb(`/${type}/popular`, { region: 'BR' })
export const details = (type, id) =>
  tmdb(`/${type}/${id}`, {
    append_to_response: 'credits,watch/providers,keywords' + (type === 'tv' ? '' : ',release_dates,videos'),
    ...(type === 'tv' ? {} : { include_video_language: 'pt,en,null' }),
  })
export const collection = (id) => tmdb(`/collection/${id}`)

/** Classificação indicativa e estreia no Brasil */
export function brRelease(d) {
  const br = d.release_dates?.results?.find((r) => r.iso_3166_1 === 'BR')?.release_dates || []
  const cert = br.find((r) => r.certification)?.certification || null
  return { cert, date: brDate(d).date }
}

/**
 * Data de estreia no Brasil — a MESMA regra em todo o app (cartaz "EM BREVE", página do título, calendário):
 * estreia nos cinemas (tipo 3), depois estreia limitada (2), depois digital (4). Pré-estreias (tipo 1) não contam.
 * th: tem estreia nos cinemas do Brasil.
 */
export function brDate(d) {
  const br = d?.release_dates?.results?.find((r) => r.iso_3166_1 === 'BR')?.release_dates || []
  const th = br.find((r) => r.type === 3) || br.find((r) => r.type === 2)
  const any = th || br.find((r) => r.type === 4) || br.find((r) => r.type !== 1) || br[0]
  return { date: any?.release_date?.slice(0, 10) || null, th: !!th }
}

/** Personagem em português: "(voice)" → "(voz)", "(uncredited)" → "(não creditado)" */
export const ptRole = (c) => (c || '').replace(/\(voice\)/gi, '(voz)').replace(/\(uncredited\)/gi, '(não creditado)').replace(/\(archive footage\)/gi, '(imagens de arquivo)')

/** Melhor trailer do YouTube (prefere português) */
export function trailerOf(d) {
  const v = (d.videos?.results || []).filter((x) => x.site === 'YouTube' && (x.type === 'Trailer' || x.type === 'Teaser'))
  const pick = v.find((x) => x.iso_639_1 === 'pt' && x.type === 'Trailer') || v.find((x) => x.iso_639_1 === 'pt') ||
    v.find((x) => x.type === 'Trailer' && x.official) || v.find((x) => x.type === 'Trailer') || v[0]
  return pick ? `https://www.youtube.com/watch?v=${pick.key}` : null
}
export const season = (id, n) => tmdb(`/tv/${id}/season/${n}`)

// Anime = animação de origem japonesa
export const isAnime = (it) =>
  (it.genre_ids || it.genres?.map((g) => g.id) || []).includes(16) &&
  (it.original_language === 'ja' || (it.origin_country || []).includes('JP'))

export const popularAnime = () =>
  tmdb('/discover/tv', { with_genres: '16', with_original_language: 'ja', sort_by: 'popularity.desc', 'vote_count.gte': '50' })

export const GENRES = {
  28: 'Ação', 12: 'Aventura', 16: 'Animação', 35: 'Comédia', 80: 'Crime', 99: 'Documentário', 18: 'Drama', 10751: 'Família',
  14: 'Fantasia', 36: 'História', 27: 'Terror', 10402: 'Música', 9648: 'Mistério', 10749: 'Romance', 878: 'Ficção científica',
  10770: 'Filme para TV', 53: 'Suspense', 10752: 'Guerra', 37: 'Faroeste', 10759: 'Ação e aventura', 10762: 'Infantil',
  10763: 'Notícias', 10764: 'Reality', 10765: 'Ficção e fantasia', 10766: 'Novela', 10767: 'Talk show', 10768: 'Guerra e política',
}

export const MOVIE_GENRES = [28, 12, 16, 35, 80, 99, 18, 10751, 14, 36, 27, 10402, 9648, 10749, 878, 53, 10752, 37]
export const TV_GENRES = [10759, 16, 35, 80, 99, 18, 10751, 10762, 9648, 10764, 10765, 10766, 10768, 37]

const iso = (d) => d.toISOString().slice(0, 10)
const shift = (days) => iso(new Date(Date.now() + days * 864e5))

export const recommendations = (type, id) => tmdb(`/${type}/${id}/recommendations`)

/** Listas da tela inicial e do "Ver mais" */
export const LISTS = {
  'em-alta': { title: 'Em alta na semana', type: 'all', path: '/trending/all/week' },
  cinemas: { title: 'Em cartaz nos cinemas', type: 'movie', path: '/movie/now_playing', params: { region: 'BR' } },
  filmes: { title: 'Filmes populares', type: 'movie', discover: { sort_by: 'popularity.desc', 'vote_count.gte': '50' } },
  series: { title: 'Séries populares', type: 'tv', discover: { sort_by: 'popularity.desc', 'vote_count.gte': '50', without_genres: '10763,10766,10767' } },
  animes: { title: 'Animes populares', type: 'tv', baseGenre: 16, discover: { with_original_language: 'ja', sort_by: 'popularity.desc', 'vote_count.gte': '50' } },
  // estreias nos cinemas do Brasil (data brasileira, tipo cinema ou estreia limitada), não a data do país de origem
  'lancamentos-filmes': { title: 'Filmes em lançamento', type: 'movie', recent: true, discover: () => ({ sort_by: 'popularity.desc', region: 'BR', with_release_type: '2|3', 'release_date.gte': shift(-75), 'release_date.lte': shift(0) }) },
  // só séries que dá para ver no Brasil, sem talk show, jornal, novela diária e reality
  'lancamentos-series': { title: 'Séries com episódios novos', type: 'tv', recent: true, discover: () => ({ sort_by: 'popularity.desc', 'air_date.gte': shift(-10), 'air_date.lte': shift(7), without_genres: NOT_SERIES.join(','), watch_region: 'BR', with_watch_monetization_types: 'flatrate|free|ads' }) },
}

/**
 * Curadoria das fileiras do Início e do "Ver tudo" (M1): o que não é para o público brasileiro sai.
 * - séries de talk show, jornal e novela diária (também os realities nas "Séries com episódios novos")
 * - título sem tradução numa língua que não é português nem inglês (ex.: filme turco com o nome original)
 * - sem capa
 */
const NOT_SERIES = [10763, 10764, 10766, 10767] // jornal, reality, novela, talk show
const NEVER_SERIES = [10763, 10766, 10767]
const untranslated = (r) => {
  const lang = r.original_language
  if (!lang || lang === 'pt' || lang === 'en') return false
  const shown = r.title || r.name
  const orig = r.original_title || r.original_name
  return !!shown && !!orig && shown === orig
}
export function curate(results = [], id) {
  const skip = id === 'lancamentos-series' ? NOT_SERIES : NEVER_SERIES
  return results.filter((r) => {
    if (!r.poster_path) return false
    if (untranslated(r)) return false
    const tv = r.media_type === 'tv' || (!r.media_type && r.first_air_date !== undefined)
    if (tv && (r.genre_ids || []).some((g) => skip.includes(g))) return false
    return true
  })
}
const CURATED = new Set(['em-alta', 'cinemas', 'filmes', 'series', 'lancamentos-filmes', 'lancamentos-series'])

export const DECADES = [
  ['', 'Todas as épocas'], ['2020', 'Anos 2020'], ['2010', 'Anos 2010'], ['2000', 'Anos 2000'], ['1990', 'Anos 90'], ['1980', 'Anos 80'], ['1900', 'Antes de 1980'],
]

/** Busca uma página de uma lista, com filtros opcionais de gênero e década */
export function fetchList(id, page = 1, { genre, decade } = {}) {
  const L = LISTS[id]
  const cur = (d) => (CURATED.has(id) ? { ...d, results: curate(d.results, id) } : d)
  if (L.path) return tmdb(L.path, { page, ...(L.params || {}) }).then((d) => (L.type === 'movie' ? { ...d, results: d.results.map((r) => ({ ...r, media_type: 'movie' })) } : d))
    .then((d) => (id === 'cinemas' ? { ...d, results: markReReleases(d.results) } : d)).then(cur)
  const base = typeof L.discover === 'function' ? L.discover() : L.discover
  const p = { ...base, page, include_adult: 'false' }
  const genres = [L.baseGenre, genre].filter(Boolean)
  if (genres.length) p.with_genres = genres.join(',')
  if (decade) {
    const from = decade === '1900' ? '1900-01-01' : `${decade}-01-01`
    const to = decade === '1900' ? '1979-12-31' : `${Number(decade) + 9}-12-31`
    const f = L.type === 'movie' ? 'primary_release_date' : 'first_air_date'
    p[`${f}.gte`] = from
    p[`${f}.lte`] = to
  }
  return tmdb(`/discover/${L.type}`, p).then((d) => ({ ...d, results: d.results.map((r) => ({ ...r, media_type: L.type })) })).then(cur)
}

/**
 * Em cartaz: filme antigo que voltou aos cinemas (ex.: lançado há mais de 1 ano e meio) ganha a marca
 * "Relançamento" e vai para o fim da fileira, depois das estreias de verdade.
 */
export const isReRelease = (it) => !!it.release_date && Date.now() - new Date(it.release_date + 'T12:00').getTime() > 540 * 864e5
export function markReReleases(list = []) {
  const out = list.map((r) => (isReRelease(r) ? { ...r, rerelease: true } : r))
  return [...out.filter((r) => !r.rerelease), ...out.filter((r) => r.rerelease)]
}

/** Categorias (cada uma aponta para o gênero de filme e/ou de série) */
export const CATEGORIES = [
  { key: 'acao', name: 'Ação', movie: 28, tv: 10759, icon: 'acao' },
  { key: 'comedia', name: 'Comédia', movie: 35, tv: 35, icon: 'comedia' },
  { key: 'terror', name: 'Terror', movie: 27, tv: null, icon: 'terror' },
  { key: 'suspense', name: 'Suspense', movie: 53, tv: 9648, icon: 'suspense' },
  { key: 'drama', name: 'Drama', movie: 18, tv: 18, icon: 'drama' },
  { key: 'ficcao', name: 'Ficção científica', movie: 878, tv: 10765, icon: 'ficcao' },
  { key: 'fantasia', name: 'Fantasia', movie: 14, tv: 10765, icon: 'fantasia' },
  { key: 'romance', name: 'Romance', movie: 10749, tv: null, icon: 'romance' },
  { key: 'crime', name: 'Crime', movie: 80, tv: 80, icon: 'crime' },
  { key: 'misterio', name: 'Mistério', movie: 9648, tv: 9648, icon: 'misterio' },
  { key: 'anime', name: 'Anime', anime: true, icon: 'anime' },
  { key: 'animacao', name: 'Animação', movie: 16, tv: 16, icon: 'animacao' },
  { key: 'familia', name: 'Família', movie: 10751, tv: 10751, icon: 'familia' },
  { key: 'documentario', name: 'Documentário', movie: 99, tv: 99, icon: 'camera' },
  { key: 'guerra', name: 'Guerra', movie: 10752, tv: 10768, icon: 'guerra' },
  { key: 'historia', name: 'História', movie: 36, tv: null, icon: 'historia' },
  { key: 'faroeste', name: 'Faroeste', movie: 37, tv: 37, icon: 'faroeste' },
  { key: 'musica', name: 'Música', movie: 10402, tv: null, icon: 'musica' },
  { key: 'reality', name: 'Reality', movie: null, tv: 10764, icon: 'tv-ao-vivo' },
  { key: 'infantil', name: 'Infantil', movie: null, tv: 10762, icon: 'infantil' },
]
export const catByKey = (k) => CATEGORIES.find((c) => c.key === k)
export const catLink = (c) => (c.anime ? '/explorar/animes' : `/explorar/${c.movie ? 'filmes' : 'series'}?genero=${c.movie || c.tv}&cat=${c.key}`)

const decadeOf = (it) => {
  const y = Number((it.release_date || it.first_air_date || '').slice(0, 4))
  return y ? (y < 1980 ? '1900' : String(Math.floor(y / 10) * 10)) : ''
}

/** Streamings mais usados no Brasil (id do TMDB/JustWatch, nome) */
export const PROVIDERS = [[8, 'Netflix'], [119, 'Prime Video'], [337, 'Disney+'], [1899, 'Max'], [307, 'Globoplay'], [350, 'Apple TV+'], [531, 'Paramount+'], [283, 'Crunchyroll']]

/** Streamings (assinatura) onde o título está no Brasil; null se não deu para saber */
export const streamsOf = (type, id) =>
  tmdb(`/${type}/${id}/watch/providers`).then((d) => (d.results?.BR?.flatrate || []).map((p) => p.provider_id)).catch(() => null)

/** Sem texto na busca: títulos mais populares de um streaming no Brasil (só assinatura), numa consulta por tipo */
export async function discoverStream(stream, type, page) {
  const base = { page, include_adult: 'false', sort_by: 'popularity.desc', watch_region: 'BR', with_watch_providers: String(stream), with_watch_monetization_types: 'flatrate' }
  const get = (mt, extra = {}) => tmdb(`/discover/${mt}`, { ...base, ...extra }).then((d) => ({ ...d, results: d.results.map((r) => ({ ...r, media_type: mt })) }))
  const parts = type === 'movie' ? [get('movie')]
    : type === 'tv' ? [get('tv')]
    : type === 'anime' ? [get('tv', { with_genres: '16', with_original_language: 'ja' })]
    : [get('movie'), get('tv')]
  const ds = await Promise.all(parts)
  const results = ds.flatMap((d) => d.results).sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
  return { results, people: [], page, total_pages: Math.min(Math.max(...ds.map((d) => d.total_pages || 1)), 500) }
}

/** Busca por tipo (todos, filmes, séries ou animes), com filtros de categoria, época e streaming aplicados no aparelho */
export async function searchTyped(query, type, page, { cat, decade, stream } = {}) {
  const path = type === 'movie' ? '/search/movie' : type === 'tv' || type === 'anime' ? '/search/tv' : '/search/multi'
  const d = await tmdb(path, { query, page, include_adult: 'false' })
  const people = path === '/search/multi' ? d.results.filter((r) => r.media_type === 'person' && r.profile_path).slice(0, 10) : []
  const mt = type === 'movie' ? 'movie' : type === 'tv' || type === 'anime' ? 'tv' : null
  const c = cat ? catByKey(cat) : null
  const results = d.results
    .map((r) => (mt ? { ...r, media_type: mt } : r))
    .filter((r) => r.media_type === 'movie' || r.media_type === 'tv')
    .filter((r) => type !== 'anime' || isAnime(r))
    .filter((r) => !c || (c.anime ? isAnime(r) : (r.genre_ids || []).includes(r.media_type === 'movie' ? c.movie : c.tv)))
    .filter((r) => !decade || decadeOf(r) === decade)
    .sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
  if (stream) {
    // o TMDB não diz o streaming na busca: consulta só os títulos que passaram nos outros filtros (fica guardado na memória)
    const id = Number(stream)
    const on = await Promise.all(results.map((r) => streamsOf(r.media_type, r.id)))
    return { results: results.filter((_, i) => on[i]?.includes(id)), people: [], page: d.page, total_pages: Math.min(d.total_pages || 1, 500) }
  }
  return { results, people, page: d.page, total_pages: Math.min(d.total_pages || 1, 500) }
}

export const person = (id) => tmdb(`/person/${id}`, { append_to_response: 'combined_credits' })

/** Filmografia limpa: sem talk shows/participações como "ele mesmo", sem repetidos */
export function filmography(p) {
  const cc = p.combined_credits || { cast: [], crew: [] }
  const self = /\b(self|himself|herself|themselves|ele mesm[oa]|ela mesma|narrador)\b/i
  const skipGenres = [10767, 10763, 10764]
  const map = new Map()
  const add = (c, role) => {
    if (c.media_type !== 'movie' && c.media_type !== 'tv') return
    if ((c.genre_ids || []).some((g) => skipGenres.includes(g))) return
    const k = c.media_type + c.id
    const prev = map.get(k)
    if (prev) { if (role && !prev.role.includes(role)) prev.role.push(role); return }
    map.set(k, { ...c, role: role ? [role] : [] })
  }
  for (const c of cc.cast || []) if (!self.test(c.character || '')) add(c, c.character || '')
  for (const c of cc.crew || []) if (c.job === 'Director') add(c, 'Direção')
  return [...map.values()].map((c) => ({ ...c, roleText: c.role.filter(Boolean).join(' · ') }))
}
