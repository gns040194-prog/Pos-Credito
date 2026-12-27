// Editar perfil: foto ou avatar, apelido, uma frase e o que você está assistindo agora.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore, useProfile, saveProfile } from '../store'
import { TODOS, avatarUrl } from '../avatares'
import { reduzirFoto, enviarFoto, apagarFotos, fotoKey, useFoto } from '../perfil'
import { colorOf } from './ui'
import { Icone } from './Icone'
import { img } from '../tmdb'

const BIO = 80

export default function EditarPerfil({ user, onClose }) {
  const me = useProfile(user.id) || {}
  const nome = useStore((s) => s.names[user.id]) || user.email.split('@')[0]
  const pronto = useStore((s) => s.perfilCols !== false) // antes do banco ganhar as colunas novas, só o apelido
  const titles = useStore((s) => s.titles)
  const fotoAtual = useFoto(user.id, me.avatar)
  const [avatar, setAvatar] = useState(me.avatar || null)
  const [nick, setNick] = useState(nome)
  const [bio, setBio] = useState(me.bio || '')
  const [watching, setWatching] = useState(me.watching_key || null)
  const [foto, setFoto] = useState(null) // foto nova escolhida agora (ainda não enviada)
  const [salvando, setSalvando] = useState(false)
  const arq = useRef(null)
  const previa = useMemo(() => (foto ? URL.createObjectURL(foto) : null), [foto])
  useEffect(() => () => { if (previa) URL.revokeObjectURL(previa) }, [previa])

  // Séries e filmes marcados como Assistindo, os mais recentes primeiro
  const opcoes = useMemo(() => {
    const l = Object.entries(titles).filter(([, t]) => t.status === 'assistindo').sort((a, b) => (b[1].updated_at || '').localeCompare(a[1].updated_at || '')).slice(0, 8)
    if (watching && !l.some(([k]) => k === watching) && me.watching_key === watching) l.unshift([watching, { title: me.watching_title, poster_path: me.watching_poster }])
    return l
  }, [titles, watching, me.watching_key, me.watching_title, me.watching_poster])

  async function escolherFoto(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    try { setFoto(await reduzirFoto(f)); setAvatar('foto:nova') } catch { alert('Não consegui abrir essa foto. Tente outra.') }
  }

  async function salvar() {
    setSalvando(true)
    try {
      let av = avatar
      if (av === 'foto:nova') av = await enviarFoto(foto)
      const w = opcoes.find(([k]) => k === watching)?.[1]
      await saveProfile({ nickname: nick, avatar: av, bio, watching_key: w ? watching : null, watching_title: w?.title || null, watching_poster: w?.poster_path || null })
      if (pronto && av !== me.avatar && fotoKey(me.avatar)) apagarFotos(fotoKey(av)).catch(() => {}) // a foto antiga sai do servidor
      onClose()
    } catch {
      alert('Precisa de internet para salvar o perfil.')
    } finally { setSalvando(false) }
  }

  const op = (id, label, children) => (
    <button type="button" key={id || 'letra'} className={`avop ${avatar === id ? 'on' : ''}`} onClick={() => setAvatar(id)} aria-label={label} aria-pressed={avatar === id}>
      {children}
      {avatar === id && <span className="avok"><Icone nome="confirmar" size={12} /></span>}
    </button>
  )

  return (
    <div className="sheetwrap" onClick={onClose}>
      <div className="sheet custsheet editperfil" role="dialog" aria-label="Editar perfil" onClick={(e) => e.stopPropagation()}>
        <div className="custtop"><div className="grab" /><p className="sheettitle"><b>Editar perfil</b></p></div>
        <div className="custbody">
          {pronto && (
            <>
              <h3 className="eptitle">Foto ou avatar</h3>
              <div className="avgrid">
                <button type="button" className={`avop sua ${avatar?.startsWith('foto:') ? 'on' : ''}`} onClick={() => arq.current?.click()} aria-label="Usar uma foto sua">
                  {previa || (avatar === me.avatar && fotoAtual) ? <img src={previa || fotoAtual} alt="" /> : <span className="avfoto"><Icone nome="foto" size={20} /><small>Sua foto</small></span>}
                  {avatar?.startsWith('foto:') && <span className="avok"><Icone nome="confirmar" size={12} /></span>}
                </button>
                {op(null, 'Só a letra do apelido', <span className="avletra" style={{ background: colorOf(user.id) }}>{(nick || '?').trim().charAt(0).toUpperCase()}</span>)}
                {TODOS.map((a) => op(a.id, a.nome, <img src={avatarUrl(a.id)} alt="" />))}
              </div>
              <input ref={arq} type="file" accept="image/*" hidden onChange={escolherFoto} aria-label="Escolher foto" />
            </>
          )}

          <h3 className="eptitle">Apelido</h3>
          <input className="epinput" maxLength={30} value={nick} onChange={(e) => setNick(e.target.value)} placeholder="Seu apelido" aria-label="Apelido" />

          {pronto && (
            <>
              <h3 className="eptitle between"><span>Uma frase sobre você</span><span className="muted xs">{bio.length}/{BIO}</span></h3>
              <input className="epinput" maxLength={BIO} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Ex.: Viciada em dorama e em pipoca doce" aria-label="Uma frase sobre você" />

              <h3 className="eptitle">Assistindo agora</h3>
              <div className="hscroll epwatch">
                {opcoes.map(([k, t]) => (
                  <button type="button" key={k} className={`epw ${watching === k ? 'on' : ''}`} onClick={() => setWatching(k)} aria-pressed={watching === k} aria-label={t.title}>
                    {t.poster_path ? <img src={img(t.poster_path, 'w154')} alt="" /> : <span className="aposter" />}
                    <span className="xs">{t.title}</span>
                  </button>
                ))}
                <button type="button" className={`epw nenhum ${!watching ? 'on' : ''}`} onClick={() => setWatching(null)} aria-pressed={!watching}><span className="aposter">—</span><span className="xs">Nenhum</span></button>
              </div>
              <p className="muted xs">{opcoes.length ? 'Sai das séries e filmes que você marcou como Assistindo.' : 'Marque uma série como Assistindo para ela aparecer aqui.'}</p>
            </>
          )}
        </div>
        <div className="custbtns">
          <button className="btn primary full" onClick={salvar} disabled={salvando || !nick.trim()}>{salvando ? 'Salvando…' : 'Salvar'}</button>
        </div>
      </div>
    </div>
  )
}
