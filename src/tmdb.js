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
  tmdb(`/${type}/${id}`, { append_to_response: 'credits,watch/providers' + (type === 'tv' ? '' : ',release_dates') })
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
