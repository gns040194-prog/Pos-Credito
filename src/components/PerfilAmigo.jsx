// Perfil de quem está na sua bolha: só o básico (foto, apelido, a frase e o que está assistindo agora).
import { useEffect, useState } from 'react'
import { loadProfiles, useProfile, useStore } from '../store'
import { Avatar } from './ui'
import Assistindo from './Assistindo'

export default function PerfilAmigo({ id, name, onClose }) {
  const p = useProfile(id)
  const nick = useStore((s) => s.names[id]) || name
  const [err, setErr] = useState(false)
  useEffect(() => { loadProfiles([id]).catch(() => setErr(true)) }, [id])
  return (
    <div className="sheetwrap" onClick={onClose}>
      <div className="sheet perfilamigo" role="dialog" aria-label={`Perfil de ${nick}`} onClick={(e) => e.stopPropagation()}>
        <div className="grab" />
        <Avatar id={id} name={nick} size={88} />
        <h2>{nick}</h2>
        {p?.bio && <p className="pbio">{p.bio}</p>}
        <Assistindo p={p} />
        {!p?.bio && !p?.watching_key && <p className="muted sm">{err ? 'Precisa de internet para ver o perfil.' : `${nick} ainda não escreveu nada no perfil.`}</p>}
        <button className="btn" onClick={onClose}>Fechar</button>
      </div>
    </div>
  )
}
