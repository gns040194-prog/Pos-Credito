import { useEffect, useState } from 'react'

let push = null
export function toast(text, action) {
  push?.({ text, action, id: Date.now() })
}

export default function Toaster() {
  const [t, setT] = useState(null)
  useEffect(() => {
    push = setT
    return () => (push = null)
  }, [])
  useEffect(() => {
    if (!t) return
    const h = setTimeout(() => setT(null), 4000)
    return () => clearTimeout(h)
  }, [t])
  if (!t) return null
  return (
    <div className="toast" role="status">
      <span>{t.text}</span>
      {t.action && <button className="link" onClick={() => { t.action.fn(); setT(null) }}>{t.action.label}</button>}
    </div>
  )
}
