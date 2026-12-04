// Link de divulgação aberto por quem já tem conta (ou acabou de criar): leva direto ao título.
// Não chama nada da bolha: ninguém fica ligado a ninguém.
import { useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { countPromoSignup, promoType } from '../divulga'
import { details } from '../tmdb'
import { getState, updateTitle } from '../store'
import { Spinner } from '../components/ui'

export default function Divulga() {
  const { tipo, id } = useParams()
  const nav = useNavigate()
  useEffect(() => {
    let live = true
    const type = promoType(tipo)
    if (!type || !/^\d+$/.test(id)) { nav('/', { replace: true }); return }
    const fromPreview = countPromoSignup()
    const go = (salvo) => live && nav(`/t/${type}/${id}`, { replace: true, state: { divulgacao: true, salvo } })
    // veio da prévia (acabou de criar conta/entrar): já salva no "Quero assistir", igual à indicação
    if (!fromPreview || getState().titles[`${type}:${id}`]?.status) { go(false); return }
    details(type, id).then(
      (d) => { if (!live) return; updateTitle({ media_type: type, tmdb_id: Number(id), title: d.title || d.name, poster_path: d.poster_path }, { status: 'quero' }); go(true) },
      () => go(false),
    )
    return () => (live = false)
  }, [tipo, id, nav])
  return <div className="page"><Spinner /></div>
}
