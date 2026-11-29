// Inscrição para notificações no celular (Web Push)
import { supabase } from './supabase'
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config'
import { myId } from './store'

const FN = `${SUPABASE_URL}/functions/v1/push`

export const pushSupported = () =>
  typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

const b64ToU8 = (b64) => {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4)
  const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

const ready = () =>
  Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(() => rej(new Error('sw')), 8000))])

export async function pushStatus() {
  if (!pushSupported()) return 'unsupported'
  if (Notification.permission === 'denied') return 'denied'
  try {
    const reg = await ready()
    return (await reg.pushManager.getSubscription()) && Notification.permission === 'granted' ? 'on' : 'off'
  } catch {
    return 'off'
  }
}

async function save(sub) {
  const j = sub.toJSON()
  const { error } = await supabase.from('push_subscriptions').upsert({ endpoint: j.endpoint, user_id: myId(), p256dh: j.keys.p256dh, auth: j.keys.auth })
  if (error) throw error
}

export async function enablePush() {
  if (!pushSupported()) throw new Error('unsupported')
  const perm = await Notification.requestPermission()
  if (perm !== 'granted') throw new Error('denied')
  const r = await fetch(FN, { headers: { apikey: SUPABASE_ANON_KEY } })
  if (!r.ok) throw new Error('function')
  const { publicKey } = await r.json()
  const reg = await ready()
  let sub = await reg.pushManager.getSubscription()
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(publicKey) })
  await save(sub)
}

/** Garante que a inscrição deste aparelho está ligada ao usuário atual */
export async function refreshPush() {
  if (!pushSupported() || Notification.permission !== 'granted') return
  try {
    const sub = await (await ready()).pushManager.getSubscription()
    if (sub) await save(sub)
  } catch { /* ignora */ }
}

export async function disablePush() {
  if (!pushSupported()) return
  // nunca deixa "Sair"/"Excluir conta" presos esperando o service worker
  return Promise.race([disablePushNow(), new Promise((r) => setTimeout(r, 4000))])
}
async function disablePushNow() {
  try {
    const sub = await (await ready()).pushManager.getSubscription()
    if (sub) {
      await supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint)
      await sub.unsubscribe()
    }
  } catch { /* ignora */ }
}
