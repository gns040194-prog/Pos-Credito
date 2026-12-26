// Função "series" do Pós-Crédito (Supabase Edge Function) — roda todo dia de manhã (pg_cron)
// Confere as séries acompanhadas e cria avisos: episódio novo hoje, temporada nova, cancelada/finalizada.
// Também avisa quem tem em "Quero assistir": filme que estreou hoje nos cinemas e série que estreia hoje.
// E avisa todo mundo no primeiro dia de uma campanha cadastrada em app_events (ex.: Semana do Cinema).
// Os avisos ficam na tela Avisos do app na hora. No celular, chegam num aviso só por conta, no horário que a pessoa escolheu
// no Perfil (manhã 7h, tarde 12h, noite 20h ou não receber): a manhã sai daqui, logo depois de montar; tarde e noite pelo pg_cron.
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

    // Estreias de hoje para quem tem em "Quero assistir"
    const wanted = new Map<string, { type: string; id: number; title: string; users: string[] }>()
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from('user_titles').select('user_id, media_type, tmdb_id, title').eq('status', 'quero').range(from, from + 999)
      if (error) throw error
      for (const r of data) {
        const k = `${r.media_type}:${r.tmdb_id}`
        const w = wanted.get(k) || { type: r.media_type, id: r.tmdb_id, title: r.title, users: [] }
        w.users.push(r.user_id)
        wanted.set(k, w)
      }
      if (data.length < 1000) break
    }
    const { data: already } = await db.from('notifications').select('user_id, tmdb_id, kind')
      .in('kind', ['movie_release', 'show_premiere']).gte('created_at', `${today}T03:00:00Z`)
    const sent = new Set((already || []).map((n: any) => `${n.user_id}:${n.kind}:${n.tmdb_id}`))
    const list = [...wanted.values()]
    let j = 0
    async function premieres() {
      while (j < list.length) {
        const w = list[j++]
        const path = w.type === 'movie' ? `/movie/${w.id}?language=pt-BR&append_to_response=release_dates` : `/tv/${w.id}?language=pt-BR`
        const r = await fetch(`${TMDB}${path}`, { headers: { Authorization: `Bearer ${token}`, accept: 'application/json' } })
        if (!r.ok) continue
        const d = await r.json()
        let kind = '', message = ''
        if (w.type === 'movie') {
          const brd = d.release_dates?.results?.find((x: any) => x.iso_3166_1 === 'BR')?.release_dates || []
          const th = (brd.find((x: any) => x.type === 3) || brd.find((x: any) => x.type === 2))?.release_date?.slice(0, 10)
          const dig = brd.find((x: any) => x.type === 4)?.release_date?.slice(0, 10)
          if (th === today) { kind = 'movie_release'; message = 'Estreou hoje nos cinemas 🍿' }
          else if (!th && (dig || d.release_date) === today) { kind = 'movie_release'; message = 'Estreia hoje' }
        } else if (d.first_air_date === today) { kind = 'show_premiere'; message = 'Estreia hoje' }
        if (!kind) continue
        for (const u of w.users) if (!sent.has(`${u}:${kind}:${w.id}`)) notes.push({ user_id: u, kind, media_type: w.type, tmdb_id: w.id, title: d.title || d.name || w.title, message })
      }
    }
    await Promise.all(Array.from({ length: 5 }, premieres))
    // Campanhas que começam hoje (ex.: Semana do Cinema) → aviso para todos
    const { data: evs } = await db.from('app_events').select('id, title, ends, price').eq('active', true).eq('starts', today)
    if (evs?.length) {
      const users: string[] = []
      for (let from = 0; ; from += 1000) {
        const { data, error } = await db.from('profiles').select('user_id').range(from, from + 999)
        if (error) throw error
        users.push(...data.map((p: any) => p.user_id))
        if (data.length < 1000) break
      }
      const { data: got } = await db.from('notifications').select('user_id, title').eq('kind', 'event').gte('created_at', `${today}T03:00:00Z`)
      const has = new Set((got || []).map((n: any) => `${n.user_id}:${n.title}`))
      for (const ev of evs) {
        const message = `Começou hoje${ev.price ? ` · ingressos ${ev.price}` : ''} até ${br(ev.ends)}`
        for (const u of users) if (!has.has(`${u}:${ev.title}`)) notes.push({ user_id: u, kind: 'event', title: ev.title, message })
      }
    }
    for (let k = 0; k < notes.length; k += 500) {
      const { error } = await db.from('notifications').insert(notes.slice(k, k + 500))
      if (error) throw error
    }
    // Faixa da manhã (quem escolheu 7h ou não escolheu): manda agora, um aviso só por conta. Se falhar, a faixa da tarde tenta de novo.
    let manha: unknown = null
    const pk = await secret('push_key')
    if (pk) manha = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/push`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-push-key': pk }, body: JSON.stringify({ faixa: 'manha' }),
    }).then((r) => r.json()).catch((e) => ({ erro: String(e) }))
    return json({ series: ids.length, quero: list.length, avisos: notes.length, manha })
  } catch (e) {
    console.error(e)
    return json({ erro: (e as Error).message }, 500)
  }
})
