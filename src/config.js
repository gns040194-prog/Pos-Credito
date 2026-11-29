const clean = (v) => (v || '').trim()
// Aceita a URL do Supabase mesmo se vier com /rest/v1/ ou barra no final
const normUrl = (u) => clean(u).replace(/\/(rest|auth)\/v1\/?.*$/, '').replace(/\/+$/, '')

export const TMDB_TOKEN = clean(import.meta.env.VITE_TMDB_TOKEN)
export const SUPABASE_URL = normUrl(import.meta.env.VITE_SUPABASE_URL)
export const SUPABASE_ANON_KEY = clean(import.meta.env.VITE_SUPABASE_ANON_KEY)
export const isConfigured = Boolean(TMDB_TOKEN && SUPABASE_URL && SUPABASE_ANON_KEY)

// Contato do app (política de privacidade e "Fale conosco"). Deixe vazio até ter o e-mail.
export const CONTACT_EMAIL = 'contato@sublu.com.br'
