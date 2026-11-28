import { useCallback, useEffect, useState } from 'react'

const memo = new Map()

/** Carrega dados assíncronos. Com `key`, o último resultado fica na memória e aparece na hora ao voltar à tela. */
export function useAsync(fn, deps, key) {
  const id = JSON.stringify(deps)
  const k = key ? `${key}|${id}` : null
  const fresh = () => ({ id, loading: !(k && memo.has(k)), data: k && memo.has(k) ? memo.get(k) : null, error: null })
  const [s, setS] = useState(fresh)
  // mudou o que está sendo carregado (ex.: outro título na mesma tela): não mostra o resultado antigo
  const cur = s.id === id ? s : fresh()
  if (s.id !== id) setS(cur)
  const run = useCallback(() => {
    let live = true
    setS((p) => ({ ...(p.id === id ? p : fresh()), loading: !(p.id === id && p.data) && !(k && memo.has(k)), error: null }))
    fn().then(
      (data) => { if (k) memo.set(k, data); if (live) setS({ id, loading: false, data, error: null }) },
      (error) => live && setS((p) => ({ id, loading: false, data: p.id === id ? p.data : null, error: p.id === id && p.data ? null : error })),
    )
    return () => (live = false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(run, [run])
  return { ...cur, retry: run }
}
