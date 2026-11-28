import { useCallback, useEffect, useState } from 'react'

const memo = new Map()

/** Carrega dados assíncronos. Com `key`, o último resultado fica na memória e aparece na hora ao voltar à tela. */
export function useAsync(fn, deps, key) {
  const k = key ? `${key}|${JSON.stringify(deps)}` : null
  const [s, setS] = useState(() => (k && memo.has(k) ? { loading: false, data: memo.get(k), error: null } : { loading: true, data: null, error: null }))
  const run = useCallback(() => {
    let live = true
    setS((p) => ({ ...p, loading: !p.data, error: null }))
    fn().then(
      (data) => { if (k) memo.set(k, data); if (live) setS({ loading: false, data, error: null }) },
      (error) => live && setS((p) => ({ loading: false, data: p.data, error: p.data ? null : error })),
    )
    return () => (live = false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(run, [run])
  return { ...s, retry: run }
}
