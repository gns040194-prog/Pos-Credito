// Função "push" do Pós-Crédito (Supabase Edge Function)
// GET  -> devolve a chave pública para o app se inscrever nas notificações
// POST {id} -> envia a notificação do aviso `id` para os aparelhos do destinatário (só com a senha x-push-key do banco)
import webpush from 'npm:web-push@3.6.7'
import { createClient } from 'npm:@supabase/supabase-js@2'

const APP_URL = Deno.env.get('APP_URL') || 'https://poscredito.sublu.com.br/'
const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false },
})
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

// Chaves VAPID: criadas automaticamente na primeira vez e guardadas numa tabela privada
async function vapid() {
  const read = async () => {
    const { data, error } = await db.from('app_secrets').select('name, value').in('name', ['vapid_public', 'vapid_private'])
    if (error) throw error
    const get = (n: string) => data?.find((r) => r.name === n)?.value
    return { pub: get('vapid_public'), priv: get('vapid_private') }
  }
  let k = await read()
  if (!k.pub || !k.priv) {
    const g = webpush.generateVAPIDKeys()
    await db.from('app_secrets').upsert(
      [{ name: 'vapid_public', value: g.publicKey }, { name: 'vapid_private', value: g.privateKey }],
      { onConflict: 'name', ignoreDuplicates: true },
    )
    k = await read()
  }
  return k as { pub: string; priv: string }
}

function message(n: Record<string, any>, who: string) {
  if (['new_episode', 'new_season', 'show_ended', 'show_canceled', 'movie_release', 'show_premiere', 'event', 'feedback', 'feedback_done'].includes(n.kind)) return n.message
  if (n.kind === 'rec_watched') return `${who} assistiu, e foi você quem indicou 🍿`
  if (n.kind === 'episodes') return `${who} marcou ${n.count} episódio${n.count > 1 ? 's' : ''} para você — toque para conferir`
  if (n.kind === 'movie') return `${who} marcou o filme como “Já vi” para você`
  if (n.kind === 'joined') return `${who} entrou no Assistir junto`
  return n.message || 'Novo aviso'
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  try {
    const { pub, priv } = await vapid()
    if (req.method === 'GET') return json({ publicKey: pub })

    // Só o próprio banco (gatilho dos avisos) pode pedir envio: ele manda a senha interna push_key
    const { data: k } = await db.from('app_secrets').select('value').eq('name', 'push_key').maybeSingle()
    if (!k?.value || req.headers.get('x-push-key') !== k.value) return json({ error: 'não autorizado' }, 401)

    const { id } = await req.json().catch(() => ({}))
    if (!id) return json({ error: 'id ausente' }, 400)
    // Só envia avisos reais e ainda não lidos
    const { data: n } = await db.from('notifications').select('*').eq('id', id).maybeSingle()
    if (!n || n.read_at) return json({ sent: 0 })

    const { data: p } = await db.from('profiles').select('nickname').eq('user_id', n.actor_id).maybeSingle()
    const payload = JSON.stringify({
      title: n.title || 'Pós-Crédito',
      body: message(n, p?.nickname || 'Alguém'),
      tag: `pc-${n.group_id || n.tmdb_id}-${n.kind}`,
      url: n.link ? `${APP_URL}#${n.link}` : n.tmdb_id ? `${APP_URL}#/t/${n.media_type}/${n.tmdb_id}` : APP_URL,
    })
    webpush.setVapidDetails('mailto:contato@sublu.com.br', pub, priv)

    const { data: subs } = await db.from('push_subscriptions').select('*').eq('user_id', n.user_id)
    let sent = 0
    await Promise.all((subs || []).map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 86400 })
        sent++
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode
        if (code === 404 || code === 410) await db.from('push_subscriptions').delete().eq('endpoint', s.endpoint)
        else console.error('push falhou', code, (e as Error).message)
      }
    }))
    return json({ sent })
  } catch (e) {
    console.error(e)
    return json({ error: (e as Error).message }, 500)
  }
})
