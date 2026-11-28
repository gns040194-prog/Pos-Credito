// Função "series" do Pós-Crédito (Supabase Edge Function) — roda todo dia de manhã (pg_cron)
// Confere as séries acompanhadas e cria avisos: episódio novo hoje, temporada nova, cancelada/finalizada.
// Os avisos viram notificação no celular pelo gatilho que já existe (função "push").
import { createClient } from 'npm:@supabase/supabase-js@2'

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
const TMDB = Deno.env.get('TMDB_BASE') || 'https://api.themoviedb.org/3'
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } })

async function secret(name: string) {
  const { data } = await db.from('app_secrets').select('value').eq('name', name).maybeSingle()
  return data?.value as string | undefined
}

function summarize(d: any, today: string) {
  const regular = (d.seasons || []).filter((s: any) => s.season_number > 0)
  const last = d.last_episode_to_air
  const lastAired = Math.max(0, last?.season_number || 0, ...regular.filter((s: any) => s.air_date && s.air_date <= today).map((s: any) => s.season_number))
  const up = regular.find((s: any) => s.season_number > lastAired && (!s.air_date || s.air_date > today))
  const ended = d.status === 'Ended' || d.status === 'Canceled'
  const ne = d.next_episode_to_air
  return {
    status: d.status as string,
    next: ne ? { s: ne.season_number, e: ne.episode_number, name: ne.name as string, date: ne.air_date as string } : null,
    nextSeason: !ended && lastAired > 0 && up ? { n: up.season_number as number, date: (up.air_date as string) || null } : null,
  }
}
const br = (iso: string) => iso.split('-').reverse().slice(0, 2).join('/')

Deno.serve(async (req) => {
  try {
    const key = await secret('cron_key')
    if (!key || req.headers.get('x-cron-key') !== key) return json({ erro: 'não autorizado' }, 401)
    const token = Deno.env.get('TMDB_TOKEN') || (await secret('tmdb_token'))
    if (!token) return json({ erro: 'TMDB_TOKEN ausente' }, 500)

    // séries acompanhadas e quem acompanha
    const followers = new Map<number, { title: string; users: string[] }>()
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from('user_titles').select('user_id, tmdb_id, title')
        .eq('media_type', 'tv').in('status', ['assistindo', 'assistido']).range(from, from + 999)
      if (error) throw error
      for (const r of data) {
        const f = followers.get(r.tmdb_id) || { title: r.title, users: [] }
        f.users.push(r.user_id)
        followers.set(r.tmdb_id, f)
      }
      if (data.length < 1000) break
    }
    const today = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10) // horário de Brasília
    const ids = [...followers.keys()]
    const { data: states } = await db.from('show_state').select('*').in('show_id', ids.length ? ids : [0])
    const prevById = new Map((states || []).map((s: any) => [s.show_id, s]))
    const notes: any[] = []
    const upserts: any[] = []

    let i = 0
    async function worker() {
      while (i < ids.length) {
        const id = ids[i++]
        const f = followers.get(id)!
        const r = await fetch(`${TMDB}/tv/${id}?language=pt-BR`, { headers: { Authorization: `Bearer ${token}`, accept: 'application/json' } })
        if (!r.ok) continue
        const d = await r.json()
        const cur = summarize(d, today)
        const prev: any = prevById.get(id)
        const title = d.name || f.title
        const add = (kind: string, message: string) => { for (const u of f.users) notes.push({ user_id: u, kind, media_type: 'tv', tmdb_id: id, title, message }) }
        let notified = prev?.notified_ep || null
        if (cur.next && cur.next.date === today && prev?.notified_ep !== `${cur.next.s}-${cur.next.e}`) {
          const nm = cur.next.name && !/^Episódio \d+$/i.test(cur.next.name) ? ` · ${cur.next.name}` : ''
          add('new_episode', `Episódio novo hoje: T${cur.next.s}E${cur.next.e}${nm}`)
          notified = `${cur.next.s}-${cur.next.e}`
        }
        if (prev) {
          if (prev.status !== cur.status && cur.status === 'Canceled') add('show_canceled', 'A série foi cancelada')
          else if (prev.status !== cur.status && cur.status === 'Ended') add('show_ended', 'A série foi finalizada')
          if (cur.nextSeason && (!prev.next_season || cur.nextSeason.n > prev.next_season))
            add('new_season', cur.nextSeason.date ? `Temporada ${cur.nextSeason.n} estreia em ${br(cur.nextSeason.date)}` : `Temporada ${cur.nextSeason.n} confirmada`)
        }
        upserts.push({ show_id: id, status: cur.status, next_season: cur.nextSeason?.n || prev?.next_season || null, notified_ep: notified, updated_at: new Date().toISOString() })
      }
    }
    await Promise.all(Array.from({ length: 5 }, worker))
    if (upserts.length) await db.from('show_state').upsert(upserts)
    for (let k = 0; k < notes.length; k += 500) {
      const { error } = await db.from('notifications').insert(notes.slice(k, k + 500))
      if (error) throw error
    }
    return json({ series: ids.length, avisos: notes.length })
  } catch (e) {
    console.error(e)
    return json({ erro: (e as Error).message }, 500)
  }
})
