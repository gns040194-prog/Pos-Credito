export const TMDB_TOKEN = import.meta.env.VITE_TMDB_TOKEN || ''
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || ''
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ''
export const isConfigured = Boolean(TMDB_TOKEN && SUPABASE_URL && SUPABASE_ANON_KEY)
