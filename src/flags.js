// Interruptores do app (tabela app_flags do Supabase), que o dono liga e desliga no painel (sublu.com.br/painel).
// Se não der para ler (sem internet, tabela ainda não criada, erro), o interruptor conta como DESLIGADO.
// Lido uma vez por abertura do app, sem guardar no aparelho: o que mudar no painel vale na próxima abertura.
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

let mem = null
let inflight = null

async function load() {
  if (!supabase) return {}
  try {
    const { data, error } = await supabase.from('app_flags').select('key, ligado')
    if (error || !Array.isArray(data)) return {}
    return Object.fromEntries(data.map((x) => [x.key, x.ligado === true]))
  } catch { return {} }
}

/** true = ligado, false = desligado, null = ainda lendo */
export function useFlag(key) {
  const [on, setOn] = useState(() => (mem ? mem[key] === true : null))
  useEffect(() => {
    if (mem) return
    let live = true
    inflight ||= load().then((f) => (mem = f)).finally(() => { inflight = null })
    inflight.then((f) => { if (live) setOn(f[key] === true) })
    return () => { live = false }
  }, [key])
  return on
}
