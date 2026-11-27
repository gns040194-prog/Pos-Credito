import { useCallback, useEffect, useState } from 'react'

export function useAsync(fn, deps) {
  const [s, setS] = useState({ loading: true, data: null, error: null })
  const run = useCallback(() => {
    let live = true
    setS((p) => ({ ...p, loading: true, error: null }))
    fn().then(
      (data) => live && setS({ loading: false, data, error: null }),
      (error) => live && setS({ loading: false, data: null, error }),
    )
    return () => (live = false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useEffect(run, [run])
  return { ...s, retry: run }
}
