// Tema do app: igual ao celular (padrão), claro ou escuro. Vale só para este aparelho.
import { useEffect, useState } from 'react'
import { Row } from './Settings'
import { THEMES, themeChoice, setThemeChoice, resolvedTheme } from '../theme'
import { Icone } from './Icone'

const subOf = (id) => (id === 'sistema' ? `Igual ao celular (agora ${resolvedTheme(id) === 'claro' ? 'claro' : 'escuro'})` : THEMES.find((t) => t.id === id).title)

export default function ThemePicker() {
  const [cur, setCur] = useState(themeChoice)
  const [, redraw] = useState(0)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const f = () => { setCur(themeChoice()); redraw((n) => n + 1) }
    window.addEventListener('poscredito:tema', f)
    return () => window.removeEventListener('poscredito:tema', f)
  }, [])
  function pick(id) { setThemeChoice(id); setCur(id); setOpen(false) }
  return (
    <>
      <Row icon="tema" title="Tema" sub={subOf(cur)} onClick={() => setOpen(true)} chevron />
      {open && (
        <div className="sheetwrap" onClick={() => setOpen(false)}>
          <div className="sheet" role="dialog" aria-label="Tema" onClick={(e) => e.stopPropagation()}>
            <div className="grab" />
            <p className="sheettitle"><b>Como você prefere ver o app?</b></p>
            {THEMES.map((x) => (
              <button key={x.id} className={`sheetopt ${x.id === cur ? 'on' : ''}`} onClick={() => pick(x.id)} aria-pressed={x.id === cur}>
                <span className="ico" aria-hidden="true"><Icone nome={x.icon} size={22} /></span>
                <span className="grow"><b>{x.title}</b><span className="muted xs">{x.hint}{x.id === 'sistema' ? ' · padrão' : ''}</span></span>
                {x.id === cur && <span className="pushtimeok" aria-hidden="true"><Icone nome="confirmar" size={20} /></span>}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  )
}
